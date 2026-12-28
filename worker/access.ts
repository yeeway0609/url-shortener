// Access 通過後會帶上 Cf-Access-Jwt-Assertion。
// 這裡再驗一次 JWT，避免有人繞過 Access 直接打到 Worker。

import type { Env } from './env';
import { fromB64url, te } from './util';

interface AccessJwk extends JsonWebKey { kid: string }
let certs: { keys: AccessJwk[]; at: number } = { keys: [], at: 0 };

async function getKeys(team: string, force = false): Promise<AccessJwk[]> {
  if (!force && certs.keys.length && Date.now() - certs.at < 3600_000) return certs.keys;
  const r = await fetch(`${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('Could not fetch Access keys');
  certs = { keys: (await r.json<{ keys?: AccessJwk[] }>()).keys ?? [], at: Date.now() };
  return certs.keys;
}

const decode = <T>(s: string): T => JSON.parse(new TextDecoder().decode(fromB64url(s))) as T;

export function accessConfigured(env: Env): boolean {
  return Boolean(env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD);
}

export async function verifyAccess(req: Request, env: Env): Promise<{ email: string } | null> {
  const token = req.headers.get('cf-access-jwt-assertion');
  if (!token) return null;
  const [h, p, s] = token.split('.');
  if (!h || !p || !s) return null;

  let header: { alg?: string; kid?: string };
  let payload: { aud?: string | string[]; iss?: string; exp?: number; nbf?: number; email?: string };
  try { header = decode(h); payload = decode(p); } catch { return null; }
  if (header.alg !== 'RS256') return null;

  let jwk = (await getKeys(env.ACCESS_TEAM_DOMAIN)).find((k) => k.kid === header.kid);
  if (!jwk) jwk = (await getKeys(env.ACCESS_TEAM_DOMAIN, true)).find((k) => k.kid === header.kid); // 公鑰輪替
  if (!jwk) return null;

  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, fromB64url(s), te.encode(`${h}.${p}`)))) return null;

  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  const now = Date.now() / 1000;
  if (!aud.includes(env.ACCESS_AUD)) return null;
  if (payload.iss !== env.ACCESS_TEAM_DOMAIN) return null;
  if (!(typeof payload.exp === 'number' && payload.exp > now) || (payload.nbf && payload.nbf > now + 60)) return null;
  return { email: payload.email ?? '' };
}

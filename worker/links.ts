import type { Env } from './env';

export interface Link {
  slug: string;
  url: string;
  title: string;
  clicks: number;
  created_at: number;
  last_clicked_at: number | null;
}

/** 這些路徑給後台和靜態檔用，不能當代碼 */
const RESERVED = new Set(['admin', 'api', 'assets']);
/** 任何語言的文字和數字都可以，例如 go.yeeway.dev/個人網站 */
export const SLUG_RE = /^[\p{L}\p{M}\p{N}_-]{1,64}$/u;

/** 統一成 NFC，不然同一個字在不同輸入法可能有不同編碼 */
export const normalizeSlug = (s: unknown) => String(s ?? '').normalize('NFC').trim();

export function checkSlug(s: string): string | null {
  if (!SLUG_RE.test(s)) return 'Slug can only contain letters, numbers, - and _ (max 64)';
  if (RESERVED.has(s.toLowerCase())) return 'This slug is reserved';
  return null;
}

// 去掉容易看錯的 0 o 1 l i
const ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
export function randomSlug(len = 5): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return [...bytes].map((b) => ALPHABET[b % ALPHABET.length]).join('');
}

export function normalizeUrl(raw: unknown, selfHost: string): { url: string } | { error: string } {
  let s = String(raw ?? '').trim();
  if (!s) return { error: 'Enter a URL' };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = 'https://' + s;
  let u: URL;
  try { u = new URL(s); } catch { return { error: 'Invalid URL' }; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return { error: 'URL must start with http or https' };
  if (!u.hostname.includes('.')) return { error: 'Invalid URL' };
  if (u.hostname === selfHost) return { error: 'Cannot shorten a link to this site' };
  if (u.href.length > 4096) return { error: 'URL is too long' };
  return { url: u.href };
}

export const findLink = (env: Env, slug: string) =>
  env.DB.prepare('SELECT url FROM links WHERE slug = ?').bind(slug).first<{ url: string }>();

export const recordClick = (env: Env, slug: string) =>
  env.DB.prepare('UPDATE links SET clicks = clicks + 1, last_clicked_at = ? WHERE slug = ?').bind(Date.now(), slug).run();

export async function listLinks(env: Env): Promise<Link[]> {
  const r = await env.DB.prepare('SELECT * FROM links ORDER BY created_at DESC LIMIT 1000').all<Link>();
  return r.results;
}

/** 代碼已存在時回傳 null */
export async function insertLink(env: Env, l: Pick<Link, 'slug' | 'url' | 'title'>): Promise<Link | null> {
  const row: Link = { ...l, clicks: 0, created_at: Date.now(), last_clicked_at: null };
  const r = await env.DB.prepare('INSERT INTO links (slug, url, title, created_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING')
    .bind(row.slug, row.url, row.title, row.created_at).run();
  return r.meta.changes ? row : null;
}

/** 回傳更新後的連結，找不到時回傳 null */
export async function updateLink(env: Env, slug: string, url: string, title: string): Promise<Link | null> {
  return env.DB.prepare('UPDATE links SET url = ?, title = ? WHERE slug = ? RETURNING *').bind(url, title, slug).first<Link>();
}

export const deleteLink = (env: Env, slug: string) =>
  env.DB.prepare('DELETE FROM links WHERE slug = ?').bind(slug).run();

/** 抓目標網頁的 <title>，抓不到就算了 */
export async function fetchTitle(url: string): Promise<string> {
  try {
    const r = await fetch(url, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; url-shortener-title-fetcher)', accept: 'text/html' },
      redirect: 'follow',
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('text/html')) return '';
    let title = '';
    let og = '';
    await new HTMLRewriter()
      .on('title', { text(t) { if (title.length < 300) title += t.text; } })
      .on('meta[property="og:title"]', { element(e) { og ||= e.getAttribute('content') ?? ''; } })
      .transform(r)
      .arrayBuffer();
    return decodeEntities(og || title).replace(/\s+/g, ' ').trim().slice(0, 200);
  } catch {
    return '';
  }
}

function decodeEntities(s: string): string {
  const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return named[e.toLowerCase()] ?? m;
  });
}

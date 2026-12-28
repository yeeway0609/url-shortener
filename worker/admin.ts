import { Hono, type Context } from 'hono';
import type { AppEnv } from './env';
import { accessConfigured, verifyAccess } from './access';
import { checkSlug, normalizeSlug, deleteLink, fetchTitle, insertLink, listLinks, normalizeUrl, randomSlug, updateLink, type Link } from './links';

export const admin = new Hono<AppEnv>();

admin.use('*', async (c, next) => {
  if (c.env.DEV_SKIP_ACCESS !== '1') {
    if (!accessConfigured(c.env)) return c.json({ error: 'Cloudflare Access is not configured' }, 503);
    if (!(await verifyAccess(c.req.raw, c.env))) return c.json({ error: 'Unauthorized' }, 401);
  }
  // 寫入類請求只收 JSON：跨站送 JSON 需要 CORS 預檢，而這裡不回 CORS 標頭，所以擋得掉跨站請求
  if (c.req.method === 'POST' && !(c.req.header('content-type') ?? '').startsWith('application/json')) return c.json({ error: 'bad request' }, 415);
  await next();
});

const readBody = (c: Context<AppEnv>) => c.req.json<Record<string, unknown>>().catch((): Record<string, unknown> => ({}));
const linkOut = (c: Context<AppEnv>, l: Link) => ({
  slug: l.slug, url: l.url, title: l.title, clicks: l.clicks, createdAt: l.created_at, lastClickedAt: l.last_clicked_at,
  shortUrl: `${new URL(c.req.url).origin}/${l.slug}`,
});

admin.get('/links', async (c) => c.json({ links: (await listLinks(c.env)).map((l) => linkOut(c, l)) }));

admin.post('/links', async (c) => {
  const body = await readBody(c);
  const n = normalizeUrl(body.url, new URL(c.req.url).hostname);
  if ('error' in n) return c.json({ error: n.error }, 400);

  const custom = normalizeSlug(body.slug);
  if (custom) {
    const err = checkSlug(custom);
    if (err) return c.json({ error: err }, 400);
  }

  const title = await fetchTitle(n.url);
  if (custom) {
    const l = await insertLink(c.env, { slug: custom, url: n.url, title });
    return l ? c.json(linkOut(c, l)) : c.json({ error: `"${custom}" is already taken` }, 409);
  }
  // 隨機代碼撞到就重抽，越抽越長
  for (let i = 0; i < 6; i++) {
    const l = await insertLink(c.env, { slug: randomSlug(5 + Math.floor(i / 2)), url: n.url, title });
    if (l) return c.json(linkOut(c, l));
  }
  return c.json({ error: 'Could not generate a slug. Try again.' }, 500);
});

admin.post('/links/update', async (c) => {
  const body = await readBody(c);
  const slug = normalizeSlug(body.slug);
  const n = normalizeUrl(body.url, new URL(c.req.url).hostname);
  if ('error' in n) return c.json({ error: n.error }, 400);
  const l = await updateLink(c.env, slug, n.url, await fetchTitle(n.url));
  return l ? c.json(linkOut(c, l)) : c.json({ error: 'Link not found' }, 404);
});

admin.post('/links/delete', async (c) => {
  const slug = normalizeSlug((await readBody(c)).slug);
  await deleteLink(c.env, slug);
  return c.json({ ok: true });
});

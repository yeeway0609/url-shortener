import { Hono, type Context } from 'hono';
import type { AppEnv } from './env';
import { admin } from './admin';
import { findLink, normalizeSlug, recordClick, SLUG_RE } from './links';

const app = new Hono<AppEnv>();

app.use('/admin/api/*', async (c, next) => {
  await next();
  c.res.headers.set('cache-control', 'no-store');
});
app.route('/admin/api', admin);

// 前端會顯示「找不到」，但狀態碼要是 404
async function notFoundPage(c: Context<AppEnv>) {
  const page = await c.env.ASSETS.fetch(new URL('/index.html', c.req.url));
  return new Response(page.body, { status: 404, headers: page.headers });
}

// 根目錄不放東西，後台在 /admin（由 Access 保護）
app.get('/', notFoundPage);

// 短網址轉址：用 302 而不是 301，瀏覽器才不會快取，點擊數才算得到，之後也能改目的地
app.get('/:slug', async (c, next) => {
  const slug = normalizeSlug(c.req.param('slug')); // Hono 已經把 %E5%80%8B… 解回中文
  if (!SLUG_RE.test(slug) || slug.toLowerCase() === 'admin') return next();
  const link = await findLink(c.env, slug);
  if (!link) return notFoundPage(c);
  c.executionCtx.waitUntil(recordClick(c.env, slug));
  return new Response(null, {
    status: 302,
    headers: { location: link.url, 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' },
  });
});

// 其他交給靜態檔（後台頁面、找不到頁面都由前端處理）
app.notFound((c) => {
  if (c.req.path.startsWith('/admin/api/')) return c.json({ error: 'not found' }, 404);
  return c.env.ASSETS.fetch(c.req.raw);
});

app.onError((e, c) => c.json({ error: e.message || 'Server error' }, 500));

export default app;

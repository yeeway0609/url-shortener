import { bindings, defineConfig } from 'cf/config';

export default defineConfig((ctx) => ({
  worker: {
    name: 'shortlink',
    entrypoint: 'worker/index.ts',
    compatibilityDate: '2026-11-01',

    // 關掉 workers.dev 和預覽網址，避免繞過 Cloudflare Access
    domains: ['go.yeeway.dev'],
    workersDev: false,
    previewUrls: false,

    // 短網址都在根目錄，所以每個請求都先進 Worker，再由 Worker 決定要不要給靜態檔
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: true,
    },

    env: {
      DB: bindings.d1({ name: 'shortlink', id: '3fb7d09a-1973-48ef-b92b-5840552cda5e' }),
      ASSETS: bindings.assets(),
      ACCESS_TEAM_DOMAIN: bindings.text('https://yeeway.cloudflareaccess.com'),
      ACCESS_AUD: bindings.text('7432494f44187401010e3ddf84d2882f7e90e1e585c1c48fb2776762d2a54a6d'),
      // 值寫在 .dev.vars；只在本機開發時宣告，正式環境不會有這個變數
      ...(ctx.mode === 'development' ? { DEV_SKIP_ACCESS: bindings.secret() } : {}),
    },
  },
}));

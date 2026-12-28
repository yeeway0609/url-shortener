export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  /** 只在本機 .dev.vars 設定：跳過 Access 驗證 */
  DEV_SKIP_ACCESS?: string;
}

export type AppEnv = { Bindings: Env };

# URL Shortener

自架的短網址工具，跑在 Cloudflare Workers 上，網址長這樣：`go.yeeway.dev/abc12`。

- **縮網址**：貼上長網址，可以自訂代碼（例如 `go.yeeway.dev/cv`、`go.yeeway.dev/個人網站`），空白就自動產生 5 碼。英文代碼不分大小寫。
- **修改目的網址**：短網址和 QR code 不變，只換掉要轉去的地方。
- **QR code**：產生後直接顯示，可以下載 PNG 或 SVG。
- **點擊統計**：每條連結記錄點擊次數和最後點擊時間。
- **自動抓標題**：建立時會抓目標網頁的標題，列表比較好認。
- **後台** `go.yeeway.dev/admin`：用 Cloudflare Access 保護。根目錄不放東西，轉址本身不用登入。

## 技術

- Worker：Hono、D1（SQLite）
- 前端：Vue 3、Vite、Reka UI、uqr（QR code）

## 開發

```sh
pnpm install
cp .dev.vars.example .dev.vars   # 本機跳過 Access 驗證
pnpm db:migrate:local
pnpm dev                         # 打開 http://localhost:5173/admin
```

前端和 Worker 都在同一個 `pnpm dev` 裡跑。

## 部署

1. 建立 D1 資料庫，把印出來的 `uuid` 填進 `cloudflare.config.ts` 的 `DB` 和 `package.json` 的 `db:migrate`、`db:migrate:local`，再建資料表：

   ```sh
   pnpm cf d1 create --name url-shortener
   pnpm db:migrate
   ```

2. 在 Cloudflare Zero Trust 為 `go.yeeway.dev/admin` 建立 Access 應用程式（只保護 `/admin` 開頭的路徑，不要保護整個網域，不然別人點短網址也要登入），把 AUD 填進 `cloudflare.config.ts` 的 `ACCESS_AUD`。
3. 部署：

   ```sh
   pnpm deploy
   ```

| 變數 | 說明 |
|---|---|
| `ACCESS_TEAM_DOMAIN` | Access team domain，例如 `https://<team>.cloudflareaccess.com` |
| `ACCESS_AUD` | Access 應用程式的 AUD tag |
| `DEV_SKIP_ACCESS` | 只放在本機 `.dev.vars`，設成 `1` 會跳過 Access 驗證 |

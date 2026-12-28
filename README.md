# URL Shortener

自架的短網址服務，用來取代 Bitly。跑在 Cloudflare Workers 上，短網址長這樣：`go.yeeway.dev/abc12`。

## Tech Stack

- **Frontend**：Vue 3、TypeScript、Vite、Reka UI
- **Backend**：Cloudflare Workers、Hono、TypeScript
- **Database**：Cloudflare D1（SQLite）
- **Auth**：Cloudflare Access（Zero Trust），Worker 端再驗證一次 JWT

## 功能

- 自訂短網址代碼，支援中文（例如 `go.yeeway.dev/個人網站`），留空就自動產生
- 隨時修改目的網址，短網址和 QR code 不變
- 產生 QR code，可以下載 PNG 或 SVG
- 統計每條連結的點擊次數和最後點擊時間
- 自動抓取目標網頁的標題
- 後台 `/admin` 需要登入，點短網址不用

## 本機開發

```sh
pnpm install
cp .dev.vars.example .dev.vars   # 本機跳過登入驗證
pnpm db:migrate:local
pnpm dev                         # http://localhost:5173/admin
```

## 部署

1. 建立 D1 資料庫：`pnpm cf d1 create --name url-shortener`
2. 在 Cloudflare Zero Trust 建立 Access 應用程式，只保護 `<你的網域>/admin`。
3. 把 `cloudflare.config.ts` 的 `domains`、D1 `id`、`ACCESS_TEAM_DOMAIN`、`ACCESS_AUD` 換成自己的，`package.json` 裡兩個 `db:migrate` 指令的 D1 id 也要換。
4. 建立資料表並部署：

   ```sh
   pnpm db:migrate
   pnpm deploy
   ```

# Taiwan AI News Dashboard

一個以 Next.js 建置的 AI 新聞儀表板作品。專案聚合公開新聞來源的標題、摘要與原文連結，透過簡單的熱度分數排序，呈現成可篩選的卡片式介面。

> 本 repo 不包含抓取後的資料集、原始 HTML、API key、cookie 或任何私密憑證。若要部署自己的版本，請自行確認資料來源授權、網站條款與使用限制。

## Features

- 卡片式新聞列表與來源篩選
- 依時效與互動數計算排序分數
- Supabase 儲存文章 metadata 與同步紀錄
- Vercel Cron 定時同步公開來源
- Production 預設關閉公開手動同步端點

## Tech Stack

| Layer | Stack |
|---|---|
| App | Next.js App Router, React, TypeScript |
| UI | Tailwind CSS |
| Database | Supabase PostgreSQL |
| Scheduled Jobs | Vercel Cron |

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create Supabase tables

1. Create a Supabase project.
2. Open SQL Editor.
3. Run the SQL in `supabase/schema.sql`.
4. Copy the project URL, anon key, and service role key from Settings -> API.

### 3. Configure environment variables

```bash
cp .env.local.example .env.local
```

Fill in the required values:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
CRON_SECRET=
```

Optional values:

```bash
ALLOW_PUBLIC_REFRESH=false
NEXT_PUBLIC_ENABLE_MANUAL_FETCH=false
```

`ALLOW_PUBLIC_REFRESH` and `NEXT_PUBLIC_ENABLE_MANUAL_FETCH` should stay disabled for public deployments unless you intentionally want visitors to trigger a refresh.

### 4. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

## Deployment

### Vercel

1. Push this project to GitHub.
2. Import the repo into Vercel.
3. Add the environment variables from `.env.local.example`.
4. Deploy.

`vercel.json` includes scheduled jobs for:

- 08:30 Taiwan time
- 20:00 Taiwan time

The scheduled endpoint uses `CRON_SECRET` and is intended for server-to-server calls only.

### GitHub Actions

This repo includes `.github/workflows/deploy.yml` for production deployment from GitHub Actions.

Add these repository secrets in GitHub:

```bash
VERCEL_TOKEN=
VERCEL_ORG_ID=
VERCEL_PROJECT_ID=
```

You can find `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` after linking the project with Vercel CLI, or from the generated `.vercel/project.json` values. Do not commit `.vercel/`.

After the secrets are set, every push to `main` runs:

- `npm ci`
- `npm run lint`
- `vercel pull --environment=production`
- `vercel build --prod`
- `vercel deploy --prebuilt --prod`

## Data Policy

This project stores only article metadata needed for a dashboard experience:

- title
- source
- original URL
- publication time
- short excerpt when available
- score and lightweight sync metadata

It does not store full article bodies, images, cookies, account data, or raw scraped pages.

## Scoring

```txt
score = likes + comments * 2 + freshness bonus
```

Freshness bonus:

- within 6 hours: +10
- within 24 hours: +5
- within 72 hours: +2

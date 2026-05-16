# 台灣 AI 新聞聚合

每日自動彙整科技新報、iThome、數位時代、AI郵報 的 AI 相關新聞，依互動熱度排序。

## 快速啟動

### 1. 安裝依賴

```bash
npm install
```

### 2. 建立 Supabase 資料庫

1. 前往 [supabase.com](https://supabase.com) 建立免費專案
2. 開啟 **SQL Editor**，貼上並執行 `supabase/schema.sql` 的全部內容
3. 前往 **Settings → API** 複製以下三個值：
   - `Project URL`
   - `anon` public key
   - `service_role` secret key

### 3. 設定環境變數

```bash
cp .env.local.example .env.local
# 編輯 .env.local，填入 Supabase 的三個值
# CRON_SECRET 可自訂任意字串
```

### 4. 本機執行

```bash
npm run dev
```

瀏覽器開啟 http://localhost:3000

手動觸發抓取（本機不需 CRON_SECRET）：
```
GET http://localhost:3000/api/fetch-news
```

## 部署到 Vercel

1. 將專案 push 到 GitHub
2. 在 Vercel 匯入該 repo
3. 在 **Settings → Environment Variables** 加入：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET`（與本機設定的相同字串）
4. 部署完成後，Vercel 會依 `vercel.json` 設定在以下時間自動抓取：
   - 台灣時間 **09:30**（UTC 01:30）
   - 台灣時間 **13:00**（UTC 05:00）

> Vercel Cron Jobs 需要 **Pro 方案** 才能自訂排程；Hobby 方案每天只能執行一次（UTC 00:00）。
> 免費替代方案：使用 [cron-job.org](https://cron-job.org) 定時 GET `/api/fetch-news`（需帶 `Authorization: Bearer <CRON_SECRET>` header）。

## 技術架構

| 層 | 技術 |
|---|---|
| 前端 | Next.js 14 App Router + Tailwind CSS |
| 資料庫 | Supabase (PostgreSQL) |
| 排程 | Vercel Cron Jobs |
| 部署 | Vercel |

## 分數計算

```
score = 按讚數 + 留言數 × 2 + 時效獎勵
```

時效獎勵：6 小時內 +10、24 小時內 +5、72 小時內 +2

RSS 來源（科技新報/iThome/數位時代/AI郵報）無互動資料，主要靠時效分數排序。

-- =========================================
-- 台灣 AI 新聞聚合 - Supabase Schema
-- 在 Supabase Dashboard → SQL Editor 執行
-- =========================================

-- 文章表
CREATE TABLE IF NOT EXISTS articles (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title        TEXT        NOT NULL,
  source       TEXT        NOT NULL,          -- '科技新報' | 'iThome' | '數位時代' | 'AI郵報'
  url          TEXT        UNIQUE NOT NULL,   -- 用作 upsert 的唯一鍵
  published_at TIMESTAMPTZ,
  likes_count  INTEGER     NOT NULL DEFAULT 0,
  comments_count INTEGER   NOT NULL DEFAULT 0,
  score        FLOAT       NOT NULL DEFAULT 0, -- 預先計算的熱度分數
  excerpt      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 抓取記錄表
CREATE TABLE IF NOT EXISTS fetch_logs (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  fetched_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  articles_count INTEGER     NOT NULL DEFAULT 0,
  status         TEXT        NOT NULL,   -- 'success' | 'error' | 'no_articles'
  details        JSONB       DEFAULT '{}'
);

-- 效能索引
CREATE INDEX IF NOT EXISTS idx_articles_score       ON articles(score DESC);
CREATE INDEX IF NOT EXISTS idx_articles_published   ON articles(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_source      ON articles(source);
CREATE INDEX IF NOT EXISTS idx_fetch_logs_time      ON fetch_logs(fetched_at DESC);

-- 自動更新 updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_articles_updated_at ON articles;
CREATE TRIGGER trg_articles_updated_at
  BEFORE UPDATE ON articles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ========= Row Level Security =========
ALTER TABLE articles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE fetch_logs ENABLE ROW LEVEL SECURITY;

-- 公開讀取
CREATE POLICY "public_read_articles"
  ON articles FOR SELECT USING (true);

CREATE POLICY "public_read_fetch_logs"
  ON fetch_logs FOR SELECT USING (true);

-- 僅 service_role（後端 API）可寫入
CREATE POLICY "service_write_articles"
  ON articles FOR ALL
  USING     (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "service_write_fetch_logs"
  ON fetch_logs FOR ALL
  USING     (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

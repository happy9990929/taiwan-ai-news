import type { SupabaseClient } from '@supabase/supabase-js';
import { EXCLUDED_HOSTS } from './fetchers/rss';

const RETENTION_DAYS = 30;

/**
 * 抓取後的資料庫清理：
 * 1. 刪掉超過保留期限的舊文章
 * 2. 刪掉來自排除網域的文章（例：finance.technews.tw）
 *    — 篩選條件只擋新抓取的內容，既有資料要靠這裡清掉
 */
export async function cleanupArticles(admin: SupabaseClient) {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 3600_000).toISOString();
  await admin.from('articles').delete().lt('created_at', cutoff);

  for (const host of EXCLUDED_HOSTS) {
    const { error } = await admin.from('articles').delete().like('url', `%//${host}/%`);
    if (error) console.error(`[cleanup] 刪除 ${host} 文章失敗:`, error.message);
  }
}

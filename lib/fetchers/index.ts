import { fetchRSSArticles } from './rss';
import { fetchBnextArticles } from './bnext';
import type { ArticleInsert } from '@/types/article';

// Dcard 所有端點均被 Cloudflare 封鎖，已移除

export interface FetchResult {
  articles: ArticleInsert[];
  stats: { rss: number; bnext: number };
}

export async function fetchAllArticles(): Promise<FetchResult> {
  const [rssResult, bnextResult] = await Promise.allSettled([
    fetchRSSArticles(),
    fetchBnextArticles(),
  ]);

  const rss   = rssResult.status   === 'fulfilled' ? rssResult.value   : [];
  const bnext = bnextResult.status === 'fulfilled' ? bnextResult.value : [];

  return {
    articles: [...rss, ...bnext],
    stats: { rss: rss.length, bnext: bnext.length },
  };
}

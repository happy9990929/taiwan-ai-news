import { isAIRelated } from '@/lib/ai-filter';
import { calcScore } from '@/lib/score';
import type { ArticleInsert } from '@/types/article';

// Dcard 內部 _api（比 service/api/v2 較少被 Cloudflare 攔截）
const DCARD_API = 'https://www.dcard.tw/_api/forums/technology/posts';

interface DcardPost {
  id: number;
  title: string;
  excerpt: string;
  createdAt: string;
  likeCount: number;
  commentCount: number;
}

export async function fetchDcardArticles(): Promise<ArticleInsert[]> {
  try {
    const res = await fetch(`${DCARD_API}?popular=true&limit=50`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'zh-TW,zh;q=0.9',
        Referer: 'https://www.dcard.tw/f/technology',
        Origin: 'https://www.dcard.tw',
      },
      next: { revalidate: 0 },
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const posts: DcardPost[] = await res.json();

    return posts
      .filter(p => isAIRelated(p.title) || isAIRelated(p.excerpt ?? ''))
      .map(p => {
        const publishedAt = p.createdAt ? new Date(p.createdAt).toISOString() : null;
        return {
          title: p.title.trim(),
          source: 'Dcard' as const,
          url: `https://www.dcard.tw/f/technology/p/${p.id}`,
          published_at: publishedAt,
          likes_count: p.likeCount ?? 0,
          comments_count: p.commentCount ?? 0,
          score: calcScore(p.likeCount ?? 0, p.commentCount ?? 0, publishedAt),
          excerpt: (p.excerpt ?? '').slice(0, 300).trim() || null,
        };
      });
  } catch (err) {
    console.error('[Dcard] 抓取失敗:', err);
    return [];
  }
}

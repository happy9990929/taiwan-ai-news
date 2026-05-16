import * as cheerio from 'cheerio';
import type { AnyNode } from 'domhandler';
import { isAIRelated } from '@/lib/ai-filter';
import { calcScore } from '@/lib/score';
import type { ArticleInsert } from '@/types/article';

const BNEXT_URL = 'https://www.bnext.com.tw/categories/ai';
const BNEXT_ORIGIN = 'https://www.bnext.com.tw';

// 將「2 天前」「3 小時前」等相對時間轉為 ISO 字串
function parseRelativeDate(text: string): string | null {
  const now = Date.now();
  const m = text.match(/(\d+)\s*(天|小時|分鐘|秒)\s*前?/);
  if (!m) return null;
  const n = parseInt(m[1]);
  const unit = m[2];
  const ms =
    unit === '天' ? n * 86400000 :
    unit === '小時' ? n * 3600000 :
    unit === '分鐘' ? n * 60000 : n * 1000;
  return new Date(now - ms).toISOString();
}

function normalizeUrl(href: string): string {
  return href.startsWith('http') ? href : `${BNEXT_ORIGIN}${href}`;
}

export async function fetchBnextArticles(): Promise<ArticleInsert[]> {
  try {
    const res = await fetch(BNEXT_URL, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'zh-TW,zh;q=0.9',
        Referer: 'https://www.bnext.com.tw/',
      },
      next: { revalidate: 0 },
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const html = await res.text();
    const $ = cheerio.load(html);
    const seen = new Set<string>();
    const articles: ArticleInsert[] = [];

    const pushArticle = (container: cheerio.Cheerio<AnyNode>, link: cheerio.Cheerio<AnyNode>) => {
      const href = link.attr('href') ?? '';
      if (!href) return;

      const url = normalizeUrl(href);
      if (seen.has(url)) return;
      seen.add(url);

      const title = (
        link.find('h1, h2, h3').first().text() ||
        container.find('h1, h2, h3').first().text()
      ).trim();
      if (!title) return;
      if (!isAIRelated(title)) return;

      // 日期文字常在文章卡片底部，例如「2 小時前」。
      const dateText =
        container.find('time').attr('datetime') ||
        container.find('time').text().trim() ||
        container.text().match(/\d+\s*(?:天|小時|分鐘|秒)\s*前/)?.[0] ||
        '';

      const publishedAt = parseRelativeDate(dateText);

      articles.push({
        title,
        source: '數位時代' as const,
        url,
        published_at: publishedAt,
        likes_count: 0,
        comments_count: 0,
        score: calcScore(0, 0, publishedAt),
        excerpt: null,
      });
    };

    // 先以數位時代目前文章列表卡片為主，避免掃到 header/footer 的文章連結。
    $('[data-dl_block="article_list"][data-dl_item="article"]').each((_, el) => {
      const container = $(el);
      const link = container.find('a[href*="/article/"]').first();
      pushArticle(container, link);
    });

    // 備援：若網站移除 data-dl 屬性，改從文章連結向上找最近的卡片範圍。
    if (articles.length === 0) {
      $('a[href*="/article/"]').each((_, el) => {
        const link = $(el);
        const container = link.closest('article, li, div');
        pushArticle(container.length ? container : link.parent(), link);
      });
    }

    return articles;
  } catch (err) {
    console.error('[數位時代] 抓取失敗:', err);
    return [];
  }
}

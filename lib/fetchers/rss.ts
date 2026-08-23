import Parser from 'rss-parser';
import { isAIRelated } from '@/lib/ai-filter';
import { calcScore } from '@/lib/score';
import type { ArticleInsert, SourceName } from '@/types/article';

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'application/rss+xml, application/xml, text/xml, */*',
  'Accept-Language': 'zh-TW,zh;q=0.9,en;q=0.8',
};

const parser = new Parser({ timeout: 15000, headers: BROWSER_HEADERS });

// HTML5 boolean attributes（無值）在 XML 中不合法，出現在 RSS content 內文時會讓 xml2js 炸掉
const BOOL_ATTR_RE = /\s(async|defer|controls|autoplay|loop|muted|checked|selected|disabled|readonly|multiple|required|autofocus|novalidate|open|reversed|allowfullscreen|loading|fetchpriority|crossorigin|ismap|noresize|noshade|nowrap|default)(?=[\s/>])/gi;

async function parseFeed(url: string) {
  try {
    return await parser.parseURL(url);
  } catch {
    // 備援：手動 fetch → 修正 boolean attributes → parseString
    const res = await fetch(url, { headers: BROWSER_HEADERS, next: { revalidate: 0 } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = (await res.text()).replace(BOOL_ATTR_RE, ' $1=""');
    return await parser.parseString(xml);
  }
}

// 依網域排除（含子網域），例：'finance.technews.tw' 會擋掉 https://finance.technews.tw/...
function isExcludedHost(link: string, hosts: string[]) {
  let host: string;
  try {
    host = new URL(link).hostname.toLowerCase();
  } catch {
    return false;
  }
  return hosts.some((h) => host === h || host.endsWith(`.${h}`));
}

// 科技新報 feed 會混入財經頻道（finance.technews.tw）的文章，排除掉
const TECHNEWS_EXCLUDED_HOSTS = ['finance.technews.tw'];

// 所有被排除的網域（含子網域），資料庫清理時一併用到
export const EXCLUDED_HOSTS = [...TECHNEWS_EXCLUDED_HOSTS];

const RSS_SOURCES: {
  url: string;
  name: SourceName;
  skipAIFilter?: boolean;
  excludeHosts?: string[];
}[] = [
  { url: 'https://technews.tw/feed/', name: '科技新報', excludeHosts: TECHNEWS_EXCLUDED_HOSTS },
  { url: 'https://www.ithome.com.tw/rss', name: 'iThome' },
  // /feed/ 會 301 轉到 /rss/，直接用最終網址少一次往返
  { url: 'https://www.aiposthub.com/rss/', name: 'AI郵報', skipAIFilter: true },
  // 數位時代 RSS 已停用（404），改用網頁抓取見 bnext.ts
];

export async function fetchRSSArticles(): Promise<ArticleInsert[]> {
  const results: ArticleInsert[] = [];

  for (const source of RSS_SOURCES) {
    try {
      const feed = await parseFeed(source.url);

      for (const item of feed.items ?? []) {
        const title = item.title ?? '';
        const excerpt = item.contentSnippet ?? item.summary ?? '';

        if (!source.skipAIFilter && !isAIRelated(title) && !isAIRelated(excerpt)) continue;
        if (!item.link) continue;
        if (source.excludeHosts && isExcludedHost(item.link, source.excludeHosts)) continue;

        const publishedAt = item.pubDate ? new Date(item.pubDate).toISOString() : null;

        results.push({
          title: title.trim(),
          source: source.name,
          url: item.link,
          published_at: publishedAt,
          likes_count: 0,
          comments_count: 0,
          score: calcScore(0, 0, publishedAt),
          excerpt: excerpt.slice(0, 300).trim() || null,
        });
      }
    } catch (err) {
      console.error(`[RSS] ${source.name} 抓取失敗:`, err);
    }
  }

  return results;
}

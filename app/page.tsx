'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import type { Article, SourceName } from '@/types/article';
import { ArticleCard } from '@/components/ArticleCard';
import { SkeletonCard } from '@/components/SkeletonCard';
import { FETCH_SCHEDULE_LABEL } from '@/lib/schedule';

const ALL_SOURCES: SourceName[] = ['科技新報', 'iThome', '數位時代', 'AI郵報'];
const POLL_INTERVAL_MS = 2 * 60_000;
const CAN_TRIGGER_FETCH = process.env.NODE_ENV !== 'production'
  || process.env.NEXT_PUBLIC_ENABLE_MANUAL_FETCH === 'true';

function formatTW(iso: string | null): string {
  if (!iso) return '尚未更新';
  return new Date(iso).toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function articleTime(article: Article): number {
  const time = new Date(article.published_at ?? article.created_at).getTime();
  return Number.isFinite(time) ? time : 0;
}

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [lastFetched, setLastFetched] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<SourceName | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchMsg, setFetchMsg] = useState<string | null>(null);
  const lastFetchedRef = useRef<string | null>(null);

  // 'initial' 首次載入 / 'manual' 使用者按重新整理 / 'background' 自動輪詢（不顯示載入中）
  const loadArticles = useCallback(async (mode: 'initial' | 'manual' | 'background' = 'initial') => {
    if (mode === 'initial') setLoading(true);
    if (mode === 'manual') setRefreshing(true);

    try {
      const res = await fetch('/api/articles', { cache: 'no-store' });
      if (!res.ok) throw new Error('載入失敗');
      const data = await res.json();
      const nextLastFetched: string | null = data.lastFetched ?? null;

      // 用 lastFetched 判斷資料庫是否真的被抓取過，而不是猜排程時間到了沒
      const prevLastFetched = lastFetchedRef.current;
      lastFetchedRef.current = nextLastFetched;

      setArticles(data.articles ?? []);
      setLastFetched(nextLastFetched);
      setError(null);

      if (mode === 'background' && prevLastFetched && nextLastFetched && nextLastFetched !== prevLastFetched) {
        setFetchMsg(`✓ 已同步最新資料，目前 ${(data.articles ?? []).length} 篇`);
        setTimeout(() => setFetchMsg(null), 4000);
      }
    } catch {
      // 背景輪詢失敗不打擾使用者，畫面維持既有資料
      if (mode !== 'background') setError('無法載入新聞，請稍後再試');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const triggerFetch = useCallback(async () => {
    setFetching(true);
    setFetchMsg(null);
    try {
      const res = await fetch('/api/trigger', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? '抓取失敗');
      setFetchMsg(`✓ 抓到 ${data.count} 篇新文章`);
      await loadArticles('manual');
    } catch (e) {
      setFetchMsg(`✗ ${e instanceof Error ? e.message : '抓取失敗'}`);
    } finally {
      setFetching(false);
      setTimeout(() => setFetchMsg(null), 4000);
    }
  }, [loadArticles]);

  useEffect(() => { loadArticles('initial'); }, [loadArticles]);

  // 背景同步：定時輪詢資料庫有沒有被 cron 更新過。
  // 不因 document.hidden 跳過——分頁在背景時 interval 只會被瀏覽器降頻，
  // 跳過反而會讓「回到分頁前 cron 已經跑完」的更新一直等不到。
  useEffect(() => {
    const check = () => loadArticles('background');

    // 切回分頁 / 切回視窗時立即追平，不用等下一次 interval
    const checkOnReturn = () => {
      if (document.visibilityState === 'visible') check();
    };

    const timer = setInterval(check, POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', checkOnReturn);
    window.addEventListener('focus', checkOnReturn);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', checkOnReturn);
      window.removeEventListener('focus', checkOnReturn);
    };
  }, [loadArticles]);

  const displayed = (filter === 'all' ? articles : articles.filter(a => a.source === filter))
    .slice()
    .sort((a, b) => articleTime(b) - articleTime(a));
  const highScoreCount = articles.filter(a => a.score >= 60).length;

  const sourceCounts = ALL_SOURCES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = articles.filter(a => a.source === s).length;
    return acc;
  }, {});

  return (
    <main className="min-h-screen overflow-hidden bg-[#f6f8fb] text-slate-950">
      <section className="border-b border-slate-200/80 bg-[radial-gradient(circle_at_18%_0%,rgba(255,240,177,0.7),transparent_28%),linear-gradient(115deg,#fff9e6_0%,#f8fbff_45%,#eef6ff_100%)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-end">
            <div className="max-w-3xl">
              <p className="mb-4 text-xs font-bold uppercase tracking-[0.28em] text-slate-400">AI News Digest</p>
              <h1 className="max-w-2xl text-5xl font-black leading-[0.98] tracking-tight text-slate-950 sm:text-6xl lg:text-7xl">
                台灣 AI 新聞，
                <span className="mt-2 block text-blue-600">{articles.length}</span>
                篇即時精選。
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
                彙整台灣科技媒體與社群文章，依熱度與互動排序，快速掌握今日 AI 產業、產品與技術動態。
              </p>
              <div className="mt-8 grid max-w-xl grid-cols-3 gap-5">
                <Stat label="文章總數" value={articles.length} />
                <Stat label="高熱度" value={highScoreCount} />
                <Stat label="資料來源" value={ALL_SOURCES.length} />
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/70 bg-white/70 p-5 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-slate-400">Last Sync</p>
              <p className="mt-2 text-2xl font-black tracking-tight text-slate-950">{formatTW(lastFetched)}</p>
              <p className="mt-2 min-h-6 text-sm text-slate-500">
                {refreshing ? '正在重新載入最新文章...' : FETCH_SCHEDULE_LABEL}
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row lg:flex-col">
                {CAN_TRIGGER_FETCH && (
                  <button
                    onClick={triggerFetch}
                    disabled={fetching || refreshing}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:opacity-50"
                    title="立即從各來源抓取新文章"
                  >
                    {fetching ? (
                      <svg className="h-4 w-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    )}
                    {fetching ? '抓取中...' : '立即更新'}
                  </button>
                )}
                <button
                  onClick={() => loadArticles('manual')}
                  disabled={refreshing || fetching}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
                  title="重新載入列表"
                >
                  <svg
                    className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  重新整理
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 抓取結果提示 */}
      {fetchMsg && (
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className={`rounded-xl px-4 py-3 text-sm font-medium ${
            fetchMsg.startsWith('✓')
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border border-red-200 bg-red-50 text-red-700'
          }`}>
            {fetchMsg}
          </div>
        </div>
      )}

      {/* Content */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-7 flex justify-center">
          <div className="scrollbar-hide flex max-w-full gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white/80 p-1.5 shadow-sm">
            <FilterBtn
              label="全部"
              count={articles.length}
              active={filter === 'all'}
              onClick={() => setFilter('all')}
            />
            {ALL_SOURCES.map(s => (
              <FilterBtn
                key={s}
                label={s}
                count={sourceCounts[s] ?? 0}
                active={filter === s}
                onClick={() => setFilter(s)}
              />
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 9 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : error ? (
          <div className="py-20 text-center">
            <p className="text-base text-slate-500">{error}</p>
            <button
              onClick={() => loadArticles()}
              className="mt-4 text-base font-medium text-blue-600 underline"
            >
              重試
            </button>
          </div>
        ) : displayed.length === 0 ? (
          <div className="py-20 text-center text-base text-slate-500">
            {filter === 'all' ? '目前沒有 AI 相關新聞' : `${filter} 尚無相關文章`}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {displayed.map(a => <ArticleCard key={a.id} article={a} />)}
          </div>
        )}
      </section>

      {/* Footer */}
      {!loading && displayed.length > 0 && (
        <footer className="mt-4 bg-slate-950 text-slate-300">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div>
              <h2 className="text-sm font-bold text-white">關於這個新聞聚合</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
                以自動化流程彙整台灣 AI 相關文章，保留原文連結並提供快速篩選與卡片式閱讀介面。
              </p>
            </div>
            <div className="lg:text-right">
              <h2 className="text-sm font-bold text-white">目前列表</h2>
              <p className="mt-3 text-sm leading-7 text-slate-400">
                共 {displayed.length} 篇 · {FETCH_SCHEDULE_LABEL}
              </p>
            </div>
          </div>
        </footer>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">{value}</div>
      <div className="mt-1 text-xs font-bold tracking-wide text-slate-500">{label}</div>
    </div>
  );
}

function FilterBtn({
  label, count, active, onClick,
}: {
  label: string; count: number; active: boolean; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex min-h-9 flex-shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
        active
          ? 'bg-slate-950 text-white shadow-sm'
          : 'bg-transparent text-slate-600 hover:bg-slate-100'
      }`}
    >
      {label}
      {count > 0 && (
        <span className={`rounded-full px-2 py-0.5 text-xs ${active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-400'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

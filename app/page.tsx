'use client';

import { useEffect, useState, useCallback } from 'react';
import type { Article, SourceName } from '@/types/article';
import { ArticleCard } from '@/components/ArticleCard';
import { SkeletonCard } from '@/components/SkeletonCard';

const ALL_SOURCES: SourceName[] = ['科技新報', 'iThome', '數位時代', 'AI郵報'];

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

export default function Home() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [lastFetched, setLastFetched] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<SourceName | 'all'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [fetchMsg, setFetchMsg] = useState<string | null>(null);

  const loadArticles = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await fetch('/api/articles', { cache: 'no-store' });
      if (!res.ok) throw new Error('載入失敗');
      const data = await res.json();
      setArticles(data.articles ?? []);
      setLastFetched(data.lastFetched ?? null);
      setError(null);
    } catch {
      setError('無法載入新聞，請稍後再試');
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
      await loadArticles(true);
    } catch (e) {
      setFetchMsg(`✗ ${e instanceof Error ? e.message : '抓取失敗'}`);
    } finally {
      setFetching(false);
      setTimeout(() => setFetchMsg(null), 4000);
    }
  }, [loadArticles]);

  useEffect(() => { loadArticles(); }, [loadArticles]);

  const displayed = filter === 'all' ? articles : articles.filter(a => a.source === filter);

  const sourceCounts = ALL_SOURCES.reduce<Record<string, number>>((acc, s) => {
    acc[s] = articles.filter(a => a.source === s).length;
    return acc;
  }, {});

  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 shadow-sm backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 py-4 sm:px-6 sm:py-5">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="mb-1 text-sm font-medium text-blue-600">AI News Digest</p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">台灣 AI 新聞</h1>
              <p className="mt-1 text-sm leading-6 text-slate-500">
                上次更新：{formatTW(lastFetched)}
                {refreshing && <span className="ml-2 text-blue-500">更新中…</span>}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {/* 手動抓取按鈕 */}
              <button
                onClick={triggerFetch}
                disabled={fetching || refreshing}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-slate-950 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-slate-800 disabled:opacity-50 sm:px-4"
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
                {fetching ? '抓取中…' : '立即更新'}
              </button>
              {/* 重新整理按鈕 */}
              <button
                onClick={() => loadArticles(true)}
                disabled={refreshing || fetching}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 disabled:opacity-40"
                title="重新載入列表"
              >
                <svg
                  className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
          </div>

          {/* Source filter tabs */}
          <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-0.5">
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
      </header>

      {/* 抓取結果提示 */}
      {fetchMsg && (
        <div className="mx-auto max-w-3xl px-4 pt-4 sm:px-6">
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
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-5 sm:px-6 sm:py-6">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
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
          displayed.map(a => <ArticleCard key={a.id} article={a} />)
        )}
      </div>

      {/* Footer */}
      {!loading && displayed.length > 0 && (
        <p className="pb-10 text-center text-sm text-slate-400">
          共 {displayed.length} 篇 · 每日 09:30 & 13:00 自動更新
        </p>
      )}
    </main>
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
      className={`flex min-h-9 flex-shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
        active
          ? 'bg-blue-600 text-white shadow-sm'
          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
      }`}
    >
      {label}
      {count > 0 && (
        <span className={`text-xs ${active ? 'text-blue-100' : 'text-slate-400'}`}>
          {count}
        </span>
      )}
    </button>
  );
}

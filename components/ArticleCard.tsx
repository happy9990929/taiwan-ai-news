'use client';

import { useState } from 'react';
import type { Article, SourceName } from '@/types/article';
import { SourceBadge } from './SourceBadge';
import { IGCopyModal } from './IGCopyModal';
import { formatDistanceToNow } from 'date-fns';
import { zhTW } from 'date-fns/locale';

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return '';
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: zhTW });
  } catch {
    return '';
  }
}

export function ArticleCard({ article }: { article: Article }) {
  const [showModal, setShowModal] = useState(false);
  const hasInteraction = article.likes_count > 0 || article.comments_count > 0;
  const score = Math.round(article.score);

  return (
    <>
      <article className="group flex min-h-[440px] animate-fade-in flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl">
        <div className="relative h-36 overflow-hidden bg-slate-950">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(96,165,250,0.6),transparent_32%),radial-gradient(circle_at_80%_0%,rgba(244,114,182,0.5),transparent_28%),linear-gradient(135deg,#0f172a_0%,#1e293b_48%,#334155_100%)]" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/85 to-transparent" />
          <div className="absolute left-4 top-4">
            <SourceBadge source={article.source as SourceName} />
          </div>
          <div className="absolute bottom-4 left-4 right-4">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/50">AI News</p>
            <p className="mt-1 line-clamp-2 text-lg font-black leading-tight tracking-tight text-white">
              {article.source}
            </p>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 ring-1 ring-inset ring-slate-200">
              {score}
              <span className="text-slate-400">熱度</span>
            </span>
            {article.published_at && (
              <span className="text-xs font-medium text-slate-400">{timeAgo(article.published_at)}</span>
            )}
          </div>

          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group"
          >
            <h2 className="line-clamp-2 text-xl font-black leading-snug tracking-tight text-slate-950 transition-colors group-hover:text-blue-600">
              {article.title}
            </h2>
          </a>

          {article.excerpt && (
            <p className="mt-3 line-clamp-3 text-sm leading-7 text-slate-600">
              {article.excerpt}
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">#AI</span>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">#台灣科技</span>
            {hasInteraction && article.likes_count > 0 && (
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                {article.likes_count} likes
              </span>
            )}
            {hasInteraction && article.comments_count > 0 && (
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
                {article.comments_count} comments
              </span>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-950 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-slate-800"
              title="生成 IG 圖卡文案"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              圖卡
            </button>
            <a
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-950"
            >
              原文
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M7 17L17 7M17 7H8m9 0v9" />
              </svg>
            </a>
          </div>
        </div>
      </article>

      {showModal && (
        <IGCopyModal article={article} onClose={() => setShowModal(false)} />
      )}
    </>
  );
}

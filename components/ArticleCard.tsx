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

  return (
    <>
      <article className="animate-fade-in rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md sm:p-5">
        {/* 熱度分數 */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700 ring-1 ring-inset ring-blue-100">
            <span>{Math.round(article.score)}</span>
            <span className="text-xs font-medium text-blue-500">熱度</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <SourceBadge source={article.source as SourceName} />
            {article.published_at && (
              <span>{timeAgo(article.published_at)}</span>
            )}
            {hasInteraction && (
              <span className="flex items-center gap-2 text-slate-400">
                {article.likes_count > 0 && <span>👍 {article.likes_count}</span>}
                {article.comments_count > 0 && <span>💬 {article.comments_count}</span>}
              </span>
            )}
          </div>
        </div>

        {/* 主要內容 */}
        <div className="min-w-0">
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group"
          >
            <h2 className="mb-2 line-clamp-2 text-xl font-bold leading-snug tracking-tight text-slate-950 transition-colors group-hover:text-blue-600 sm:text-2xl">
              {article.title}
            </h2>
          </a>

          {article.excerpt && (
            <p className="mb-4 line-clamp-3 text-base leading-7 text-slate-600">
              {article.excerpt}
            </p>
          )}
        </div>

        {/* 操作 */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-violet-50 px-3.5 py-2 text-sm font-semibold text-violet-700 transition-colors hover:bg-violet-100"
            title="生成 IG 圖卡文案"
          >
            ✨ 圖卡
          </button>
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            閱讀原文
          </a>
        </div>
      </article>

      {showModal && (
        <IGCopyModal article={article} onClose={() => setShowModal(false)} />
      )}
    </>
  );
}

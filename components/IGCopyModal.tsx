'use client';

import { useState, useEffect } from 'react';
import type { Article } from '@/types/article';

interface IGCard {
  type: 'title' | 'body' | 'hashtag';
  label: string;
  content?: string;
  headline?: string;
  bullets?: string[];
}

interface IGResult {
  cards: IGCard[];
  palette: string[];
  paletteNote: string;
}

interface Props {
  article: Article;
  onClose: () => void;
}

const CARD_ICON: Record<IGCard['type'], string> = {
  title: '🏷️',
  body: '📝',
  hashtag: '#️⃣',
};

function CopyBtn({ text }: { text: string }) {
  const [done, setDone] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setDone(true);
    setTimeout(() => setDone(false), 1500);
  };

  return (
    <button
      onClick={copy}
      className={`flex-shrink-0 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
        done
          ? 'bg-green-50 border-green-300 text-green-600'
          : 'bg-white border-gray-200 text-gray-500 hover:border-gray-400'
      }`}
    >
      {done ? '已複製 ✓' : '複製'}
    </button>
  );
}

function formatCardText(card: IGCard): string {
  if (card.type === 'body' && card.headline && card.bullets?.length) {
    return `${card.headline}\n${card.bullets.map(item => `- ${item}`).join('\n')}`;
  }

  return card.content ?? '';
}

function CardContent({ card }: { card: IGCard }) {
  if (card.type === 'body' && card.headline && card.bullets?.length) {
    return (
      <div className="px-4 py-4">
        <h4 className="text-xl font-bold leading-snug tracking-tight text-slate-950">
          {card.headline}
        </h4>
        <ul className="mt-3 space-y-2.5">
          {card.bullets.map((bullet, index) => (
            <li key={index} className="flex gap-2.5 text-base leading-7 text-slate-700">
              <span className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-slate-400" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <p className="whitespace-pre-wrap px-4 py-4 text-base leading-8 text-slate-800">
      {card.content}
    </p>
  );
}

export function IGCopyModal({ article, onClose }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<IGResult | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      setResult(null);

      try {
        const res = await fetch('/api/generate-igcopy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: article.title,
            excerpt: article.excerpt,
            source: article.source,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? '生成失敗');
        setResult(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : '生成失敗');
      } finally {
        setLoading(false);
      }
    })();
  }, [article]);

  // Close on ESC
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const copyAll = async () => {
    if (!result) return;
    const text = result.cards
      .map(c => `【${c.label}】\n${formatCardText(c)}`)
      .join('\n\n');
    await navigator.clipboard.writeText(text);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" onClick={onClose} />

      {/* Panel */}
      <div className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden bg-white shadow-2xl sm:max-w-2xl sm:rounded-2xl rounded-t-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-slate-950">✨ IG 圖卡文案</h3>
            <p className="mt-1 line-clamp-1 text-sm leading-6 text-slate-500">{article.title}</p>
          </div>
          <button
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {loading && (
            <div className="space-y-3 py-14 text-center">
              <div className="inline-flex items-center gap-2 text-base text-slate-500">
                <svg className="h-5 w-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Gemini 生成中，請稍候…
              </div>
            </div>
          )}

          {error && (
            <div className="py-10 text-center text-base leading-7 text-red-500">{error}</div>
          )}

          {result && (
            <>
              {/* Palette */}
              <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-slate-50 p-4">
                <span className="text-sm font-semibold text-slate-600">建議色系</span>
                <div className="flex gap-2">
                  {result.palette.map((hex) => (
                    <span
                      key={hex}
                      title={hex}
                      className="h-7 w-7 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <span className="text-sm leading-6 text-slate-500">{result.paletteNote}</span>
              </div>

              {/* Cards */}
              {result.cards.map((card, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-slate-100 bg-white"
                  style={{ borderLeftColor: result.palette[i % result.palette.length], borderLeftWidth: 3 }}
                >
                  <div className="flex items-center justify-between gap-3 bg-slate-50 px-4 py-3">
                    <span className="text-sm font-semibold text-slate-600">
                      {CARD_ICON[card.type]} {card.label}
                    </span>
                    <CopyBtn text={formatCardText(card)} />
                  </div>
                  <CardContent card={card} />
                </div>
              ))}
            </>
          )}
        </div>

        {/* Footer */}
        {result && (
          <div className="flex gap-3 border-t border-slate-100 px-5 py-4">
            <button
              onClick={copyAll}
              className="min-h-11 flex-1 rounded-xl bg-slate-950 px-4 py-2 text-base font-semibold text-white transition-colors hover:bg-slate-800"
            >
              全部複製
            </button>
            <button
              onClick={onClose}
              className="min-h-11 rounded-xl border border-slate-200 px-5 py-2 text-base font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              關閉
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

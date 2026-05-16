import type { SourceName } from '@/types/article';

const STYLES: Record<SourceName, string> = {
  '科技新報': 'bg-blue-100 text-blue-700 ring-blue-200',
  'iThome': 'bg-orange-100 text-orange-700 ring-orange-200',
  '數位時代': 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  'Dcard': 'bg-pink-100 text-pink-700 ring-pink-200',
  'AI郵報': 'bg-violet-100 text-violet-700 ring-violet-200',
};

export function SourceBadge({ source }: { source: SourceName }) {
  const cls = STYLES[source] ?? 'bg-gray-100 text-gray-600 ring-gray-200';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${cls}`}>
      {source}
    </span>
  );
}

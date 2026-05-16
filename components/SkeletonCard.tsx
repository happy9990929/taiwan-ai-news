export function SkeletonCard() {
  return (
    <div className="min-h-[440px] animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="h-36 bg-slate-200" />
      <div className="p-5">
        <div className="mb-4 flex items-center gap-2">
          <div className="h-7 w-16 rounded-full bg-slate-200" />
          <div className="h-5 w-20 rounded-full bg-slate-100" />
        </div>
        <div className="space-y-3">
          <div className="h-6 w-11/12 rounded bg-slate-200" />
          <div className="h-6 w-3/4 rounded bg-slate-200" />
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-2/3 rounded bg-slate-100" />
        </div>
        <div className="mt-5 flex gap-2">
          <div className="h-7 w-16 rounded-md bg-slate-100" />
          <div className="h-7 w-24 rounded-md bg-slate-100" />
        </div>
        <div className="mt-8 h-px bg-slate-100" />
        <div className="mt-4 flex gap-3">
          <div className="h-10 flex-1 rounded-xl bg-slate-100" />
          <div className="h-10 flex-1 rounded-xl bg-slate-100" />
        </div>
      </div>
    </div>
  );
}

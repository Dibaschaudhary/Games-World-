export function GameCardSkeleton() {
  return (
    <div className="space-y-2.5 animate-pulse">
      <div className="aspect-[4/3] rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

export function GameRowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <GameCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function GamePageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="aspect-video w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="h-8 w-64 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="h-24 w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

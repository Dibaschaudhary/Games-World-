import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertCircle, ChevronRight, Gamepad2, UploadCloud } from 'lucide-react';
import { devApi } from '../api/dev';
import type { GameStatus } from '../types';
import { StatusLabel } from '../components/common/StatusLabel';

const FILTER_TABS: Array<{ value: 'ALL' | GameStatus; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'APPROVED', label: 'Live' },
  { value: 'PENDING', label: 'In review' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'UNPUBLISHED', label: 'Unpublished' },
];

export function GamesListPage() {
  const [filter, setFilter] = useState<'ALL' | GameStatus>('ALL');
  const { data, isLoading, error } = useQuery({
    queryKey: ['dev-games'],
    queryFn: devApi.getGames,
  });

  const games = data?.games ?? [];
  const filtered = useMemo(
    () => (filter === 'ALL' ? games : games.filter((g) => g.status === filter)),
    [games, filter],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            My Games
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Manage builds, review status, metadata, and versions.
          </p>
        </div>

        <Link
          to="/upload"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
        >
          <UploadCloud className="h-4 w-4" />
          Upload New Game
        </Link>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-zinc-200 dark:border-zinc-800">
        {FILTER_TABS.map((tab) => {
          const count =
            tab.value === 'ALL'
              ? games.length
              : games.filter((g) => g.status === tab.value).length;
          const active = filter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setFilter(tab.value)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-semibold transition-colors ${
                active
                  ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <span>{tab.label}</span>
              <span className="tabular-nums text-[11px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
        >
          {error instanceof Error ? error.message : 'Could not load your games.'}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-14 text-center">
          <Gamepad2 className="h-9 w-9 mx-auto text-zinc-400" />
          <h2 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {filter === 'ALL' ? 'No games uploaded yet' : `No ${filter.toLowerCase()} games`}
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {filter === 'ALL'
              ? 'Upload an HTML5 ZIP build and a 512 × 512 thumbnail to launch your first game.'
              : 'Try another filter tab to view your other games.'}
          </p>
          {filter === 'ALL' && (
            <Link
              to="/upload"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <UploadCloud className="h-4 w-4" />
              Upload Game
            </Link>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((game) => (
            <Link
              key={game.id}
              to={`/games/${game.id}`}
              className="group block rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 hover:border-indigo-400 dark:hover:border-indigo-700 transition-colors"
            >
              <div className="flex items-center gap-4">
                <img
                  src={game.thumbnailUrl}
                  alt={game.title}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-50 truncate">
                      {game.title}
                    </h2>
                    <StatusLabel status={game.status} />
                  </div>

                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 truncate">
                    {game.category?.name ?? 'Uncategorized'} · v{game.version} ·{' '}
                    <span className="tabular-nums">{game.playsCount.toLocaleString()}</span> plays ·{' '}
                    <span className="tabular-nums">{game.avgRating.toFixed(1)}</span> rating
                  </p>

                  {game.status === 'REJECTED' && game.rejectionReason && (
                    <div className="mt-2 inline-flex max-w-full items-center gap-1.5 text-xs text-rose-700 dark:text-rose-300">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Rejected: {game.rejectionReason}</span>
                    </div>
                  )}
                </div>

                <ChevronRight className="h-5 w-5 shrink-0 text-zinc-400 group-hover:text-indigo-500 transition-colors" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

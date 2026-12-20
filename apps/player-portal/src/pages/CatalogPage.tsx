import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { gamesApi } from '../api/games';
import { useSeo } from '../hooks/useSeo';
import { SearchBar } from '../components/common/SearchBar';
import { GameCard } from '../components/game/GameCard';
import { GameRowSkeleton } from '../components/common/Skeletons';

interface CatalogPageProps {
  mode: 'search' | 'category' | 'tag';
}

export function CatalogPage({ mode }: CatalogPageProps) {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'popular';
  const mobile = searchParams.get('mobile') === 'true';
  const multiplayer = searchParams.get('multiplayer') === 'true';
  const page = Number(searchParams.get('page')) || 1;

  const heading =
    mode === 'category'
      ? `${(slug || '').replace(/-/g, ' ')} games`
      : mode === 'tag'
        ? `#${(slug || '').replace(/-/g, ' ')}`
        : q
          ? `Results for “${q}”`
          : 'Browse all games';

  useSeo({
    title: `${heading} — Games World`,
    description: `Browse ${heading} on Games World. Filter by mobile support, multiplayer, rating, and newest releases.`,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['catalog', mode, slug, q, sort, mobile, multiplayer, page],
    queryFn: () =>
      gamesApi.listGames({
        q: q || undefined,
        category: mode === 'category' ? slug : searchParams.get('category') || undefined,
        tag: mode === 'tag' ? slug : searchParams.get('tag') || undefined,
        mobile: mobile ? 'true' : undefined,
        multiplayer: multiplayer ? 'true' : undefined,
        sort,
        page,
        limit: 24,
      }),
  });

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight capitalize text-slate-900 dark:text-white">
          {heading}
        </h1>
        <SearchBar initialQuery={q} />
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParam('mobile', mobile ? null : 'true')}
          className={`min-h-[38px] px-3.5 text-xs font-medium rounded-lg border transition-colors ${
            mobile
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Mobile Friendly
        </button>
        <button
          type="button"
          onClick={() => updateParam('multiplayer', multiplayer ? null : 'true')}
          className={`min-h-[38px] px-3.5 text-xs font-medium rounded-lg border transition-colors ${
            multiplayer
              ? 'bg-indigo-600 border-indigo-600 text-white'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Multiplayer
        </button>

        <select
          aria-label="Sort games"
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
          className="ml-auto min-h-[38px] px-3 text-xs font-medium rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200"
        >
          <option value="popular">Most Played</option>
          <option value="trending">Trending</option>
          <option value="newest">Newest</option>
          <option value="rating">Top Rated</option>
        </select>
      </div>

      {isLoading ? (
        <GameRowSkeleton count={12} />
      ) : isError ? (
        <p className="text-sm text-rose-600 dark:text-rose-400">Failed to load games.</p>
      ) : !data || data.items.length === 0 ? (
        <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
          No games matched those filters. Try clearing a filter or searching another term.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {data.items.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>

          {data.pagination.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={!data.pagination.hasPrev}
                onClick={() => updateParam('page', String(page - 1))}
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!data.pagination.hasNext}
                onClick={() => updateParam('page', String(page + 1))}
                className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium disabled:opacity-40"
              >
                Next
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

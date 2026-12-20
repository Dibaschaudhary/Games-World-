import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Play } from 'lucide-react';
import { gamesApi } from '../api/games';
import { useSeo } from '../hooks/useSeo';
import { SearchBar } from '../components/common/SearchBar';
import { GameRowSkeleton } from '../components/common/Skeletons';
import { GameRow } from '../components/game/GameRow';
import { AdSlot } from '../components/ads/AdSlot';

export function HomePage() {
  useSeo({
    title: 'Games World — Play Free HTML5 Browser Games',
    description:
      'Play free instant HTML5 browser games on desktop and mobile. Featured, trending, new, and top-rated games updated daily on Games World.',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Games World',
      url: import.meta.env.VITE_SITE_URL || 'http://localhost:3001',
    },
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['games-home'],
    queryFn: gamesApi.getHome,
  });

  const heroGame = data?.featured?.[0];

  return (
    <div className="space-y-12">
      {/* Search + Hero Featured Anchor */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Play instantly in your browser
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Free HTML5 games for phone and desktop. Zero downloads.
            </p>
          </div>
          <SearchBar />
        </div>

        {heroGame ? (
          <Link
            to={`/game/${heroGame.slug}`}
            className="group relative block rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 aspect-[16/8] sm:aspect-[21/7]"
          >
            <img
              src={heroGame.coverImageUrl || heroGame.thumbnailUrl}
              alt={heroGame.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex flex-col justify-end p-5 sm:p-8">
              <p className="text-xs text-indigo-300 font-medium">
                Featured · {heroGame.category.name}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                {heroGame.title}
              </h2>
              {heroGame.shortDescription ? (
                <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-xl line-clamp-2">
                  {heroGame.shortDescription}
                </p>
              ) : null}
              <span className="mt-4 inline-flex items-center gap-2 self-start px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-semibold">
                <Play className="w-4 h-4 fill-white" />
                <span>Play Now</span>
              </span>
            </div>
          </Link>
        ) : null}
      </section>

      <AdSlot placement="HOMEPAGE_BANNER" />

      {isLoading ? (
        <div className="space-y-10">
          <GameRowSkeleton />
          <GameRowSkeleton />
        </div>
      ) : isError ? (
        <div className="p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Could not load games right now. Make sure the Games World API is running.
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-[40px] px-4 rounded-lg bg-indigo-600 text-white text-xs font-medium"
          >
            Try Again
          </button>
        </div>
      ) : data ? (
        <div className="space-y-12">
          <GameRow title="Trending Now" games={data.trending} viewAllTo="/search?sort=trending" />
          <GameRow title="New Releases" games={data.newest} viewAllTo="/search?sort=newest" />
          <GameRow title="Most Played" games={data.mostPlayed} viewAllTo="/search?sort=popular" />
          {data.categories
            .filter((cat) => cat.games.length > 0)
            .slice(0, 4)
            .map((cat) => (
              <GameRow
                key={cat.id}
                title={cat.name}
                games={cat.games}
                viewAllTo={`/category/${cat.slug}`}
              />
            ))}
        </div>
      ) : null}
    </div>
  );
}

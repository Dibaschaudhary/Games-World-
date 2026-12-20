import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Gamepad2, Star } from 'lucide-react';
import type { GameCardData } from '../../types';

function formatPlays(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function GameCard({ game }: { game: GameCardData }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link
      to={`/game/${game.slug}`}
      className="group block space-y-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-xl"
    >
      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800 relative">
        {!imgFailed ? (
          <img
            src={game.thumbnailUrl}
            alt={game.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-900 p-3 text-center">
            <Gamepad2 className="w-7 h-7 text-slate-500 dark:text-slate-400 mb-1" />
            <span className="text-xs font-medium text-slate-700 dark:text-slate-200 line-clamp-2">
              {game.title}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-0.5 px-0.5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
          {game.title}
        </h3>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span className="truncate">{game.category.name}</span>
          <span aria-hidden="true">·</span>
          <span>{formatPlays(game.playsCount)}</span>
          {game.avgRating > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                {game.avgRating.toFixed(1)}
              </span>
            </>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

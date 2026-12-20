import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import type { GameCardData } from '../../types';
import { GameCard } from './GameCard';

interface GameRowProps {
  title: string;
  games: GameCardData[];
  viewAllTo?: string;
}

export function GameRow({ title, games, viewAllTo }: GameRowProps) {
  if (games.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h2>
        {viewAllTo ? (
          <Link
            to={viewAllTo}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
          >
            <span>See all</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        ) : null}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {games.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>
    </section>
  );
}

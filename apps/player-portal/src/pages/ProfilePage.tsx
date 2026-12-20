import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LogOut } from 'lucide-react';
import { gamesApi } from '../api/games';
import { useAuth } from '../hooks/useAuth';
import { useSeo } from '../hooks/useSeo';
import { GameRow } from '../components/game/GameRow';
import { GameRowSkeleton } from '../components/common/Skeletons';

export function ProfilePage() {
  const { user, loading, logout } = useAuth();
  useSeo({ title: 'Your Library — Games World', description: 'Your favorite games and play history on Games World.' });

  const favoritesQuery = useQuery({
    queryKey: ['player-favorites'],
    queryFn: gamesApi.getFavorites,
    enabled: Boolean(user),
  });

  const historyQuery = useQuery({
    queryKey: ['player-history'],
    queryFn: gamesApi.getHistory,
    enabled: Boolean(user),
  });

  if (loading) return <GameRowSkeleton count={6} />;

  if (!user) {
    return (
      <div className="max-w-lg mx-auto p-8 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Save your games</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Sign in to sync your favorites, cloud game saves, and play history across devices.
        </p>
        <Link
          to="/auth"
          className="inline-flex min-h-[42px] items-center justify-center px-6 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
        >
          Sign In or Create Account
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {user.displayName || user.username}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            @{user.username} · {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="min-h-[40px] px-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {historyQuery.isLoading ? (
        <GameRowSkeleton count={6} />
      ) : historyQuery.data && historyQuery.data.items.length > 0 ? (
        <GameRow title="Continue Playing" games={historyQuery.data.items} />
      ) : (
        <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
          Your recently played games will appear here after you launch your first game.
        </div>
      )}

      {favoritesQuery.isLoading ? (
        <GameRowSkeleton count={6} />
      ) : favoritesQuery.data && favoritesQuery.data.items.length > 0 ? (
        <GameRow title="Favorites" games={favoritesQuery.data.items} />
      ) : (
        <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
          Tap the heart button on any game page to save it here.
        </div>
      )}
    </div>
  );
}

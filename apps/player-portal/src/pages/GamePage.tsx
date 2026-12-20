import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Flag, Heart, Share2, Star, ThumbsDown, ThumbsUp } from 'lucide-react';
import { gamesApi } from '../api/games';
import { useAuth } from '../hooks/useAuth';
import { useSeo } from '../hooks/useSeo';
import { AdSlot } from '../components/ads/AdSlot';
import { GamePageSkeleton } from '../components/common/Skeletons';
import { SandboxedPlayer } from '../components/game/SandboxedPlayer';
import { CommentsSection } from '../components/game/CommentsSection';
import { GameRow } from '../components/game/GameRow';
import { ReportModal } from '../components/game/ReportModal';

export function GamePage() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showReport, setShowReport] = useState(false);
  const [shareNote, setShareNote] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['game', slug],
    queryFn: () => gamesApi.getBySlug(slug),
    enabled: Boolean(slug),
  });

  const game = data?.game;

  useSeo({
    title: game ? `${game.title} — Play on Games World` : 'Games World',
    description: game?.shortDescription || game?.description.slice(0, 155) || 'Play on Games World.',
    ogImage: game?.coverImageUrl || game?.thumbnailUrl,
    jsonLd: game
      ? {
          '@context': 'https://schema.org',
          '@type': 'VideoGame',
          name: game.title,
          description: game.description,
          image: game.thumbnailUrl,
          genre: game.category.name,
          playMode: game.multiplayer ? 'MultiPlayer' : 'SinglePlayer',
          applicationCategory: 'Game',
          operatingSystem: 'Web Browser',
          aggregateRating:
            game.avgRating > 0
              ? {
                  '@type': 'AggregateRating',
                  ratingValue: game.avgRating,
                  ratingCount: (game.likesCount ?? 0) + (game.dislikesCount ?? 0) || 1,
                }
              : undefined,
        }
      : undefined,
  });

  const favMutation = useMutation({
    mutationFn: () => (game!.isFavorited ? gamesApi.removeFavorite(game!.id) : gamesApi.addFavorite(game!.id)),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['game', slug] }),
  });

  const rateMutation = useMutation({
    mutationFn: (vote: 'LIKE' | 'DISLIKE') => gamesApi.rateGame(game!.id, vote),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['game', slug] }),
  });

  const handleShare = async () => {
    const shareUrl = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: game?.title, url: shareUrl });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        setShareNote('Link copied');
        window.setTimeout(() => setShareNote(''), 1800);
      }
    } catch {
      // User canceled share dialog
    }
  };

  if (isLoading) return <GamePageSkeleton />;
  if (isError || !game) {
    return (
      <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <p className="text-base font-semibold text-slate-900 dark:text-white">Game not found</p>
        <Link to="/" className="text-sm text-indigo-600 dark:text-indigo-400 hover:underline">
          Back to Games World home
        </Link>
      </div>
    );
  }

  const requireSignIn = (action: () => void) => {
    if (!user) navigate('/auth');
    else action();
  };

  return (
    <div className="space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-9 space-y-6">
          <SandboxedPlayer game={game} />

          {/* Title + Action bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Link to={`/category/${game.category.slug}`} className="hover:text-indigo-600 dark:hover:text-indigo-400">
                    {game.category.name}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{game.playsCount.toLocaleString()} plays</span>
                  {game.avgRating > 0 ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {game.avgRating.toFixed(1)}
                      </span>
                    </>
                  ) : null}
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {game.title}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  By {game.developer.developerProfile?.studioName || game.developer.username}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => requireSignIn(() => rateMutation.mutate('LIKE'))}
                  className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                    game.userVote === 'LIKE'
                      ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-400 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>{game.likesCount ?? 0}</span>
                </button>
                <button
                  type="button"
                  onClick={() => requireSignIn(() => rateMutation.mutate('DISLIKE'))}
                  className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium tabular-nums transition-colors ${
                    game.userVote === 'DISLIKE'
                      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-400 text-rose-700 dark:text-rose-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  <span>{game.dislikesCount ?? 0}</span>
                </button>
                <button
                  type="button"
                  onClick={() => requireSignIn(() => favMutation.mutate())}
                  className={`min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    game.isFavorited
                      ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-400 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${game.isFavorited ? 'fill-current' : ''}`} />
                  <span>{game.isFavorited ? 'Saved' : 'Favorite'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{shareNote || 'Share'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport(true)}
                  className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>Report</span>
                </button>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              <p className="whitespace-pre-line">{game.description}</p>
              {game.controlsText ? (
                <div>
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-white mb-1">
                    Controls
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{game.controlsText}</p>
                </div>
              ) : null}
              {game.tags && game.tags.length > 0 ? (
                <div className="flex flex-wrap gap-3 text-xs pt-1">
                  {game.tags.map((item) => (
                    <Link
                      key={item.tag.slug}
                      to={`/tag/${item.tag.slug}`}
                      className="text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      #{item.tag.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <AdSlot placement="GAME_BOTTOM_BANNER" />
          <CommentsSection gameId={game.id} />
        </div>

        <aside className="lg:col-span-3 space-y-6">
          <AdSlot placement="GAME_SIDEBAR" />
          {game.screenshots.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Screenshots</h2>
              {game.screenshots.map((shot) => (
                <img
                  key={shot.id}
                  src={shot.imageUrl}
                  alt={shot.caption || `${game.title} screenshot`}
                  referrerPolicy="no-referrer"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 object-cover"
                />
              ))}
            </div>
          ) : null}
        </aside>
      </div>

      {data.related.length > 0 ? <GameRow title="Related Games" games={data.related} /> : null}

      {showReport ? (
        <ReportModal
          targetType="GAME"
          targetId={game.id}
          targetLabel={game.title}
          onClose={() => setShowReport(false)}
        />
      ) : null}
    </div>
  );
}

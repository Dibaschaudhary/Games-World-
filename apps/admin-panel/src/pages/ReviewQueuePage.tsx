import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, CheckCircle2, Eye, Play, XCircle } from 'lucide-react';
import { adminApi } from '../api/admin';
import type { GameStatus, ReviewGameItem } from '../types';
import { GameStatusLabel } from '../components/common/StatusLabels';
import { PreviewModal } from '../components/review/PreviewModal';

const TABS: Array<{ value: GameStatus; label: string }> = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Live' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'UNPUBLISHED', label: 'Unpublished' },
];

export function ReviewQueuePage() {
  const queryClient = useQueryClient();
  const [statusTab, setStatusTab] = useState<GameStatus>('PENDING');
  const [previewGame, setPreviewGame] = useState<ReviewGameItem | null>(null);
  const [rejectingGame, setRejectingGame] = useState<{
    game: ReviewGameItem;
    decision: 'REJECT' | 'UNPUBLISH';
  } | null>(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [actionError, setActionError] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-review-queue', statusTab],
    queryFn: () => adminApi.getReviewQueue(statusTab),
  });

  const reviewMutation = useMutation({
    mutationFn: ({
      gameId,
      decision,
      note,
    }: {
      gameId: string;
      decision: 'APPROVE' | 'REJECT' | 'UNPUBLISH';
      note?: string;
    }) => adminApi.reviewGame(gameId, decision, note),
    onSuccess: (_res, vars) => {
      setFeedback(`Game updated (${vars.decision.toLowerCase()}d). Developer notified by email and in-app.`);
      setActionError('');
      setRejectingGame(null);
      setReason('');
      void queryClient.invalidateQueries({ queryKey: ['admin-review-queue'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
    onError: (err) => {
      setFeedback('');
      setActionError(err instanceof Error ? err.message : 'Review action failed.');
    },
  });

  const games = data?.games ?? [];

  const confirmReasonAction = () => {
    if (!rejectingGame) return;
    if (rejectingGame.decision === 'REJECT' && reason.trim().length < 3) {
      return setActionError('Provide a clear rejection reason for the developer.');
    }
    reviewMutation.mutate({
      gameId: rejectingGame.game.id,
      decision: rejectingGame.decision,
      note: reason.trim() || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Game Review Queue
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Preview builds in a restricted sandbox, then approve, reject with feedback, or unpublish.
        </p>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setStatusTab(tab.value);
              setFeedback('');
              setActionError('');
            }}
            className={`whitespace-nowrap border-b-2 px-3.5 py-2 text-xs font-semibold transition-colors ${
              statusTab === tab.value
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {feedback}
        </div>
      )}
      {(actionError || error) && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300"
        >
          {actionError || (error instanceof Error ? error.message : 'Could not load queue.')}
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-32 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse"
            />
          ))}
        </div>
      ) : games.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-14 text-center text-sm text-zinc-500">
          No games with status <strong className="font-semibold">{statusTab}</strong>.
        </div>
      ) : (
        <div className="space-y-4">
          {games.map((game) => (
            <article
              key={game.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-col md:flex-row md:items-start gap-4">
                <img
                  src={game.thumbnailUrl}
                  alt={game.title}
                  className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl object-cover shrink-0 bg-zinc-200 dark:bg-zinc-800"
                />

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
                      {game.title}{' '}
                      <span className="font-mono text-xs font-normal text-zinc-500">
                        v{game.version}
                      </span>
                    </h2>
                    <GameStatusLabel status={game.status} />
                  </div>

                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Studio:{' '}
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {game.developer.developerProfile?.studioName || game.developer.username}
                    </span>{' '}
                    ({game.developer.email}) · {game.category?.name ?? 'Uncategorized'} ·{' '}
                    {game.width}×{game.height} ·{' '}
                    {game.mobileSupported ? 'Mobile ready' : 'Desktop only'}
                    {game.usesSdk ? ' · GamesWorld SDK' : ''}
                  </p>

                  <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300 line-clamp-2">
                    {game.description}
                  </p>

                  {game.rejectionReason && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      Reason: {game.rejectionReason}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setPreviewGame(game)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <Play className="h-3.5 w-3.5" />
                  Preview build
                </button>

                {game.status !== 'APPROVED' && (
                  <button
                    type="button"
                    disabled={reviewMutation.isPending}
                    onClick={() =>
                      reviewMutation.mutate({ gameId: game.id, decision: 'APPROVE' })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve &amp; publish
                  </button>
                )}

                {game.status !== 'REJECTED' && (
                  <button
                    type="button"
                    disabled={reviewMutation.isPending}
                    onClick={() => {
                      setActionError('');
                      setReason('');
                      setRejectingGame({ game, decision: 'REJECT' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                )}

                {game.status === 'APPROVED' && (
                  <button
                    type="button"
                    disabled={reviewMutation.isPending}
                    onClick={() => {
                      setActionError('');
                      setReason('');
                      setRejectingGame({ game, decision: 'UNPUBLISH' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Unpublish
                  </button>
                )}

                {game.activeVersion && (
                  <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                    <Eye className="h-3.5 w-3.5" />
                    {game.activeVersion.fileCount} files ·{' '}
                    {(game.activeVersion.zipSizeBytes / (1024 * 1024)).toFixed(2)} MB
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {previewGame && (
        <PreviewModal game={previewGame} onClose={() => setPreviewGame(null)} />
      )}

      {rejectingGame && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
              {rejectingGame.decision === 'REJECT' ? 'Reject submission' : 'Unpublish game'}
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-300">
              {rejectingGame.game.title} — tell the developer what needs to change.
            </p>
            <textarea
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Touch controls overlap HUD on mobile portrait view; audio fails to mute on pause."
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectingGame(null)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reviewMutation.isPending}
                onClick={confirmReasonAction}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {reviewMutation.isPending
                  ? 'Saving...'
                  : rejectingGame.decision === 'REJECT'
                    ? 'Confirm rejection'
                    : 'Confirm unpublish'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

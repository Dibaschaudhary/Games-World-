import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/admin';
import type { CommentStatus, ReportStatus } from '../types';
import { CommentStatusLabel, ReportStatusLabel } from '../components/common/StatusLabels';

export function ModerationPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'reports' | 'comments'>('reports');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data: reportsData, isLoading: loadingReports } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: adminApi.getReports,
  });

  const { data: commentsData, isLoading: loadingComments } = useQuery({
    queryKey: ['admin-comments'],
    queryFn: adminApi.getComments,
  });

  const reportMutation = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: ReportStatus; note?: string }) =>
      adminApi.updateReport(id, status, note),
    onSuccess: () => {
      setFeedback('Report status updated.');
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Failed to update report.'),
  });

  const commentMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CommentStatus }) =>
      adminApi.moderateComment(id, status),
    onSuccess: () => {
      setFeedback('Comment status updated.');
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-comments'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Failed to update comment.'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Reports &amp; Comments Moderation
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Review flagged content and hide or remove abusive comments across the player portal.
        </p>
      </div>

      <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setTab('reports')}
          className={`border-b-2 px-4 py-2 text-xs font-semibold ${
            tab === 'reports'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          Reports ({reportsData?.reports.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('comments')}
          className={`border-b-2 px-4 py-2 text-xs font-semibold ${
            tab === 'comments'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
              : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          Comments ({commentsData?.comments.length ?? 0})
        </button>
      </div>

      {feedback && (
        <p className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {feedback}
        </p>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300"
        >
          {errorMsg}
        </p>
      )}

      {tab === 'reports' ? (
        <div className="space-y-3">
          {loadingReports ? (
            <div className="h-32 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 animate-pulse" />
          ) : (reportsData?.reports ?? []).length === 0 ? (
            <p className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 py-12 text-center text-xs text-zinc-500">
              No reports submitted yet.
            </p>
          ) : (
            (reportsData?.reports ?? []).map((r) => (
              <article
                key={r.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {r.targetType} report · {r.reason}
                  </div>
                  <ReportStatusLabel status={r.status} />
                </div>
                {r.details && <p className="text-zinc-600 dark:text-zinc-300">{r.details}</p>}
                <p className="text-zinc-500 dark:text-zinc-400">
                  Target ID: <code className="font-mono">{r.targetId}</code> · Reported by{' '}
                  {r.reporter?.username ?? 'Anonymous'} on {new Date(r.createdAt).toLocaleString()}
                </p>

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <input
                    type="text"
                    value={noteById[r.id] ?? r.resolutionNote ?? ''}
                    onChange={(e) =>
                      setNoteById((prev) => ({ ...prev, [r.id]: e.target.value }))
                    }
                    placeholder="Resolution note (optional)"
                    className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-1.5"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        reportMutation.mutate({
                          id: r.id,
                          status: 'IN_REVIEW',
                          note: noteById[r.id]?.trim() || undefined,
                        })
                      }
                      className="rounded-md border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 font-semibold"
                    >
                      In review
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reportMutation.mutate({
                          id: r.id,
                          status: 'RESOLVED',
                          note: noteById[r.id]?.trim() || undefined,
                        })
                      }
                      className="rounded-md bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
                    >
                      Resolve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reportMutation.mutate({
                          id: r.id,
                          status: 'DISMISSED',
                          note: noteById[r.id]?.trim() || undefined,
                        })
                      }
                      className="rounded-md border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 font-semibold text-zinc-600 dark:text-zinc-300"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Comment</th>
                  <th className="px-4 py-3 font-medium">Game</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Moderate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {loadingComments ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                      Loading comments...
                    </td>
                  </tr>
                ) : (commentsData?.comments ?? []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                      No comments found.
                    </td>
                  </tr>
                ) : (
                  (commentsData?.comments ?? []).map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 max-w-md">
                        <p className="text-zinc-900 dark:text-zinc-100 break-words">{c.content}</p>
                        <p className="mt-1 text-[11px] text-zinc-500">
                          {c.user.username} · {new Date(c.createdAt).toLocaleString()}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-zinc-600 dark:text-zinc-300">
                        {c.game.title}
                      </td>
                      <td className="px-4 py-3">
                        <CommentStatusLabel status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => commentMutation.mutate({ id: c.id, status: 'VISIBLE' })}
                          className="rounded-md border border-emerald-300 dark:border-emerald-800 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300"
                        >
                          Show
                        </button>
                        <button
                          type="button"
                          onClick={() => commentMutation.mutate({ id: c.id, status: 'HIDDEN' })}
                          className="rounded-md border border-amber-300 dark:border-amber-800 px-2.5 py-1 font-semibold text-amber-700 dark:text-amber-300"
                        >
                          Hide
                        </button>
                        <button
                          type="button"
                          onClick={() => commentMutation.mutate({ id: c.id, status: 'REMOVED' })}
                          className="rounded-md border border-rose-300 dark:border-rose-800 px-2.5 py-1 font-semibold text-rose-700 dark:text-rose-300"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

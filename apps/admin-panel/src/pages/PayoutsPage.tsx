import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../api/admin';
import { formatMoney } from '../types';
import { PayoutStatusLabel } from '../components/common/StatusLabels';

export function PayoutsPage() {
  const queryClient = useQueryClient();
  const [txRefs, setTxRefs] = useState<Record<string, string>>({});
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payouts'],
    queryFn: adminApi.getPayouts,
  });

  const payoutMutation = useMutation({
    mutationFn: ({
      id,
      status,
      transactionRef,
      rejectionReason,
    }: {
      id: string;
      status: 'APPROVED' | 'PAID' | 'REJECTED';
      transactionRef?: string;
      rejectionReason?: string;
    }) => adminApi.processPayout(id, status, { transactionRef, rejectionReason }),
    onSuccess: (_res, vars) => {
      setFeedback(`Payout marked as ${vars.status}. Developer notified.`);
      setErrorMsg('');
      void queryClient.invalidateQueries({ queryKey: ['admin-payouts'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Failed to process payout.'),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Developer Payouts
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Approve payout requests, record transfer references when paid, or reject with a reason.
        </p>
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

      {isLoading ? (
        <div className="h-40 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 animate-pulse" />
      ) : (data?.payouts ?? []).length === 0 ? (
        <p className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-800 py-14 text-center text-xs text-zinc-500">
          No payout requests yet.
        </p>
      ) : (
        <div className="space-y-3">
          {(data?.payouts ?? []).map((p) => (
            <article
              key={p.id}
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50 tabular-nums">
                    {formatMoney(p.amountCents)} — {p.developerProfile.studioName}
                  </p>
                  <p className="text-zinc-500 dark:text-zinc-400">
                    {p.developerProfile.user.email} · {p.destinationSummary} · Requested{' '}
                    {new Date(p.requestedAt).toLocaleDateString()}
                  </p>
                </div>
                <PayoutStatusLabel status={p.status} />
              </div>

              {p.status !== 'PAID' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={txRefs[p.id] ?? p.transactionRef ?? ''}
                      onChange={(e) =>
                        setTxRefs((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="Transfer reference ID"
                      className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-1.5"
                    />
                    <button
                      type="button"
                      disabled={payoutMutation.isPending}
                      onClick={() =>
                        payoutMutation.mutate({
                          id: p.id,
                          status: 'PAID',
                          transactionRef: txRefs[p.id]?.trim() || undefined,
                        })
                      }
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 whitespace-nowrap"
                    >
                      Mark paid
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={rejectReasons[p.id] ?? ''}
                      onChange={(e) =>
                        setRejectReasons((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="Rejection reason"
                      className="flex-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-1.5"
                    />
                    <button
                      type="button"
                      disabled={payoutMutation.isPending}
                      onClick={() =>
                        payoutMutation.mutate({
                          id: p.id,
                          status: 'REJECTED',
                          rejectionReason: rejectReasons[p.id]?.trim() || 'Could not process transfer',
                        })
                      }
                      className="rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-1.5 font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-zinc-500 dark:text-zinc-400">
                  Paid on {p.processedAt ? new Date(p.processedAt).toLocaleDateString() : '—'}
                  {p.transactionRef ? ` · Ref: ${p.transactionRef}` : ''}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

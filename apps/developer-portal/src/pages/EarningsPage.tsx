import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { devApi } from '../api/dev';
import { formatMoney } from '../types';
import { PayoutStatusLabel } from '../components/common/StatusLabel';

export function EarningsPage() {
  const queryClient = useQueryClient();
  const [amountUsd, setAmountUsd] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['dev-earnings'],
    queryFn: devApi.getEarnings,
  });

  const payoutMutation = useMutation({
    mutationFn: (amountCents: number) => devApi.requestPayout(amountCents),
    onSuccess: () => {
      setFormError('');
      setFormSuccess('Payout request submitted. You will be notified when it is processed.');
      setAmountUsd('');
      void queryClient.invalidateQueries({ queryKey: ['dev-earnings'] });
      void queryClient.invalidateQueries({ queryKey: ['dev-dashboard'] });
    },
    onError: (err) => {
      setFormSuccess('');
      setFormError(err instanceof Error ? err.message : 'Could not request payout.');
    },
  });

  const balances = data?.balances;
  const availableCents = Number(balances?.availableBalanceCents ?? '0');
  const minPayoutCents = data?.minPayoutCents ?? 5000;
  const hasPendingPayout = (data?.payouts ?? []).some((p) => p.status === 'PENDING');

  const handleRequest = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const parsed = Number(amountUsd);
    if (Number.isNaN(parsed) || parsed <= 0) {
      return setFormError('Enter a valid payout amount in USD.');
    }
    const cents = Math.round(parsed * 100);
    if (cents < minPayoutCents) {
      return setFormError(`Minimum payout amount is ${formatMoney(minPayoutCents)}.`);
    }
    if (cents > availableCents) {
      return setFormError('Amount exceeds your available balance.');
    }
    payoutMutation.mutate(cents);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Earnings &amp; Payouts
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Revenue share: <strong className="text-zinc-900 dark:text-zinc-100">{data?.revenueSharePercent ?? 70}% developer</strong> /{' '}
          {100 - (data?.revenueSharePercent ?? 70)}% platform. Minimum payout{' '}
          <span className="tabular-nums font-medium">{formatMoney(minPayoutCents)}</span>.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
        >
          {error instanceof Error ? error.message : 'Could not load earnings.'}
        </div>
      )}

      {/* Balance cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <BalanceCard label="Total Earned" value={isLoading ? '—' : formatMoney(balances?.totalEarningsCents ?? '0')} />
        <BalanceCard label="Paid Out" value={isLoading ? '—' : formatMoney(balances?.totalPaidCents ?? '0')} />
        <BalanceCard label="Pending Payouts" value={isLoading ? '—' : formatMoney(balances?.pendingPayoutsCents ?? '0')} />
        <BalanceCard
          label="Available Balance"
          value={isLoading ? '—' : formatMoney(balances?.availableBalanceCents ?? '0')}
          accent
        />
      </div>

      {/* Payout Request Form */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Wallet className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            Request a payout
          </h2>
          <Link
            to="/profile"
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Update payout method in Studio Profile
          </Link>
        </div>

        <form onSubmit={handleRequest} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <label className="flex-1 max-w-xs block">
            <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1">
              Amount (USD)
            </span>
            <input
              type="number"
              step="0.01"
              min={(minPayoutCents / 100).toFixed(2)}
              value={amountUsd}
              onChange={(e) => setAmountUsd(e.target.value)}
              disabled={hasPendingPayout}
              placeholder={(minPayoutCents / 100).toFixed(2)}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm tabular-nums disabled:opacity-50"
            />
          </label>
          <button
            type="submit"
            disabled={payoutMutation.isPending || hasPendingPayout || availableCents < minPayoutCents}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 whitespace-nowrap"
          >
            {payoutMutation.isPending ? 'Submitting...' : 'Request payout'}
          </button>
        </form>

        {hasPendingPayout && (
          <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">
            You already have one pending payout request. Wait for it to finish processing before submitting another.
          </p>
        )}
        {formError && (
          <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {formError}
          </p>
        )}
        {formSuccess && (
          <p className="mt-3 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {formSuccess}
          </p>
        )}
      </section>

      {/* Payout History */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Payout history
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="py-2 pr-3 font-medium">Requested</th>
                <th className="py-2 pr-3 font-medium">Amount</th>
                <th className="py-2 pr-3 font-medium">Destination</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 font-medium">Reference / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(data?.payouts ?? []).map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3 text-zinc-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                    {new Date(p.requestedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 pr-3 font-semibold tabular-nums whitespace-nowrap">
                    {formatMoney(p.amountCents)}
                  </td>
                  <td className="py-3 pr-3 text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                    {p.destinationSummary}
                  </td>
                  <td className="py-3 pr-3">
                    <PayoutStatusLabel status={p.status} />
                  </td>
                  <td className="py-3 text-zinc-500 dark:text-zinc-400">
                    {p.rejectionReason || p.transactionRef || '—'}
                  </td>
                </tr>
              ))}
              {(data?.payouts ?? []).length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-zinc-500">
                    No payout requests yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Revenue Ledger */}
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
          Recent revenue events
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
              <tr>
                <th className="py-2 pr-3 font-medium">Date</th>
                <th className="py-2 pr-3 font-medium">Game</th>
                <th className="py-2 pr-3 font-medium">Type</th>
                <th className="py-2 pr-3 text-right font-medium">Gross</th>
                <th className="py-2 text-right font-medium">Your Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {(data?.events ?? []).map((ev) => (
                <tr key={ev.id}>
                  <td className="py-3 pr-3 text-zinc-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                    {new Date(ev.occurredAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 pr-3 font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                    {ev.game.title}
                  </td>
                  <td className="py-3 pr-3 text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    {ev.eventType.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 pr-3 text-right text-zinc-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                    {formatMoney(ev.grossAmountCents)}
                  </td>
                  <td className="py-3 text-right font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                    {formatMoney(ev.developerShareCents)}{' '}
                    <span className="font-normal text-zinc-400">({ev.sharePercentApplied}%)</span>
                  </td>
                </tr>
              ))}
              {(data?.events ?? []).length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-zinc-500">
                    No revenue events recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function BalanceCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{label}</p>
      <p
        className={`mt-2 text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${
          accent ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-900 dark:text-zinc-50'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

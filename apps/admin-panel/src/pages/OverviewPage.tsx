import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ClipboardCheck,
  DollarSign,
  Gamepad2,
  MessageSquareWarning,
  RefreshCw,
  Users,
} from 'lucide-react';
import { adminApi } from '../api/admin';
import { formatMoney } from '../types';

export function OverviewPage() {
  const queryClient = useQueryClient();
  const [rollupMsg, setRollupMsg] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: adminApi.getAnalytics,
  });

  const rollupMutation = useMutation({
    mutationFn: () => adminApi.triggerRollup(),
    onSuccess: () => {
      setRollupMsg('Daily analytics roll-up completed.');
      void queryClient.invalidateQueries({ queryKey: ['admin-analytics'] });
    },
    onError: (err) => {
      setRollupMsg(err instanceof Error ? err.message : 'Roll-up failed.');
    },
  });

  const ov = data?.overview;
  const chartData = (data?.daily ?? []).map((d) => ({
    date: d.date.slice(5),
    plays: d.plays,
    revenueUsd: Number((Number(d.revenueCents) / 100).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Site Overview
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Live queue counts, total plays, and platform revenue across Games World.
          </p>
        </div>

        <button
          type="button"
          onClick={() => rollupMutation.mutate()}
          disabled={rollupMutation.isPending}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60 whitespace-nowrap"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${rollupMutation.isPending ? 'animate-spin' : ''}`} />
          {rollupMutation.isPending ? 'Running roll-up...' : 'Run daily roll-up'}
        </button>
      </div>

      {rollupMsg && (
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">{rollupMsg}</p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
        >
          {error instanceof Error ? error.message : 'Failed to load site analytics.'}
        </div>
      )}

      {/* Action queues + growth KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricLink
          to="/review"
          label="Pending Reviews"
          value={isLoading ? '—' : String(ov?.pendingGamesCount ?? 0)}
          icon={ClipboardCheck}
          highlight={(ov?.pendingGamesCount ?? 0) > 0}
        />
        <MetricLink
          to="/moderation"
          label="Open Reports"
          value={isLoading ? '—' : String(ov?.openReportsCount ?? 0)}
          icon={MessageSquareWarning}
          highlight={(ov?.openReportsCount ?? 0) > 0}
        />
        <MetricLink
          to="/payouts"
          label="Pending Payouts"
          value={isLoading ? '—' : String(ov?.pendingPayoutsCount ?? 0)}
          icon={DollarSign}
          highlight={(ov?.pendingPayoutsCount ?? 0) > 0}
        />
        <MetricCard
          label="Total Plays"
          value={isLoading ? '—' : (ov?.totalPlays ?? 0).toLocaleString()}
          icon={Gamepad2}
        />
        <MetricCard
          label="Live Games"
          value={isLoading ? '—' : String(ov?.liveGamesCount ?? 0)}
          icon={Gamepad2}
        />
        <MetricCard
          label="Users / Studios"
          value={
            isLoading ? '—' : `${ov?.usersCount ?? 0} / ${ov?.developersCount ?? 0}`
          }
          icon={Users}
        />
        <MetricCard
          label="Gross Revenue"
          value={isLoading ? '—' : formatMoney(ov?.grossRevenueCents ?? 0)}
          icon={DollarSign}
        />
        <MetricCard
          label="Platform Share"
          value={isLoading ? '—' : formatMoney(ov?.platformRevenueCents ?? 0)}
          sub={`Dev share: ${formatMoney(ov?.developerRevenueCents ?? 0)}`}
          icon={DollarSign}
          accent
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Daily Plays (last 30 records)
          </h2>
          {chartData.length === 0 ? (
            <EmptyBox text="No daily play stats recorded yet." />
          ) : (
            <div className="h-64 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gwAdminPlays" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#71717a" strokeOpacity={0.18} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#71717a' }} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#fafafa',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="plays"
                    name="Plays"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#gwAdminPlays)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Daily Revenue (USD)
          </h2>
          {chartData.length === 0 ? (
            <EmptyBox text="No daily revenue records yet." />
          ) : (
            <div className="h-64 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#71717a" strokeOpacity={0.18} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717a' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#71717a' }} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#18181b',
                      border: '1px solid #27272a',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: '#fafafa',
                    }}
                    formatter={(val: number) => `$${val.toFixed(2)}`}
                  />
                  <Bar dataKey="revenueUsd" name="Revenue" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  sub,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: typeof Users;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4">
      <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
        <span className="text-xs font-medium">{label}</span>
        <Icon className={`h-4 w-4 shrink-0 ${accent ? 'text-indigo-600 dark:text-indigo-400' : ''}`} />
      </div>
      <p
        className={`mt-2 text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${
          accent ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-900 dark:text-zinc-50'
        }`}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">{sub}</p>}
    </div>
  );
}

function MetricLink({
  to,
  label,
  value,
  icon: Icon,
  highlight,
}: {
  to: string;
  label: string;
  value: string;
  icon: typeof Users;
  highlight?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`block rounded-xl border p-4 transition-colors ${
        highlight
          ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 hover:border-amber-400'
          : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-indigo-400 dark:hover:border-indigo-700'
      }`}
    >
      <div className="flex items-center justify-between text-zinc-500 dark:text-zinc-400">
        <span className="text-xs font-medium">{label}</span>
        <Icon
          className={`h-4 w-4 shrink-0 ${highlight ? 'text-amber-600 dark:text-amber-400' : ''}`}
        />
      </div>
      <p
        className={`mt-2 text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${
          highlight ? 'text-amber-800 dark:text-amber-200' : 'text-zinc-900 dark:text-zinc-50'
        }`}
      >
        {value}
      </p>
    </Link>
  );
}

function EmptyBox({ text }: { text: string }) {
  return (
    <div className="mt-4 h-64 rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-950/50 flex items-center justify-center text-xs text-zinc-500">
      {text}
    </div>
  );
}

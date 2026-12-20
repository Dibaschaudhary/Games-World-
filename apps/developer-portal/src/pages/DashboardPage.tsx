import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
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
import { ArrowRight, Clock, DollarSign, Gamepad2, Play, Star, UploadCloud } from 'lucide-react';
import { devApi } from '../api/dev';
import { formatMoney } from '../types';

function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '0m 00s';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export function DashboardPage() {
  const [days, setDays] = useState<7 | 30 | 90>(30);

  const { data, isLoading, error } = useQuery({
    queryKey: ['dev-dashboard', days],
    queryFn: () => devApi.getDashboard(days),
  });

  const playsChartData = (data?.dailyStats ?? []).map((row) => ({
    date: row.date.slice(5),
    plays: row.plays,
    uniquePlayers: row.uniquePlayers,
  }));

  const revenueChartData = (data?.dailyEarnings ?? []).map((row) => ({
    date: row.date.slice(5),
    developerUsd: Number((Number(row.developerShareCents) / 100).toFixed(2)),
    grossUsd: Number((Number(row.grossCents) / 100).toFixed(2)),
  }));

  const countriesData = data?.countries ?? [];
  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Performance, player engagement, and your {summary?.revenueSharePercent ?? 70}% revenue share.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1"
            role="group"
            aria-label="Date range"
          >
            {([7, 30, 90] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setDays(option)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                  days === option
                    ? 'bg-indigo-600 text-white'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {option}d
              </button>
            ))}
          </div>

          <Link
            to="/upload"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <UploadCloud className="h-4 w-4" />
            Upload Game
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 p-4 text-sm text-rose-700 dark:text-rose-300"
        >
          {error instanceof Error ? error.message : 'Failed to load dashboard metrics.'}
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <KpiCard
          label="Total Plays"
          value={isLoading ? '—' : (summary?.totalPlays ?? 0).toLocaleString()}
          icon={Play}
        />
        <KpiCard
          label="Live Games"
          value={isLoading ? '—' : `${summary?.liveGamesCount ?? 0} / ${summary?.gamesCount ?? 0}`}
          icon={Gamepad2}
        />
        <KpiCard
          label="Avg Play Time"
          value={isLoading ? '—' : formatDuration(summary?.avgDurationSec ?? 0)}
          icon={Clock}
        />
        <KpiCard
          label="Avg Rating"
          value={isLoading ? '—' : (summary?.avgRating ?? 0).toFixed(2)}
          icon={Star}
        />
        <KpiCard
          label="Available Balance"
          value={isLoading ? '—' : formatMoney(summary?.availableBalanceCents ?? '0')}
          icon={DollarSign}
          accent
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Plays &amp; Unique Players
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Daily rollup over the last {days} days
              </p>
            </div>
          </div>

          {playsChartData.length === 0 ? (
            <EmptyChart text="No play activity recorded in this period yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={playsChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gwPlaysFill" x1="0" y1="0" x2="0" y2="1">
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
                    fill="url(#gwPlaysFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="uniquePlayers"
                    name="Unique Players"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fillOpacity={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Daily Revenue Share (USD)
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Your net {summary?.revenueSharePercent ?? 70}% share vs gross
              </p>
            </div>
            <Link
              to="/earnings"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
            >
              Earnings
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {revenueChartData.length === 0 ? (
            <EmptyChart text="No revenue events recorded in this period yet." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
                  <Bar dataKey="developerUsd" name="Your Share" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="grossUsd" name="Gross" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Top Countries */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Top Countries
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
          Where your players are connecting from over the last {days} days
        </p>

        {countriesData.length === 0 ? (
          <EmptyChart text="Country breakdowns appear once players launch your live games." compact />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={countriesData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#71717a" strokeOpacity={0.18} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#71717a' }} allowDecimals={false} />
                <YAxis
                  dataKey="country"
                  type="category"
                  tick={{ fontSize: 11, fill: '#71717a' }}
                  width={42}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#fafafa',
                  }}
                />
                <Bar dataKey="plays" name="Plays" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: typeof Play;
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
    </div>
  );
}

function EmptyChart({ text, compact }: { text: string; compact?: boolean }) {
  return (
    <div
      className={`flex items-center justify-center rounded-lg border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/50 text-center px-4 text-xs text-zinc-500 dark:text-zinc-400 ${
        compact ? 'h-36' : 'h-64'
      }`}
    >
      {text}
    </div>
  );
}

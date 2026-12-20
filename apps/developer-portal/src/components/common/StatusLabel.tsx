import type { GameStatus } from '../../types';

const STATUS_META: Record<GameStatus, { label: string; dot: string; text: string }> = {
  DRAFT: {
    label: 'Draft',
    dot: 'bg-zinc-400 dark:bg-zinc-500',
    text: 'text-zinc-700 dark:text-zinc-300',
  },
  PENDING: {
    label: 'In review',
    dot: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-300',
  },
  APPROVED: {
    label: 'Live',
    dot: 'bg-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  REJECTED: {
    label: 'Rejected',
    dot: 'bg-rose-500',
    text: 'text-rose-700 dark:text-rose-300',
  },
  UNPUBLISHED: {
    label: 'Unpublished',
    dot: 'bg-slate-400',
    text: 'text-slate-700 dark:text-slate-300',
  },
};

export function StatusLabel({ status }: { status: GameStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.text}`}>
      <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

const PAYOUT_META: Record<string, { label: string; dot: string; text: string }> = {
  PENDING: { label: 'Pending', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300' },
  APPROVED: { label: 'Approved', dot: 'bg-indigo-500', text: 'text-indigo-700 dark:text-indigo-300' },
  PAID: { label: 'Paid', dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  REJECTED: { label: 'Rejected', dot: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300' },
};

export function PayoutStatusLabel({ status }: { status: string }) {
  const meta = PAYOUT_META[status] ?? {
    label: status,
    dot: 'bg-zinc-400',
    text: 'text-zinc-700 dark:text-zinc-300',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.text}`}>
      <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

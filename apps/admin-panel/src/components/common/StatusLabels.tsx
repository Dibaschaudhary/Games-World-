import type { CommentStatus, GameStatus, PayoutStatus, ReportStatus } from '../../types';

interface Meta {
  label: string;
  dot: string;
  text: string;
}

const GAME_META: Record<GameStatus, Meta> = {
  DRAFT: { label: 'Draft', dot: 'bg-zinc-400', text: 'text-zinc-700 dark:text-zinc-300' },
  PENDING: { label: 'Pending', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300' },
  APPROVED: { label: 'Live', dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  REJECTED: { label: 'Rejected', dot: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300' },
  UNPUBLISHED: { label: 'Unpublished', dot: 'bg-slate-400', text: 'text-slate-700 dark:text-slate-300' },
};

const REPORT_META: Record<ReportStatus, Meta> = {
  OPEN: { label: 'Open', dot: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300' },
  IN_REVIEW: { label: 'In review', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300' },
  RESOLVED: { label: 'Resolved', dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  DISMISSED: { label: 'Dismissed', dot: 'bg-zinc-400', text: 'text-zinc-600 dark:text-zinc-400' },
};

const COMMENT_META: Record<CommentStatus, Meta> = {
  VISIBLE: { label: 'Visible', dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  HIDDEN: { label: 'Hidden', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300' },
  REMOVED: { label: 'Removed', dot: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300' },
};

const PAYOUT_META: Record<PayoutStatus, Meta> = {
  PENDING: { label: 'Pending', dot: 'bg-amber-500', text: 'text-amber-700 dark:text-amber-300' },
  APPROVED: { label: 'Approved', dot: 'bg-indigo-500', text: 'text-indigo-700 dark:text-indigo-300' },
  PAID: { label: 'Paid', dot: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300' },
  REJECTED: { label: 'Rejected', dot: 'bg-rose-500', text: 'text-rose-700 dark:text-rose-300' },
};

function DotLabel({ meta }: { meta: Meta }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.text}`}>
      <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export const GameStatusLabel = ({ status }: { status: GameStatus }) => (
  <DotLabel meta={GAME_META[status]} />
);
export const ReportStatusLabel = ({ status }: { status: ReportStatus }) => (
  <DotLabel meta={REPORT_META[status]} />
);
export const CommentStatusLabel = ({ status }: { status: CommentStatus }) => (
  <DotLabel meta={COMMENT_META[status]} />
);
export const PayoutStatusLabel = ({ status }: { status: PayoutStatus }) => (
  <DotLabel meta={PAYOUT_META[status]} />
);

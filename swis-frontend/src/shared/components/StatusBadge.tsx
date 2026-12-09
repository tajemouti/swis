interface StatusBadgeProps {
  status: string;
}

const STYLES: Record<string, string> = {
  ACTIVE:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  IN_PROGRESS:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  COMPLETED:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  COLLECTED:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  PLANNED:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  SCHEDULED:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  PENDING:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  MAINTENANCE:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  DAMAGED:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  MISSED:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
  CANCELLED:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-pine-800 dark:text-emerald-200/70 dark:border-pine-700',
  OFFLINE:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-pine-800 dark:text-emerald-200/70 dark:border-pine-700',
  RETIRED:
    'bg-slate-100 text-slate-500 border-slate-200 dark:bg-pine-800 dark:text-emerald-200/50 dark:border-pine-700',
  REMOVED:
    'bg-slate-100 text-slate-500 border-slate-200 dark:bg-pine-800 dark:text-emerald-200/50 dark:border-pine-700',
  PREVENTIVE:
    'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  CORRECTIVE:
    'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const cls =
    STYLES[status] ??
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-pine-800 dark:text-emerald-200 dark:border-pine-700';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${cls}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

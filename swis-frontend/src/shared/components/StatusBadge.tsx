interface StatusBadgeProps {
  status: string;
}

const STYLES: Record<string, string> = {
  ACTIVE:
    'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  IN_PROGRESS:
    'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
  COMPLETED:
    'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  COLLECTED:
    'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
  PLANNED:
    'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
  SCHEDULED:
    'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
  PENDING:
    'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  MAINTENANCE:
    'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
  DAMAGED:
    'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  MISSED:
    'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
  CANCELLED:
    'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30',
  OFFLINE:
    'bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30',
  RETIRED:
    'bg-slate-500/15 text-slate-500 dark:text-slate-500 border-slate-500/30',
  REMOVED:
    'bg-slate-500/15 text-slate-500 dark:text-slate-500 border-slate-500/30',
  PREVENTIVE:
    'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30',
  CORRECTIVE:
    'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const cls =
    STYLES[status] ??
    'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30';
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide border ${cls}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

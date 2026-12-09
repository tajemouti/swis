import { FormEvent, useState } from 'react';
import { AlertCircle, CheckCircle2, Play, Plus, Wrench, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { getTranslations } from '@/shared/i18n/translations';
import {
  hasPermission,
  MAINTENANCE_ALLOWED_TRANSITIONS,
  MaintenanceRecord,
} from '@/shared/types/swis';
import { StatusBadge } from '@/shared/components/StatusBadge';
import {
  createMaintenanceThunk,
  transitionMaintenanceStatusThunk,
} from './maintenanceSlice';
import { pushToast } from '@/shared/uiSlice';

export function MaintenancePage() {
  const dispatch = useAppDispatch();
  const { records, types } = useAppSelector((s) => s.maintenance);
  const { vehicles } = useAppSelector((s) => s.fleet);
  const { user } = useAppSelector((s) => s.auth);
  const { lang } = useAppSelector((s) => s.ui);
  const t = getTranslations(lang);

  const canCreate = hasPermission(user.permissions, 'maintenance.create');
  const canUpdate = hasPermission(user.permissions, 'maintenance.update');

  const [showCreate, setShowCreate] = useState(false);
  const [vehicleId, setVehicleId] = useState('');
  const [maintenanceTypeId, setMaintenanceTypeId] = useState('');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  // Mandatory Cost Completion Modal
  const [completingRecord, setCompletingRecord] = useState<MaintenanceRecord | null>(null);
  const [completionCost, setCompletionCost] = useState('');
  const [completionNotes, setCompletionNotes] = useState('');

  const todayStr = new Date().toISOString().slice(0, 10);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const vid = vehicleId || vehicles[0]?.id;
    const tid = maintenanceTypeId || types[0]?.id;
    if (!vid || !tid) return;
    try {
      await dispatch(
        createMaintenanceThunk({
          vehicleId: vid,
          maintenanceTypeId: tid,
          scheduledDate,
          notes: notes.trim() || undefined,
        }),
      ).unwrap();
      setNotes('');
      setShowCreate(false);
      dispatch(pushToast({ type: 'success', text: 'Maintenance order scheduled' }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleStart = async (id: string) => {
    try {
      await dispatch(
        transitionMaintenanceStatusThunk({ id, status: 'IN_PROGRESS' }),
      ).unwrap();
      dispatch(pushToast({ type: 'success', text: 'Maintenance started (IN_PROGRESS)' }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleConfirmComplete = async (e: FormEvent) => {
    e.preventDefault();
    if (!completingRecord) return;
    const numericCost = Number(completionCost);
    if (completionCost.trim() === '' || Number.isNaN(numericCost) || numericCost < 0) {
      dispatch(
        pushToast({ type: 'error', text: 'A valid non-negative cost (MAD) is required' }),
      );
      return;
    }
    try {
      await dispatch(
        transitionMaintenanceStatusThunk({
          id: completingRecord.id,
          status: 'COMPLETED',
          cost: numericCost,
          notes: completionNotes.trim() || completingRecord.notes || undefined,
        }),
      ).unwrap();
      setCompletingRecord(null);
      setCompletionCost('');
      setCompletionNotes('');
      dispatch(pushToast({ type: 'success', text: 'Maintenance completed & cost logged' }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-eco-forest dark:text-emerald-50">
            {t.maintenance.title}
          </h1>
          <p className="text-sm text-eco-muted dark:text-emerald-200/75 mt-0.5">
            {t.maintenance.subtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={!canCreate}
          title={!canCreate ? t.fleet.noPermission : undefined}
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t.maintenance.scheduleMaintenance}
        </button>
      </div>

      {showCreate && canCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-white dark:bg-pine-900 p-4 shadow-civic grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.routes.vehicle}</span>
            <select
              value={vehicleId || vehicles[0]?.id || ''}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.fleet.type}</span>
            <select
              value={maintenanceTypeId || types[0]?.id || ''}
              onChange={(e) => setMaintenanceTypeId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            >
              {types.map((mt) => (
                <option key={mt.id} value={mt.id}>
                  {mt.name.replace(/_/g, ' ')} ({mt.category})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.routes.date}</span>
            <input
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.maintenance.notesLabel}</span>
            <input
              placeholder="Diagnostic notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500"
          >
            Schedule
          </button>
        </form>
      )}

      {/* Maintenance Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {records.map((rec) => {
          const allowedNext = MAINTENANCE_ALLOWED_TRANSITIONS[rec.status];
          const isOverdue =
            rec.status === 'SCHEDULED' && rec.scheduledDate.slice(0, 10) < todayStr;

          return (
            <div
              key={rec.id}
              className={`rounded-2xl border bg-white dark:bg-pine-900 p-5 shadow-civic flex flex-col justify-between gap-4 ${
                isOverdue
                  ? 'border-rose-300 dark:border-rose-500/40'
                  : 'border-emerald-200/80 dark:border-pine-700'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center">
                      <Wrench className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <div className="font-mono font-extrabold text-sm flex items-center gap-2 text-eco-forest dark:text-emerald-50">
                        {rec.vehicle?.plateNumber ?? rec.vehicleId}
                        {isOverdue && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 text-[10px] font-bold">
                            <AlertCircle className="w-3 h-3" />
                            {t.maintenance.overdue}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-medium text-eco-muted dark:text-emerald-200/75 capitalize">
                        {rec.maintenanceType?.name.replace(/_/g, ' ') ?? rec.maintenanceTypeId}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {rec.maintenanceType && <StatusBadge status={rec.maintenanceType.category} />}
                    <StatusBadge status={rec.status} />
                  </div>
                </div>

                {rec.notes && (
                  <p className="text-xs text-eco-forest dark:text-emerald-100/90 bg-eco-mist/80 dark:bg-pine-800/80 border border-emerald-100 dark:border-pine-700 rounded-xl p-2.5">
                    {rec.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-eco-muted dark:text-emerald-200/70">
                  <span>Scheduled: {rec.scheduledDate.slice(0, 10)}</span>
                  {rec.completedDate && <span>Completed: {rec.completedDate.slice(0, 10)}</span>}
                  {rec.cost !== null && rec.cost !== undefined && (
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      Cost: {Number(rec.cost).toLocaleString()} MAD
                    </span>
                  )}
                </div>
              </div>

              {/* State-Machine Controls */}
              <div className="pt-3 border-t border-emerald-100 dark:border-pine-800 flex items-center justify-between gap-2">
                <div className="text-[11px] font-mono text-eco-muted dark:text-emerald-200/60">
                  {rec.status === 'SCHEDULED'
                    ? 'Next: IN_PROGRESS'
                    : rec.status === 'IN_PROGRESS'
                      ? 'Next: COMPLETED (cost required)'
                      : 'Terminal state'}
                </div>

                <div className="flex items-center gap-2">
                  {allowedNext.includes('IN_PROGRESS') && (
                    <button
                      type="button"
                      disabled={!canUpdate}
                      title={!canUpdate ? t.fleet.noPermission : undefined}
                      onClick={() => void handleStart(rec.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 disabled:opacity-40"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {t.maintenance.startWork}
                    </button>
                  )}

                  {allowedNext.includes('COMPLETED') && (
                    <button
                      type="button"
                      disabled={!canUpdate}
                      title={!canUpdate ? t.fleet.noPermission : undefined}
                      onClick={() => {
                        setCompletingRecord(rec);
                        setCompletionCost('');
                        setCompletionNotes(rec.notes ?? '');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.maintenance.completeWork}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Mandatory Cost Validation Modal */}
      {completingRecord && (
        <div className="fixed inset-0 z-50 bg-pine-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmComplete}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-pine-900 border border-emerald-200 dark:border-pine-700 p-5 space-y-4 shadow-civic-lg"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base text-eco-forest dark:text-emerald-50">
                {t.maintenance.completeModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setCompletingRecord(null)}
                className="p-1 rounded-xl hover:bg-emerald-50 dark:hover:bg-pine-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-eco-muted dark:text-emerald-200/75">
              {t.maintenance.completeModalHint}
            </p>

            <label className="block text-xs space-y-1">
              <span className="font-bold">{t.maintenance.costLabel} *</span>
              <input
                type="number"
                step="0.01"
                min={0}
                required
                autoFocus
                placeholder="2450.00"
                value={completionCost}
                onChange={(e) => setCompletionCost(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-sm font-mono"
              />
            </label>

            <label className="block text-xs space-y-1">
              <span className="font-bold">{t.maintenance.notesLabel}</span>
              <textarea
                rows={3}
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCompletingRecord(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-emerald-200 dark:border-pine-700 hover:bg-emerald-50 dark:hover:bg-pine-800"
              >
                {t.maintenance.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500"
              >
                {t.maintenance.confirmComplete}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

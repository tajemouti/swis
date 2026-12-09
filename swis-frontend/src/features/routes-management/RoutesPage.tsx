import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Play,
  Plus,
  Route as RouteIcon,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { getTranslations } from '@/shared/i18n/translations';
import {
  hasPermission,
  ROUTE_ALLOWED_TRANSITIONS,
  RouteStatus,
  Shift,
  StopStatus,
} from '@/shared/types/swis';
import { StatusBadge } from '@/shared/components/StatusBadge';
import {
  createRouteThunk,
  deleteRouteThunk,
  transitionRouteStatusThunk,
  updateStopStatusThunk,
} from './routesSlice';
import { updateContainerFillLocal } from '@/features/containers/containersSlice';
import { pushToast } from '@/shared/uiSlice';

export function RoutesPage() {
  const dispatch = useAppDispatch();
  const { items: routes } = useAppSelector((s) => s.routes);
  const { vehicles, drivers } = useAppSelector((s) => s.fleet);
  const { items: containers } = useAppSelector((s) => s.containers);
  const { user } = useAppSelector((s) => s.auth);
  const { lang } = useAppSelector((s) => s.ui);
  const t = getTranslations(lang);

  const canCreate = hasPermission(user.permissions, 'routes.create');
  const canUpdate = hasPermission(user.permissions, 'routes.update');
  const canDelete = hasPermission(user.permissions, 'routes.delete');

  const activeVehicles = vehicles.filter((v) => v.status === 'ACTIVE');
  const activeDrivers = drivers.filter((d) => d.status === 'ACTIVE');

  const [showBuilder, setShowBuilder] = useState(false);
  const [name, setName] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [shift, setShift] = useState<Shift>('MORNING');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedStops, setSelectedStops] = useState<string[]>([]);

  const toggleStop = (cid: string) => {
    setSelectedStops((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid],
    );
  };

  const handleCreateRoute = async (e: FormEvent) => {
    e.preventDefault();
    const vid = vehicleId || activeVehicles[0]?.id;
    const did = driverId || activeDrivers[0]?.id;
    if (!vid || !did || selectedStops.length === 0) {
      dispatch(pushToast({ type: 'error', text: 'Select vehicle, driver, and at least 1 stop' }));
      return;
    }
    try {
      await dispatch(
        createRouteThunk({
          name,
          vehicleId: vid,
          driverId: did,
          scheduledDate,
          shift,
          stops: selectedStops,
        }),
      ).unwrap();
      setName('');
      setSelectedStops([]);
      setShowBuilder(false);
      dispatch(pushToast({ type: 'success', text: `Route "${name}" planned` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleTransition = async (id: string, nextStatus: RouteStatus) => {
    try {
      await dispatch(transitionRouteStatusThunk({ id, status: nextStatus })).unwrap();
      dispatch(pushToast({ type: 'success', text: `Route transitioned → ${nextStatus}` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleStopUpdate = async (
    routeId: string,
    stopId: string,
    containerId: string,
    status: StopStatus,
  ) => {
    try {
      await dispatch(updateStopStatusThunk({ routeId, stopId, status })).unwrap();
      if (status === 'COLLECTED') {
        dispatch(updateContainerFillLocal({ containerId, fillLevel: 8 }));
      }
      dispatch(pushToast({ type: 'success', text: `Stop marked as ${status}` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await dispatch(deleteRouteThunk(id)).unwrap();
      dispatch(pushToast({ type: 'info', text: 'Route soft-deleted' }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-eco-forest dark:text-emerald-50">
            {t.routes.title}
          </h1>
          <p className="text-sm text-eco-muted dark:text-emerald-200/75 mt-0.5">
            {t.routes.subtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={!canCreate}
          title={!canCreate ? t.fleet.noPermission : undefined}
          onClick={() => setShowBuilder((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Plus className="w-4 h-4" />
          {t.routes.createRoute}
        </button>
      </div>

      {/* Transactional Route Builder */}
      {showBuilder && canCreate && (
        <form
          onSubmit={handleCreateRoute}
          className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-white dark:bg-pine-900 p-5 shadow-civic space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="text-xs space-y-1">
              <span className="font-semibold">{t.routes.routeName}</span>
              <input
                required
                placeholder="Anfa Express Circuit"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="font-semibold">{t.routes.vehicle}</span>
              <select
                value={vehicleId || activeVehicles[0]?.id || ''}
                onChange={(e) => setVehicleId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
              >
                {activeVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plateNumber} ({v.vehicleType.name})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs space-y-1">
              <span className="font-semibold">{t.routes.driver}</span>
              <select
                value={driverId || activeDrivers[0]?.id || ''}
                onChange={(e) => setDriverId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
              >
                {activeDrivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.firstName} {d.lastName}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs space-y-1">
              <span className="font-semibold">{t.routes.shift}</span>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as Shift)}
                className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
              >
                <option value="MORNING">MORNING</option>
                <option value="EVENING">EVENING</option>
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
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold">
              {t.routes.selectStops} ({selectedStops.length})
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-44 overflow-y-auto p-1">
              {containers
                .filter((c) => c.status === 'ACTIVE')
                .map((c) => {
                  const orderIdx = selectedStops.indexOf(c.id);
                  const selected = orderIdx !== -1;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleStop(c.id)}
                      className={`p-2.5 rounded-xl border text-left text-xs transition-colors flex items-center justify-between ${
                        selected
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200'
                          : 'bg-eco-mist/70 dark:bg-pine-800 border-emerald-200/70 dark:border-pine-700'
                      }`}
                    >
                      <div>
                        <div className="font-mono font-bold">{c.code}</div>
                        <div className="text-[10px] opacity-75">
                          {c.zone} • {c.fillLevel}%
                        </div>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                          #{orderIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500"
            >
              Create Route & Stops
            </button>
          </div>
        </form>
      )}

      {/* Routes List with State Machine Controls */}
      <div className="space-y-4">
        {routes.map((route) => {
          const allowedNext = ROUTE_ALLOWED_TRANSITIONS[route.status];
          const isTerminal = allowedNext.length === 0;
          const isInProgress = route.status === 'IN_PROGRESS';

          return (
            <div
              key={route.id}
              className="rounded-2xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-5 shadow-civic space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <RouteIcon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <h2 className="font-extrabold text-base text-eco-forest dark:text-emerald-50">
                      {route.name}
                    </h2>
                    <StatusBadge status={route.status} />
                  </div>
                  <div className="text-xs text-eco-muted dark:text-emerald-200/75 flex flex-wrap gap-3">
                    <span>
                      Vehicle:{' '}
                      <strong className="font-mono text-eco-forest dark:text-emerald-100">
                        {route.vehicle?.plateNumber ?? route.vehicleId}
                      </strong>
                    </span>
                    <span>
                      Driver:{' '}
                      <strong className="text-eco-forest dark:text-emerald-100">
                        {route.driver
                          ? `${route.driver.firstName} ${route.driver.lastName}`
                          : route.driverId}
                      </strong>
                    </span>
                    <span>Shift: {route.shift}</span>
                    <span>Date: {route.scheduledDate.slice(0, 10)}</span>
                  </div>
                </div>

                {/* State Machine Action Buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  {allowedNext.includes('IN_PROGRESS') && (
                    <button
                      type="button"
                      disabled={!canUpdate}
                      title={!canUpdate ? t.fleet.noPermission : 'PLANNED → IN_PROGRESS'}
                      onClick={() => void handleTransition(route.id, 'IN_PROGRESS')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white hover:bg-sky-500 disabled:opacity-40"
                    >
                      <Play className="w-3.5 h-3.5" />
                      {t.routes.startRoute}
                    </button>
                  )}

                  {allowedNext.includes('COMPLETED') && (
                    <button
                      type="button"
                      disabled={!canUpdate}
                      title={!canUpdate ? t.fleet.noPermission : 'IN_PROGRESS → COMPLETED'}
                      onClick={() => void handleTransition(route.id, 'COMPLETED')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.routes.completeRoute}
                    </button>
                  )}

                  {allowedNext.includes('CANCELLED') && (
                    <button
                      type="button"
                      disabled={!canUpdate}
                      title={!canUpdate ? t.fleet.noPermission : 'Transition → CANCELLED'}
                      onClick={() => void handleTransition(route.id, 'CANCELLED')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 disabled:opacity-40"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      {t.routes.cancelRoute}
                    </button>
                  )}

                  {isTerminal && (
                    <span className="text-[11px] font-mono text-eco-muted dark:text-emerald-200/60">
                      {t.routes.terminalState}
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={!canDelete || isInProgress}
                    title={
                      !canDelete
                        ? t.fleet.noPermission
                        : isInProgress
                          ? 'Cannot delete a route in progress'
                          : 'Delete route'
                    }
                    onClick={() => void handleDelete(route.id)}
                    className="p-1.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Ordered Stops List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-3 border-t border-emerald-100 dark:border-pine-800">
                {route.stops.map((stop) => {
                  const stopLocked = !isInProgress || stop.status !== 'PENDING' || !canUpdate;
                  const lockReason = !canUpdate
                    ? t.fleet.noPermission
                    : !isInProgress
                      ? t.routes.stopDisabledNotInProgress
                      : stop.status !== 'PENDING'
                        ? t.routes.stopDisabledAlreadyMarked
                        : undefined;

                  return (
                    <div
                      key={stop.id}
                      className="p-3 rounded-xl bg-eco-mist/70 dark:bg-pine-800 border border-emerald-200/70 dark:border-pine-700 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-pine-700 dark:text-emerald-200 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                            {stop.sequenceOrder}
                          </span>
                          <span className="font-mono font-bold text-xs truncate">
                            {stop.container?.code ?? stop.containerId}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                          <StatusBadge status={stop.status} />
                          {stop.container?.zone && (
                            <span className="text-[10px] text-eco-muted dark:text-emerald-200/70">
                              {stop.container.zone}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={stopLocked}
                          title={lockReason}
                          onClick={() =>
                            void handleStopUpdate(route.id, stop.id, stop.containerId, 'COLLECTED')
                          }
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          {t.routes.markCollected}
                        </button>
                        <button
                          type="button"
                          disabled={stopLocked}
                          title={lockReason}
                          onClick={() =>
                            void handleStopUpdate(route.id, stop.id, stop.containerId, 'MISSED')
                          }
                          className="px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          {t.routes.markMissed}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

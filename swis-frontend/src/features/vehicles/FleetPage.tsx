import { FormEvent, useMemo, useState } from 'react';
import { Fuel, Plus, Search, Trash2, Truck } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { getTranslations } from '@/shared/i18n/translations';
import { hasPermission, VehicleStatus } from '@/shared/types/swis';
import { StatusBadge } from '@/shared/components/StatusBadge';
import {
  createFuelLogThunk,
  createVehicleThunk,
  deleteVehicleThunk,
  updateVehicleThunk,
} from './fleetSlice';
import { pushToast } from '@/shared/uiSlice';

export function FleetPage() {
  const dispatch = useAppDispatch();
  const { vehicles, vehicleTypes, fuelLogs } = useAppSelector((s) => s.fleet);
  const { user } = useAppSelector((s) => s.auth);
  const { lang } = useAppSelector((s) => s.ui);
  const t = getTranslations(lang);

  const canCreateVehicle = hasPermission(user.permissions, 'vehicles.create');
  const canUpdateVehicle = hasPermission(user.permissions, 'vehicles.update');
  const canDeleteVehicle = hasPermission(user.permissions, 'vehicles.delete');

  const [activeTab, setActiveTab] = useState<'vehicles' | 'fuel'>('vehicles');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showAddFuel, setShowAddFuel] = useState(false);

  // Vehicle form state
  const [plateNumber, setPlateNumber] = useState('');
  const [vehicleTypeId, setVehicleTypeId] = useState('');
  const [status, setStatus] = useState<VehicleStatus>('ACTIVE');
  const [currentMileage, setCurrentMileage] = useState('12000');
  const [fuelCapacity, setFuelCapacity] = useState('320');

  // Fuel form state
  const [fuelVehicleId, setFuelVehicleId] = useState('');
  const [liters, setLiters] = useState('150');
  const [cost, setCost] = useState('1950');
  const [odometer, setOdometer] = useState('65000');

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const matchesSearch = v.plateNumber.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'ALL' || v.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [vehicles, search, statusFilter]);

  const handleCreateVehicle = async (e: FormEvent) => {
    e.preventDefault();
    const typeId = vehicleTypeId || vehicleTypes[0]?.id;
    if (!typeId) return;
    try {
      await dispatch(
        createVehicleThunk({
          plateNumber,
          vehicleTypeId: typeId,
          status,
          currentMileage: Number(currentMileage),
          fuelCapacity: Number(fuelCapacity),
        }),
      ).unwrap();
      setPlateNumber('');
      setShowAddVehicle(false);
      dispatch(pushToast({ type: 'success', text: `Vehicle ${plateNumber} registered` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleStatusChange = async (id: string, nextStatus: VehicleStatus) => {
    try {
      await dispatch(updateVehicleThunk({ id, patch: { status: nextStatus } })).unwrap();
      dispatch(pushToast({ type: 'success', text: `Vehicle status → ${nextStatus}` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleDeleteVehicle = async (id: string, plate: string) => {
    try {
      await dispatch(deleteVehicleThunk(id)).unwrap();
      dispatch(pushToast({ type: 'info', text: `Vehicle ${plate} soft-deleted` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleCreateFuel = async (e: FormEvent) => {
    e.preventDefault();
    const vid = fuelVehicleId || vehicles[0]?.id;
    if (!vid) return;
    try {
      await dispatch(
        createFuelLogThunk({
          vehicleId: vid,
          liters: Number(liters),
          cost: Number(cost),
          odometerReading: Number(odometer),
        }),
      ).unwrap();
      setShowAddFuel(false);
      dispatch(pushToast({ type: 'success', text: 'Fuel log recorded' }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.fleet.title}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{t.fleet.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!canCreateVehicle}
            title={!canCreateVehicle ? t.fleet.noPermission : undefined}
            onClick={() => setShowAddVehicle((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Plus className="w-4 h-4" />
            {t.fleet.addVehicle}
          </button>
          <button
            type="button"
            disabled={!canUpdateVehicle}
            title={!canUpdateVehicle ? t.fleet.noPermission : undefined}
            onClick={() => {
              setActiveTab('fuel');
              setShowAddFuel((v) => !v);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-600 text-white hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Fuel className="w-4 h-4" />
            {t.fleet.logFuel}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-obsidian-700 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('vehicles')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'vehicles'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-obsidian-800'
          }`}
        >
          <Truck className="w-4 h-4" />
          {t.fleet.tabVehicles} ({vehicles.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fuel')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'fuel'
              ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30'
              : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-obsidian-800'
          }`}
        >
          <Fuel className="w-4 h-4" />
          {t.fleet.tabFuel} ({fuelLogs.length})
        </button>
      </div>

      {/* Create Vehicle Form */}
      {showAddVehicle && canCreateVehicle && (
        <form
          onSubmit={handleCreateVehicle}
          className="rounded-2xl border border-emerald-500/30 bg-white dark:bg-obsidian-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.plate}</span>
            <input
              required
              placeholder="88412-A-6"
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.type}</span>
            <select
              value={vehicleTypeId || vehicleTypes[0]?.id || ''}
              onChange={(e) => setVehicleTypeId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            >
              {vehicleTypes.map((vt) => (
                <option key={vt.id} value={vt.id}>
                  {vt.name} ({vt.capacityKg} kg)
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.status}</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as VehicleStatus)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="OFFLINE">OFFLINE</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.mileage}</span>
            <input
              type="number"
              min={0}
              required
              value={currentMileage}
              onChange={(e) => setCurrentMileage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.fuelCap}</span>
            <input
              type="number"
              min={10}
              required
              value={fuelCapacity}
              onChange={(e) => setFuelCapacity(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500"
          >
            Save
          </button>
        </form>
      )}

      {/* Create Fuel Log Form */}
      {showAddFuel && canUpdateVehicle && (
        <form
          onSubmit={handleCreateFuel}
          className="rounded-2xl border border-cyan-500/30 bg-white dark:bg-obsidian-900 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.plate}</span>
            <select
              value={fuelVehicleId || vehicles[0]?.id || ''}
              onChange={(e) => setFuelVehicleId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.plateNumber}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.liters}</span>
            <input
              type="number"
              step="0.1"
              min={1}
              required
              value={liters}
              onChange={(e) => setLiters(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.costMad}</span>
            <input
              type="number"
              step="0.5"
              min={1}
              required
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-medium">{t.fleet.odometer}</span>
            <input
              type="number"
              min={0}
              required
              value={odometer}
              onChange={(e) => setOdometer(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-xs"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-cyan-600 text-white text-xs font-semibold hover:bg-cyan-500"
          >
            Record Fuel
          </button>
        </form>
      )}

      {activeTab === 'vehicles' ? (
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.fleet.searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-obsidian-700 text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-obsidian-700 text-xs"
            >
              <option value="ALL">{t.fleet.allStatuses}</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
              <option value="OFFLINE">OFFLINE</option>
              <option value="RETIRED">RETIRED</option>
            </select>
          </div>

          {/* Vehicles Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-obsidian-700 text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">{t.fleet.plate}</th>
                  <th className="px-4 py-3 font-semibold">{t.fleet.type}</th>
                  <th className="px-4 py-3 font-semibold">{t.fleet.status}</th>
                  <th className="px-4 py-3 font-semibold">{t.fleet.mileage}</th>
                  <th className="px-4 py-3 font-semibold">{t.fleet.fuelCap}</th>
                  <th className="px-4 py-3 font-semibold text-right">{t.fleet.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-obsidian-800">
                {filteredVehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-obsidian-800/50">
                    <td className="px-4 py-3 font-mono font-bold">{v.plateNumber}</td>
                    <td className="px-4 py-3 capitalize">
                      {v.vehicleType.name} ({Number(v.vehicleType.capacityKg).toLocaleString()} kg)
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="px-4 py-3 font-mono">
                      {Number(v.currentMileage).toLocaleString()} km
                    </td>
                    <td className="px-4 py-3 font-mono">{Number(v.fuelCapacity)} L</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <select
                          disabled={!canUpdateVehicle}
                          title={!canUpdateVehicle ? t.fleet.noPermission : undefined}
                          value={v.status}
                          onChange={(e) =>
                            void handleStatusChange(v.id, e.target.value as VehicleStatus)
                          }
                          className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-obsidian-800 border border-slate-200 dark:border-obsidian-700 text-[11px] disabled:opacity-40"
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                          <option value="OFFLINE">OFFLINE</option>
                          <option value="RETIRED">RETIRED</option>
                        </select>
                        <button
                          type="button"
                          disabled={!canDeleteVehicle}
                          title={!canDeleteVehicle ? t.fleet.noPermission : 'Soft delete'}
                          onClick={() => void handleDeleteVehicle(v.id, v.plateNumber)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/15 disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Fuel Logs Table */
        <div className="rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-obsidian-700 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">{t.fleet.plate}</th>
                <th className="px-4 py-3 font-semibold">{t.fleet.liters}</th>
                <th className="px-4 py-3 font-semibold">{t.fleet.costMad}</th>
                <th className="px-4 py-3 font-semibold">{t.fleet.odometer}</th>
                <th className="px-4 py-3 font-semibold">{t.fleet.loggedAt}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-obsidian-800">
              {fuelLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-obsidian-800/50">
                  <td className="px-4 py-3 font-mono font-bold">
                    {log.vehicle?.plateNumber ?? log.vehicleId}
                  </td>
                  <td className="px-4 py-3 font-mono">{Number(log.liters).toFixed(1)} L</td>
                  <td className="px-4 py-3 font-mono font-semibold text-amber-600 dark:text-amber-400">
                    {Number(log.cost).toLocaleString()} MAD
                  </td>
                  <td className="px-4 py-3 font-mono">
                    {Number(log.odometerReading).toLocaleString()} km
                  </td>
                  <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                    {new Date(log.loggedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

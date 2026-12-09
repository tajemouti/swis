import { FormEvent, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { getTranslations } from '@/shared/i18n/translations';
import {
  ContainerStatus,
  hasPermission,
  WasteType,
} from '@/shared/types/swis';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { SmartBinGraphic } from '@/shared/components/SmartBinGraphic';
import {
  createContainerThunk,
  deleteContainerThunk,
  updateContainerThunk,
} from './containersSlice';
import { pushToast } from '@/shared/uiSlice';

const DISTRICTS = [
  'Maarif',
  'Anfa',
  'Ain Diab',
  'Hay Hassani',
  'Sidi Bernoussi',
  'Derb Sultan',
];

const WASTE_BADGE_STYLES: Record<WasteType, string> = {
  HOUSEHOLD:
    'bg-teal-50 text-teal-800 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
  RECYCLABLE:
    'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
  ORGANIC:
    'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
  INDUSTRIAL:
    'bg-slate-100 text-slate-700 border-slate-200 dark:bg-pine-800 dark:text-emerald-100/80 dark:border-pine-700',
};

export function ContainersPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { items: containers } = useAppSelector((s) => s.containers);
  const { user } = useAppSelector((s) => s.auth);
  const { lang } = useAppSelector((s) => s.ui);
  const t = getTranslations(lang);

  const canCreate = hasPermission(user.permissions, 'containers.create');
  const canUpdate = hasPermission(user.permissions, 'containers.update');
  const canDelete = hasPermission(user.permissions, 'containers.delete');

  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [showCreate, setShowCreate] = useState(false);

  const [code, setCode] = useState('');
  const [zone, setZone] = useState('Maarif');
  const [wasteType, setWasteType] = useState<WasteType>('HOUSEHOLD');
  const [fillLevel, setFillLevel] = useState('45');
  const [capacityLiters, setCapacityLiters] = useState('1100');
  const [latitude, setLatitude] = useState('33.5835');
  const [longitude, setLongitude] = useState('-7.6305');

  const filtered = useMemo(() => {
    return containers.filter((c) => {
      const q = search.toLowerCase();
      const matchSearch =
        c.code.toLowerCase().includes(q) || c.zone.toLowerCase().includes(q);
      const matchZone = zoneFilter === 'ALL' || c.zone === zoneFilter;
      return matchSearch && matchZone;
    });
  }, [containers, search, zoneFilter]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await dispatch(
        createContainerThunk({
          code,
          zone,
          wasteType,
          fillLevel: Number(fillLevel),
          capacityLiters: Number(capacityLiters),
          collectionFrequencyDays: 1,
          latitude: Number(latitude),
          longitude: Number(longitude),
          status: 'ACTIVE',
        }),
      ).unwrap();
      setCode('');
      setShowCreate(false);
      dispatch(pushToast({ type: 'success', text: `Container ${code.toUpperCase()} added` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleStatusChange = async (id: string, status: ContainerStatus) => {
    try {
      await dispatch(updateContainerThunk({ id, patch: { status } })).unwrap();
      dispatch(pushToast({ type: 'success', text: `Container status → ${status}` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  const handleDelete = async (id: string, cCode: string) => {
    try {
      await dispatch(deleteContainerThunk(id)).unwrap();
      dispatch(pushToast({ type: 'info', text: `Container ${cCode} removed` }));
    } catch (err) {
      dispatch(pushToast({ type: 'error', text: (err as Error).message }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-eco-forest dark:text-emerald-50">
            {t.containers.title}
          </h1>
          <p className="text-sm text-eco-muted dark:text-emerald-200/75 mt-0.5">
            {t.containers.subtitle}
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
          {t.containers.addContainer}
        </button>
      </div>

      {showCreate && canCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-emerald-300 dark:border-emerald-500/40 bg-white dark:bg-pine-900 p-4 shadow-civic grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-3 items-end"
        >
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.containers.code}</span>
            <input
              required
              placeholder="CASA-MRF-009"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.containers.zone}</span>
            <select
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            >
              {DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.containers.wasteType}</span>
            <select
              value={wasteType}
              onChange={(e) => setWasteType(e.target.value as WasteType)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            >
              <option value="HOUSEHOLD">HOUSEHOLD</option>
              <option value="RECYCLABLE">RECYCLABLE</option>
              <option value="ORGANIC">ORGANIC</option>
              <option value="INDUSTRIAL">INDUSTRIAL</option>
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.containers.fillLevel} (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              required
              value={fillLevel}
              onChange={(e) => setFillLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">{t.containers.capacity}</span>
            <input
              type="number"
              min={100}
              required
              value={capacityLiters}
              onChange={(e) => setCapacityLiters(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">Lat</span>
            <input
              type="number"
              step="0.0001"
              required
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            />
          </label>
          <label className="text-xs space-y-1">
            <span className="font-semibold">Lng</span>
            <input
              type="number"
              step="0.0001"
              required
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-xs"
            />
          </label>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500"
          >
            Save
          </button>
        </form>
      )}

      {/* Search & Zone Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-emerald-600/70 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.containers.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-pine-900 border border-emerald-200/80 dark:border-pine-700 text-xs shadow-xs"
          />
        </div>
        <select
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-white dark:bg-pine-900 border border-emerald-200/80 dark:border-pine-700 text-xs shadow-xs"
        >
          <option value="ALL">{t.containers.allZones}</option>
          {DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      {/* Visual Smart Bin Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-4 shadow-civic flex flex-col justify-between gap-3"
          >
            <div className="flex items-start gap-4">
              {/* Animated Smart Bin Illustration */}
              <SmartBinGraphic fillLevel={c.fillLevel} wasteType={c.wasteType} />

              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono font-extrabold text-sm text-eco-forest dark:text-emerald-50 truncate">
                      {c.code}
                    </div>
                    <div className="text-xs font-semibold text-eco-muted dark:text-emerald-200/75">
                      {c.zone}
                    </div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>

                <div>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${WASTE_BADGE_STYLES[c.wasteType]}`}
                  >
                    {c.wasteType}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono text-eco-muted dark:text-emerald-200/70 pt-1">
                  <div>Cap: {c.capacityLiters} L</div>
                  <div className="truncate">RFID: {c.rfidTag?.tagUid ?? '—'}</div>
                  <div className="col-span-2 text-[10px]">
                    GPS: {Number(c.latitude).toFixed(4)}, {Number(c.longitude).toFixed(4)}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2.5 border-t border-emerald-100 dark:border-pine-800 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => navigate(`/tracking?focus=${c.id}`)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-sky-700 dark:text-sky-400 bg-sky-50 dark:bg-sky-500/15 hover:bg-sky-100 dark:hover:bg-sky-500/25 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                {t.containers.locateOnMap}
              </button>

              <div className="flex items-center gap-1.5">
                <select
                  disabled={!canUpdate}
                  title={!canUpdate ? t.fleet.noPermission : undefined}
                  value={c.status}
                  onChange={(e) => void handleStatusChange(c.id, e.target.value as ContainerStatus)}
                  className="px-2 py-1 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200 dark:border-pine-700 text-[11px] font-semibold disabled:opacity-40"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DAMAGED">DAMAGED</option>
                  <option value="REMOVED">REMOVED</option>
                </select>
                <button
                  type="button"
                  disabled={!canDelete}
                  title={!canDelete ? t.fleet.noPermission : 'Delete container'}
                  onClick={() => void handleDelete(c.id, c.code)}
                  className="p-1.5 rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

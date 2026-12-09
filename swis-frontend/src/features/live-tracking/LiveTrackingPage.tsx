import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Navigation, Pause, Play, Radar, Truck, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { getTranslations } from '@/shared/i18n/translations';
import { CasablancaMap } from '@/shared/components/CasablancaMap';
import { toggleSimulatorPaused } from './trackingSlice';
import { clearNearby, queryNearbyContainers } from '@/features/containers/containersSlice';

export function LiveTrackingPage() {
  const dispatch = useAppDispatch();
  const [searchParams] = useSearchParams();
  const focusId = searchParams.get('focus');

  const { positions, trails, simulatorPaused, lastUpdatedAt } = useAppSelector((s) => s.tracking);
  const { items: containers, nearby, nearbyQuery } = useAppSelector((s) => s.containers);
  const { theme, lang } = useAppSelector((s) => s.ui);
  const t = getTranslations(lang);

  const [radiusMeters, setRadiusMeters] = useState<number>(1500);
  const [clickCenter, setClickCenter] = useState<{ lat: number; lng: number } | null>(
    nearbyQuery ? { lat: nearbyQuery.lat, lng: nearbyQuery.lng } : null,
  );

  // Re-run spatial query whenever radius changes and a center is selected
  useEffect(() => {
    if (!clickCenter) return;
    void dispatch(
      queryNearbyContainers({
        lat: clickCenter.lat,
        lng: clickCenter.lng,
        radius: radiusMeters,
      }),
    );
  }, [clickCenter, radiusMeters, dispatch]);

  const nearbyIds = useMemo(() => new Set(nearby.map((n) => n.id)), [nearby]);
  const positionList = useMemo(() => Object.values(positions), [positions]);

  const handleMapClick = (lat: number, lng: number) => {
    setClickCenter({ lat, lng });
  };

  const handleClearSearch = () => {
    setClickCenter(null);
    dispatch(clearNearby());
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-eco-forest dark:text-emerald-50">
            {t.tracking.title}
          </h1>
          <p className="text-sm text-eco-muted dark:text-emerald-200/75 mt-0.5">
            {t.tracking.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {lastUpdatedAt && (
            <span className="text-xs font-mono text-eco-muted dark:text-emerald-200/70">
              Tick: {new Date(lastUpdatedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            type="button"
            onClick={() => dispatch(toggleSimulatorPaused())}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-sky-600 text-white hover:from-emerald-500 hover:to-sky-500 shadow-xs transition-all"
          >
            {simulatorPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{simulatorPaused ? t.tracking.resumeSim : t.tracking.pauseSim}</span>
          </button>
        </div>
      </div>

      {/* Map + Spatial Controls Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 space-y-3">
          <CasablancaMap
            positions={positionList}
            trails={trails}
            containers={containers}
            theme={theme}
            nearbyCenter={clickCenter}
            nearbyRadius={radiusMeters}
            nearbyIds={nearbyIds}
            focusContainerId={focusId}
            onMapClick={handleMapClick}
          />

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 shadow-civic text-xs">
            <span className="font-bold text-eco-forest dark:text-emerald-100">
              {t.tracking.legendContainers}:
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-emerald-600" />
                {t.tracking.legendGreen}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-amber-500" />
                {t.tracking.legendAmber}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-rose-600" />
                {t.tracking.legendRed}
              </span>
            </div>
          </div>
        </div>

        {/* Right Panel: Spatial Radius Tool + Live Fleet Telemetry */}
        <div className="xl:col-span-4 space-y-4">
          {/* Spatial Radius Tool */}
          <section className="rounded-2xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-4 shadow-civic space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-sm flex items-center gap-2">
                <Radar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {t.tracking.nearbyTool}
              </h2>
              {clickCenter && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-eco-muted hover:text-rose-600"
                >
                  <X className="w-3.5 h-3.5" />
                  {t.tracking.clearRadius}
                </button>
              )}
            </div>

            <p className="text-xs text-eco-muted dark:text-emerald-200/75">{t.tracking.nearbyHint}</p>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">{t.tracking.radiusLabel}</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {radiusMeters} m
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={3000}
                step={100}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-eco-muted">
                <span>200m</span>
                <span>1500m</span>
                <span>3000m</span>
              </div>
            </div>

            {clickCenter && (
              <div className="pt-2 border-t border-emerald-100 dark:border-pine-700 space-y-2">
                <div className="text-[11px] font-mono text-eco-muted dark:text-emerald-200/70">
                  Center: {clickCenter.lat.toFixed(4)}, {clickCenter.lng.toFixed(4)} ({nearby.length})
                </div>
                {nearby.length === 0 ? (
                  <p className="text-xs text-eco-muted py-2">{t.tracking.noNearby}</p>
                ) : (
                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                    {nearby.map((row) => (
                      <div
                        key={row.id}
                        className="p-2.5 rounded-xl bg-eco-mist dark:bg-pine-800 border border-emerald-200/70 dark:border-pine-700 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="font-bold font-mono">{row.code}</div>
                          <div className="text-[11px] text-eco-muted dark:text-emerald-200/70">
                            {row.zone ?? 'Casablanca'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                            {row.distance_meters} m
                          </div>
                          {row.fillLevel !== undefined && (
                            <div className="text-[10px] text-eco-muted">{row.fillLevel}% full</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Active Vehicles Live Feed */}
          <section className="rounded-2xl border border-sky-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-4 shadow-civic space-y-3">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <Truck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              {t.tracking.activeUnits} ({positionList.length})
            </h2>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {positionList.map((pos) => (
                <div
                  key={pos.vehicleId}
                  className="p-3 rounded-xl bg-eco-sky/70 dark:bg-pine-800 border border-sky-200/70 dark:border-pine-700 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-extrabold font-mono text-sky-800 dark:text-sky-300">
                      {pos.plateNumber ?? pos.vehicleId}
                    </div>
                    <div className="text-[11px] text-eco-muted dark:text-emerald-200/70">
                      {pos.driverName ?? 'Assigned Crew'}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold flex items-center justify-end gap-1 text-emerald-700 dark:text-emerald-300">
                      <Navigation className="w-3 h-3" />
                      {Math.round(pos.speed)} km/h
                    </div>
                    <div className="text-[10px] text-eco-muted flex items-center justify-end gap-1">
                      <Compass className="w-3 h-3" />
                      {pos.heading}&deg;
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

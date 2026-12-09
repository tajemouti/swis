import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Coins,
  Gauge,
  Leaf,
  MapPin,
  RefreshCw,
  Route,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppSelector } from '@/app/hooks';
import { getTranslations } from '@/shared/i18n/translations';
import { CasablancaMap } from '@/shared/components/CasablancaMap';
import { AdvisorReport, generateAdvisorReport } from '@/services/aiAdvisor';

const DAILY_TONNAGE = [
  { day: 'Mon', tons: 42.5 },
  { day: 'Tue', tons: 46.8 },
  { day: 'Wed', tons: 44.2 },
  { day: 'Thu', tons: 51.0 },
  { day: 'Fri', tons: 54.6 },
  { day: 'Sat', tons: 48.9 },
  { day: 'Sun', tons: 39.4 },
];

const FLEET_COLORS: Record<string, string> = {
  ACTIVE: '#059669',
  MAINTENANCE: '#f59e0b',
  OFFLINE: '#0284c7',
  RETIRED: '#64748b',
};

export function CommandCenterPage() {
  const { vehicles, fuelLogs } = useAppSelector((s) => s.fleet);
  const { items: containers } = useAppSelector((s) => s.containers);
  const { items: routes } = useAppSelector((s) => s.routes);
  const { records: maintenance } = useAppSelector((s) => s.maintenance);
  const { positions, trails } = useAppSelector((s) => s.tracking);
  const { theme, lang } = useAppSelector((s) => s.ui);
  const t = getTranslations(lang);

  const [advisor, setAdvisor] = useState<AdvisorReport | null>(null);
  const [advisorLoading, setAdvisorLoading] = useState(false);

  const runAdvisor = useCallback(async () => {
    setAdvisorLoading(true);
    try {
      const report = await generateAdvisorReport({
        vehicles,
        containers,
        routes,
        maintenance,
        lang,
      });
      setAdvisor(report);
    } finally {
      setAdvisorLoading(false);
    }
  }, [vehicles, containers, routes, maintenance, lang]);

  useEffect(() => {
    if (vehicles.length > 0 || containers.length > 0) {
      void runAdvisor();
    }
  }, [runAdvisor, vehicles.length, containers.length]);

  const kpis = useMemo(() => {
    const activeFleet = vehicles.filter((v) => v.status === 'ACTIVE').length;
    const criticalBins = containers.filter((c) => c.status === 'ACTIVE' && c.fillLevel >= 80).length;
    const activeRoutes = routes.filter((r) => r.status === 'IN_PROGRESS').length;

    const allStops = routes.flatMap((r) => r.stops);
    const collectedStops = allStops.filter((s) => s.status === 'COLLECTED').length;
    const efficiency =
      allStops.length > 0 ? Math.round((collectedStops / allStops.length) * 100) : 0;

    const fuelTotal = fuelLogs.reduce((acc, f) => acc + Number(f.cost), 0);
    const maintTotal = maintenance.reduce((acc, m) => acc + Number(m.cost ?? 0), 0);

    return {
      activeFleet,
      totalFleet: vehicles.length,
      criticalBins,
      totalBins: containers.length,
      activeRoutes,
      totalRoutes: routes.length,
      efficiency,
      monthlyCost: Math.round(fuelTotal + maintTotal),
    };
  }, [vehicles, containers, routes, fuelLogs, maintenance]);

  const fleetBreakdownData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of vehicles) {
      counts[v.status] = (counts[v.status] ?? 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [vehicles]);

  const fuelChartData = useMemo(() => {
    return fuelLogs
      .slice(0, 8)
      .reverse()
      .map((f) => ({
        plate: f.vehicle?.plateNumber ?? f.vehicleId.slice(0, 6),
        liters: Number(f.liters),
        cost: Number(f.cost),
      }));
  }, [fuelLogs]);

  const gridStroke = theme === 'dark' ? '#1c4b43' : '#d1fae5';
  const axisColor = theme === 'dark' ? '#a7f3d0' : '#47625b';

  return (
    <div className="space-y-6">
      {/* Eco-Municipal Clean-City Hero Banner */}
      <section className="rounded-3xl border border-emerald-200/80 dark:border-pine-700 bg-gradient-to-r from-emerald-50 via-white to-sky-50 dark:from-pine-900 dark:via-pine-900 dark:to-pine-800 p-5 lg:p-6 shadow-civic overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100/90 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
              <Leaf className="w-3.5 h-3.5" />
              <span>Casablanca Clean-City Telemetry</span>
            </div>

            <div>
              <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight text-eco-forest dark:text-emerald-50">
                {t.dashboard.title}
              </h1>
              <p className="text-sm text-eco-muted dark:text-emerald-200/75 mt-1">
                {t.dashboard.subtitle}
              </p>
            </div>

            {/* Live Operational Status Pills + Quick Actions */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                to="/tracking"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-600 to-sky-600 text-white hover:from-emerald-500 hover:to-sky-500 shadow-civic transition-all"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{t.dashboard.openFullMap}</span>
              </Link>
              <Link
                to="/routes"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-pine-800 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-pine-700 hover:bg-emerald-50 dark:hover:bg-pine-700 transition-colors"
              >
                <Route className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                <span>{t.nav.routes}</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30">
                <Truck className="w-3.5 h-3.5" />
                {kpis.activeFleet} {t.tracking.activeUnits}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <img
              src="/assets/hero-swis-eco.svg"
              alt="SWIS Eco-Civic waste collection truck and smart recycling bins"
              className="w-full h-44 lg:h-48 object-cover rounded-2xl border border-sky-200/80 dark:border-pine-700 shadow-civic"
            />
          </div>
        </div>
      </section>

      {/* 5 Executive KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          icon={<Truck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
          label={t.dashboard.kpiActiveFleet}
          value={`${kpis.activeFleet} / ${kpis.totalFleet}`}
          accent="emerald"
        />
        <KpiCard
          icon={<Trash2 className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
          label={t.dashboard.kpiCriticalBins}
          value={`${kpis.criticalBins} / ${kpis.totalBins}`}
          accent="rose"
        />
        <KpiCard
          icon={<Route className="w-5 h-5 text-sky-600 dark:text-sky-400" />}
          label={t.dashboard.kpiActiveRoutes}
          value={`${kpis.activeRoutes} / ${kpis.totalRoutes}`}
          accent="sky"
        />
        <KpiCard
          icon={<Gauge className="w-5 h-5 text-teal-600 dark:text-teal-400" />}
          label={t.dashboard.kpiEfficiency}
          value={`${kpis.efficiency}%`}
          accent="teal"
        />
        <KpiCard
          icon={<Coins className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
          label={t.dashboard.kpiMonthlyCost}
          value={`${kpis.monthlyCost.toLocaleString()} MAD`}
          accent="amber"
        />
      </div>

      {/* AI Operations & Dispatch Advisor + Live Map Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* AI Advisor Panel */}
        <section className="xl:col-span-7 rounded-2xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-5 shadow-civic flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-100 to-sky-100 dark:from-emerald-500/20 dark:to-sky-500/20 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center">
                <Bot className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
              </div>
              <div>
                <h2 className="font-bold text-sm flex flex-wrap items-center gap-2">
                  {t.dashboard.aiTitle}
                  {advisor && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30">
                      <Sparkles className="w-3 h-3" />
                      {advisor.modelLabel}
                    </span>
                  )}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void runAdvisor()}
              disabled={advisorLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-200 dark:border-pine-700 bg-eco-mist dark:bg-pine-800 hover:bg-emerald-100/70 dark:hover:bg-pine-700 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${advisorLoading ? 'animate-spin' : ''}`} />
              <span>{advisorLoading ? t.dashboard.aiAnalyzing : t.dashboard.aiRefresh}</span>
            </button>
          </div>

          {advisor && (
            <>
              <p className="text-xs leading-relaxed text-eco-forest dark:text-emerald-100 bg-gradient-to-r from-emerald-50/80 to-sky-50/70 dark:from-pine-800/90 dark:to-pine-800/60 border border-emerald-200/70 dark:border-pine-700 rounded-xl p-3.5 mb-4">
                {advisor.summary}
              </p>

              <div className="space-y-2.5 flex-1">
                {advisor.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      rec.severity === 'critical'
                        ? 'bg-rose-50/80 border-rose-200 dark:bg-rose-500/10 dark:border-rose-500/30'
                        : rec.severity === 'warning'
                          ? 'bg-amber-50/80 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30'
                          : 'bg-sky-50/80 border-sky-200 dark:bg-sky-500/10 dark:border-sky-500/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-bold">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            rec.severity === 'critical'
                              ? 'text-rose-600 dark:text-rose-400'
                              : rec.severity === 'warning'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-sky-600 dark:text-sky-400'
                          }`}
                        />
                        <span>{rec.title}</span>
                      </div>
                      <p className="text-[11px] text-eco-muted dark:text-emerald-100/80 mt-1 leading-relaxed">
                        {rec.detail}
                      </p>
                    </div>
                    {rec.targetPath && rec.actionLabel && (
                      <Link
                        to={rec.targetPath}
                        className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-bold bg-white dark:bg-pine-900 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-pine-700 hover:border-emerald-400 transition-colors"
                      >
                        <span>{rec.actionLabel}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        {/* Live Map Preview */}
        <section className="xl:col-span-5 rounded-2xl border border-sky-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-5 shadow-civic flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-bold text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              {t.dashboard.livePreview}
            </h2>
            <Link
              to="/tracking"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              <span>{t.dashboard.openFullMap}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="flex-1">
            <CasablancaMap
              positions={Object.values(positions)}
              trails={trails}
              containers={containers}
              theme={theme}
              compact
            />
          </div>
        </section>
      </div>

      {/* Recharts Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Daily Tonnage Collected */}
        <div className="rounded-2xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-5 shadow-civic">
          <h3 className="text-sm font-bold mb-4">{t.dashboard.tonnageChart}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DAILY_TONNAGE}>
                <defs>
                  <linearGradient id="tonnageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={11} />
                <YAxis stroke={axisColor} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0d2824' : '#ffffff',
                    borderColor: gridStroke,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="tons"
                  stroke="#059669"
                  strokeWidth={2.5}
                  fill="url(#tonnageGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fleet Status Breakdown */}
        <div className="rounded-2xl border border-emerald-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-5 shadow-civic">
          <h3 className="text-sm font-bold mb-4">{t.dashboard.fleetBreakdown}</h3>
          <div className="h-56 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={fleetBreakdownData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={4}
                >
                  {fleetBreakdownData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={FLEET_COLORS[entry.name] ?? '#0ea5e9'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0d2824' : '#ffffff',
                    borderColor: gridStroke,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-1">
            {fleetBreakdownData.map((entry) => (
              <div key={entry.name} className="flex items-center gap-1.5 text-[11px]">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: FLEET_COLORS[entry.name] ?? '#0ea5e9' }}
                />
                <span>
                  {entry.name}: <strong>{entry.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Fuel Consumption Trend */}
        <div className="rounded-2xl border border-sky-200/80 dark:border-pine-700 bg-white dark:bg-pine-900 p-5 shadow-civic">
          <h3 className="text-sm font-bold mb-4">{t.dashboard.fuelTrend}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fuelChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="plate" stroke={axisColor} fontSize={10} />
                <YAxis stroke={axisColor} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0d2824' : '#ffffff',
                    borderColor: gridStroke,
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="liters" fill="#0284c7" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  accent: 'emerald' | 'rose' | 'sky' | 'teal' | 'amber';
}) {
  const styles = {
    emerald: {
      border: 'border-emerald-200/90 dark:border-emerald-500/30',
      iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    },
    rose: {
      border: 'border-rose-200/90 dark:border-rose-500/30',
      iconBg: 'bg-rose-50 dark:bg-rose-500/15',
    },
    sky: {
      border: 'border-sky-200/90 dark:border-sky-500/30',
      iconBg: 'bg-sky-50 dark:bg-sky-500/15',
    },
    teal: {
      border: 'border-teal-200/90 dark:border-teal-500/30',
      iconBg: 'bg-teal-50 dark:bg-teal-500/15',
    },
    amber: {
      border: 'border-amber-200/90 dark:border-amber-500/30',
      iconBg: 'bg-amber-50 dark:bg-amber-500/15',
    },
  };
  return (
    <div
      className={`rounded-2xl border ${styles[accent].border} bg-white dark:bg-pine-900 p-4 flex items-center gap-3.5 shadow-civic`}
    >
      <div
        className={`w-11 h-11 rounded-xl ${styles[accent].iconBg} flex items-center justify-center shrink-0`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-eco-muted dark:text-emerald-200/70 truncate">
          {label}
        </div>
        <div className="text-xl font-extrabold tracking-tight mt-0.5 text-eco-forest dark:text-emerald-50">
          {value}
        </div>
      </div>
    </div>
  );
}

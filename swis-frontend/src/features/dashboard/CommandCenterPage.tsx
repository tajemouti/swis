import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Coins,
  Gauge,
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
  ACTIVE: '#10b981',
  MAINTENANCE: '#f59e0b',
  OFFLINE: '#64748b',
  RETIRED: '#475569',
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

  const gridStroke = theme === 'dark' ? '#1c2a3e' : '#e2e8f0';
  const axisColor = theme === 'dark' ? '#94a3b8' : '#64748b';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.dashboard.title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          {t.dashboard.subtitle}
        </p>
      </div>

      {/* 5 Executive KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <KpiCard
          icon={<Truck className="w-5 h-5 text-emerald-500" />}
          label={t.dashboard.kpiActiveFleet}
          value={`${kpis.activeFleet} / ${kpis.totalFleet}`}
          accent="emerald"
        />
        <KpiCard
          icon={<Trash2 className="w-5 h-5 text-rose-500" />}
          label={t.dashboard.kpiCriticalBins}
          value={`${kpis.criticalBins} / ${kpis.totalBins}`}
          accent="rose"
        />
        <KpiCard
          icon={<Route className="w-5 h-5 text-cyan-500" />}
          label={t.dashboard.kpiActiveRoutes}
          value={`${kpis.activeRoutes} / ${kpis.totalRoutes}`}
          accent="cyan"
        />
        <KpiCard
          icon={<Gauge className="w-5 h-5 text-indigo-500" />}
          label={t.dashboard.kpiEfficiency}
          value={`${kpis.efficiency}%`}
          accent="indigo"
        />
        <KpiCard
          icon={<Coins className="w-5 h-5 text-amber-500" />}
          label={t.dashboard.kpiMonthlyCost}
          value={`${kpis.monthlyCost.toLocaleString()} MAD`}
          accent="amber"
        />
      </div>

      {/* AI Operations & Dispatch Advisor + Live Map Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* AI Advisor Panel */}
        <section className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <Bot className="w-5 h-5 text-emerald-500" />
              </div>
              <div>
                <h2 className="font-semibold text-sm flex items-center gap-2">
                  {t.dashboard.aiTitle}
                  {advisor && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30">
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-obsidian-700 hover:bg-slate-100 dark:hover:bg-obsidian-800 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${advisorLoading ? 'animate-spin' : ''}`} />
              <span>{advisorLoading ? t.dashboard.aiAnalyzing : t.dashboard.aiRefresh}</span>
            </button>
          </div>

          {advisor && (
            <>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-obsidian-800/70 border border-slate-200 dark:border-obsidian-700 rounded-xl p-3 mb-4">
                {advisor.summary}
              </p>

              <div className="space-y-2.5 flex-1">
                {advisor.recommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      rec.severity === 'critical'
                        ? 'bg-rose-500/10 border-rose-500/30'
                        : rec.severity === 'warning'
                          ? 'bg-amber-500/10 border-amber-500/30'
                          : 'bg-cyan-500/10 border-cyan-500/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold">
                        <AlertTriangle
                          className={`w-3.5 h-3.5 shrink-0 ${
                            rec.severity === 'critical'
                              ? 'text-rose-500'
                              : rec.severity === 'warning'
                                ? 'text-amber-500'
                                : 'text-cyan-500'
                          }`}
                        />
                        <span>{rec.title}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {rec.detail}
                      </p>
                    </div>
                    {rec.targetPath && rec.actionLabel && (
                      <Link
                        to={rec.targetPath}
                        className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-obsidian-900 border border-slate-200 dark:border-obsidian-700 hover:border-emerald-500/50 transition-colors"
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
        <section className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="font-semibold text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-500" />
              {t.dashboard.livePreview}
            </h2>
            <Link
              to="/tracking"
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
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
        <div className="rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 p-5">
          <h3 className="text-sm font-semibold mb-4">{t.dashboard.tonnageChart}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DAILY_TONNAGE}>
                <defs>
                  <linearGradient id="tonnageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="day" stroke={axisColor} fontSize={11} />
                <YAxis stroke={axisColor} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0c131d' : '#ffffff',
                    borderColor: gridStroke,
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="tons"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#tonnageGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Fleet Status Breakdown */}
        <div className="rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 p-5">
          <h3 className="text-sm font-semibold mb-4">{t.dashboard.fleetBreakdown}</h3>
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
                      fill={FLEET_COLORS[entry.name] ?? '#22d3ee'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0c131d' : '#ffffff',
                    borderColor: gridStroke,
                    borderRadius: '10px',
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
                  style={{ backgroundColor: FLEET_COLORS[entry.name] ?? '#22d3ee' }}
                />
                <span>
                  {entry.name}: <strong>{entry.value}</strong>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Fuel Consumption Trend */}
        <div className="rounded-2xl border border-slate-200 dark:border-obsidian-700 bg-white dark:bg-obsidian-900 p-5">
          <h3 className="text-sm font-semibold mb-4">{t.dashboard.fuelTrend}</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={fuelChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="plate" stroke={axisColor} fontSize={10} />
                <YAxis stroke={axisColor} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0c131d' : '#ffffff',
                    borderColor: gridStroke,
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="liters" fill="#06b6d4" radius={[6, 6, 0, 0]} />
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
  accent: 'emerald' | 'rose' | 'cyan' | 'indigo' | 'amber';
}) {
  const ringMap = {
    emerald: 'border-emerald-500/25',
    rose: 'border-rose-500/25',
    cyan: 'border-cyan-500/25',
    indigo: 'border-indigo-500/25',
    amber: 'border-amber-500/25',
  };
  return (
    <div
      className={`rounded-2xl border ${ringMap[accent]} bg-white dark:bg-obsidian-900 p-4 flex items-center gap-3.5 shadow-xs`}
    >
      <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-obsidian-800 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
          {label}
        </div>
        <div className="text-xl font-bold tracking-tight mt-0.5">{value}</div>
      </div>
    </div>
  );
}

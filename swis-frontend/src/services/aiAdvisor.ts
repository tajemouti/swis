import {
  Container,
  MaintenanceRecord,
  RouteRecord,
  Vehicle,
} from '@/shared/types/swis';

export interface AdvisorRecommendation {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  category: 'dispatch' | 'maintenance' | 'efficiency';
  title: string;
  detail: string;
  actionLabel?: string;
  targetPath?: string;
}

export interface AdvisorReport {
  source: 'gemini' | 'heuristic';
  modelLabel: string;
  summary: string;
  generatedAt: string;
  recommendations: AdvisorRecommendation[];
}

interface AdvisorInput {
  vehicles: Vehicle[];
  containers: Container[];
  routes: RouteRecord[];
  maintenance: MaintenanceRecord[];
  lang: 'en' | 'fr';
}

interface AdvisorFunctionResponse {
  source?: 'gemini' | 'fallback';
  configured?: boolean;
  model?: string;
  summary?: string;
}

const AI_ADVISOR_ENDPOINT = '/.netlify/functions/ai-advisor';
const AI_ADVISOR_TIMEOUT_MS = 8000;

export function runHeuristicAdvisor(input: AdvisorInput): AdvisorReport {
  const { vehicles, containers, routes, maintenance, lang } = input;
  const isFr = lang === 'fr';

  const criticalContainers = containers
    .filter((c) => c.status === 'ACTIVE' && c.fillLevel >= 80)
    .sort((a, b) => b.fillLevel - a.fillLevel);

  const damagedContainers = containers.filter((c) => c.status === 'DAMAGED');
  const activeVehicles = vehicles.filter((v) => v.status === 'ACTIVE');
  const inProgressRoutes = routes.filter((r) => r.status === 'IN_PROGRESS');

  const todayStr = new Date().toISOString().slice(0, 10);
  const overdueMaintenance = maintenance.filter(
    (m) => m.status === 'SCHEDULED' && m.scheduledDate.slice(0, 10) < todayStr,
  );
  const activeMaintenance = maintenance.filter((m) => m.status === 'IN_PROGRESS');

  const recommendations: AdvisorRecommendation[] = [];

  // 1. Critical fill-level clusters by zone
  if (criticalContainers.length > 0) {
    const byZone = new Map<string, Container[]>();
    for (const c of criticalContainers) {
      const list = byZone.get(c.zone) ?? [];
      list.push(c);
      byZone.set(c.zone, list);
    }
    const topZones = [...byZone.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 3)
      .map(([zone, list]) => `${zone} (${list.map((c) => `${c.code} ${c.fillLevel}%`).join(', ')})`)
      .join(' • ');

    recommendations.push({
      id: 'rec-critical-dispatch',
      severity: 'critical',
      category: 'dispatch',
      title: isFr
        ? `Collecte prioritaire requise (${criticalContainers.length} conteneurs ≥ 80%)`
        : `Priority Dispatch Required (${criticalContainers.length} containers ≥ 80% full)`,
      detail: isFr
        ? `Zones critiques détectées : ${topZones}. Affectez un compacteur actif sur une tournée express.`
        : `Critical fill clusters detected in ${topZones}. Dispatch an active compactor on an express circuit.`,
      actionLabel: isFr ? 'Planifier une tournée' : 'Plan Express Route',
      targetPath: '/routes',
    });
  }

  // 2. Overdue maintenance alerts
  if (overdueMaintenance.length > 0) {
    const plates = overdueMaintenance
      .map((m) => m.vehicle?.plateNumber ?? m.vehicleId)
      .join(', ');
    recommendations.push({
      id: 'rec-overdue-maint',
      severity: 'warning',
      category: 'maintenance',
      title: isFr
        ? `${overdueMaintenance.length} intervention(s) de maintenance en retard`
        : `${overdueMaintenance.length} Overdue Maintenance Schedule(s)`,
      detail: isFr
        ? `Véhicule(s) concerné(s) : ${plates}. Passez le statut à EN COURS pour éviter une immobilisation imprévue.`
        : `Affected vehicle(s): ${plates}. Transition status to IN_PROGRESS to avoid unplanned roadside downtime.`,
      actionLabel: isFr ? 'Ouvrir la maintenance' : 'Open Maintenance',
      targetPath: '/maintenance',
    });
  }

  // 3. Damaged containers
  if (damagedContainers.length > 0) {
    recommendations.push({
      id: 'rec-damaged-bins',
      severity: 'warning',
      category: 'maintenance',
      title: isFr
        ? `${damagedContainers.length} conteneur(s) endommagé(s) à inspecter`
        : `${damagedContainers.length} Damaged Container(s) Require Field Inspection`,
      detail: isFr
        ? `Codes signalés : ${damagedContainers.map((c) => `${c.code} (${c.zone})`).join(', ')}. Vérifiez les tags RFID et la trappe.`
        : `Flagged units: ${damagedContainers.map((c) => `${c.code} (${c.zone})`).join(', ')}. Verify RFID tags and lid actuators.`,
      actionLabel: isFr ? 'Voir les conteneurs' : 'Inspect Containers',
      targetPath: '/containers',
    });
  }

  // 4. Fleet utilization & spare capacity
  const spareVehicles = Math.max(activeVehicles.length - inProgressRoutes.length, 0);
  recommendations.push({
    id: 'rec-fleet-utilization',
    severity: 'info',
    category: 'efficiency',
    title: isFr
      ? `Capacité de flotte disponible : ${spareVehicles} véhicule(s) en veille`
      : `Fleet Capacity Headroom: ${spareVehicles} Active Unit(s) Ready`,
    detail: isFr
      ? `${activeVehicles.length}/${vehicles.length} véhicules opérationnels, ${inProgressRoutes.length} tournée(s) en cours, ${activeMaintenance.length} en atelier.`
      : `${activeVehicles.length}/${vehicles.length} vehicles operational, ${inProgressRoutes.length} active route(s), ${activeMaintenance.length} in workshop.`,
    actionLabel: isFr ? 'Suivi GPS temps réel' : 'Open Live Map',
    targetPath: '/tracking',
  });

  const summary = isFr
    ? `Analyse opérationnelle Casablanca : ${criticalContainers.length} point(s) de collecte critiques, ${activeVehicles.length} véhicules actifs et ${overdueMaintenance.length} alerte(s) maintenance.`
    : `Casablanca Ops Snapshot: ${criticalContainers.length} critical container(s) above 80% fill, ${activeVehicles.length} active fleet units, and ${overdueMaintenance.length} overdue maintenance alert(s).`;

  return {
    source: 'heuristic',
    modelLabel: isFr ? 'Moteur Heuristique SWIS' : 'SWIS Heuristic Engine',
    summary,
    generatedAt: new Date().toISOString(),
    recommendations,
  };
}

export async function generateAdvisorReport(input: AdvisorInput): Promise<AdvisorReport> {
  const heuristic = runHeuristicAdvisor(input);

  const todayStr = new Date().toISOString().slice(0, 10);
  const critical = input.containers.filter((c) => c.status === 'ACTIVE' && c.fillLevel >= 80);
  const topCriticalZones = Array.from(new Set(critical.map((c) => c.zone))).slice(0, 4);

  const snapshot = {
    activeVehicles: input.vehicles.filter((v) => v.status === 'ACTIVE').length,
    totalVehicles: input.vehicles.length,
    criticalContainers: critical.length,
    damagedContainers: input.containers.filter((c) => c.status === 'DAMAGED').length,
    totalContainers: input.containers.length,
    inProgressRoutes: input.routes.filter((r) => r.status === 'IN_PROGRESS').length,
    openMaintenance: input.maintenance.filter((m) => m.status !== 'COMPLETED').length,
    overdueMaintenance: input.maintenance.filter(
      (m) => m.status === 'SCHEDULED' && m.scheduledDate.slice(0, 10) < todayStr,
    ).length,
    topCriticalZones,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AI_ADVISOR_TIMEOUT_MS);

  try {
    const res = await fetch(AI_ADVISOR_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locale: input.lang,
        snapshot,
      }),
      signal: controller.signal,
    });

    if (!res.ok) return heuristic;

    const json = (await res.json()) as AdvisorFunctionResponse;
    if (json.source !== 'gemini' || !json.configured || !json.summary) {
      return heuristic;
    }

    return {
      ...heuristic,
      source: 'gemini',
      modelLabel: `Gemini (${json.model || 'gemini-2.5-flash'})`,
      summary: json.summary,
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return heuristic;
  } finally {
    clearTimeout(timer);
  }
}

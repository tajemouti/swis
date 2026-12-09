import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Container, VehiclePosition } from '@/shared/types/swis';
import { CASABLANCA_CENTER } from '@/services/demoEngine';
import { ThemeMode } from '@/shared/uiSlice';

interface CasablancaMapProps {
  positions: VehiclePosition[];
  trails: Record<string, Array<[number, number]>>;
  containers: Container[];
  theme: ThemeMode;
  compact?: boolean;
  nearbyCenter?: { lat: number; lng: number } | null;
  nearbyRadius?: number;
  nearbyIds?: Set<string>;
  focusContainerId?: string | null;
  onMapClick?: (lat: number, lng: number) => void;
}

function getContainerColor(fillLevel: number): string {
  if (fillLevel >= 80) return '#f43f5e'; // rose-500
  if (fillLevel >= 50) return '#f59e0b'; // amber-500
  return '#10b981'; // emerald-500
}

function createVehicleIcon(pos: VehiclePosition): L.DivIcon {
  return L.divIcon({
    className: 'swis-vehicle-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
        <div class="swis-pulse-ring" style="position:absolute;inset:2px;border-radius:9999px;border:2px solid #06b6d4;opacity:0.7;"></div>
        <div style="width:26px;height:26px;border-radius:9999px;background:#0f172a;border:2px solid #22d3ee;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(6,182,212,0.45);transform:rotate(${pos.heading}deg);">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="#22d3ee">
            <path d="M12 2L19 21L12 17L5 21L12 2Z" />
          </svg>
        </div>
      </div>
    `,
  });
}

function createContainerIcon(c: Container, highlighted: boolean): L.DivIcon {
  const color = getContainerColor(c.fillLevel);
  const ring = highlighted ? `box-shadow:0 0 0 4px rgba(34,211,238,0.65);` : '';
  return L.divIcon({
    className: 'swis-container-marker',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `
      <div style="width:22px;height:22px;border-radius:6px;background:${color};border:2px solid #0f172a;display:flex;align-items:center;justify-content:center;color:#fff;font-size:9px;font-weight:700;${ring}">
        ${c.fillLevel}
      </div>
    `,
  });
}

export function CasablancaMap({
  positions,
  trails,
  containers,
  theme,
  compact = false,
  nearbyCenter = null,
  nearbyRadius = 1000,
  nearbyIds,
  focusContainerId = null,
  onMapClick,
}: CasablancaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const vehicleLayerRef = useRef<L.LayerGroup | null>(null);
  const trailLayerRef = useRef<L.LayerGroup | null>(null);
  const containerLayerRef = useRef<L.LayerGroup | null>(null);
  const radiusLayerRef = useRef<L.LayerGroup | null>(null);
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: CASABLANCA_CENTER,
      zoom: compact ? 12 : 13,
      zoomControl: !compact,
      attributionControl: true,
    });

    trailLayerRef.current = L.layerGroup().addTo(map);
    radiusLayerRef.current = L.layerGroup().addTo(map);
    containerLayerRef.current = L.layerGroup().addTo(map);
    vehicleLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onMapClickRef.current?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [compact]);

  // Switch tile layer when theme changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    tileLayerRef.current = L.tileLayer(url, {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap &copy; CARTO',
    }).addTo(map);
  }, [theme]);

  // Render vehicles & breadcrumb trails
  useEffect(() => {
    const vLayer = vehicleLayerRef.current;
    const tLayer = trailLayerRef.current;
    if (!vLayer || !tLayer) return;

    vLayer.clearLayers();
    tLayer.clearLayers();

    for (const pos of positions) {
      const trail = trails[pos.vehicleId];
      if (trail && trail.length > 1) {
        L.polyline(trail, {
          color: '#22d3ee',
          weight: 2.5,
          opacity: 0.55,
          dashArray: '4 6',
        }).addTo(tLayer);
      }

      const marker = L.marker([pos.latitude, pos.longitude], {
        icon: createVehicleIcon(pos),
      });

      marker.bindPopup(`
        <div style="min-width:165px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;font-size:13px;color:#22d3ee;">${pos.plateNumber ?? pos.vehicleId}</div>
          <div>Driver: <strong>${pos.driverName ?? 'Assigned Crew'}</strong></div>
          <div>Speed: <strong>${Math.round(pos.speed)} km/h</strong> &bull; Hdg ${pos.heading}&deg;</div>
          <div>Status: <strong>${pos.status ?? 'ACTIVE'}</strong></div>
          <div style="font-size:10px;opacity:0.7;margin-top:3px;">${pos.latitude.toFixed(4)}, ${pos.longitude.toFixed(4)}</div>
        </div>
      `);

      marker.addTo(vLayer);
    }
  }, [positions, trails]);

  // Render smart containers
  useEffect(() => {
    const cLayer = containerLayerRef.current;
    if (!cLayer) return;

    cLayer.clearLayers();

    for (const c of containers) {
      const highlighted = nearbyIds ? nearbyIds.has(c.id) : false;
      const marker = L.marker([c.latitude, c.longitude], {
        icon: createContainerIcon(c, highlighted),
      });

      marker.bindPopup(`
        <div style="min-width:160px;font-size:12px;line-height:1.45;">
          <div style="font-weight:700;font-size:13px;">${c.code}</div>
          <div>District: <strong>${c.zone}</strong></div>
          <div>Type: <strong>${c.wasteType}</strong></div>
          <div>Fill Level: <strong style="color:${getContainerColor(c.fillLevel)};">${c.fillLevel}%</strong> (${c.capacityLiters}L)</div>
          <div>Status: <strong>${c.status}</strong></div>
        </div>
      `);

      marker.addTo(cLayer);
    }
  }, [containers, nearbyIds]);

  // Render Spatial Radius Search circle
  useEffect(() => {
    const rLayer = radiusLayerRef.current;
    if (!rLayer) return;

    rLayer.clearLayers();
    if (!nearbyCenter) return;

    L.circle([nearbyCenter.lat, nearbyCenter.lng], {
      radius: nearbyRadius,
      color: '#10b981',
      fillColor: '#10b981',
      fillOpacity: 0.14,
      weight: 2,
      dashArray: '6 4',
    }).addTo(rLayer);

    L.circleMarker([nearbyCenter.lat, nearbyCenter.lng], {
      radius: 5,
      color: '#10b981',
      fillColor: '#ffffff',
      fillOpacity: 1,
      weight: 2,
    }).addTo(rLayer);
  }, [nearbyCenter, nearbyRadius]);

  // Fly to focused container if requested
  useEffect(() => {
    if (!focusContainerId || !mapRef.current) return;
    const target = containers.find((c) => c.id === focusContainerId);
    if (target) {
      mapRef.current.flyTo([target.latitude, target.longitude], 15, { duration: 0.9 });
    }
  }, [focusContainerId, containers]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-xl overflow-hidden border border-slate-200 dark:border-obsidian-700 ${
        compact ? 'h-64' : 'h-[560px] lg:h-[640px]'
      }`}
    />
  );
}

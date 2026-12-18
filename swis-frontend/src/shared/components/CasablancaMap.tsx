import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, Map as MapIcon } from 'lucide-react';
import { Container, VehiclePosition } from '@/shared/types/swis';
import { CASABLANCA_CENTER } from '@/services/demoEngine';
import { ThemeMode } from '@/shared/uiSlice';

type MapLayerMode = 'street' | 'satellite';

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

const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

const SATELLITE_TILE_URL =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SATELLITE_ATTRIBUTION =
  'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics';

function getContainerColor(fillLevel: number): string {
  if (fillLevel >= 80) return '#e11d48'; // coral-rose
  if (fillLevel >= 50) return '#d97706'; // warm amber
  return '#059669'; // emerald leaf
}

function createVehicleIcon(pos: VehiclePosition): L.DivIcon {
  const flip = pos.heading > 180 ? 'scaleX(-1)' : 'scaleX(1)';
  return L.divIcon({
    className: 'swis-vehicle-marker',
    iconSize: [42, 42],
    iconAnchor: [21, 21],
    html: `
      <div style="position:relative;width:42px;height:42px;display:flex;align-items:center;justify-content:center;">
        <div class="swis-pulse-ring" style="position:absolute;inset:2px;border-radius:9999px;border:2.5px solid #0ea5e9;opacity:0.75;"></div>
        <div style="width:34px;height:34px;border-radius:12px;background:linear-gradient(135deg,#ffffff 0%,#eff8ff 100%);border:2px solid #059669;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 14px rgba(5,150,105,0.32);">
          <svg width="24" height="16" viewBox="0 0 36 22" fill="none" style="transform:${flip};">
            <rect x="2" y="4" width="20" height="12" rx="3" fill="#059669"/>
            <rect x="2" y="11" width="20" height="2.5" fill="#38BDF8"/>
            <path d="M23 7 H30 C32 7 33.5 8.5 34 10.5 L34.5 16 H23 Z" fill="#0284C7"/>
            <rect x="25.5" y="9" width="6" height="4" rx="1" fill="#E0F2FE"/>
            <circle cx="9" cy="17.5" r="3" fill="#0F2922" stroke="#FFFFFF" stroke-width="1"/>
            <circle cx="28" cy="17.5" r="3" fill="#0F2922" stroke="#FFFFFF" stroke-width="1"/>
          </svg>
        </div>
      </div>
    `,
  });
}

function createContainerIcon(c: Container, highlighted: boolean): L.DivIcon {
  const color = getContainerColor(c.fillLevel);
  const ring = highlighted
    ? 'box-shadow:0 0 0 4px rgba(14,165,233,0.55), 0 4px 10px rgba(0,0,0,0.2);'
    : 'box-shadow:0 3px 8px rgba(15,41,34,0.24);';
  return L.divIcon({
    className: 'swis-container-marker',
    iconSize: [28, 32],
    iconAnchor: [14, 16],
    html: `
      <div style="position:relative;width:28px;height:32px;display:flex;flex-direction:column;align-items:center;justify-content:center;">
        <div style="width:24px;height:26px;border-radius:7px;background:#ffffff;border:2px solid ${color};display:flex;flex-direction:column;align-items:center;justify-content:center;${ring}">
          <svg width="14" height="14" viewBox="0 0 20 22" fill="none">
            <rect x="6" y="1" width="8" height="2" rx="1" fill="${color}"/>
            <rect x="3" y="3.5" width="14" height="2.5" rx="1.2" fill="${color}"/>
            <path d="M4.5 7 H15.5 L14.5 19 C14.4 19.8 13.8 20.5 13 20.5 H7 C6.2 20.5 5.6 19.8 5.5 19 Z" fill="${color}" fill-opacity="0.22" stroke="${color}" stroke-width="1.5"/>
          </svg>
          <span style="font-size:8px;font-weight:800;line-height:1;color:${color};margin-top:-1px;">${c.fillLevel}</span>
        </div>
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
  const [mapLayer, setMapLayer] = useState<MapLayerMode>('street');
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

  // Switch between keyless OpenStreetMap Standard and Esri World Imagery Satellite
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const isSatellite = mapLayer === 'satellite';
    tileLayerRef.current = L.tileLayer(isSatellite ? SATELLITE_TILE_URL : OSM_TILE_URL, {
      maxZoom: 19,
      attribution: isSatellite ? SATELLITE_ATTRIBUTION : OSM_ATTRIBUTION,
    }).addTo(map);
  }, [mapLayer]);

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
          color: mapLayer === 'satellite' ? '#38BDF8' : '#0284C7',
          weight: 3,
          opacity: 0.75,
          dashArray: '5 6',
        }).addTo(tLayer);
      }

      const marker = L.marker([pos.latitude, pos.longitude], {
        icon: createVehicleIcon(pos),
      });

      marker.bindPopup(`
        <div style="min-width:170px;font-size:12px;line-height:1.5;">
          <div style="font-weight:800;font-size:13px;color:#059669;">${pos.plateNumber ?? pos.vehicleId}</div>
          <div>Driver: <strong>${pos.driverName ?? 'Assigned Crew'}</strong></div>
          <div>Speed: <strong>${Math.round(pos.speed)} km/h</strong> &bull; Hdg ${pos.heading}&deg;</div>
          <div>Status: <strong>${pos.status ?? 'ACTIVE'}</strong></div>
          <div style="font-size:10px;opacity:0.7;margin-top:3px;">${pos.latitude.toFixed(4)}, ${pos.longitude.toFixed(4)}</div>
        </div>
      `);

      marker.addTo(vLayer);
    }
  }, [positions, trails, mapLayer]);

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
        <div style="min-width:165px;font-size:12px;line-height:1.5;">
          <div style="font-weight:800;font-size:13px;color:#0284C7;">${c.code}</div>
          <div>District: <strong>${c.zone}</strong></div>
          <div>Category: <strong>${c.wasteType}</strong></div>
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
      color: '#059669',
      fillColor: '#0EA5E9',
      fillOpacity: 0.14,
      weight: 2.5,
      dashArray: '6 4',
    }).addTo(rLayer);

    L.circleMarker([nearbyCenter.lat, nearbyCenter.lng], {
      radius: 5,
      color: '#059669',
      fillColor: '#ffffff',
      fillOpacity: 1,
      weight: 2.5,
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

  // Apply dark-teal CSS filter only to OSM street tiles in dark mode (never to Satellite tiles or markers)
  const osmDarkClass = mapLayer === 'street' && theme === 'dark' ? 'swis-map-osm-dark' : '';

  return (
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-emerald-200/80 dark:border-pine-700 shadow-civic ${
        compact ? 'h-64' : 'h-[560px] lg:h-[640px]'
      }`}
    >
      <div ref={containerRef} className={`w-full h-full ${osmDarkClass}`} />

      {/* Compact Keyless Basemap Switcher (Map Auto Light/Dark vs Esri Satellite) */}
      <div
        className="absolute top-3 right-3 z-[400] inline-flex items-center rounded-xl border border-emerald-200/90 dark:border-pine-700 bg-white/95 dark:bg-pine-900/95 backdrop-blur-md shadow-civic p-0.5 text-[11px] font-bold"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setMapLayer('street')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
            mapLayer === 'street'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-eco-muted dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-pine-800'
          }`}
          title="OpenStreetMap (Auto Light/Dark)"
        >
          <MapIcon className="w-3 h-3" />
          <span>Map</span>
        </button>
        <button
          type="button"
          onClick={() => setMapLayer('satellite')}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg transition-colors ${
            mapLayer === 'satellite'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'text-eco-muted dark:text-emerald-200 hover:bg-sky-50 dark:hover:bg-pine-800'
          }`}
          title="Esri World Imagery Satellite"
        >
          <Layers className="w-3 h-3" />
          <span>Satellite</span>
        </button>
      </div>
    </div>
  );
}

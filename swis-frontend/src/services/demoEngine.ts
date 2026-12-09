import {
  Container,
  ContainerStatus,
  Driver,
  FuelLog,
  MAINTENANCE_ALLOWED_TRANSITIONS,
  MaintenanceRecord,
  MaintenanceStatus,
  MaintenanceType,
  NearbyContainer,
  ROUTE_ALLOWED_TRANSITIONS,
  RouteRecord,
  RouteStatus,
  Shift,
  StopStatus,
  Vehicle,
  VehiclePosition,
  VehicleStatus,
  VehicleType,
  WasteType,
} from '@/shared/types/swis';

const STORAGE_KEY = 'swis_demo_state_v1';

// Exact Casablanca metropolitan simulation bounds from swis-backend/src/features/gps-tracking/gps-simulator.service.ts
export const CASABLANCA_BOUNDS = {
  minLat: 33.52,
  maxLat: 33.6,
  minLng: -7.68,
  maxLng: -7.55,
};

export const CASABLANCA_CENTER: [number, number] = [33.5731, -7.5898];

export interface DemoState {
  vehicleTypes: VehicleType[];
  vehicles: Vehicle[];
  drivers: Driver[];
  fuelLogs: FuelLog[];
  containers: Container[];
  routes: RouteRecord[];
  maintenanceTypes: MaintenanceType[];
  maintenance: MaintenanceRecord[];
  positions: Record<string, VehiclePosition>;
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function buildInitialDemoState(): DemoState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();
  const daysOffset = (d: number) => new Date(now + d * 86400 * 1000).toISOString().slice(0, 10);

  const vehicleTypes: VehicleType[] = [
    { id: 'vt-compactor', name: 'compactor', capacityKg: 14500 },
    { id: 'vt-container-truck', name: 'container-truck', capacityKg: 18000 },
    { id: 'vt-sweeper', name: 'sweeper', capacityKg: 6500 },
  ];

  const vehicles: Vehicle[] = [
    {
      id: 'veh-1',
      plateNumber: '18421-A-6',
      vehicleTypeId: 'vt-compactor',
      vehicleType: vehicleTypes[0],
      status: 'ACTIVE',
      currentMileage: 64280,
      fuelCapacity: 320,
      purchaseDate: '2022-03-15',
      createdAt: hoursAgo(720),
    },
    {
      id: 'veh-2',
      plateNumber: '29304-B-6',
      vehicleTypeId: 'vt-compactor',
      vehicleType: vehicleTypes[0],
      status: 'ACTIVE',
      currentMileage: 51840,
      fuelCapacity: 320,
      purchaseDate: '2023-01-10',
      createdAt: hoursAgo(600),
    },
    {
      id: 'veh-3',
      plateNumber: '44192-A-6',
      vehicleTypeId: 'vt-container-truck',
      vehicleType: vehicleTypes[1],
      status: 'ACTIVE',
      currentMileage: 78110,
      fuelCapacity: 400,
      purchaseDate: '2021-09-20',
      createdAt: hoursAgo(540),
    },
    {
      id: 'veh-4',
      plateNumber: '55018-D-6',
      vehicleTypeId: 'vt-sweeper',
      vehicleType: vehicleTypes[2],
      status: 'ACTIVE',
      currentMileage: 39450,
      fuelCapacity: 210,
      purchaseDate: '2023-06-01',
      createdAt: hoursAgo(480),
    },
    {
      id: 'veh-5',
      plateNumber: '61209-B-6',
      vehicleTypeId: 'vt-compactor',
      vehicleType: vehicleTypes[0],
      status: 'MAINTENANCE',
      currentMileage: 94120,
      fuelCapacity: 320,
      purchaseDate: '2020-11-05',
      createdAt: hoursAgo(420),
    },
    {
      id: 'veh-6',
      plateNumber: '73840-H-6',
      vehicleTypeId: 'vt-container-truck',
      vehicleType: vehicleTypes[1],
      status: 'OFFLINE',
      currentMileage: 112300,
      fuelCapacity: 400,
      purchaseDate: '2019-07-12',
      createdAt: hoursAgo(360),
    },
  ];

  const drivers: Driver[] = [
    {
      id: 'drv-1',
      firstName: 'Youssef',
      lastName: 'Benali',
      licenseNumber: 'MA-CASA-88201',
      licenseExpiry: '2029-05-01',
      phone: '+212 661 204 811',
      status: 'ACTIVE',
    },
    {
      id: 'drv-2',
      firstName: 'Karim',
      lastName: 'El Mansouri',
      licenseNumber: 'MA-CASA-77412',
      licenseExpiry: '2028-11-15',
      phone: '+212 661 982 344',
      status: 'ACTIVE',
    },
    {
      id: 'drv-3',
      firstName: 'Rachid',
      lastName: 'Chraibi',
      licenseNumber: 'MA-CASA-66905',
      licenseExpiry: '2027-08-30',
      phone: '+212 662 319 077',
      status: 'ACTIVE',
    },
    {
      id: 'drv-4',
      firstName: 'Hassan',
      lastName: 'Tazi',
      licenseNumber: 'MA-CASA-54119',
      licenseExpiry: '2030-02-10',
      phone: '+212 663 448 120',
      status: 'ACTIVE',
    },
  ];

  const containers: Container[] = [
    {
      id: 'cnt-1',
      code: 'CASA-MRF-001',
      latitude: 33.5822,
      longitude: -7.6324,
      zone: 'Maarif',
      wasteType: 'HOUSEHOLD',
      fillLevel: 92,
      capacityLiters: 1100,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(26),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-1', containerId: 'cnt-1', tagUid: 'RFID-MRF-001A', isActive: true },
    },
    {
      id: 'cnt-2',
      code: 'CASA-MRF-002',
      latitude: 33.5858,
      longitude: -7.6281,
      zone: 'Maarif',
      wasteType: 'RECYCLABLE',
      fillLevel: 44,
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(8),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-2', containerId: 'cnt-2', tagUid: 'RFID-MRF-002B', isActive: true },
    },
    {
      id: 'cnt-3',
      code: 'CASA-ANF-001',
      latitude: 33.5951,
      longitude: -7.6612,
      zone: 'Anfa',
      wasteType: 'HOUSEHOLD',
      fillLevel: 87,
      capacityLiters: 2400,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(42),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-3', containerId: 'cnt-3', tagUid: 'RFID-ANF-001A', isActive: true },
    },
    {
      id: 'cnt-4',
      code: 'CASA-ANF-002',
      latitude: 33.5914,
      longitude: -7.6548,
      zone: 'Anfa',
      wasteType: 'ORGANIC',
      fillLevel: 63,
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(14),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-4', containerId: 'cnt-4', tagUid: 'RFID-ANF-002B', isActive: true },
    },
    {
      id: 'cnt-5',
      code: 'CASA-ADB-001',
      latitude: 33.5978,
      longitude: -7.6745,
      zone: 'Ain Diab',
      wasteType: 'HOUSEHOLD',
      fillLevel: 84,
      capacityLiters: 2400,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(30),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-5', containerId: 'cnt-5', tagUid: 'RFID-ADB-001A', isActive: true },
    },
    {
      id: 'cnt-6',
      code: 'CASA-ADB-002',
      latitude: 33.5929,
      longitude: -7.6691,
      zone: 'Ain Diab',
      wasteType: 'RECYCLABLE',
      fillLevel: 58,
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(19),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-6', containerId: 'cnt-6', tagUid: 'RFID-ADB-002B', isActive: true },
    },
    {
      id: 'cnt-7',
      code: 'CASA-HHS-001',
      latitude: 33.5536,
      longitude: -7.6682,
      zone: 'Hay Hassani',
      wasteType: 'INDUSTRIAL',
      fillLevel: 95,
      capacityLiters: 3200,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(34),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-7', containerId: 'cnt-7', tagUid: 'RFID-HHS-001A', isActive: true },
    },
    {
      id: 'cnt-8',
      code: 'CASA-HHS-002',
      latitude: 33.5582,
      longitude: -7.6594,
      zone: 'Hay Hassani',
      wasteType: 'ORGANIC',
      fillLevel: 31,
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(10),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-8', containerId: 'cnt-8', tagUid: 'RFID-HHS-002B', isActive: true },
    },
    {
      id: 'cnt-9',
      code: 'CASA-SBN-001',
      latitude: 33.5968,
      longitude: -7.5612,
      zone: 'Sidi Bernoussi',
      wasteType: 'INDUSTRIAL',
      fillLevel: 81,
      capacityLiters: 3200,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(29),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-9', containerId: 'cnt-9', tagUid: 'RFID-SBN-001A', isActive: true },
    },
    {
      id: 'cnt-10',
      code: 'CASA-SBN-002',
      latitude: 33.5892,
      longitude: -7.5688,
      zone: 'Sidi Bernoussi',
      wasteType: 'HOUSEHOLD',
      fillLevel: 26,
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(6),
      status: 'DAMAGED',
      rfidTag: { id: 'rfid-10', containerId: 'cnt-10', tagUid: 'RFID-SBN-002B', isActive: false },
    },
    {
      id: 'cnt-11',
      code: 'CASA-DSL-001',
      latitude: 33.5684,
      longitude: -7.6041,
      zone: 'Derb Sultan',
      wasteType: 'HOUSEHOLD',
      fillLevel: 89,
      capacityLiters: 2400,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(38),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-11', containerId: 'cnt-11', tagUid: 'RFID-DSL-001A', isActive: true },
    },
    {
      id: 'cnt-12',
      code: 'CASA-DSL-002',
      latitude: 33.5719,
      longitude: -7.5975,
      zone: 'Derb Sultan',
      wasteType: 'ORGANIC',
      fillLevel: 49,
      capacityLiters: 1100,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(12),
      status: 'ACTIVE',
      rfidTag: { id: 'rfid-12', containerId: 'cnt-12', tagUid: 'RFID-DSL-002B', isActive: true },
    },
  ];

  const routes: RouteRecord[] = [
    {
      id: 'route-1',
      name: 'Maarif & Anfa Coastal Morning',
      vehicleId: 'veh-1',
      driverId: 'drv-1',
      scheduledDate: daysOffset(0),
      shift: 'MORNING',
      status: 'IN_PROGRESS',
      startTime: hoursAgo(2),
      endTime: null,
      vehicle: { id: 'veh-1', plateNumber: '18421-A-6', status: 'ACTIVE' },
      driver: { id: 'drv-1', firstName: 'Youssef', lastName: 'Benali' },
      stops: [
        {
          id: 'stop-101',
          routeId: 'route-1',
          containerId: 'cnt-1',
          sequenceOrder: 1,
          status: 'COLLECTED',
          arrivedAt: hoursAgo(1.5),
          collectedAt: hoursAgo(1.4),
          container: {
            id: 'cnt-1',
            code: 'CASA-MRF-001',
            zone: 'Maarif',
            latitude: 33.5822,
            longitude: -7.6324,
            fillLevel: 92,
          },
        },
        {
          id: 'stop-102',
          routeId: 'route-1',
          containerId: 'cnt-3',
          sequenceOrder: 2,
          status: 'PENDING',
          container: {
            id: 'cnt-3',
            code: 'CASA-ANF-001',
            zone: 'Anfa',
            latitude: 33.5951,
            longitude: -7.6612,
            fillLevel: 87,
          },
        },
        {
          id: 'stop-103',
          routeId: 'route-1',
          containerId: 'cnt-5',
          sequenceOrder: 3,
          status: 'PENDING',
          container: {
            id: 'cnt-5',
            code: 'CASA-ADB-001',
            zone: 'Ain Diab',
            latitude: 33.5978,
            longitude: -7.6745,
            fillLevel: 84,
          },
        },
      ],
    },
    {
      id: 'route-2',
      name: 'Derb Sultan & Hay Hassani Evening',
      vehicleId: 'veh-2',
      driverId: 'drv-2',
      scheduledDate: daysOffset(0),
      shift: 'EVENING',
      status: 'PLANNED',
      startTime: null,
      endTime: null,
      vehicle: { id: 'veh-2', plateNumber: '29304-B-6', status: 'ACTIVE' },
      driver: { id: 'drv-2', firstName: 'Karim', lastName: 'El Mansouri' },
      stops: [
        {
          id: 'stop-201',
          routeId: 'route-2',
          containerId: 'cnt-11',
          sequenceOrder: 1,
          status: 'PENDING',
          container: {
            id: 'cnt-11',
            code: 'CASA-DSL-001',
            zone: 'Derb Sultan',
            latitude: 33.5684,
            longitude: -7.6041,
            fillLevel: 89,
          },
        },
        {
          id: 'stop-202',
          routeId: 'route-2',
          containerId: 'cnt-7',
          sequenceOrder: 2,
          status: 'PENDING',
          container: {
            id: 'cnt-7',
            code: 'CASA-HHS-001',
            zone: 'Hay Hassani',
            latitude: 33.5536,
            longitude: -7.6682,
            fillLevel: 95,
          },
        },
      ],
    },
    {
      id: 'route-3',
      name: 'Sidi Bernoussi Industrial Sweep',
      vehicleId: 'veh-3',
      driverId: 'drv-3',
      scheduledDate: daysOffset(-1),
      shift: 'MORNING',
      status: 'COMPLETED',
      startTime: hoursAgo(28),
      endTime: hoursAgo(24),
      vehicle: { id: 'veh-3', plateNumber: '44192-A-6', status: 'ACTIVE' },
      driver: { id: 'drv-3', firstName: 'Rachid', lastName: 'Chraibi' },
      stops: [
        {
          id: 'stop-301',
          routeId: 'route-3',
          containerId: 'cnt-9',
          sequenceOrder: 1,
          status: 'COLLECTED',
          arrivedAt: hoursAgo(27),
          collectedAt: hoursAgo(26.8),
          container: {
            id: 'cnt-9',
            code: 'CASA-SBN-001',
            zone: 'Sidi Bernoussi',
            latitude: 33.5968,
            longitude: -7.5612,
            fillLevel: 81,
          },
        },
        {
          id: 'stop-302',
          routeId: 'route-3',
          containerId: 'cnt-12',
          sequenceOrder: 2,
          status: 'COLLECTED',
          arrivedAt: hoursAgo(25.5),
          collectedAt: hoursAgo(25.3),
          container: {
            id: 'cnt-12',
            code: 'CASA-DSL-002',
            zone: 'Derb Sultan',
            latitude: 33.5719,
            longitude: -7.5975,
            fillLevel: 49,
          },
        },
      ],
    },
  ];

  const maintenanceTypes: MaintenanceType[] = [
    { id: 'mt-1', name: 'oil_change', category: 'PREVENTIVE' },
    { id: 'mt-2', name: 'hydraulic_compactor_service', category: 'PREVENTIVE' },
    { id: 'mt-3', name: 'tire_replacement', category: 'CORRECTIVE' },
    { id: 'mt-4', name: 'brake_pad_overhaul', category: 'CORRECTIVE' },
  ];

  const maintenance: MaintenanceRecord[] = [
    {
      id: 'maint-1',
      vehicleId: 'veh-5',
      maintenanceTypeId: 'mt-2',
      status: 'IN_PROGRESS',
      scheduledDate: daysOffset(0),
      completedDate: null,
      cost: null,
      notes: 'Hydraulic ram pressure drop reported on Derb Sultan circuit.',
      vehicle: { id: 'veh-5', plateNumber: '61209-B-6' },
      maintenanceType: maintenanceTypes[1],
    },
    {
      id: 'maint-2',
      vehicleId: 'veh-1',
      maintenanceTypeId: 'mt-1',
      status: 'SCHEDULED',
      scheduledDate: daysOffset(2),
      completedDate: null,
      cost: null,
      notes: 'Scheduled 65,000 km preventive lubrication service.',
      vehicle: { id: 'veh-1', plateNumber: '18421-A-6' },
      maintenanceType: maintenanceTypes[0],
    },
    {
      id: 'maint-3',
      vehicleId: 'veh-3',
      maintenanceTypeId: 'mt-3',
      status: 'COMPLETED',
      scheduledDate: daysOffset(-5),
      completedDate: daysOffset(-4),
      cost: 4800,
      notes: 'Replaced rear dual-axle tires.',
      vehicle: { id: 'veh-3', plateNumber: '44192-A-6' },
      maintenanceType: maintenanceTypes[2],
    },
    {
      id: 'maint-4',
      vehicleId: 'veh-2',
      maintenanceTypeId: 'mt-4',
      status: 'SCHEDULED',
      scheduledDate: daysOffset(-1), // overdue for AI advisor alert!
      completedDate: null,
      cost: null,
      notes: 'Overdue front brake pad wear inspection.',
      vehicle: { id: 'veh-2', plateNumber: '29304-B-6' },
      maintenanceType: maintenanceTypes[3],
    },
  ];

  const fuelLogs: FuelLog[] = [
    {
      id: 'fuel-1',
      vehicleId: 'veh-1',
      vehicle: { id: 'veh-1', plateNumber: '18421-A-6' },
      liters: 185.5,
      cost: 2411.5,
      odometerReading: 64120,
      loggedAt: hoursAgo(36),
    },
    {
      id: 'fuel-2',
      vehicleId: 'veh-2',
      vehicle: { id: 'veh-2', plateNumber: '29304-B-6' },
      liters: 162.0,
      cost: 2106.0,
      odometerReading: 51690,
      loggedAt: hoursAgo(24),
    },
    {
      id: 'fuel-3',
      vehicleId: 'veh-3',
      vehicle: { id: 'veh-3', plateNumber: '44192-A-6' },
      liters: 230.0,
      cost: 2990.0,
      odometerReading: 77950,
      loggedAt: hoursAgo(18),
    },
    {
      id: 'fuel-4',
      vehicleId: 'veh-4',
      vehicle: { id: 'veh-4', plateNumber: '55018-D-6' },
      liters: 98.4,
      cost: 1279.2,
      odometerReading: 39340,
      loggedAt: hoursAgo(12),
    },
  ];

  const positions: Record<string, VehiclePosition> = {
    'veh-1': {
      vehicleId: 'veh-1',
      plateNumber: '18421-A-6',
      driverName: 'Youssef Benali',
      status: 'ACTIVE',
      latitude: 33.5865,
      longitude: -7.6382,
      speed: 34,
      heading: 310,
      timestamp: new Date().toISOString(),
    },
    'veh-2': {
      vehicleId: 'veh-2',
      plateNumber: '29304-B-6',
      driverName: 'Karim El Mansouri',
      status: 'ACTIVE',
      latitude: 33.5662,
      longitude: -7.6124,
      speed: 28,
      heading: 225,
      timestamp: new Date().toISOString(),
    },
    'veh-3': {
      vehicleId: 'veh-3',
      plateNumber: '44192-A-6',
      driverName: 'Rachid Chraibi',
      status: 'ACTIVE',
      latitude: 33.5912,
      longitude: -7.5721,
      speed: 42,
      heading: 95,
      timestamp: new Date().toISOString(),
    },
    'veh-4': {
      vehicleId: 'veh-4',
      plateNumber: '55018-D-6',
      driverName: 'Hassan Tazi',
      status: 'ACTIVE',
      latitude: 33.5784,
      longitude: -7.6512,
      speed: 21,
      heading: 15,
      timestamp: new Date().toISOString(),
    },
  };

  return {
    vehicleTypes,
    vehicles,
    drivers,
    fuelLogs,
    containers,
    routes,
    maintenanceTypes,
    maintenance,
    positions,
  };
}

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export class DemoEngine {
  private state: DemoState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): DemoState {
    if (hasLocalStorage()) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          return JSON.parse(raw) as DemoState;
        } catch {
          // Corrupted storage — rebuild cleanly
        }
      }
    }
    const fresh = buildInitialDemoState();
    this.persist(fresh);
    return fresh;
  }

  private persist(next: DemoState): void {
    this.state = next;
    if (hasLocalStorage()) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    }
  }

  reset(): DemoState {
    const fresh = buildInitialDemoState();
    this.persist(fresh);
    return fresh;
  }

  getSnapshot(): DemoState {
    return this.state;
  }

  // --- Vehicles & Fuel ---

  listVehicles() {
    return [...this.state.vehicles];
  }

  listVehicleTypes() {
    return [...this.state.vehicleTypes];
  }

  listDrivers() {
    return [...this.state.drivers];
  }

  createVehicle(input: {
    plateNumber: string;
    vehicleTypeId: string;
    status: VehicleStatus;
    currentMileage: number;
    fuelCapacity: number;
  }): Vehicle {
    const duplicate = this.state.vehicles.find(
      (v) => v.plateNumber.toLowerCase() === input.plateNumber.trim().toLowerCase(),
    );
    if (duplicate) {
      throw new Error(`Vehicle with plate number "${input.plateNumber}" already exists`);
    }
    const vt = this.state.vehicleTypes.find((t) => t.id === input.vehicleTypeId);
    if (!vt) {
      throw new Error('Invalid vehicleTypeId — no matching vehicle type found');
    }
    const created: Vehicle = {
      id: makeId('veh'),
      plateNumber: input.plateNumber.trim().toUpperCase(),
      vehicleTypeId: vt.id,
      vehicleType: vt,
      status: input.status,
      currentMileage: input.currentMileage,
      fuelCapacity: input.fuelCapacity,
      createdAt: new Date().toISOString(),
    };
    const nextPositions = { ...this.state.positions };
    if (created.status === 'ACTIVE') {
      nextPositions[created.id] = {
        vehicleId: created.id,
        plateNumber: created.plateNumber,
        driverName: 'Unassigned',
        status: 'ACTIVE',
        latitude: 33.5731 + (Math.random() - 0.5) * 0.03,
        longitude: -7.5898 + (Math.random() - 0.5) * 0.04,
        speed: 25,
        heading: Math.round(Math.random() * 359),
        timestamp: new Date().toISOString(),
      };
    }
    this.persist({
      ...this.state,
      vehicles: [created, ...this.state.vehicles],
      positions: nextPositions,
    });
    return created;
  }

  updateVehicle(
    id: string,
    patch: Partial<{
      plateNumber: string;
      status: VehicleStatus;
      currentMileage: number;
      fuelCapacity: number;
    }>,
  ): Vehicle {
    const idx = this.state.vehicles.findIndex((v) => v.id === id);
    if (idx === -1) throw new Error('Vehicle not found');
    const updated: Vehicle = { ...this.state.vehicles[idx], ...patch };
    const vehicles = [...this.state.vehicles];
    vehicles[idx] = updated;
    this.persist({ ...this.state, vehicles });
    return updated;
  }

  deleteVehicle(id: string): void {
    const vehicles = this.state.vehicles.filter((v) => v.id !== id);
    const positions = { ...this.state.positions };
    delete positions[id];
    this.persist({ ...this.state, vehicles, positions });
  }

  listFuelLogs(vehicleId?: string): FuelLog[] {
    return vehicleId
      ? this.state.fuelLogs.filter((f) => f.vehicleId === vehicleId)
      : [...this.state.fuelLogs];
  }

  createFuelLog(input: {
    vehicleId: string;
    liters: number;
    cost: number;
    odometerReading: number;
  }): FuelLog {
    const vehicle = this.state.vehicles.find((v) => v.id === input.vehicleId);
    if (!vehicle) throw new Error('Vehicle not found');
    const created: FuelLog = {
      id: makeId('fuel'),
      vehicleId: vehicle.id,
      vehicle: { id: vehicle.id, plateNumber: vehicle.plateNumber },
      liters: input.liters,
      cost: input.cost,
      odometerReading: input.odometerReading,
      loggedAt: new Date().toISOString(),
    };
    const vehicles = this.state.vehicles.map((v) =>
      v.id === vehicle.id && input.odometerReading > v.currentMileage
        ? { ...v, currentMileage: input.odometerReading }
        : v,
    );
    this.persist({
      ...this.state,
      vehicles,
      fuelLogs: [created, ...this.state.fuelLogs],
    });
    return created;
  }

  // --- Containers & Spatial Haversine ---

  listContainers(): Container[] {
    return [...this.state.containers];
  }

  createContainer(input: {
    code: string;
    latitude: number;
    longitude: number;
    zone: string;
    wasteType: WasteType;
    fillLevel: number;
    capacityLiters: number;
    collectionFrequencyDays: number;
    status: ContainerStatus;
  }): Container {
    const duplicate = this.state.containers.find(
      (c) => c.code.toLowerCase() === input.code.trim().toLowerCase(),
    );
    if (duplicate) {
      throw new Error(`Container with code "${input.code}" already exists`);
    }
    const id = makeId('cnt');
    const created: Container = {
      id,
      code: input.code.trim().toUpperCase(),
      latitude: input.latitude,
      longitude: input.longitude,
      zone: input.zone,
      wasteType: input.wasteType,
      fillLevel: input.fillLevel,
      capacityLiters: input.capacityLiters,
      collectionFrequencyDays: input.collectionFrequencyDays,
      lastCollectedAt: null,
      status: input.status,
      rfidTag: {
        id: makeId('rfid'),
        containerId: id,
        tagUid: `RFID-${input.code.trim().toUpperCase()}`,
        isActive: true,
      },
    };
    this.persist({ ...this.state, containers: [created, ...this.state.containers] });
    return created;
  }

  updateContainer(id: string, patch: Partial<Container>): Container {
    const idx = this.state.containers.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Container not found');
    const updated = { ...this.state.containers[idx], ...patch };
    const containers = [...this.state.containers];
    containers[idx] = updated;
    this.persist({ ...this.state, containers });
    return updated;
  }

  deleteContainer(id: string): void {
    const containers = this.state.containers.filter((c) => c.id !== id);
    this.persist({ ...this.state, containers });
  }

  findNearbyContainers(lat: number, lng: number, radiusMeters: number): NearbyContainer[] {
    return this.state.containers
      .map((c) => ({
        id: c.id,
        code: c.code,
        latitude: c.latitude,
        longitude: c.longitude,
        zone: c.zone,
        status: c.status,
        fillLevel: c.fillLevel,
        wasteType: c.wasteType,
        distance_meters: haversineMeters(lat, lng, c.latitude, c.longitude),
      }))
      .filter((row) => row.distance_meters <= radiusMeters)
      .sort((a, b) => a.distance_meters - b.distance_meters);
  }

  // --- Routes & Stops State Machine ---

  listRoutes(): RouteRecord[] {
    return [...this.state.routes];
  }

  createRoute(input: {
    name: string;
    vehicleId: string;
    driverId: string;
    scheduledDate: string;
    shift: Shift;
    stops: string[];
  }): RouteRecord {
    const vehicle = this.state.vehicles.find(
      (v) => v.id === input.vehicleId && v.status === 'ACTIVE',
    );
    if (!vehicle) throw new Error('Invalid vehicleId — no matching active vehicle found');

    const driver = this.state.drivers.find(
      (d) => d.id === input.driverId && d.status === 'ACTIVE',
    );
    if (!driver) throw new Error('Invalid driverId — no matching active driver found');

    if (input.stops.length === 0) throw new Error('A route needs at least one stop');

    const unique = new Set(input.stops);
    if (unique.size !== input.stops.length) {
      throw new Error('A route cannot contain the same container twice');
    }

    const routeId = makeId('route');
    const stops = input.stops.map((cid, index) => {
      const container = this.state.containers.find((c) => c.id === cid);
      if (!container) throw new Error('One or more containerIds in stops do not exist');
      return {
        id: makeId('stop'),
        routeId,
        containerId: cid,
        sequenceOrder: index + 1,
        status: 'PENDING' as StopStatus,
        container: {
          id: container.id,
          code: container.code,
          zone: container.zone,
          latitude: container.latitude,
          longitude: container.longitude,
          fillLevel: container.fillLevel,
        },
      };
    });

    const created: RouteRecord = {
      id: routeId,
      name: input.name,
      vehicleId: vehicle.id,
      driverId: driver.id,
      scheduledDate: input.scheduledDate,
      shift: input.shift,
      status: 'PLANNED',
      startTime: null,
      endTime: null,
      vehicle: { id: vehicle.id, plateNumber: vehicle.plateNumber, status: vehicle.status },
      driver: { id: driver.id, firstName: driver.firstName, lastName: driver.lastName },
      stops,
    };

    this.persist({ ...this.state, routes: [created, ...this.state.routes] });
    return created;
  }

  updateRouteStatus(id: string, nextStatus: RouteStatus): RouteRecord {
    const idx = this.state.routes.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Route not found');
    const current = this.state.routes[idx];
    const allowed = ROUTE_ALLOWED_TRANSITIONS[current.status];
    if (!allowed.includes(nextStatus)) {
      throw new Error(
        `Cannot transition route from ${current.status} to ${nextStatus}. Allowed: ${
          allowed.length ? allowed.join(', ') : 'none (terminal status)'
        }`,
      );
    }

    const now = new Date().toISOString();
    const updated: RouteRecord = {
      ...current,
      status: nextStatus,
      startTime: nextStatus === 'IN_PROGRESS' ? now : current.startTime,
      endTime: nextStatus === 'COMPLETED' || nextStatus === 'CANCELLED' ? now : current.endTime,
    };
    const routes = [...this.state.routes];
    routes[idx] = updated;
    this.persist({ ...this.state, routes });
    return updated;
  }

  updateStopStatus(routeId: string, stopId: string, nextStatus: StopStatus): RouteRecord {
    const rIdx = this.state.routes.findIndex((r) => r.id === routeId);
    if (rIdx === -1) throw new Error('Route not found');
    const route = this.state.routes[rIdx];

    if (route.status !== 'IN_PROGRESS') {
      throw new Error('Stops can only be updated while the route is IN_PROGRESS');
    }

    const sIdx = route.stops.findIndex((s) => s.id === stopId);
    if (sIdx === -1) throw new Error('Stop not found');
    const stop = route.stops[sIdx];

    if (stop.status !== 'PENDING') {
      throw new Error(`Stop is already marked as ${stop.status}`);
    }

    const now = new Date().toISOString();
    const updatedStop = {
      ...stop,
      status: nextStatus,
      arrivedAt: now,
      collectedAt: nextStatus === 'COLLECTED' ? now : null,
    };

    const stops = [...route.stops];
    stops[sIdx] = updatedStop;
    const updatedRoute = { ...route, stops };
    const routes = [...this.state.routes];
    routes[rIdx] = updatedRoute;

    // Also lower container fillLevel when collected
    const containers =
      nextStatus === 'COLLECTED'
        ? this.state.containers.map((c) =>
            c.id === stop.containerId ? { ...c, fillLevel: 8, lastCollectedAt: now } : c,
          )
        : this.state.containers;

    this.persist({ ...this.state, routes, containers });
    return updatedRoute;
  }

  deleteRoute(id: string): void {
    const route = this.state.routes.find((r) => r.id === id);
    if (!route) throw new Error('Route not found');
    if (route.status === 'IN_PROGRESS') {
      throw new Error('Cannot delete a route that is currently in progress');
    }
    this.persist({ ...this.state, routes: this.state.routes.filter((r) => r.id !== id) });
  }

  // --- Maintenance State Machine ---

  listMaintenance(): MaintenanceRecord[] {
    return [...this.state.maintenance];
  }

  listMaintenanceTypes(): MaintenanceType[] {
    return [...this.state.maintenanceTypes];
  }

  createMaintenance(input: {
    vehicleId: string;
    maintenanceTypeId: string;
    scheduledDate: string;
    notes?: string;
  }): MaintenanceRecord {
    const vehicle = this.state.vehicles.find((v) => v.id === input.vehicleId);
    if (!vehicle) throw new Error('Invalid vehicleId — no matching active vehicle found');
    const type = this.state.maintenanceTypes.find((t) => t.id === input.maintenanceTypeId);
    if (!type) throw new Error('Invalid maintenanceTypeId — no matching maintenance type found');

    const created: MaintenanceRecord = {
      id: makeId('maint'),
      vehicleId: vehicle.id,
      maintenanceTypeId: type.id,
      status: 'SCHEDULED',
      scheduledDate: input.scheduledDate,
      completedDate: null,
      cost: null,
      notes: input.notes ?? null,
      vehicle: { id: vehicle.id, plateNumber: vehicle.plateNumber },
      maintenanceType: type,
    };
    this.persist({ ...this.state, maintenance: [created, ...this.state.maintenance] });
    return created;
  }

  updateMaintenanceStatus(
    id: string,
    input: { status: MaintenanceStatus; cost?: number; notes?: string },
  ): MaintenanceRecord {
    const idx = this.state.maintenance.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error('Maintenance record not found');
    const current = this.state.maintenance[idx];

    const allowed = MAINTENANCE_ALLOWED_TRANSITIONS[current.status];
    if (!allowed.includes(input.status)) {
      throw new Error(
        `Cannot transition maintenance from ${current.status} to ${input.status}. Allowed: ${
          allowed.length ? allowed.join(', ') : 'none (terminal status)'
        }`,
      );
    }

    if (input.status === 'COMPLETED' && (input.cost === undefined || Number.isNaN(input.cost))) {
      throw new Error('cost is required when completing a maintenance record');
    }

    const updated: MaintenanceRecord = {
      ...current,
      status: input.status,
      cost: input.status === 'COMPLETED' ? input.cost! : current.cost,
      completedDate:
        input.status === 'COMPLETED' ? new Date().toISOString().slice(0, 10) : current.completedDate,
      notes: input.notes !== undefined ? input.notes : current.notes,
    };
    const maintenance = [...this.state.maintenance];
    maintenance[idx] = updated;
    this.persist({ ...this.state, maintenance });
    return updated;
  }

  // --- Casablanca GPS 3-Second Simulator Tick ---

  getLivePositions(): VehiclePosition[] {
    return Object.values(this.state.positions);
  }

  tickGpsPositions(): VehiclePosition[] {
    const activeVehicles = this.state.vehicles.filter((v) => v.status === 'ACTIVE');
    const nextPositions: Record<string, VehiclePosition> = { ...this.state.positions };
    const now = new Date().toISOString();

    for (const v of activeVehicles) {
      const current = nextPositions[v.id] ?? {
        vehicleId: v.id,
        plateNumber: v.plateNumber,
        driverName: 'Assigned Crew',
        status: 'ACTIVE' as VehicleStatus,
        latitude: 33.5731 + (Math.random() - 0.5) * 0.03,
        longitude: -7.5898 + (Math.random() - 0.5) * 0.04,
        speed: 25,
        heading: Math.round(Math.random() * 359),
        timestamp: now,
      };

      const nextHeading = ((current.heading + (Math.random() * 50 - 25)) % 360 + 360) % 360;
      const nextSpeed = Math.min(Math.max(current.speed + (Math.random() * 16 - 8), 8), 58);

      // Move slightly further per tick so movement is clearly visible on the Casablanca map
      const distanceKm = (nextSpeed * 3) / 3600 * 3.5;
      const headingRad = (nextHeading * Math.PI) / 180;
      const deltaLat = (distanceKm * Math.cos(headingRad)) / 111.32;
      const deltaLng =
        (distanceKm * Math.sin(headingRad)) / (111.32 * Math.cos((current.latitude * Math.PI) / 180));

      const clampedLat = Math.min(
        Math.max(current.latitude + deltaLat, CASABLANCA_BOUNDS.minLat),
        CASABLANCA_BOUNDS.maxLat,
      );
      const clampedLng = Math.min(
        Math.max(current.longitude + deltaLng, CASABLANCA_BOUNDS.minLng),
        CASABLANCA_BOUNDS.maxLng,
      );

      nextPositions[v.id] = {
        ...current,
        plateNumber: v.plateNumber,
        status: v.status,
        latitude: Number(clampedLat.toFixed(6)),
        longitude: Number(clampedLng.toFixed(6)),
        speed: Math.round(nextSpeed),
        heading: Math.round(nextHeading),
        timestamp: now,
      };
    }

    this.state = { ...this.state, positions: nextPositions };
    return Object.values(nextPositions);
  }
}

export const demoEngine = new DemoEngine();

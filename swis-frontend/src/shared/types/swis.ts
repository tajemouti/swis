export type RoleName =
  | 'ADMINISTRATOR'
  | 'OPERATIONS_MANAGER'
  | 'FLEET_SUPERVISOR'
  | 'MAINTENANCE_SUPERVISOR'
  | 'FIELD_CONTROLLER'
  | 'DISPATCHER';

export type VehicleStatus = 'ACTIVE' | 'MAINTENANCE' | 'OFFLINE' | 'RETIRED';
export type DriverStatus = 'ACTIVE' | 'SUSPENDED';
export type ContainerStatus = 'ACTIVE' | 'DAMAGED' | 'REMOVED';
export type WasteType = 'HOUSEHOLD' | 'RECYCLABLE' | 'ORGANIC' | 'INDUSTRIAL';
export type RouteStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type Shift = 'MORNING' | 'EVENING';
export type StopStatus = 'PENDING' | 'COLLECTED' | 'MISSED';
export type MaintenanceCategory = 'PREVENTIVE' | 'CORRECTIVE';
export type MaintenanceStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED';

export type DataMode = 'live' | 'demo';

export interface ApiMeta {
  page: number;
  limit: number;
  total: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: RoleName;
  permissions: string[];
}

export interface VehicleType {
  id: string;
  name: string;
  capacityKg: number;
}

export interface Vehicle {
  id: string;
  plateNumber: string;
  vehicleTypeId: string;
  vehicleType: VehicleType;
  status: VehicleStatus;
  currentMileage: number;
  fuelCapacity: number;
  purchaseDate?: string | null;
  createdAt: string;
}

export interface Driver {
  id: string;
  firstName: string;
  lastName: string;
  licenseNumber: string;
  licenseExpiry: string;
  phone: string;
  status: DriverStatus;
}

export interface FuelLog {
  id: string;
  vehicleId: string;
  vehicle?: { id: string; plateNumber: string };
  liters: number;
  cost: number;
  odometerReading: number;
  loggedAt: string;
}

export interface RfidTag {
  id: string;
  containerId: string;
  tagUid: string;
  isActive: boolean;
}

export interface Container {
  id: string;
  code: string;
  latitude: number;
  longitude: number;
  zone: string;
  wasteType: WasteType;
  fillLevel: number; // 0-100 smart ultrasonic telemetry
  capacityLiters: number;
  collectionFrequencyDays: number;
  lastCollectedAt?: string | null;
  status: ContainerStatus;
  rfidTag?: RfidTag | null;
}

export interface NearbyContainer {
  id: string;
  code: string;
  latitude: number;
  longitude: number;
  zone: string | null;
  status: ContainerStatus;
  fillLevel?: number;
  wasteType?: WasteType;
  distance_meters: number;
}

export interface Stop {
  id: string;
  routeId: string;
  containerId: string;
  sequenceOrder: number;
  status: StopStatus;
  arrivedAt?: string | null;
  collectedAt?: string | null;
  container?: Pick<Container, 'id' | 'code' | 'zone' | 'latitude' | 'longitude' | 'fillLevel'>;
}

export interface RouteRecord {
  id: string;
  name: string;
  vehicleId: string;
  driverId: string;
  scheduledDate: string;
  shift: Shift;
  status: RouteStatus;
  startTime?: string | null;
  endTime?: string | null;
  vehicle?: Pick<Vehicle, 'id' | 'plateNumber' | 'status'>;
  driver?: Pick<Driver, 'id' | 'firstName' | 'lastName'>;
  stops: Stop[];
}

export interface MaintenanceType {
  id: string;
  name: string;
  category: MaintenanceCategory;
}

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  maintenanceTypeId: string;
  status: MaintenanceStatus;
  scheduledDate: string;
  completedDate?: string | null;
  cost?: number | null;
  notes?: string | null;
  performedBy?: string | null;
  vehicle?: Pick<Vehicle, 'id' | 'plateNumber'>;
  maintenanceType?: MaintenanceType;
}

export interface VehiclePosition {
  vehicleId: string;
  plateNumber?: string;
  driverName?: string;
  status?: VehicleStatus;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  timestamp: string;
}

// Exact mirror of swis-backend/prisma/seed.ts RBAC matrix
const MODULES = [
  'users',
  'vehicles',
  'drivers',
  'routes',
  'containers',
  'maintenance',
  'incidents',
  'complaints',
  'reports',
  'audit_logs',
] as const;

const ACTIONS = ['create', 'read', 'update', 'delete'] as const;

const ROLE_MATRIX: Record<RoleName, Record<string, 'full' | 'read'>> = {
  ADMINISTRATOR: Object.fromEntries(MODULES.map((m) => [m, 'full'])) as Record<
    string,
    'full' | 'read'
  >,
  OPERATIONS_MANAGER: {
    users: 'read',
    routes: 'full',
    containers: 'read',
    incidents: 'full',
    complaints: 'full',
    reports: 'full',
    maintenance: 'read',
    vehicles: 'read',
    drivers: 'read',
  },
  FLEET_SUPERVISOR: {
    vehicles: 'full',
    drivers: 'full',
    routes: 'read',
    maintenance: 'read',
    reports: 'read',
  },
  MAINTENANCE_SUPERVISOR: {
    maintenance: 'full',
    vehicles: 'read',
  },
  FIELD_CONTROLLER: {
    incidents: 'full',
    routes: 'read',
    containers: 'read',
    drivers: 'read',
  },
  DISPATCHER: {
    routes: 'full',
    vehicles: 'read',
    drivers: 'read',
    containers: 'read',
    reports: 'read',
  },
};

export function getPermissionsForRole(role: RoleName): string[] {
  const allowed = ROLE_MATRIX[role];
  const perms: string[] = [];
  for (const [module, level] of Object.entries(allowed)) {
    if (level === 'full') {
      for (const action of ACTIONS) {
        perms.push(`${module}.${action}`);
      }
    } else {
      perms.push(`${module}.read`);
    }
  }
  return perms;
}

/**
 * Mirrors backend requirePermission(...perms) AND semantics.
 */
export function hasPermission(userPermissions: string[], ...required: string[]): boolean {
  if (required.length === 0) return true;
  return required.every((perm) => userPermissions.includes(perm));
}

export const ALL_ROLES: RoleName[] = [
  'ADMINISTRATOR',
  'OPERATIONS_MANAGER',
  'FLEET_SUPERVISOR',
  'MAINTENANCE_SUPERVISOR',
  'FIELD_CONTROLLER',
  'DISPATCHER',
];

export const ROUTE_ALLOWED_TRANSITIONS: Record<RouteStatus, RouteStatus[]> = {
  PLANNED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export const MAINTENANCE_ALLOWED_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  SCHEDULED: ['IN_PROGRESS'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
};

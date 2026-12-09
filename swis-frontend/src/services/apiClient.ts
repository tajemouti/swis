import { io, Socket } from 'socket.io-client';
import {
  ApiSuccessResponse,
  Container,
  ContainerStatus,
  DataMode,
  Driver,
  FuelLog,
  MaintenanceRecord,
  MaintenanceStatus,
  MaintenanceType,
  NearbyContainer,
  RouteRecord,
  RouteStatus,
  Shift,
  StopStatus,
  UserProfile,
  Vehicle,
  VehiclePosition,
  VehicleStatus,
  VehicleType,
  WasteType,
} from '@/shared/types/swis';
import { demoEngine } from './demoEngine';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim().replace(/\/+$/, '') ?? '';

class SwisApiClient {
  private mode: DataMode = API_BASE ? 'live' : 'demo';
  private accessToken: string | null = null;
  private socket: Socket | null = null;

  getMode(): DataMode {
    return this.mode;
  }

  getApiBase(): string {
    return API_BASE;
  }

  async detectMode(): Promise<DataMode> {
    if (!API_BASE) {
      this.mode = 'demo';
      return 'demo';
    }
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(`${API_BASE}/health`, { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        this.mode = 'live';
        return 'live';
      }
    } catch {
      // Backend unreachable — gracefully fall back to Interactive Demo Mode
    }
    this.mode = 'demo';
    return 'demo';
  }

  private async liveRequest<T>(path: string, init: RequestInit = {}): Promise<ApiSuccessResponse<T>> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string>),
    };
    if (this.accessToken) {
      headers.Authorization = `Bearer ${this.accessToken}`;
    }

    const res = await fetch(`${API_BASE}/api/v1${path}`, {
      ...init,
      headers,
      credentials: 'include',
    });

    // Attempt silent refresh token rotation on 401
    if (res.status === 401 && path !== '/auth/login' && path !== '/auth/refresh') {
      const refreshed = await this.refreshAccessToken();
      if (refreshed) {
        headers.Authorization = `Bearer ${this.accessToken}`;
        const retry = await fetch(`${API_BASE}/api/v1${path}`, {
          ...init,
          headers,
          credentials: 'include',
        });
        const retryJson = await retry.json();
        if (!retry.ok) {
          throw new Error(retryJson?.error?.message ?? 'API request failed');
        }
        return retryJson as ApiSuccessResponse<T>;
      }
    }

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error?.message ?? `Request failed with status ${res.status}`);
    }
    return json as ApiSuccessResponse<T>;
  }

  async login(email: string, password: string): Promise<{ accessToken: string; user: UserProfile }> {
    const res = await this.liveRequest<{ accessToken: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.accessToken = res.data.accessToken;
    return res.data;
  }

  async refreshAccessToken(): Promise<boolean> {
    if (!API_BASE) return false;
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) return false;
      const json = (await res.json()) as ApiSuccessResponse<{ accessToken: string }>;
      this.accessToken = json.data.accessToken;
      return true;
    } catch {
      return false;
    }
  }

  connectRealtime(onPosition: (pos: VehiclePosition) => void): () => void {
    if (this.mode === 'live' && API_BASE && this.accessToken) {
      this.socket = io(API_BASE, {
        auth: { token: this.accessToken },
        withCredentials: true,
      });
      this.socket.on('vehicle:position', (payload: VehiclePosition) => {
        onPosition(payload);
      });
      return () => {
        this.socket?.disconnect();
        this.socket = null;
      };
    }
    return () => undefined;
  }

  resetDemo(): void {
    demoEngine.reset();
  }

  // --- Vehicles & Fuel ---

  async listVehicles(): Promise<ApiSuccessResponse<Vehicle[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<Vehicle[]>('/vehicles?limit=100');
    }
    const items = demoEngine.listVehicles();
    return { success: true, data: items, meta: { page: 1, limit: 100, total: items.length } };
  }

  async listVehicleTypes(): Promise<ApiSuccessResponse<VehicleType[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<VehicleType[]>('/vehicles/vehicle-types');
    }
    return { success: true, data: demoEngine.listVehicleTypes() };
  }

  async listDrivers(): Promise<ApiSuccessResponse<Driver[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<Driver[]>('/drivers?limit=100');
    }
    const items = demoEngine.listDrivers();
    return { success: true, data: items, meta: { page: 1, limit: 100, total: items.length } };
  }

  async createVehicle(dto: {
    plateNumber: string;
    vehicleTypeId: string;
    status: VehicleStatus;
    currentMileage: number;
    fuelCapacity: number;
  }): Promise<ApiSuccessResponse<Vehicle>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<Vehicle>('/vehicles', {
        method: 'POST',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.createVehicle(dto) };
  }

  async updateVehicle(
    id: string,
    dto: Partial<{
      plateNumber: string;
      status: VehicleStatus;
      currentMileage: number;
      fuelCapacity: number;
    }>,
  ): Promise<ApiSuccessResponse<Vehicle>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<Vehicle>(`/vehicles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.updateVehicle(id, dto) };
  }

  async deleteVehicle(id: string): Promise<void> {
    if (this.mode === 'live' && this.accessToken) {
      await this.liveRequest(`/vehicles/${id}`, { method: 'DELETE' });
      return;
    }
    demoEngine.deleteVehicle(id);
  }

  async listFuelLogs(vehicleId?: string): Promise<ApiSuccessResponse<FuelLog[]>> {
    if (this.mode === 'live' && this.accessToken) {
      const qs = vehicleId ? `?vehicleId=${vehicleId}&limit=100` : '?limit=100';
      return this.liveRequest<FuelLog[]>(`/fuel-logs${qs}`);
    }
    const items = demoEngine.listFuelLogs(vehicleId);
    return { success: true, data: items, meta: { page: 1, limit: 100, total: items.length } };
  }

  async createFuelLog(dto: {
    vehicleId: string;
    liters: number;
    cost: number;
    odometerReading: number;
  }): Promise<ApiSuccessResponse<FuelLog>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<FuelLog>('/fuel-logs', {
        method: 'POST',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.createFuelLog(dto) };
  }

  // --- Containers & Spatial Nearby ---

  async listContainers(): Promise<ApiSuccessResponse<Container[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<Container[]>('/containers?limit=100');
    }
    const items = demoEngine.listContainers();
    return { success: true, data: items, meta: { page: 1, limit: 100, total: items.length } };
  }

  async createContainer(dto: {
    code: string;
    latitude: number;
    longitude: number;
    zone: string;
    wasteType: WasteType;
    fillLevel: number;
    capacityLiters: number;
    collectionFrequencyDays: number;
    status: ContainerStatus;
  }): Promise<ApiSuccessResponse<Container>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<Container>('/containers', {
        method: 'POST',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.createContainer(dto) };
  }

  async updateContainer(id: string, dto: Partial<Container>): Promise<ApiSuccessResponse<Container>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<Container>(`/containers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.updateContainer(id, dto) };
  }

  async deleteContainer(id: string): Promise<void> {
    if (this.mode === 'live' && this.accessToken) {
      await this.liveRequest(`/containers/${id}`, { method: 'DELETE' });
      return;
    }
    demoEngine.deleteContainer(id);
  }

  async findNearbyContainers(
    lat: number,
    lng: number,
    radius: number,
  ): Promise<ApiSuccessResponse<NearbyContainer[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<NearbyContainer[]>(
        `/containers/nearby?lat=${lat}&lng=${lng}&radius=${radius}`,
      );
    }
    return { success: true, data: demoEngine.findNearbyContainers(lat, lng, radius) };
  }

  // --- Routes & Stops ---

  async listRoutes(): Promise<ApiSuccessResponse<RouteRecord[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<RouteRecord[]>('/routes?limit=100');
    }
    const items = demoEngine.listRoutes();
    return { success: true, data: items, meta: { page: 1, limit: 100, total: items.length } };
  }

  async createRoute(dto: {
    name: string;
    vehicleId: string;
    driverId: string;
    scheduledDate: string;
    shift: Shift;
    stops: string[];
  }): Promise<ApiSuccessResponse<RouteRecord>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<RouteRecord>('/routes', {
        method: 'POST',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.createRoute(dto) };
  }

  async updateRouteStatus(id: string, status: RouteStatus): Promise<ApiSuccessResponse<RouteRecord>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<RouteRecord>(`/routes/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    }
    return { success: true, data: demoEngine.updateRouteStatus(id, status) };
  }

  async updateStopStatus(
    routeId: string,
    stopId: string,
    status: StopStatus,
  ): Promise<ApiSuccessResponse<RouteRecord>> {
    if (this.mode === 'live' && this.accessToken) {
      await this.liveRequest(`/routes/${routeId}/stops/${stopId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      return this.liveRequest<RouteRecord>(`/routes/${routeId}`);
    }
    return { success: true, data: demoEngine.updateStopStatus(routeId, stopId, status) };
  }

  async deleteRoute(id: string): Promise<void> {
    if (this.mode === 'live' && this.accessToken) {
      await this.liveRequest(`/routes/${id}`, { method: 'DELETE' });
      return;
    }
    demoEngine.deleteRoute(id);
  }

  // --- Maintenance ---

  async listMaintenance(): Promise<ApiSuccessResponse<MaintenanceRecord[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<MaintenanceRecord[]>('/maintenance?limit=100');
    }
    const items = demoEngine.listMaintenance();
    return { success: true, data: items, meta: { page: 1, limit: 100, total: items.length } };
  }

  async listMaintenanceTypes(): Promise<ApiSuccessResponse<MaintenanceType[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<MaintenanceType[]>('/maintenance/maintenance-types');
    }
    return { success: true, data: demoEngine.listMaintenanceTypes() };
  }

  async createMaintenance(dto: {
    vehicleId: string;
    maintenanceTypeId: string;
    scheduledDate: string;
    notes?: string;
  }): Promise<ApiSuccessResponse<MaintenanceRecord>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<MaintenanceRecord>('/maintenance', {
        method: 'POST',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.createMaintenance(dto) };
  }

  async updateMaintenanceStatus(
    id: string,
    dto: { status: MaintenanceStatus; cost?: number; notes?: string },
  ): Promise<ApiSuccessResponse<MaintenanceRecord>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<MaintenanceRecord>(`/maintenance/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify(dto),
      });
    }
    return { success: true, data: demoEngine.updateMaintenanceStatus(id, dto) };
  }

  // --- Tracking ---

  async getLivePositions(): Promise<ApiSuccessResponse<VehiclePosition[]>> {
    if (this.mode === 'live' && this.accessToken) {
      return this.liveRequest<VehiclePosition[]>('/tracking/live');
    }
    return { success: true, data: demoEngine.getLivePositions() };
  }
}

export const apiClient = new SwisApiClient();

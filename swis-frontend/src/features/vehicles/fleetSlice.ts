import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  Driver,
  FuelLog,
  Vehicle,
  VehicleStatus,
  VehicleType,
} from '@/shared/types/swis';
import { apiClient } from '@/services/apiClient';

interface FleetState {
  vehicles: Vehicle[];
  vehicleTypes: VehicleType[];
  drivers: Driver[];
  fuelLogs: FuelLog[];
  loading: boolean;
  error: string | null;
}

const initialState: FleetState = {
  vehicles: [],
  vehicleTypes: [],
  drivers: [],
  fuelLogs: [],
  loading: false,
  error: null,
};

export const fetchFleetData = createAsyncThunk('fleet/fetchAll', async () => {
  const [vehiclesRes, typesRes, driversRes, fuelRes] = await Promise.all([
    apiClient.listVehicles(),
    apiClient.listVehicleTypes(),
    apiClient.listDrivers(),
    apiClient.listFuelLogs(),
  ]);
  return {
    vehicles: vehiclesRes.data,
    vehicleTypes: typesRes.data,
    drivers: driversRes.data,
    fuelLogs: fuelRes.data,
  };
});

export const createVehicleThunk = createAsyncThunk(
  'fleet/createVehicle',
  async (dto: {
    plateNumber: string;
    vehicleTypeId: string;
    status: VehicleStatus;
    currentMileage: number;
    fuelCapacity: number;
  }) => {
    const res = await apiClient.createVehicle(dto);
    return res.data;
  },
);

export const updateVehicleThunk = createAsyncThunk(
  'fleet/updateVehicle',
  async ({
    id,
    patch,
  }: {
    id: string;
    patch: Partial<{
      plateNumber: string;
      status: VehicleStatus;
      currentMileage: number;
      fuelCapacity: number;
    }>;
  }) => {
    const res = await apiClient.updateVehicle(id, patch);
    return res.data;
  },
);

export const deleteVehicleThunk = createAsyncThunk('fleet/deleteVehicle', async (id: string) => {
  await apiClient.deleteVehicle(id);
  return id;
});

export const createFuelLogThunk = createAsyncThunk(
  'fleet/createFuelLog',
  async (dto: {
    vehicleId: string;
    liters: number;
    cost: number;
    odometerReading: number;
  }) => {
    const res = await apiClient.createFuelLog(dto);
    return res.data;
  },
);

const fleetSlice = createSlice({
  name: 'fleet',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchFleetData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFleetData.fulfilled, (state, action) => {
        state.loading = false;
        state.vehicles = action.payload.vehicles;
        state.vehicleTypes = action.payload.vehicleTypes;
        state.drivers = action.payload.drivers;
        state.fuelLogs = action.payload.fuelLogs;
      })
      .addCase(fetchFleetData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load fleet data';
      })
      .addCase(createVehicleThunk.fulfilled, (state, action) => {
        state.vehicles.unshift(action.payload);
      })
      .addCase(updateVehicleThunk.fulfilled, (state, action) => {
        const idx = state.vehicles.findIndex((v) => v.id === action.payload.id);
        if (idx !== -1) state.vehicles[idx] = action.payload;
      })
      .addCase(deleteVehicleThunk.fulfilled, (state, action) => {
        state.vehicles = state.vehicles.filter((v) => v.id !== action.payload);
      })
      .addCase(createFuelLogThunk.fulfilled, (state, action) => {
        state.fuelLogs.unshift(action.payload);
        const vehicle = state.vehicles.find((v) => v.id === action.payload.vehicleId);
        if (vehicle && action.payload.odometerReading > vehicle.currentMileage) {
          vehicle.currentMileage = action.payload.odometerReading;
        }
      });
  },
});

export default fleetSlice.reducer;

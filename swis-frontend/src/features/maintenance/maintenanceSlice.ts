import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  MaintenanceRecord,
  MaintenanceStatus,
  MaintenanceType,
} from '@/shared/types/swis';
import { apiClient } from '@/services/apiClient';

interface MaintenanceState {
  records: MaintenanceRecord[];
  types: MaintenanceType[];
  loading: boolean;
  error: string | null;
}

const initialState: MaintenanceState = {
  records: [],
  types: [],
  loading: false,
  error: null,
};

export const fetchMaintenance = createAsyncThunk('maintenance/fetchAll', async () => {
  const [recordsRes, typesRes] = await Promise.all([
    apiClient.listMaintenance(),
    apiClient.listMaintenanceTypes(),
  ]);
  return { records: recordsRes.data, types: typesRes.data };
});

export const createMaintenanceThunk = createAsyncThunk(
  'maintenance/create',
  async (dto: {
    vehicleId: string;
    maintenanceTypeId: string;
    scheduledDate: string;
    notes?: string;
  }) => {
    const res = await apiClient.createMaintenance(dto);
    return res.data;
  },
);

export const transitionMaintenanceStatusThunk = createAsyncThunk(
  'maintenance/transitionStatus',
  async ({
    id,
    status,
    cost,
    notes,
  }: {
    id: string;
    status: MaintenanceStatus;
    cost?: number;
    notes?: string;
  }) => {
    const res = await apiClient.updateMaintenanceStatus(id, { status, cost, notes });
    return res.data;
  },
);

const maintenanceSlice = createSlice({
  name: 'maintenance',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchMaintenance.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMaintenance.fulfilled, (state, action) => {
        state.loading = false;
        state.records = action.payload.records;
        state.types = action.payload.types;
      })
      .addCase(fetchMaintenance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load maintenance records';
      })
      .addCase(createMaintenanceThunk.fulfilled, (state, action) => {
        state.records.unshift(action.payload);
      })
      .addCase(transitionMaintenanceStatusThunk.fulfilled, (state, action) => {
        const idx = state.records.findIndex((r) => r.id === action.payload.id);
        if (idx !== -1) state.records[idx] = action.payload;
      });
  },
});

export default maintenanceSlice.reducer;

import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  RouteRecord,
  RouteStatus,
  Shift,
  StopStatus,
} from '@/shared/types/swis';
import { apiClient } from '@/services/apiClient';

interface RoutesState {
  items: RouteRecord[];
  loading: boolean;
  error: string | null;
}

const initialState: RoutesState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchRoutes = createAsyncThunk('routes/fetchAll', async () => {
  const res = await apiClient.listRoutes();
  return res.data;
});

export const createRouteThunk = createAsyncThunk(
  'routes/create',
  async (dto: {
    name: string;
    vehicleId: string;
    driverId: string;
    scheduledDate: string;
    shift: Shift;
    stops: string[];
  }) => {
    const res = await apiClient.createRoute(dto);
    return res.data;
  },
);

export const transitionRouteStatusThunk = createAsyncThunk(
  'routes/transitionStatus',
  async ({ id, status }: { id: string; status: RouteStatus }) => {
    const res = await apiClient.updateRouteStatus(id, status);
    return res.data;
  },
);

export const updateStopStatusThunk = createAsyncThunk(
  'routes/updateStop',
  async ({
    routeId,
    stopId,
    status,
  }: {
    routeId: string;
    stopId: string;
    status: StopStatus;
  }) => {
    const res = await apiClient.updateStopStatus(routeId, stopId, status);
    return res.data;
  },
);

export const deleteRouteThunk = createAsyncThunk('routes/delete', async (id: string) => {
  await apiClient.deleteRoute(id);
  return id;
});

const routesSlice = createSlice({
  name: 'routes',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoutes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoutes.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchRoutes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load routes';
      })
      .addCase(createRouteThunk.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(transitionRouteStatusThunk.fulfilled, (state, action) => {
        const idx = state.items.findIndex((r) => r.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(updateStopStatusThunk.fulfilled, (state, action) => {
        const idx = state.items.findIndex((r) => r.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteRouteThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((r) => r.id !== action.payload);
      });
  },
});

export default routesSlice.reducer;

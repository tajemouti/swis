import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  Container,
  ContainerStatus,
  NearbyContainer,
  WasteType,
} from '@/shared/types/swis';
import { apiClient } from '@/services/apiClient';

interface ContainersState {
  items: Container[];
  nearby: NearbyContainer[];
  nearbyQuery: { lat: number; lng: number; radius: number } | null;
  loading: boolean;
  error: string | null;
}

const initialState: ContainersState = {
  items: [],
  nearby: [],
  nearbyQuery: null,
  loading: false,
  error: null,
};

export const fetchContainers = createAsyncThunk('containers/fetchAll', async () => {
  const res = await apiClient.listContainers();
  return res.data;
});

export const createContainerThunk = createAsyncThunk(
  'containers/create',
  async (dto: {
    code: string;
    latitude: number;
    longitude: number;
    zone: string;
    wasteType: WasteType;
    fillLevel: number;
    capacityLiters: number;
    collectionFrequencyDays: number;
    status: ContainerStatus;
  }) => {
    const res = await apiClient.createContainer(dto);
    return res.data;
  },
);

export const updateContainerThunk = createAsyncThunk(
  'containers/update',
  async ({ id, patch }: { id: string; patch: Partial<Container> }) => {
    const res = await apiClient.updateContainer(id, patch);
    return res.data;
  },
);

export const deleteContainerThunk = createAsyncThunk('containers/delete', async (id: string) => {
  await apiClient.deleteContainer(id);
  return id;
});

export const queryNearbyContainers = createAsyncThunk(
  'containers/nearby',
  async (params: { lat: number; lng: number; radius: number }) => {
    const res = await apiClient.findNearbyContainers(params.lat, params.lng, params.radius);
    return { params, results: res.data };
  },
);

const containersSlice = createSlice({
  name: 'containers',
  initialState,
  reducers: {
    clearNearby(state) {
      state.nearby = [];
      state.nearbyQuery = null;
    },
    updateContainerFillLocal(
      state,
      action: PayloadAction<{ containerId: string; fillLevel: number }>,
    ) {
      const target = state.items.find((c) => c.id === action.payload.containerId);
      if (target) {
        target.fillLevel = action.payload.fillLevel;
        target.lastCollectedAt = new Date().toISOString();
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchContainers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchContainers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchContainers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load containers';
      })
      .addCase(createContainerThunk.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(updateContainerThunk.fulfilled, (state, action) => {
        const idx = state.items.findIndex((c) => c.id === action.payload.id);
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(deleteContainerThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((c) => c.id !== action.payload);
      })
      .addCase(queryNearbyContainers.fulfilled, (state, action) => {
        state.nearbyQuery = action.payload.params;
        state.nearby = action.payload.results;
      });
  },
});

export const { clearNearby, updateContainerFillLocal } = containersSlice.actions;
export default containersSlice.reducer;

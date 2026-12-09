import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { VehiclePosition } from '@/shared/types/swis';
import { apiClient } from '@/services/apiClient';
import { demoEngine } from '@/services/demoEngine';

const MAX_TRAIL_POINTS = 18;

interface TrackingState {
  positions: Record<string, VehiclePosition>;
  trails: Record<string, Array<[number, number]>>;
  simulatorPaused: boolean;
  lastUpdatedAt: string | null;
}

const initialState: TrackingState = {
  positions: {},
  trails: {},
  simulatorPaused: false,
  lastUpdatedAt: null,
};

export const fetchLivePositions = createAsyncThunk('tracking/fetchLive', async () => {
  const res = await apiClient.getLivePositions();
  return res.data;
});

function appendTrail(
  trails: Record<string, Array<[number, number]>>,
  vehicleId: string,
  lat: number,
  lng: number,
) {
  const current = trails[vehicleId] ?? [];
  const last = current[current.length - 1];
  if (last && last[0] === lat && last[1] === lng) return;
  const next = [...current, [lat, lng] as [number, number]];
  trails[vehicleId] = next.slice(-MAX_TRAIL_POINTS);
}

const trackingSlice = createSlice({
  name: 'tracking',
  initialState,
  reducers: {
    receiveLivePosition(state, action: PayloadAction<VehiclePosition>) {
      const pos = action.payload;
      state.positions[pos.vehicleId] = {
        ...state.positions[pos.vehicleId],
        ...pos,
      };
      appendTrail(state.trails, pos.vehicleId, pos.latitude, pos.longitude);
      state.lastUpdatedAt = pos.timestamp;
    },
    tickDemoPositions(state) {
      if (state.simulatorPaused) return;
      const updated = demoEngine.tickGpsPositions();
      for (const pos of updated) {
        state.positions[pos.vehicleId] = pos;
        appendTrail(state.trails, pos.vehicleId, pos.latitude, pos.longitude);
      }
      state.lastUpdatedAt = new Date().toISOString();
    },
    toggleSimulatorPaused(state) {
      state.simulatorPaused = !state.simulatorPaused;
    },
    resetTrails(state) {
      state.trails = {};
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchLivePositions.fulfilled, (state, action) => {
      for (const pos of action.payload) {
        state.positions[pos.vehicleId] = pos;
        appendTrail(state.trails, pos.vehicleId, pos.latitude, pos.longitude);
      }
      state.lastUpdatedAt = new Date().toISOString();
    });
  },
});

export const {
  receiveLivePosition,
  tickDemoPositions,
  toggleSimulatorPaused,
  resetTrails,
} = trackingSlice.actions;
export default trackingSlice.reducer;

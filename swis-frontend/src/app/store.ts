import { configureStore } from '@reduxjs/toolkit';
import authReducer from '@/features/auth/authSlice';
import fleetReducer from '@/features/vehicles/fleetSlice';
import containersReducer from '@/features/containers/containersSlice';
import routesReducer from '@/features/routes-management/routesSlice';
import maintenanceReducer from '@/features/maintenance/maintenanceSlice';
import trackingReducer from '@/features/live-tracking/trackingSlice';
import uiReducer from '@/shared/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    fleet: fleetReducer,
    containers: containersReducer,
    routes: routesReducer,
    maintenance: maintenanceReducer,
    tracking: trackingReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

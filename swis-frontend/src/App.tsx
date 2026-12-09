import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { setDataMode } from '@/features/auth/authSlice';
import { fetchFleetData } from '@/features/vehicles/fleetSlice';
import { fetchContainers } from '@/features/containers/containersSlice';
import { fetchRoutes } from '@/features/routes-management/routesSlice';
import { fetchMaintenance } from '@/features/maintenance/maintenanceSlice';
import {
  fetchLivePositions,
  receiveLivePosition,
  tickDemoPositions,
} from '@/features/live-tracking/trackingSlice';
import { apiClient } from '@/services/apiClient';
import { AppShell } from '@/shared/components/AppShell';
import { CommandCenterPage } from '@/features/dashboard/CommandCenterPage';
import { LiveTrackingPage } from '@/features/live-tracking/LiveTrackingPage';
import { FleetPage } from '@/features/vehicles/FleetPage';
import { ContainersPage } from '@/features/containers/ContainersPage';
import { RoutesPage } from '@/features/routes-management/RoutesPage';
import { MaintenancePage } from '@/features/maintenance/MaintenancePage';

export function App() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((s) => s.auth.mode);

  // Detect Live vs Demo mode and hydrate initial slices
  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const detected = await apiClient.detectMode();
      if (!active) return;
      dispatch(setDataMode(detected));
      void dispatch(fetchFleetData());
      void dispatch(fetchContainers());
      void dispatch(fetchRoutes());
      void dispatch(fetchMaintenance());
      void dispatch(fetchLivePositions());
    }
    void bootstrap();
    return () => {
      active = false;
    };
  }, [dispatch]);

  // Realtime telemetry: Socket.io in live mode, 3-second Casablanca tick in demo mode
  useEffect(() => {
    if (mode === 'live') {
      return apiClient.connectRealtime((pos) => {
        dispatch(receiveLivePosition(pos));
      });
    }

    const interval = window.setInterval(() => {
      dispatch(tickDemoPositions());
    }, 3000);

    return () => window.clearInterval(interval);
  }, [mode, dispatch]);

  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<CommandCenterPage />} />
          <Route path="/tracking" element={<LiveTrackingPage />} />
          <Route path="/fleet" element={<FleetPage />} />
          <Route path="/containers" element={<ContainersPage />} />
          <Route path="/routes" element={<RoutesPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

export default App;

import { beforeEach, describe, expect, it } from 'vitest';
import { DemoEngine, haversineMeters } from '@/services/demoEngine';
import { getPermissionsForRole, hasPermission } from '@/shared/types/swis';
import { runHeuristicAdvisor } from '@/services/aiAdvisor';

describe('SWIS Frontend — DemoEngine, Spatial Filter & RBAC', () => {
  let engine: DemoEngine;

  beforeEach(() => {
    engine = new DemoEngine();
    engine.reset();
  });

  describe('Route state machine & stop guards', () => {
    it('enforces PLANNED -> IN_PROGRESS -> COMPLETED and rejects skipping', () => {
      const planned = engine.listRoutes().find((r) => r.status === 'PLANNED')!;
      expect(planned).toBeDefined();

      // Skipping PLANNED -> COMPLETED must throw
      expect(() => engine.updateRouteStatus(planned.id, 'COMPLETED')).toThrow();

      // PLANNED -> IN_PROGRESS succeeds
      const started = engine.updateRouteStatus(planned.id, 'IN_PROGRESS');
      expect(started.status).toBe('IN_PROGRESS');
      expect(started.startTime).toBeTruthy();

      // IN_PROGRESS -> COMPLETED succeeds
      const completed = engine.updateRouteStatus(planned.id, 'COMPLETED');
      expect(completed.status).toBe('COMPLETED');
      expect(completed.endTime).toBeTruthy();

      // Terminal state rejects any further transition
      expect(() => engine.updateRouteStatus(planned.id, 'CANCELLED')).toThrow();
    });

    it('enforces single-pass stop marking only while route is IN_PROGRESS', () => {
      const planned = engine.listRoutes().find((r) => r.status === 'PLANNED')!;
      const stop = planned.stops[0];

      // Updating stop while PLANNED must throw
      expect(() => engine.updateStopStatus(planned.id, stop.id, 'COLLECTED')).toThrow(
        'IN_PROGRESS',
      );

      // Start route, then collect stop
      engine.updateRouteStatus(planned.id, 'IN_PROGRESS');
      const updatedRoute = engine.updateStopStatus(planned.id, stop.id, 'COLLECTED');
      expect(updatedRoute.stops[0].status).toBe('COLLECTED');

      // Re-marking an already collected stop must throw
      expect(() => engine.updateStopStatus(planned.id, stop.id, 'MISSED')).toThrow(
        'already marked',
      );
    });
  });

  describe('Maintenance state machine', () => {
    it('enforces SCHEDULED -> IN_PROGRESS -> COMPLETED with mandatory cost', () => {
      const scheduled = engine.listMaintenance().find((m) => m.status === 'SCHEDULED')!;
      expect(scheduled).toBeDefined();

      // Cannot skip to COMPLETED
      expect(() =>
        engine.updateMaintenanceStatus(scheduled.id, { status: 'COMPLETED', cost: 500 }),
      ).toThrow();

      // Start maintenance
      const active = engine.updateMaintenanceStatus(scheduled.id, { status: 'IN_PROGRESS' });
      expect(active.status).toBe('IN_PROGRESS');

      // Complete without cost must throw
      expect(() =>
        engine.updateMaintenanceStatus(scheduled.id, { status: 'COMPLETED' }),
      ).toThrow('cost is required');

      // Complete with cost succeeds
      const done = engine.updateMaintenanceStatus(scheduled.id, {
        status: 'COMPLETED',
        cost: 1950,
      });
      expect(done.status).toBe('COMPLETED');
      expect(done.cost).toBe(1950);
    });
  });

  describe('Haversine nearby containers spatial query', () => {
    it('calculates accurate meters and filters containers sorted nearest-first', () => {
      // Exact coordinates of CASA-MRF-001 in Maarif (33.5822, -7.6324)
      const distZero = haversineMeters(33.5822, -7.6324, 33.5822, -7.6324);
      expect(distZero).toBe(0);

      const nearby = engine.findNearbyContainers(33.5822, -7.6324, 1500);
      expect(nearby.length).toBeGreaterThanOrEqual(2);
      expect(nearby[0].code).toBe('CASA-MRF-001');
      expect(nearby[0].distance_meters).toBe(0);

      for (let i = 1; i < nearby.length; i++) {
        expect(nearby[i].distance_meters).toBeGreaterThanOrEqual(nearby[i - 1].distance_meters);
        expect(nearby[i].distance_meters).toBeLessThanOrEqual(1500);
      }
    });
  });

  describe('RBAC permissions (AND semantics)', () => {
    it('matches backend role permissions matrix', () => {
      const adminPerms = getPermissionsForRole('ADMINISTRATOR');
      const dispatcherPerms = getPermissionsForRole('DISPATCHER');
      const maintPerms = getPermissionsForRole('MAINTENANCE_SUPERVISOR');

      expect(hasPermission(adminPerms, 'vehicles.delete', 'maintenance.update')).toBe(true);
      expect(hasPermission(dispatcherPerms, 'routes.create', 'routes.update')).toBe(true);
      expect(hasPermission(dispatcherPerms, 'routes.read', 'vehicles.create')).toBe(false);
      expect(hasPermission(maintPerms, 'maintenance.update', 'vehicles.read')).toBe(true);
      expect(hasPermission(maintPerms, 'routes.create')).toBe(false);
    });
  });

  describe('Deterministic AI Operations Heuristic Advisor', () => {
    it('flags critical containers and overdue maintenance', () => {
      const snapshot = engine.getSnapshot();
      const report = runHeuristicAdvisor({
        vehicles: snapshot.vehicles,
        containers: snapshot.containers,
        routes: snapshot.routes,
        maintenance: snapshot.maintenance,
        lang: 'en',
      });

      expect(report.source).toBe('heuristic');
      expect(report.recommendations.some((r) => r.category === 'dispatch')).toBe(true);
      expect(report.recommendations.some((r) => r.category === 'maintenance')).toBe(true);
    });
  });
});

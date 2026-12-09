import { RouteStatus, StopStatus } from '@prisma/client';
import { NotFoundError, ValidationError } from '@shared/domain/errors/app-error';
import { routesService } from '@features/routes-management/routes.service';
import { routesRepository } from '@features/routes-management/routes.repository';

jest.mock('@features/routes-management/routes.repository', () => ({
  routesRepository: {
    findMany: jest.fn(),
    findById: jest.fn(),
    findVehicleActive: jest.fn(),
    findDriverActive: jest.fn(),
    countContainersExisting: jest.fn(),
    createWithStops: jest.fn(),
    update: jest.fn(),
    updateStatus: jest.fn(),
    softDelete: jest.fn(),
    findStopById: jest.fn(),
    updateStopStatus: jest.fn(),
  },
}));

const mockedRepo = routesRepository as jest.Mocked<typeof routesRepository>;

describe('RoutesService — State Machine & Stop Guards', () => {
  const baseRoute = {
    id: 'route-1',
    name: 'Maarif Morning Circuit',
    vehicleId: 'veh-1',
    driverId: 'drv-1',
    scheduledDate: new Date('2026-07-20'),
    shift: 'MORNING' as const,
    status: RouteStatus.PLANNED,
    startTime: null,
    endTime: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    vehicle: {} as never,
    driver: {} as never,
    stops: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('updateStatus transitions', () => {
    it('allows PLANNED -> IN_PROGRESS', async () => {
      mockedRepo.findById.mockResolvedValue({ ...baseRoute, status: RouteStatus.PLANNED } as never);
      mockedRepo.updateStatus.mockResolvedValue({
        ...baseRoute,
        status: RouteStatus.IN_PROGRESS,
      } as never);

      const result = await routesService.updateStatus('route-1', { status: 'IN_PROGRESS' });

      expect(mockedRepo.updateStatus).toHaveBeenCalledWith('route-1', 'IN_PROGRESS');
      expect(result.status).toBe(RouteStatus.IN_PROGRESS);
    });

    it('allows IN_PROGRESS -> COMPLETED', async () => {
      mockedRepo.findById.mockResolvedValue({
        ...baseRoute,
        status: RouteStatus.IN_PROGRESS,
      } as never);
      mockedRepo.updateStatus.mockResolvedValue({
        ...baseRoute,
        status: RouteStatus.COMPLETED,
      } as never);

      const result = await routesService.updateStatus('route-1', { status: 'COMPLETED' });

      expect(mockedRepo.updateStatus).toHaveBeenCalledWith('route-1', 'COMPLETED');
      expect(result.status).toBe(RouteStatus.COMPLETED);
    });

    it('allows CANCELLED from PLANNED and IN_PROGRESS', async () => {
      for (const initialStatus of [RouteStatus.PLANNED, RouteStatus.IN_PROGRESS]) {
        mockedRepo.findById.mockResolvedValue({ ...baseRoute, status: initialStatus } as never);
        mockedRepo.updateStatus.mockResolvedValue({
          ...baseRoute,
          status: RouteStatus.CANCELLED,
        } as never);

        const result = await routesService.updateStatus('route-1', { status: 'CANCELLED' });
        expect(result.status).toBe(RouteStatus.CANCELLED);
      }
    });

    it('rejects PLANNED -> COMPLETED directly', async () => {
      mockedRepo.findById.mockResolvedValue({ ...baseRoute, status: RouteStatus.PLANNED } as never);

      await expect(
        routesService.updateStatus('route-1', { status: 'COMPLETED' }),
      ).rejects.toThrow(ValidationError);
      expect(mockedRepo.updateStatus).not.toHaveBeenCalled();
    });

    it('rejects transitions out of terminal states COMPLETED and CANCELLED', async () => {
      for (const terminalStatus of [RouteStatus.COMPLETED, RouteStatus.CANCELLED]) {
        mockedRepo.findById.mockResolvedValue({ ...baseRoute, status: terminalStatus } as never);

        await expect(
          routesService.updateStatus('route-1', { status: 'IN_PROGRESS' }),
        ).rejects.toThrow(ValidationError);

        await expect(
          routesService.updateStatus('route-1', { status: 'CANCELLED' }),
        ).rejects.toThrow(ValidationError);
      }
      expect(mockedRepo.updateStatus).not.toHaveBeenCalled();
    });
  });

  describe('updateStopStatus guards', () => {
    it('rejects stop updates when route is not IN_PROGRESS', async () => {
      mockedRepo.findById.mockResolvedValue({ ...baseRoute, status: RouteStatus.PLANNED } as never);

      await expect(
        routesService.updateStopStatus('route-1', 'stop-1', { status: 'COLLECTED' }),
      ).rejects.toThrow(ValidationError);
      expect(mockedRepo.updateStopStatus).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when stop does not belong to route', async () => {
      mockedRepo.findById.mockResolvedValue({
        ...baseRoute,
        status: RouteStatus.IN_PROGRESS,
      } as never);
      mockedRepo.findStopById.mockResolvedValue(null);

      await expect(
        routesService.updateStopStatus('route-1', 'missing-stop', { status: 'COLLECTED' }),
      ).rejects.toThrow(NotFoundError);
    });

    it('enforces single-collection guard (rejects re-marking an already COLLECTED stop)', async () => {
      mockedRepo.findById.mockResolvedValue({
        ...baseRoute,
        status: RouteStatus.IN_PROGRESS,
      } as never);
      mockedRepo.findStopById.mockResolvedValue({
        id: 'stop-1',
        routeId: 'route-1',
        containerId: 'cnt-1',
        sequenceOrder: 1,
        status: StopStatus.COLLECTED,
      } as never);

      await expect(
        routesService.updateStopStatus('route-1', 'stop-1', { status: 'COLLECTED' }),
      ).rejects.toThrow(ValidationError);
      expect(mockedRepo.updateStopStatus).not.toHaveBeenCalled();
    });

    it('marks a PENDING stop as COLLECTED while route is IN_PROGRESS', async () => {
      mockedRepo.findById.mockResolvedValue({
        ...baseRoute,
        status: RouteStatus.IN_PROGRESS,
      } as never);
      mockedRepo.findStopById.mockResolvedValue({
        id: 'stop-1',
        routeId: 'route-1',
        containerId: 'cnt-1',
        sequenceOrder: 1,
        status: StopStatus.PENDING,
      } as never);
      mockedRepo.updateStopStatus.mockResolvedValue({
        id: 'stop-1',
        status: StopStatus.COLLECTED,
      } as never);

      const updated = await routesService.updateStopStatus('route-1', 'stop-1', {
        status: 'COLLECTED',
      });

      expect(mockedRepo.updateStopStatus).toHaveBeenCalledWith('stop-1', 'COLLECTED');
      expect(updated.status).toBe(StopStatus.COLLECTED);
    });
  });

  describe('create validation', () => {
    it('rejects duplicate container IDs in stops', async () => {
      mockedRepo.findVehicleActive.mockResolvedValue({ id: 'veh-1' } as never);
      mockedRepo.findDriverActive.mockResolvedValue({ id: 'drv-1' } as never);

      await expect(
        routesService.create({
          name: 'Dup Route',
          vehicleId: 'veh-1',
          driverId: 'drv-1',
          scheduledDate: new Date('2026-07-20'),
          shift: 'MORNING',
          stops: ['cnt-1', 'cnt-1'],
        }),
      ).rejects.toThrow(ValidationError);
    });
  });
});

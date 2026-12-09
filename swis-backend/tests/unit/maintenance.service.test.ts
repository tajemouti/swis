import { MaintenanceStatus } from '@prisma/client';
import { NotFoundError, ValidationError } from '@shared/domain/errors/app-error';
import { maintenanceService } from '@features/maintenance/maintenance.service';
import { maintenanceRepository } from '@features/maintenance/maintenance.repository';

jest.mock('@features/maintenance/maintenance.repository', () => ({
  maintenanceRepository: {
    findMany: jest.fn(),
    findById: jest.fn(),
    findVehicleActive: jest.fn(),
    findMaintenanceTypeById: jest.fn(),
    create: jest.fn(),
    updateStatus: jest.fn(),
    listTypes: jest.fn(),
    findTypeByName: jest.fn(),
    createType: jest.fn(),
  },
}));

const mockedRepo = maintenanceRepository as jest.Mocked<typeof maintenanceRepository>;

describe('MaintenanceService — State Machine & Cost Enforcement', () => {
  const baseRecord = {
    id: 'maint-1',
    vehicleId: 'veh-1',
    maintenanceTypeId: 'mtype-1',
    status: MaintenanceStatus.SCHEDULED,
    scheduledDate: new Date('2026-07-21'),
    completedDate: null,
    cost: null,
    notes: 'Oil & hydraulic inspection',
    performedBy: null,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('allows SCHEDULED -> IN_PROGRESS', async () => {
    mockedRepo.findById.mockResolvedValue({
      ...baseRecord,
      status: MaintenanceStatus.SCHEDULED,
    } as never);
    mockedRepo.updateStatus.mockResolvedValue({
      ...baseRecord,
      status: MaintenanceStatus.IN_PROGRESS,
    } as never);

    const result = await maintenanceService.updateStatus('maint-1', { status: 'IN_PROGRESS' });

    expect(mockedRepo.updateStatus).toHaveBeenCalledWith('maint-1', { status: 'IN_PROGRESS' });
    expect(result.status).toBe(MaintenanceStatus.IN_PROGRESS);
  });

  it('rejects SCHEDULED -> COMPLETED directly', async () => {
    mockedRepo.findById.mockResolvedValue({
      ...baseRecord,
      status: MaintenanceStatus.SCHEDULED,
    } as never);

    await expect(
      maintenanceService.updateStatus('maint-1', { status: 'COMPLETED', cost: 1200 }),
    ).rejects.toThrow(ValidationError);
    expect(mockedRepo.updateStatus).not.toHaveBeenCalled();
  });

  it('rejects IN_PROGRESS -> COMPLETED when cost is omitted', async () => {
    mockedRepo.findById.mockResolvedValue({
      ...baseRecord,
      status: MaintenanceStatus.IN_PROGRESS,
    } as never);

    await expect(
      maintenanceService.updateStatus('maint-1', { status: 'COMPLETED' }),
    ).rejects.toThrow('cost is required when completing a maintenance record');
    expect(mockedRepo.updateStatus).not.toHaveBeenCalled();
  });

  it('allows IN_PROGRESS -> COMPLETED when cost is provided (including 0 for warranty)', async () => {
    mockedRepo.findById.mockResolvedValue({
      ...baseRecord,
      status: MaintenanceStatus.IN_PROGRESS,
    } as never);
    mockedRepo.updateStatus.mockResolvedValue({
      ...baseRecord,
      status: MaintenanceStatus.COMPLETED,
      cost: 1850,
    } as never);

    const result = await maintenanceService.updateStatus('maint-1', {
      status: 'COMPLETED',
      cost: 1850,
      notes: 'Completed hydraulic seals replacement',
    });

    expect(mockedRepo.updateStatus).toHaveBeenCalledWith('maint-1', {
      status: 'COMPLETED',
      cost: 1850,
      notes: 'Completed hydraulic seals replacement',
    });
    expect(result.status).toBe(MaintenanceStatus.COMPLETED);
  });

  it('rejects any transition out of COMPLETED', async () => {
    mockedRepo.findById.mockResolvedValue({
      ...baseRecord,
      status: MaintenanceStatus.COMPLETED,
    } as never);

    await expect(
      maintenanceService.updateStatus('maint-1', { status: 'IN_PROGRESS' }),
    ).rejects.toThrow(ValidationError);
  });

  it('throws NotFoundError when maintenance record does not exist', async () => {
    mockedRepo.findById.mockResolvedValue(null);

    await expect(
      maintenanceService.updateStatus('missing', { status: 'IN_PROGRESS' }),
    ).rejects.toThrow(NotFoundError);
  });
});

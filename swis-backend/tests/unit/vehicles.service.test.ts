import { ConflictError, NotFoundError, ValidationError } from '@shared/domain/errors/app-error';
import { vehiclesService } from '@features/vehicles/vehicles.service';
import { vehiclesRepository } from '@features/vehicles/vehicles.repository';

jest.mock('@features/vehicles/vehicles.repository', () => ({
  vehiclesRepository: {
    findMany: jest.fn(),
    findById: jest.fn(),
    findByPlateNumber: jest.fn(),
    findVehicleTypeById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    findVehicleTypes: jest.fn(),
    createVehicleType: jest.fn(),
  },
}));

const mockedRepo = vehiclesRepository as jest.Mocked<typeof vehiclesRepository>;

describe('VehiclesService — Uniqueness & Foreign-Key Checks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('throws ConflictError on duplicate plateNumber during create', async () => {
    mockedRepo.findByPlateNumber.mockResolvedValue({
      id: 'veh-existing',
      plateNumber: '12345-A-6',
    } as never);

    await expect(
      vehiclesService.create({
        plateNumber: '12345-A-6',
        vehicleTypeId: 'vtype-1',
        status: 'ACTIVE',
        currentMileage: 12000,
        fuelCapacity: 300,
      }),
    ).rejects.toThrow(ConflictError);
    expect(mockedRepo.create).not.toHaveBeenCalled();
  });

  it('throws ValidationError when vehicleTypeId does not exist during create', async () => {
    mockedRepo.findByPlateNumber.mockResolvedValue(null);
    mockedRepo.findVehicleTypeById.mockResolvedValue(null);

    await expect(
      vehiclesService.create({
        plateNumber: '67890-B-6',
        vehicleTypeId: 'missing-type',
        status: 'ACTIVE',
        currentMileage: 0,
        fuelCapacity: 250,
      }),
    ).rejects.toThrow(ValidationError);
    expect(mockedRepo.create).not.toHaveBeenCalled();
  });

  it('creates vehicle when plateNumber is unique and vehicleTypeId exists', async () => {
    mockedRepo.findByPlateNumber.mockResolvedValue(null);
    mockedRepo.findVehicleTypeById.mockResolvedValue({ id: 'vtype-1', name: 'compactor' } as never);
    mockedRepo.create.mockResolvedValue({
      id: 'veh-new',
      plateNumber: '67890-B-6',
      vehicleTypeId: 'vtype-1',
    } as never);

    const created = await vehiclesService.create({
      plateNumber: '67890-B-6',
      vehicleTypeId: 'vtype-1',
      status: 'ACTIVE',
      currentMileage: 500,
      fuelCapacity: 280,
    });

    expect(created.id).toBe('veh-new');
    expect(mockedRepo.create).toHaveBeenCalledTimes(1);
  });

  it('throws ConflictError when updating plateNumber to another vehicle plate', async () => {
    mockedRepo.findById.mockResolvedValue({ id: 'veh-1', plateNumber: '11111-A-6' } as never);
    mockedRepo.findByPlateNumber.mockResolvedValue({
      id: 'veh-2',
      plateNumber: '22222-A-6',
    } as never);

    await expect(
      vehiclesService.update('veh-1', { plateNumber: '22222-A-6' }),
    ).rejects.toThrow(ConflictError);
  });

  it('throws NotFoundError when deleting a non-existent vehicle', async () => {
    mockedRepo.findById.mockResolvedValue(null);

    await expect(vehiclesService.delete('missing-veh')).rejects.toThrow(NotFoundError);
    expect(mockedRepo.softDelete).not.toHaveBeenCalled();
  });
});

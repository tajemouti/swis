import { ConflictError, NotFoundError, ValidationError } from '@shared/domain/errors/app-error';
import { maintenanceRepository } from './maintenance.repository';
import {
  CreateMaintenanceDto,
  CreateMaintenanceTypeDto,
  ListMaintenanceQueryDto,
  UpdateMaintenanceStatusDto,
} from './maintenance.dto';
import { MaintenanceStatus } from '@prisma/client';

const ALLOWED_TRANSITIONS: Record<MaintenanceStatus, MaintenanceStatus[]> = {
  SCHEDULED: ['IN_PROGRESS'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
};

class MaintenanceService {
  async list(query: ListMaintenanceQueryDto) {
    const { items, total } = await maintenanceRepository.findMany(query);
    return { data: items, meta: { page: query.page, limit: query.limit, total } };
  }

  async getById(id: string) {
    const record = await maintenanceRepository.findById(id);
    if (!record) {
      throw new NotFoundError('Maintenance record');
    }
    return record;
  }

  async create(dto: CreateMaintenanceDto) {
    const vehicle = await maintenanceRepository.findVehicleActive(dto.vehicleId);
    if (!vehicle) {
      throw new ValidationError('Invalid vehicleId — no matching active vehicle found');
    }

    const type = await maintenanceRepository.findMaintenanceTypeById(dto.maintenanceTypeId);
    if (!type) {
      throw new ValidationError('Invalid maintenanceTypeId — no matching maintenance type found');
    }

    return maintenanceRepository.create(dto);
  }

  async updateStatus(id: string, dto: UpdateMaintenanceStatusDto) {
    const record = await this.getById(id);

    const allowed = ALLOWED_TRANSITIONS[record.status];
    if (!allowed.includes(dto.status)) {
      throw new ValidationError(
        `Cannot transition maintenance from ${record.status} to ${dto.status}. Allowed: ${
          allowed.length ? allowed.join(', ') : 'none (terminal status)'
        }`,
      );
    }

    if (dto.status === 'COMPLETED' && dto.cost === undefined) {
      throw new ValidationError('cost is required when completing a maintenance record');
    }

    return maintenanceRepository.updateStatus(id, dto);
  }

  listTypes() {
    return maintenanceRepository.listTypes();
  }

  async createType(dto: CreateMaintenanceTypeDto) {
    const existing = await maintenanceRepository.findTypeByName(dto.name);
    if (existing) {
      throw new ConflictError(`Maintenance type "${dto.name}" already exists`);
    }
    return maintenanceRepository.createType(dto);
  }
}

export const maintenanceService = new MaintenanceService();

import { ValidationError } from '@shared/domain/errors/app-error';
import { fuelLogsRepository } from './fuel-logs.repository';
import { CreateFuelLogDto, ListFuelLogsQueryDto } from './fuel-logs.dto';

class FuelLogsService {
  async list(query: ListFuelLogsQueryDto) {
    const { items, total } = await fuelLogsRepository.findMany(query);
    return { data: items, meta: { page: query.page, limit: query.limit, total } };
  }

  async create(dto: CreateFuelLogDto) {
    const vehicle = await fuelLogsRepository.findVehicleActive(dto.vehicleId);
    if (!vehicle) {
      throw new ValidationError('Invalid vehicleId — no matching active vehicle found');
    }
    return fuelLogsRepository.create(dto);
  }
}

export const fuelLogsService = new FuelLogsService();

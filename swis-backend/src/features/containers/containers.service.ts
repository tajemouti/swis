import { ConflictError, NotFoundError } from '@shared/domain/errors/app-error';
import { containersRepository } from './containers.repository';
import {
  CreateContainerDto,
  CreateRfidTagDto,
  ListContainersQueryDto,
  NearbyQueryDto,
  UpdateContainerDto,
} from './containers.dto';

class ContainersService {
  async list(query: ListContainersQueryDto) {
    const { items, total } = await containersRepository.findMany(query);
    return { data: items, meta: { page: query.page, limit: query.limit, total } };
  }

  async getById(id: string) {
    const container = await containersRepository.findById(id);
    if (!container) {
      throw new NotFoundError('Container');
    }
    return container;
  }

  async create(dto: CreateContainerDto) {
    const existing = await containersRepository.findByCode(dto.code);
    if (existing) {
      throw new ConflictError(`Container with code "${dto.code}" already exists`);
    }
    return containersRepository.create(dto);
  }

  async update(id: string, dto: UpdateContainerDto) {
    await this.getById(id);
    if (dto.code) {
      const existing = await containersRepository.findByCode(dto.code);
      if (existing && existing.id !== id) {
        throw new ConflictError(`Container with code "${dto.code}" already exists`);
      }
    }
    return containersRepository.update(id, dto);
  }

  async delete(id: string) {
    await this.getById(id);
    await containersRepository.softDelete(id);
  }

  async findNearby(query: NearbyQueryDto) {
    return containersRepository.findNearby(query.lat, query.lng, query.radius);
  }

  async attachRfidTag(dto: CreateRfidTagDto) {
    await this.getById(dto.containerId); // throws NotFoundError if container missing

    const existingByUid = await containersRepository.findRfidTagByUid(dto.tagUid);
    if (existingByUid) {
      throw new ConflictError(`RFID tag "${dto.tagUid}" is already assigned to a container`);
    }

    const existingForContainer = await containersRepository.findRfidTagByContainerId(
      dto.containerId,
    );
    if (existingForContainer) {
      throw new ConflictError('This container already has an RFID tag assigned');
    }

    return containersRepository.createRfidTag(dto.containerId, dto.tagUid);
  }

  async setRfidTagActive(tagId: string, isActive: boolean) {
    return containersRepository.updateRfidTag(tagId, isActive);
  }
}

export const containersService = new ContainersService();

import { Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import {
  CreateMaintenanceDto,
  CreateMaintenanceTypeDto,
  ListMaintenanceQueryDto,
  UpdateMaintenanceStatusDto,
} from './maintenance.dto';

export class MaintenanceRepository {
  async findMany(query: ListMaintenanceQueryDto) {
    const where: Prisma.MaintenanceWhereInput = {
      deletedAt: null,
      ...(query.vehicleId && { vehicleId: query.vehicleId }),
      ...(query.status && { status: query.status }),
      ...((query.from || query.to) && {
        scheduledDate: {
          ...(query.from && { gte: query.from }),
          ...(query.to && { lte: query.to }),
        },
      }),
    };

    const [items, total] = await prisma.$transaction([
      prisma.maintenance.findMany({
        where,
        include: {
          vehicle: { select: { id: true, plateNumber: true } },
          maintenanceType: true,
        },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { scheduledDate: 'desc' },
      }),
      prisma.maintenance.count({ where }),
    ]);

    return { items, total };
  }

  findById(id: string) {
    return prisma.maintenance.findFirst({
      where: { id, deletedAt: null },
      include: {
        vehicle: { select: { id: true, plateNumber: true } },
        maintenanceType: true,
        performer: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  create(dto: CreateMaintenanceDto) {
    return prisma.maintenance.create({
      data: dto,
      include: { vehicle: { select: { id: true, plateNumber: true } }, maintenanceType: true },
    });
  }

  updateStatus(id: string, dto: UpdateMaintenanceStatusDto) {
    return prisma.maintenance.update({
      where: { id },
      data: {
        status: dto.status,
        cost: dto.cost,
        notes: dto.notes,
        performedBy: dto.performedBy,
        ...(dto.status === 'COMPLETED' && { completedDate: new Date() }),
      },
    });
  }

  findVehicleActive(vehicleId: string) {
    return prisma.vehicle.findFirst({ where: { id: vehicleId, deletedAt: null } });
  }

  findMaintenanceTypeById(id: string) {
    return prisma.maintenanceType.findUnique({ where: { id } });
  }

  listTypes() {
    return prisma.maintenanceType.findMany({ orderBy: { name: 'asc' } });
  }

  findTypeByName(name: string) {
    return prisma.maintenanceType.findUnique({ where: { name } });
  }

  createType(dto: CreateMaintenanceTypeDto) {
    return prisma.maintenanceType.create({ data: dto });
  }
}

export const maintenanceRepository = new MaintenanceRepository();

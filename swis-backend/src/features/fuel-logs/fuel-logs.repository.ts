import { Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { CreateFuelLogDto, ListFuelLogsQueryDto } from './fuel-logs.dto';

export class FuelLogsRepository {
  async findMany(query: ListFuelLogsQueryDto) {
    const where: Prisma.FuelLogWhereInput = {
      ...(query.vehicleId && { vehicleId: query.vehicleId }),
      ...((query.from || query.to) && {
        loggedAt: {
          ...(query.from && { gte: query.from }),
          ...(query.to && { lte: query.to }),
        },
      }),
    };

    const [items, total] = await prisma.$transaction([
      prisma.fuelLog.findMany({
        where,
        include: { vehicle: { select: { id: true, plateNumber: true } } },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { loggedAt: 'desc' },
      }),
      prisma.fuelLog.count({ where }),
    ]);

    return { items, total };
  }

  create(dto: CreateFuelLogDto) {
    return prisma.fuelLog.create({
      data: dto,
      include: { vehicle: { select: { id: true, plateNumber: true } } },
    });
  }

  findVehicleActive(vehicleId: string) {
    return prisma.vehicle.findFirst({ where: { id: vehicleId, deletedAt: null } });
  }
}

export const fuelLogsRepository = new FuelLogsRepository();

import { Prisma } from '@prisma/client';
import { prisma } from '@config/database';
import { CreateContainerDto, ListContainersQueryDto, UpdateContainerDto } from './containers.dto';

export interface NearbyContainerRow {
  id: string;
  code: string;
  latitude: string;
  longitude: string;
  zone: string | null;
  status: string;
  distance_meters: number;
}

export class ContainersRepository {
  async findMany(query: ListContainersQueryDto) {
    const where: Prisma.ContainerWhereInput = {
      deletedAt: null,
      ...(query.zone && { zone: query.zone }),
      ...(query.status && { status: query.status }),
      ...(query.search && { code: { contains: query.search, mode: 'insensitive' } }),
    };

    const [items, total] = await prisma.$transaction([
      prisma.container.findMany({
        where,
        include: { rfidTag: true },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.container.count({ where }),
    ]);

    return { items, total };
  }

  findById(id: string) {
    return prisma.container.findFirst({
      where: { id, deletedAt: null },
      include: { rfidTag: true },
    });
  }

  findByCode(code: string) {
    return prisma.container.findFirst({ where: { code, deletedAt: null } });
  }

  create(dto: CreateContainerDto) {
    // `geom` is populated automatically by the DB trigger (see
    // prisma/manual-sql/sprint-5-postgis-sync.sql) from latitude/longitude —
    // never written to directly from application code.
    return prisma.container.create({
      data: {
        code: dto.code,
        latitude: dto.latitude,
        longitude: dto.longitude,
        zone: dto.zone,
        capacityLiters: dto.capacityLiters,
        collectionFrequencyDays: dto.collectionFrequencyDays,
        status: dto.status,
      },
      include: { rfidTag: true },
    });
  }

  update(id: string, dto: UpdateContainerDto) {
    return prisma.container.update({
      where: { id },
      data: dto,
      include: { rfidTag: true },
    });
  }

  softDelete(id: string) {
    return prisma.container.update({ where: { id }, data: { deletedAt: new Date() } });
  }

  /**
   * PostGIS spatial query — finds containers within `radiusMeters` of a
   * point, ordered nearest-first. Uses the geography cast so ST_DWithin's
   * distance argument is in meters (not degrees).
   */
  findNearby(lat: number, lng: number, radiusMeters: number): Promise<NearbyContainerRow[]> {
    return prisma.$queryRaw<NearbyContainerRow[]>`
      SELECT
        id,
        code,
        latitude,
        longitude,
        zone,
        status,
        ST_Distance(geom::geography, ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography) AS distance_meters
      FROM containers
      WHERE deleted_at IS NULL
        AND ST_DWithin(
          geom::geography,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radiusMeters}
        )
      ORDER BY distance_meters ASC
      LIMIT 100
    `;
  }

  // --- RFID tags ---

  findRfidTagByUid(tagUid: string) {
    return prisma.rfidTag.findFirst({ where: { tagUid } });
  }

  findRfidTagByContainerId(containerId: string) {
    return prisma.rfidTag.findFirst({ where: { containerId } });
  }

  createRfidTag(containerId: string, tagUid: string) {
    return prisma.rfidTag.create({ data: { containerId, tagUid } });
  }

  updateRfidTag(id: string, isActive: boolean) {
    return prisma.rfidTag.update({ where: { id }, data: { isActive } });
  }
}

export const containersRepository = new ContainersRepository();

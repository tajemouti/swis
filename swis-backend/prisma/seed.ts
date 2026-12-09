import {
  ContainerStatus,
  DriverStatus,
  MaintenanceCategory,
  MaintenanceStatus,
  PrismaClient,
  RoleName,
  RouteStatus,
  Shift,
  StopStatus,
  VehicleStatus,
} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Permission format: "<module>.<action>" — action is one of create, read, update, delete
const MODULES = [
  'users',
  'vehicles',
  'drivers',
  'routes',
  'containers',
  'maintenance',
  'incidents',
  'complaints',
  'reports',
  'audit_logs',
] as const;

const ACTIONS = ['create', 'read', 'update', 'delete'] as const;

// RBAC matrix derived from the approved design doc.
// 'full' = create/read/update/delete, 'read' = read only, omitted = no access
const ROLE_MATRIX: Record<RoleName, Record<string, 'full' | 'read'>> = {
  ADMINISTRATOR: Object.fromEntries(MODULES.map((m) => [m, 'full'])) as Record<
    string,
    'full' | 'read'
  >,
  OPERATIONS_MANAGER: {
    users: 'read',
    routes: 'full',
    containers: 'read',
    incidents: 'full',
    complaints: 'full',
    reports: 'full',
    maintenance: 'read',
    vehicles: 'read',
    drivers: 'read',
  },
  FLEET_SUPERVISOR: {
    vehicles: 'full',
    drivers: 'full',
    routes: 'read',
    maintenance: 'read',
    reports: 'read',
  },
  MAINTENANCE_SUPERVISOR: {
    maintenance: 'full',
    vehicles: 'read',
  },
  FIELD_CONTROLLER: {
    incidents: 'full',
    routes: 'read',
    containers: 'read',
    drivers: 'read',
  },
  DISPATCHER: {
    routes: 'full',
    vehicles: 'read',
    drivers: 'read',
    containers: 'read',
    reports: 'read',
  },
};

async function seedRbacAndAdmin() {
  console.warn('Seeding permissions...');
  const permissionRecords = MODULES.flatMap((module) =>
    ACTIONS.map((action) => ({ name: `${module}.${action}`, module })),
  );

  for (const perm of permissionRecords) {
    await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    });
  }

  console.warn('Seeding roles...');
  const roleDescriptions: Record<RoleName, string> = {
    ADMINISTRATOR: 'Full system control',
    OPERATIONS_MANAGER: 'Oversees daily operations and KPIs',
    FLEET_SUPERVISOR: 'Manages vehicles and drivers',
    MAINTENANCE_SUPERVISOR: 'Manages maintenance operations',
    FIELD_CONTROLLER: 'Field agent tracking incidents and route execution',
    DISPATCHER: 'Plans routes and assigns tasks',
  };

  for (const roleName of Object.values(RoleName)) {
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: roleDescriptions[roleName] },
    });

    const allowedModules = ROLE_MATRIX[roleName];
    const permissionNames: string[] = [];
    for (const [module, level] of Object.entries(allowedModules)) {
      if (level === 'full') {
        for (const action of ACTIONS) permissionNames.push(`${module}.${action}`);
      } else {
        permissionNames.push(`${module}.read`);
      }
    }

    const permissions = await prisma.permission.findMany({
      where: { name: { in: permissionNames } },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: permissions.map((p) => ({ roleId: role.id, permissionId: p.id })),
      skipDuplicates: true,
    });
  }

  console.warn('Seeding default admin user...');
  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { name: RoleName.ADMINISTRATOR },
  });

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@swis.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      firstName: 'System',
      lastName: 'Administrator',
      roleId: adminRole.id,
      isActive: true,
    },
  });

  return { adminUser, adminEmail };
}

async function seedCasablancaOperations(adminUserId: string) {
  console.warn('Seeding Casablanca municipal fleet, containers, routes, fuel & maintenance...');

  // 1. Vehicle Types
  const vehicleTypesData = [
    { name: 'compactor', capacityKg: 14500 },
    { name: 'container-truck', capacityKg: 18000 },
    { name: 'sweeper', capacityKg: 6500 },
  ];

  const vehicleTypes = new Map<string, string>();
  for (const vt of vehicleTypesData) {
    const record = await prisma.vehicleType.upsert({
      where: { name: vt.name },
      update: {},
      create: vt,
    });
    vehicleTypes.set(vt.name, record.id);
  }

  // 2. Vehicles (Casablanca prefecture code 6 plates)
  const vehiclesData = [
    {
      plateNumber: '18421-A-6',
      type: 'compactor',
      status: VehicleStatus.ACTIVE,
      currentMileage: 64280,
      fuelCapacity: 320,
      purchaseDate: new Date('2022-03-15'),
    },
    {
      plateNumber: '29304-B-6',
      type: 'compactor',
      status: VehicleStatus.ACTIVE,
      currentMileage: 51840,
      fuelCapacity: 320,
      purchaseDate: new Date('2023-01-10'),
    },
    {
      plateNumber: '44192-A-6',
      type: 'container-truck',
      status: VehicleStatus.ACTIVE,
      currentMileage: 78110,
      fuelCapacity: 400,
      purchaseDate: new Date('2021-09-20'),
    },
    {
      plateNumber: '55018-D-6',
      type: 'sweeper',
      status: VehicleStatus.ACTIVE,
      currentMileage: 39450,
      fuelCapacity: 210,
      purchaseDate: new Date('2023-06-01'),
    },
    {
      plateNumber: '61209-B-6',
      type: 'compactor',
      status: VehicleStatus.MAINTENANCE,
      currentMileage: 94120,
      fuelCapacity: 320,
      purchaseDate: new Date('2020-11-05'),
    },
    {
      plateNumber: '73840-H-6',
      type: 'container-truck',
      status: VehicleStatus.OFFLINE,
      currentMileage: 112300,
      fuelCapacity: 400,
      purchaseDate: new Date('2019-07-12'),
    },
  ];

  const vehicles = new Map<string, string>();
  for (const v of vehiclesData) {
    const record = await prisma.vehicle.upsert({
      where: { plateNumber: v.plateNumber },
      update: {},
      create: {
        plateNumber: v.plateNumber,
        vehicleTypeId: vehicleTypes.get(v.type)!,
        status: v.status,
        currentMileage: v.currentMileage,
        fuelCapacity: v.fuelCapacity,
        purchaseDate: v.purchaseDate,
      },
    });
    vehicles.set(v.plateNumber, record.id);
  }

  // 3. Drivers
  const driversData = [
    {
      firstName: 'Youssef',
      lastName: 'Benali',
      licenseNumber: 'MA-CASA-88201',
      licenseExpiry: new Date('2029-05-01'),
      phone: '+212661204811',
      status: DriverStatus.ACTIVE,
    },
    {
      firstName: 'Karim',
      lastName: 'El Mansouri',
      licenseNumber: 'MA-CASA-77412',
      licenseExpiry: new Date('2028-11-15'),
      phone: '+212661982344',
      status: DriverStatus.ACTIVE,
    },
    {
      firstName: 'Rachid',
      lastName: 'Chraibi',
      licenseNumber: 'MA-CASA-66905',
      licenseExpiry: new Date('2027-08-30'),
      phone: '+212662319077',
      status: DriverStatus.ACTIVE,
    },
    {
      firstName: 'Hassan',
      lastName: 'Tazi',
      licenseNumber: 'MA-CASA-54119',
      licenseExpiry: new Date('2030-02-10'),
      phone: '+212663448120',
      status: DriverStatus.ACTIVE,
    },
  ];

  const drivers = new Map<string, string>();
  for (const d of driversData) {
    const record = await prisma.driver.upsert({
      where: { licenseNumber: d.licenseNumber },
      update: {},
      create: d,
    });
    drivers.set(d.licenseNumber, record.id);
  }

  // 4. Smart Containers across Casablanca districts
  // NOTE: Never write `containers.geom` directly — the PostGIS trigger populates it from lat/lng.
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000);

  const containersData = [
    {
      code: 'CASA-MRF-001',
      latitude: 33.5822,
      longitude: -7.6324,
      zone: 'Maarif',
      capacityLiters: 1100,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(26),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-MRF-001A',
    },
    {
      code: 'CASA-MRF-002',
      latitude: 33.5858,
      longitude: -7.6281,
      zone: 'Maarif',
      capacityLiters: 1100,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(8),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-MRF-002B',
    },
    {
      code: 'CASA-ANF-001',
      latitude: 33.5951,
      longitude: -7.6612,
      zone: 'Anfa',
      capacityLiters: 2400,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(42),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-ANF-001A',
    },
    {
      code: 'CASA-ANF-002',
      latitude: 33.5914,
      longitude: -7.6548,
      zone: 'Anfa',
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(14),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-ANF-002B',
    },
    {
      code: 'CASA-ADB-001',
      latitude: 33.5978,
      longitude: -7.6745,
      zone: 'Ain Diab',
      capacityLiters: 2400,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(30),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-ADB-001A',
    },
    {
      code: 'CASA-ADB-002',
      latitude: 33.5929,
      longitude: -7.6691,
      zone: 'Ain Diab',
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(19),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-ADB-002B',
    },
    {
      code: 'CASA-HHS-001',
      latitude: 33.5536,
      longitude: -7.6682,
      zone: 'Hay Hassani',
      capacityLiters: 3200,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(34),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-HHS-001A',
    },
    {
      code: 'CASA-HHS-002',
      latitude: 33.5582,
      longitude: -7.6594,
      zone: 'Hay Hassani',
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(10),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-HHS-002B',
    },
    {
      code: 'CASA-SBN-001',
      latitude: 33.6124,
      longitude: -7.5082,
      zone: 'Sidi Bernoussi',
      capacityLiters: 3200,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(29),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-SBN-001A',
    },
    {
      code: 'CASA-SBN-002',
      latitude: 33.6061,
      longitude: -7.5159,
      zone: 'Sidi Bernoussi',
      capacityLiters: 1100,
      collectionFrequencyDays: 2,
      lastCollectedAt: hoursAgo(6),
      status: ContainerStatus.DAMAGED,
      rfid: 'RFID-SBN-002B',
    },
    {
      code: 'CASA-DSL-001',
      latitude: 33.5684,
      longitude: -7.6041,
      zone: 'Derb Sultan',
      capacityLiters: 2400,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(38),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-DSL-001A',
    },
    {
      code: 'CASA-DSL-002',
      latitude: 33.5719,
      longitude: -7.5975,
      zone: 'Derb Sultan',
      capacityLiters: 1100,
      collectionFrequencyDays: 1,
      lastCollectedAt: hoursAgo(12),
      status: ContainerStatus.ACTIVE,
      rfid: 'RFID-DSL-002B',
    },
  ];

  const containers = new Map<string, string>();
  for (const c of containersData) {
    const record = await prisma.container.upsert({
      where: { code: c.code },
      update: {},
      create: {
        code: c.code,
        latitude: c.latitude,
        longitude: c.longitude,
        zone: c.zone,
        capacityLiters: c.capacityLiters,
        collectionFrequencyDays: c.collectionFrequencyDays,
        lastCollectedAt: c.lastCollectedAt,
        status: c.status,
      },
    });
    containers.set(c.code, record.id);

    await prisma.rfidTag.upsert({
      where: { containerId: record.id },
      update: {},
      create: {
        containerId: record.id,
        tagUid: c.rfid,
        isActive: true,
      },
    });
  }

  // 5. Maintenance Types & Records
  const maintenanceTypesData = [
    { name: 'oil_change', category: MaintenanceCategory.PREVENTIVE },
    { name: 'hydraulic_compactor_service', category: MaintenanceCategory.PREVENTIVE },
    { name: 'tire_replacement', category: MaintenanceCategory.CORRECTIVE },
    { name: 'brake_pad_overhaul', category: MaintenanceCategory.CORRECTIVE },
  ];

  const maintenanceTypes = new Map<string, string>();
  for (const mt of maintenanceTypesData) {
    const record = await prisma.maintenanceType.upsert({
      where: { name: mt.name },
      update: {},
      create: mt,
    });
    maintenanceTypes.set(mt.name, record.id);
  }

  const existingMaintenanceCount = await prisma.maintenance.count();
  if (existingMaintenanceCount === 0) {
    await prisma.maintenance.createMany({
      data: [
        {
          vehicleId: vehicles.get('61209-B-6')!,
          maintenanceTypeId: maintenanceTypes.get('hydraulic_compactor_service')!,
          status: MaintenanceStatus.IN_PROGRESS,
          scheduledDate: new Date(),
          notes: 'Hydraulic ram pressure drop reported on Derb Sultan circuit.',
          performedBy: adminUserId,
        },
        {
          vehicleId: vehicles.get('18421-A-6')!,
          maintenanceTypeId: maintenanceTypes.get('oil_change')!,
          status: MaintenanceStatus.SCHEDULED,
          scheduledDate: new Date(now + 2 * 86400 * 1000),
          notes: 'Scheduled 65,000 km preventive lubrication service.',
        },
        {
          vehicleId: vehicles.get('44192-A-6')!,
          maintenanceTypeId: maintenanceTypes.get('tire_replacement')!,
          status: MaintenanceStatus.COMPLETED,
          scheduledDate: new Date(now - 5 * 86400 * 1000),
          completedDate: new Date(now - 4 * 86400 * 1000),
          cost: 4800,
          notes: 'Replaced rear dual-axle tires.',
          performedBy: adminUserId,
        },
      ],
    });
  }

  // 6. Fuel Logs
  const existingFuelCount = await prisma.fuelLog.count();
  if (existingFuelCount === 0) {
    await prisma.fuelLog.createMany({
      data: [
        {
          vehicleId: vehicles.get('18421-A-6')!,
          liters: 185.5,
          cost: 2411.5,
          odometerReading: 64120,
          loggedAt: hoursAgo(36),
        },
        {
          vehicleId: vehicles.get('29304-B-6')!,
          liters: 162.0,
          cost: 2106.0,
          odometerReading: 51690,
          loggedAt: hoursAgo(24),
        },
        {
          vehicleId: vehicles.get('44192-A-6')!,
          liters: 230.0,
          cost: 2990.0,
          odometerReading: 77950,
          loggedAt: hoursAgo(18),
        },
        {
          vehicleId: vehicles.get('55018-D-6')!,
          liters: 98.4,
          cost: 1279.2,
          odometerReading: 39340,
          loggedAt: hoursAgo(12),
        },
      ],
    });
  }

  // 7. Sample Routes + Stops
  const existingRoutesCount = await prisma.route.count();
  if (existingRoutesCount === 0) {
    await prisma.route.create({
      data: {
        name: 'Maarif & Anfa Coastal Morning',
        vehicleId: vehicles.get('18421-A-6')!,
        driverId: drivers.get('MA-CASA-88201')!,
        scheduledDate: new Date(),
        shift: Shift.MORNING,
        status: RouteStatus.IN_PROGRESS,
        startTime: hoursAgo(2),
        stops: {
          create: [
            {
              containerId: containers.get('CASA-MRF-001')!,
              sequenceOrder: 1,
              status: StopStatus.COLLECTED,
              arrivedAt: hoursAgo(1.5),
              collectedAt: hoursAgo(1.4),
            },
            {
              containerId: containers.get('CASA-ANF-001')!,
              sequenceOrder: 2,
              status: StopStatus.PENDING,
            },
            {
              containerId: containers.get('CASA-ADB-001')!,
              sequenceOrder: 3,
              status: StopStatus.PENDING,
            },
          ],
        },
      },
    });

    await prisma.route.create({
      data: {
        name: 'Derb Sultan & Hay Hassani Evening',
        vehicleId: vehicles.get('29304-B-6')!,
        driverId: drivers.get('MA-CASA-77412')!,
        scheduledDate: new Date(),
        shift: Shift.EVENING,
        status: RouteStatus.PLANNED,
        stops: {
          create: [
            {
              containerId: containers.get('CASA-DSL-001')!,
              sequenceOrder: 1,
              status: StopStatus.PENDING,
            },
            {
              containerId: containers.get('CASA-HHS-001')!,
              sequenceOrder: 2,
              status: StopStatus.PENDING,
            },
          ],
        },
      },
    });

    await prisma.route.create({
      data: {
        name: 'Sidi Bernoussi Industrial Sweep',
        vehicleId: vehicles.get('44192-A-6')!,
        driverId: drivers.get('MA-CASA-66905')!,
        scheduledDate: new Date(now - 86400 * 1000),
        shift: Shift.MORNING,
        status: RouteStatus.COMPLETED,
        startTime: hoursAgo(28),
        endTime: hoursAgo(24),
        stops: {
          create: [
            {
              containerId: containers.get('CASA-SBN-001')!,
              sequenceOrder: 1,
              status: StopStatus.COLLECTED,
              arrivedAt: hoursAgo(27),
              collectedAt: hoursAgo(26.8),
            },
            {
              containerId: containers.get('CASA-DSL-002')!,
              sequenceOrder: 2,
              status: StopStatus.COLLECTED,
              arrivedAt: hoursAgo(25.5),
              collectedAt: hoursAgo(25.3),
            },
          ],
        },
      },
    });
  }
}

async function main() {
  const { adminUser, adminEmail } = await seedRbacAndAdmin();
  await seedCasablancaOperations(adminUser.id);
  console.warn(`Seed complete. Admin login: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

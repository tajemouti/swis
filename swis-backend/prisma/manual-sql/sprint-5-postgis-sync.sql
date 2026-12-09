-- Run this AFTER `npx prisma migrate dev --name add_containers_maintenance_fuel`
-- Prisma's `extensions = [postgis]` in schema.prisma handles `CREATE EXTENSION`
-- automatically as part of that migration. This file only adds the
-- lat/lng <-> geom sync trigger, which Prisma's schema language cannot express.
--
-- Idempotent: safe to run multiple times.

CREATE OR REPLACE FUNCTION sync_container_geom()
RETURNS TRIGGER AS $$
BEGIN
  NEW.geom := ST_SetSRID(ST_MakePoint(NEW.longitude::float8, NEW.latitude::float8), 4326);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_container_geom ON containers;

CREATE TRIGGER trg_sync_container_geom
  BEFORE INSERT OR UPDATE OF latitude, longitude ON containers
  FOR EACH ROW
  EXECUTE FUNCTION sync_container_geom();

-- Spatial index — required for ST_DWithin to perform well as the table grows.
CREATE INDEX IF NOT EXISTS idx_containers_geom ON containers USING GIST (geom);

-- Backfill geom for any rows inserted before this trigger existed.
UPDATE containers
SET geom = ST_SetSRID(ST_MakePoint(longitude::float8, latitude::float8), 4326)
WHERE geom IS NULL;

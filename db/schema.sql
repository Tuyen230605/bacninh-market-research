-- BN-MR PostGIS schema (TECH §4). Reference target for scaling beyond the in-memory demo engine (ADR-001).
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE releases (
  release_id text PRIMARY KEY,
  admin_version date NOT NULL CHECK (admin_version = DATE '2026-09-20'),
  status text NOT NULL CHECK (status IN ('staging','published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  manifest jsonb NOT NULL,
  default_pop_date date NOT NULL,
  default_pop_type text NOT NULL
);
CREATE TABLE sources (
  release_id text REFERENCES releases, source_id text, dataset text, org text, title text, url text,
  license text, accessed_at date, data_as_of date, locator text, checksum text,
  PRIMARY KEY (release_id, source_id)
);
CREATE TABLE provinces (
  release_id text REFERENCES releases, province_code text, name text NOT NULL, source_id text NOT NULL,
  geom geometry(MultiPolygon,4326) NOT NULL CHECK (ST_IsValid(geom)),
  PRIMARY KEY (release_id, province_code)
);
CREATE TABLE wards (
  release_id text, ward_code char(5), province_code text NOT NULL,
  name text NOT NULL, type text NOT NULL CHECK (type IN ('commune','ward')),
  area_km2_official numeric CHECK (area_km2_official >= 0), area_km2_geom numeric,
  geom geometry(MultiPolygon,4326) NOT NULL CHECK (ST_IsValid(geom)), source_id text NOT NULL,
  PRIMARY KEY (release_id, ward_code),
  FOREIGN KEY (release_id, province_code) REFERENCES provinces
);
CREATE TABLE population (
  release_id text, ward_code char(5), reference_date date, population_type text
    CHECK (population_type IN ('average_resident','census','admin_scale','other')),
  people bigint CHECK (people >= 0), quality text NOT NULL CHECK (quality IN ('verified','estimated','missing','disputed')),
  method text, source_id text, locator text,
  PRIMARY KEY (release_id, ward_code, reference_date, population_type),
  FOREIGN KEY (release_id, ward_code) REFERENCES wards
);
CREATE TABLE roads (
  release_id text, road_id text, name text, highway text NOT NULL, road_group text NOT NULL, ref text, access text,
  oneway text, length_m double precision NOT NULL CHECK (length_m >= 0),
  geom geometry(MultiLineString,4326) NOT NULL, source_id text NOT NULL,
  PRIMARY KEY (release_id, road_id)
);
CREATE TABLE road_ward_lengths (
  release_id text, road_id text, ward_code char(5), length_m double precision NOT NULL CHECK (length_m >= 0),
  PRIMARY KEY (release_id, road_id, ward_code),
  FOREIGN KEY (release_id, road_id) REFERENCES roads, FOREIGN KEY (release_id, ward_code) REFERENCES wards
);
CREATE TABLE pois (
  release_id text, poi_id text, name text, category text NOT NULL, subcategory text, ward_code char(5) NOT NULL,
  geom geometry(Point,4326) NOT NULL, source_id text NOT NULL, precision text, quality text,
  PRIMARY KEY (release_id, poi_id), FOREIGN KEY (release_id, ward_code) REFERENCES wards
);
CREATE TABLE companies (
  release_id text, company_id text, tax_code text, legal_name text NOT NULL, sector_code text, sector_label text,
  status text, source_id text NOT NULL, PRIMARY KEY (release_id, company_id), UNIQUE (release_id, tax_code)
);
CREATE TABLE company_sites (
  release_id text, site_id text, company_id text NOT NULL, site_name text, site_type text, address text,
  ward_code char(5), geom geometry(Point,4326), precision text CHECK (precision IN ('rooftop','parcel','street','area','unknown')),
  quality text, source_id text NOT NULL, location_source_id text,
  PRIMARY KEY (release_id, site_id), FOREIGN KEY (release_id, company_id) REFERENCES companies,
  FOREIGN KEY (release_id, ward_code) REFERENCES wards
);
CREATE TABLE ward_aliases (
  release_id text, ward_code char(5), alias text, alias_normalized text NOT NULL,
  PRIMARY KEY (release_id, ward_code, alias), FOREIGN KEY (release_id, ward_code) REFERENCES wards
);
CREATE TABLE industrial_zones (
  release_id text, zone_id text, name text NOT NULL, status text, geom geometry(Geometry,4326) NOT NULL,
  area_ha numeric, source_id text NOT NULL, PRIMARY KEY (release_id, zone_id)
);

CREATE INDEX wards_gix ON wards USING gist (geom);
CREATE INDEX roads_gix ON roads USING gist (geom);
CREATE INDEX roads_gg ON roads USING gist ((geom::geography));
CREATE INDEX pois_gix ON pois USING gist ((geom::geography));
CREATE INDEX sites_gix ON company_sites USING gist ((geom::geography));
CREATE INDEX pois_ward_cat ON pois (release_id, ward_code, category);
CREATE INDEX sites_ward_sec ON company_sites (release_id, ward_code, precision);
CREATE INDEX pois_name_trgm ON pois USING gin (lower(name) gin_trgm_ops);

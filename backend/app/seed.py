"""Idempotent illustrative catalog for local demos.

Every dataset created here is synthetic and labelled as a demonstration. The seed is
strictly idempotent: datasets are matched by slug, versions by number, and resources use
deterministic UUIDs so object keys never change between runs. Originals are written only
when their key is absent, so re-running never overwrites or duplicates an artifact.
"""

from __future__ import annotations

import asyncio
import csv
import hashlib
import io
import json
import math
import random
import tempfile
import uuid
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any

import pyarrow as pa
import pyarrow.parquet as pq
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.db.models import (
    Dataset,
    DatasetStatus,
    DatasetVersion,
    IngestionJob,
    JobStatus,
    Resource,
    ResourceStatus,
    SemanticMapping,
    VersionStatus,
)
from app.db.session import SessionLocal, close_database, initialize_database
from app.schemas import SpatialCoverageInput, TemporalCoverageInput
from app.services.catalog import apply_spatial_coverage, apply_temporal_coverage, audit
from app.services.processing import process_resource
from app.services.storage import ObjectStorage, get_storage

SEED_OWNER = "seed:openiotdata"
DEMO_SLUG = "ruido-ambiental-bogota-demostracion"
# Fixed namespace: resource ids (and therefore object keys) are stable across runs.
SEED_NAMESPACE = uuid.UUID("6f0f6c1e-7a51-4d0e-9a8e-0b1d5e0c2a10")
ILLUSTRATIVE_NOTICE = (
    "Dataset ilustrativo de demostración generado sintéticamente para validar OpenIoTData. "
    "No representa mediciones oficiales ni ha sido validado científicamente."
)

MEDIA_TYPES = {
    "csv": "text/csv",
    "tsv": "text/tab-separated-values",
    "json": "application/json",
    "ndjson": "application/x-ndjson",
    "geojson": "application/geo+json",
    "parquet": "application/vnd.apache.parquet",
}

Row = dict[str, Any]


@dataclass(frozen=True)
class Site:
    sensor_id: str
    latitude: float
    longitude: float
    label: str | None = None


@dataclass(frozen=True)
class SeedVersion:
    number: int
    changelog: str
    filename: str
    format: str
    rows: Callable[[], list[Row]]
    sites: tuple[Site, ...]
    frequency: str
    sensor_field: str
    variable_units: dict[str, str]
    raw_content: bytes | None = None

    def content(self) -> bytes:
        if self.raw_content is not None:
            return self.raw_content
        return serialize(self.format, self.rows())

    def temporal(self) -> TemporalCoverageInput:
        times = [_parse_time(row["observed_at"]) for row in self.rows()]
        return TemporalCoverageInput(
            starts_at=min(times), ends_at=max(times), frequency=self.frequency
        )

    def spatial(self) -> SpatialCoverageInput:
        if len(self.sites) == 1:
            site = self.sites[0]
            return SpatialCoverageInput(latitude=site.latitude, longitude=site.longitude)
        latitudes = [site.latitude for site in self.sites]
        longitudes = [site.longitude for site in self.sites]
        pad = 0.005
        return SpatialCoverageInput(
            bbox=(
                round(min(longitudes) - pad, 4),
                round(min(latitudes) - pad, 4),
                round(max(longitudes) + pad, 4),
                round(max(latitudes) + pad, 4),
            )
        )


@dataclass(frozen=True)
class SeedDataset:
    slug: str
    title: str
    summary: str
    topic: str
    tags: tuple[str, ...]
    license: str
    versions: tuple[SeedVersion, ...] = field(default_factory=tuple)

    @property
    def description(self) -> str:
        return f"{self.summary} {ILLUSTRATIVE_NOTICE}"


def _parse_time(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def _iso(value: datetime) -> str:
    return value.strftime("%Y-%m-%dT%H:%M:%SZ")


def _times(start: datetime, count: int, step: timedelta) -> list[datetime]:
    return [start + step * index for index in range(count)]


def _daily(hour: int, low: float, high: float) -> float:
    """Smooth daily cycle peaking in the afternoon."""
    return low + (high - low) * (0.5 + 0.5 * math.sin((hour - 9) / 24 * 2 * math.pi))


def serialize(resource_format: str, rows: list[Row]) -> bytes:
    if resource_format in {"csv", "tsv"}:
        buffer = io.StringIO()
        writer = csv.DictWriter(
            buffer,
            fieldnames=list(rows[0]),
            delimiter="\t" if resource_format == "tsv" else ",",
            lineterminator="\n",
        )
        writer.writeheader()
        writer.writerows(rows)
        return buffer.getvalue().encode()
    if resource_format == "json":
        return json.dumps({"records": rows}, ensure_ascii=False, indent=1).encode()
    if resource_format == "ndjson":
        lines = [json.dumps(row, ensure_ascii=False) for row in rows]
        return ("\n".join(lines) + "\n").encode()
    if resource_format == "geojson":
        features = []
        for row in rows:
            properties = {
                key: value for key, value in row.items() if key not in {"latitude", "longitude"}
            }
            features.append(
                {
                    "type": "Feature",
                    "properties": properties,
                    "geometry": {
                        "type": "Point",
                        "coordinates": [row["longitude"], row["latitude"]],
                    },
                }
            )
        document = {"type": "FeatureCollection", "features": features}
        return json.dumps(document, ensure_ascii=False).encode()
    if resource_format == "parquet":
        table = pa.Table.from_pylist(
            [{**row, "observed_at": _parse_time(row["observed_at"])} for row in rows]
        )
        buffer = io.BytesIO()
        pq.write_table(table, buffer, compression="snappy")
        return buffer.getvalue()
    raise ValueError(f"Unsupported seed format: {resource_format}")


# --- Deterministic synthetic generators -------------------------------------------------

NOISE_SITES = (
    Site("BOG-RUI-01", 4.7110, -74.0721, "Centro"),
    Site("BOG-RUI-02", 4.6486, -74.1070, "Puente Aranda"),
    Site("BOG-RUI-03", 4.7609, -74.0465, "Usaquén"),
)
NOISE_V1 = (
    b"observed_at,sensor_id,leq_db,latitude,longitude\n"
    b"2026-08-01T00:00:00Z,BOG-DEMO-01,62.4,4.7110,-74.0721\n"
    b"2026-08-01T01:00:00Z,BOG-DEMO-01,65.1,4.7110,-74.0721\n"
    b"2026-08-01T02:00:00Z,BOG-DEMO-01,59.8,4.7110,-74.0721\n"
)


def _noise_v1_rows() -> list[Row]:
    return [
        {"observed_at": f"2026-08-01T0{hour}:00:00Z", "leq_db": value}
        for hour, value in ((0, 62.4), (1, 65.1), (2, 59.8))
    ]


def _noise_v2_rows() -> list[Row]:
    rng = random.Random(2)
    rows: list[Row] = []
    for moment in _times(datetime(2026, 9, 1, tzinfo=UTC), 48, timedelta(hours=1)):
        for index, site in enumerate(NOISE_SITES):
            leq = _daily(moment.hour, 52, 70) + index * 1.5 + rng.uniform(-2, 2)
            rows.append(
                {
                    "observed_at": _iso(moment),
                    "sensor_id": site.sensor_id,
                    "leq_db": round(leq, 1),
                    "lmax_db": round(leq + rng.uniform(6, 14), 1),
                    "latitude": site.latitude,
                    "longitude": site.longitude,
                }
            )
    return rows


AIR_SITES = (
    Site("MED-AIR-01", 6.2442, -75.5812, "La Candelaria"),
    Site("MED-AIR-02", 6.2006, -75.5784, "El Poblado"),
    Site("MED-AIR-03", 6.2920, -75.5650, "Aranjuez"),
)


def _air_rows() -> list[Row]:
    rng = random.Random(3)
    rows: list[Row] = []
    for moment in _times(datetime(2026, 7, 10, tzinfo=UTC), 72, timedelta(hours=1)):
        rush = 1.35 if moment.hour in {6, 7, 8, 17, 18, 19} else 1.0
        for index, site in enumerate(AIR_SITES):
            pm25 = (14 + index * 3) * rush + rng.uniform(-3, 3)
            rows.append(
                {
                    "observed_at": _iso(moment),
                    "station_id": site.sensor_id,
                    "pm25": round(max(pm25, 2), 1),
                    "pm10": round(max(pm25 * 1.8 + rng.uniform(-4, 4), 4), 1),
                    "no2_ppb": round(18 * rush + rng.uniform(-5, 5) + index * 2, 1),
                    "latitude": site.latitude,
                    "longitude": site.longitude,
                }
            )
    return rows


TRAFFIC_SITES = (
    Site("CAL-TRF-01", 3.4372, -76.5225, "Corredor sur"),
    Site("CAL-TRF-02", 3.4516, -76.5320, "Corredor centro"),
    Site("CAL-TRF-03", 3.4680, -76.5270, "Corredor norte"),
    Site("CAL-TRF-04", 3.4200, -76.5400, "Corredor oriental"),
)


def _traffic_rows() -> list[Row]:
    rng = random.Random(4)
    rows: list[Row] = []
    for moment in _times(datetime(2026, 6, 2, tzinfo=UTC), 48, timedelta(hours=1)):
        peak = 1.0 + 0.9 * math.exp(-((moment.hour - 7) ** 2) / 4)
        peak += 0.8 * math.exp(-((moment.hour - 18) ** 2) / 4)
        night = 0.25 if moment.hour < 5 else 1.0
        for index, site in enumerate(TRAFFIC_SITES):
            vehicles = int((900 + index * 150) * peak * night + rng.uniform(-60, 60))
            rows.append(
                {
                    "observed_at": _iso(moment),
                    "sensor_id": site.sensor_id,
                    "corridor": site.label,
                    "vehicles_per_hour": max(vehicles, 20),
                    "avg_speed_kmh": round(max(55 - 14 * (peak - 1) + rng.uniform(-4, 4), 8), 1),
                    "latitude": site.latitude,
                    "longitude": site.longitude,
                }
            )
    return rows


HYDRO_SITES = (
    Site("MZL-HID-01", 5.0703, -75.5138, "Quebrada Olivares"),
    Site("MZL-HID-02", 5.0560, -75.4870, "Río Chinchiná"),
)


def _hydro_rows() -> list[Row]:
    rng = random.Random(5)
    rows: list[Row] = []
    for moment in _times(datetime(2023, 3, 1, tzinfo=UTC), 96, timedelta(hours=3)):
        rain = max(0.0, rng.gauss(0.6, 1.8)) if moment.hour in {12, 15, 18} else 0.0
        for index, site in enumerate(HYDRO_SITES):
            rows.append(
                {
                    "observed_at": _iso(moment),
                    "station_id": site.sensor_id,
                    "temperature_c": round(_daily(moment.hour, 12, 21) + rng.uniform(-1, 1), 1),
                    "relative_humidity_pct": round(min(99, 78 + rng.uniform(-8, 12)), 1),
                    "precipitation_mm": round(rain * (1 + index * 0.3), 1),
                    "river_level_m": round(0.8 + index * 0.6 + rain * 0.05, 2),
                    "latitude": site.latitude,
                    "longitude": site.longitude,
                }
            )
    return rows


ENERGY_SITES = (
    Site("BAQ-ENE-01", 10.9685, -74.7813, "Biblioteca pública"),
    Site("BAQ-ENE-02", 10.9878, -74.7889, "Sede administrativa"),
    Site("BAQ-ENE-03", 11.0041, -74.8070, "Centro cultural"),
)


def _energy_rows() -> list[Row]:
    rng = random.Random(6)
    rows: list[Row] = []
    for moment in _times(datetime(2026, 10, 5, tzinfo=UTC), 48, timedelta(hours=1)):
        occupied = 8 <= moment.hour <= 18
        for index, site in enumerate(ENERGY_SITES):
            power = (40 + index * 15) * (1.0 if occupied else 0.35) + rng.uniform(-4, 4)
            rows.append(
                {
                    "observed_at": _iso(moment),
                    "meter_id": site.sensor_id,
                    "building": site.label,
                    "active_power_kw": round(power, 2),
                    "energy_kwh": round(power * 1.0, 2),
                    "latitude": site.latitude,
                    "longitude": site.longitude,
                }
            )
    return rows


SOIL_SITES = (
    Site("SAB-SUE-01", 4.7060, -74.2300, "Mosquera"),
    Site("SAB-SUE-02", 4.7160, -74.2100, "Funza"),
    Site("SAB-SUE-03", 4.8100, -74.1000, "Cota"),
    Site("SAB-SUE-04", 4.8700, -74.1400, "Tenjo"),
    Site("SAB-SUE-05", 4.8600, -74.0600, "Chía"),
)


def _soil_rows() -> list[Row]:
    rng = random.Random(7)
    rows: list[Row] = []
    for step, moment in enumerate(
        _times(datetime(2026, 4, 14, tzinfo=UTC), 24, timedelta(hours=2))
    ):
        for index, site in enumerate(SOIL_SITES):
            # Same draw order as the published seed: moisture first, then temperature.
            moisture = 32 + index * 2 - step * 0.15 + rng.uniform(-1, 1)
            temperature = _daily(moment.hour, 11, 17) + rng.uniform(-0.5, 0.5)
            rows.append(
                {
                    "observed_at": _iso(moment),
                    "probe_id": site.sensor_id,
                    "depth_cm": 20 if index % 2 == 0 else 40,
                    "soil_moisture_pct": round(moisture, 1),
                    "soil_temperature_c": round(temperature, 1),
                    "latitude": site.latitude,
                    "longitude": site.longitude,
                }
            )
    return rows


MICRO_SITES = (
    Site("BGA-MIC-01", 7.1193, -73.1227, "Parque Santander"),
    Site("BGA-MIC-02", 7.1254, -73.1198, "Parque García Rovira"),
    Site("BGA-MIC-03", 7.1062, -73.1150, "Cabecera"),
    Site("BGA-MIC-04", 7.1400, -73.1210, "Universidad"),
    Site("BGA-MIC-05", 7.0980, -73.1060, "Provenza"),
)


def _micro_rows() -> list[Row]:
    rng = random.Random(8)
    rows: list[Row] = []
    for moment in _times(datetime(2026, 11, 2, tzinfo=UTC), 24, timedelta(hours=1)):
        demand = 0.5 + 0.5 * math.sin((moment.hour - 6) / 24 * 2 * math.pi)
        for site in MICRO_SITES:
            bikes = max(0, int(12 - 9 * demand + rng.uniform(-2, 2)))
            scooters = max(0, int(8 - 6 * demand + rng.uniform(-2, 2)))
            rows.append(
                {
                    "observed_at": _iso(moment),
                    "station_id": site.sensor_id,
                    "station_name": site.label,
                    "bikes_available": bikes,
                    "scooters_available": scooters,
                    "docks_available": max(0, 20 - bikes),
                    "latitude": site.latitude,
                    "longitude": site.longitude,
                }
            )
    return rows


SEED_DATASETS: tuple[SeedDataset, ...] = (
    SeedDataset(
        slug=DEMO_SLUG,
        title="Ruido ambiental en Bogotá — demostración",
        summary="Niveles sonoros equivalentes (Leq) de sensores urbanos en Bogotá.",
        topic="ruido",
        tags=("ruido", "bogotá", "demostración"),
        license="CC BY 4.0",
        versions=(
            SeedVersion(
                number=1,
                changelog="Datos ilustrativos iniciales",
                filename="demo.csv",
                format="csv",
                rows=_noise_v1_rows,
                raw_content=NOISE_V1,
                sites=(Site("BOG-DEMO-01", 4.711, -74.0721),),
                frequency="1 hora",
                sensor_field="sensor_id",
                variable_units={"leq_db": "dB"},
            ),
            SeedVersion(
                number=2,
                changelog="Amplía a tres sensores y 48 horas; añade Lmax (ilustrativo).",
                filename="ruido-bogota-v2.csv",
                format="csv",
                rows=_noise_v2_rows,
                sites=NOISE_SITES,
                frequency="1 hora",
                sensor_field="sensor_id",
                variable_units={"leq_db": "dB(A)", "lmax_db": "dB(A)"},
            ),
        ),
    ),
    SeedDataset(
        slug="calidad-aire-medellin-demostracion",
        title="Calidad del aire en Medellín — demostración",
        summary="Material particulado (PM2.5, PM10) y NO₂ horarios en tres estaciones del valle.",
        topic="calidad del aire",
        tags=("calidad del aire", "pm2.5", "medellín", "demostración", "ilustrativo"),
        license="ODbL 1.0",
        versions=(
            SeedVersion(
                number=1,
                changelog="Publicación ilustrativa inicial en Parquet.",
                filename="calidad-aire-medellin.parquet",
                format="parquet",
                rows=_air_rows,
                sites=AIR_SITES,
                frequency="1 hora",
                sensor_field="station_id",
                variable_units={"pm25": "µg/m³", "pm10": "µg/m³", "no2_ppb": "ppb"},
            ),
        ),
    ),
    SeedDataset(
        slug="trafico-vehicular-cali-demostracion",
        title="Tráfico vehicular en Cali — demostración",
        summary="Aforos vehiculares y velocidad media por corredor con espiras simuladas.",
        topic="movilidad",
        tags=("movilidad", "tráfico", "cali", "demostración", "ilustrativo"),
        license="CC BY-SA 4.0",
        versions=(
            SeedVersion(
                number=1,
                changelog="Publicación ilustrativa inicial en TSV.",
                filename="trafico-cali.tsv",
                format="tsv",
                rows=_traffic_rows,
                sites=TRAFFIC_SITES,
                frequency="1 hora",
                sensor_field="sensor_id",
                variable_units={"vehicles_per_hour": "veh/h", "avg_speed_kmh": "km/h"},
            ),
        ),
    ),
    SeedDataset(
        slug="hidrometeorologia-manizales-demostracion",
        title="Hidrometeorología en Manizales — demostración",
        summary="Temperatura, humedad, precipitación y nivel de cauce cada tres horas (2023).",
        topic="hidrometeorología",
        tags=("hidrometeorología", "lluvia", "manizales", "demostración", "ilustrativo"),
        license="CC0 1.0",
        versions=(
            SeedVersion(
                number=1,
                changelog="Serie histórica ilustrativa en JSON.",
                filename="hidrometeorologia-manizales.json",
                format="json",
                rows=_hydro_rows,
                sites=HYDRO_SITES,
                frequency="3 horas",
                sensor_field="station_id",
                variable_units={
                    "temperature_c": "°C",
                    "relative_humidity_pct": "%",
                    "precipitation_mm": "mm",
                    "river_level_m": "m",
                },
            ),
        ),
    ),
    SeedDataset(
        slug="consumo-energetico-barranquilla-demostracion",
        title="Consumo energético de edificios en Barranquilla — demostración",
        summary="Potencia activa y energía horaria de medidores en tres edificios públicos.",
        topic="energía",
        tags=("energía", "consumo", "barranquilla", "demostración", "ilustrativo"),
        license="ODC-By 1.0",
        versions=(
            SeedVersion(
                number=1,
                changelog="Publicación ilustrativa inicial en NDJSON.",
                filename="energia-barranquilla.ndjson",
                format="ndjson",
                rows=_energy_rows,
                sites=ENERGY_SITES,
                frequency="1 hora",
                sensor_field="meter_id",
                variable_units={"active_power_kw": "kW", "energy_kwh": "kWh"},
            ),
        ),
    ),
    SeedDataset(
        slug="humedad-suelo-sabana-demostracion",
        title="Humedad de suelo en la Sabana de Bogotá — demostración",
        summary="Sondas de humedad y temperatura de suelo en cinco parcelas agrícolas.",
        topic="humedad de suelo",
        tags=("humedad de suelo", "agricultura", "sabana", "demostración", "ilustrativo"),
        license="PDDL 1.0",
        versions=(
            SeedVersion(
                number=1,
                changelog="Publicación ilustrativa inicial en GeoJSON.",
                filename="humedad-suelo-sabana.geojson",
                format="geojson",
                rows=_soil_rows,
                sites=SOIL_SITES,
                frequency="2 horas",
                sensor_field="probe_id",
                variable_units={"soil_moisture_pct": "%", "soil_temperature_c": "°C"},
            ),
        ),
    ),
    SeedDataset(
        slug="micromovilidad-bucaramanga-demostracion",
        title="Micromovilidad compartida en Bucaramanga — demostración",
        summary="Disponibilidad horaria de bicicletas, patinetas y anclajes por estación.",
        topic="micromovilidad",
        tags=("micromovilidad", "bicicletas", "bucaramanga", "demostración", "ilustrativo"),
        license="CC BY 4.0",
        versions=(
            SeedVersion(
                number=1,
                changelog="Publicación ilustrativa inicial en CSV.",
                filename="micromovilidad-bucaramanga.csv",
                format="csv",
                rows=_micro_rows,
                sites=MICRO_SITES,
                frequency="1 hora",
                sensor_field="station_id",
                variable_units={
                    "bikes_available": "unidades",
                    "scooters_available": "unidades",
                    "docks_available": "anclajes",
                },
            ),
        ),
    ),
)


# --- Idempotent loader ------------------------------------------------------------------


def seed_resource_id(slug: str, number: int, filename: str) -> str:
    return str(uuid.uuid5(SEED_NAMESPACE, f"{slug}/v{number}/{filename}"))


async def _ensure_dataset(spec: SeedDataset) -> str:
    async with SessionLocal() as session:
        dataset_id = await session.scalar(select(Dataset.id).where(Dataset.slug == spec.slug))
        if dataset_id:
            # Existing (possibly published) metadata is never rewritten retroactively.
            return dataset_id
        dataset = Dataset(
            owner_subject=SEED_OWNER,
            title=spec.title,
            slug=spec.slug,
            description=spec.description,
            topic=spec.topic,
            tags=list(spec.tags),
            license=spec.license,
        )
        session.add(dataset)
        await session.commit()
        return dataset.id


async def _put_original(storage: ObjectStorage, key: str, content: bytes, media_type: str) -> None:
    if await storage.exists(key):
        return
    with tempfile.NamedTemporaryFile(prefix="oidt-seed-", delete=False) as source:
        source.write(content)
        source_path = Path(source.name)
    try:
        await storage.put_path(key, source_path, media_type)
    finally:
        source_path.unlink(missing_ok=True)


async def _seed_version(
    storage: ObjectStorage, dataset_id: str, spec: SeedDataset, version_spec: SeedVersion
) -> str:
    resource_id = seed_resource_id(spec.slug, version_spec.number, version_spec.filename)
    job_id: str | None = None
    async with SessionLocal() as session:
        version = await session.scalar(
            select(DatasetVersion).where(
                DatasetVersion.dataset_id == dataset_id,
                DatasetVersion.number == version_spec.number,
            )
        )
        if version is not None and version.status == VersionStatus.PUBLISHED:
            return "omitida"
        outcome = "reanudada" if version is not None else "creada"
        if version is None:
            version = DatasetVersion(
                dataset_id=dataset_id,
                number=version_spec.number,
                changelog=version_spec.changelog,
            )
            apply_spatial_coverage(version, version_spec.spatial())
            apply_temporal_coverage(version, version_spec.temporal())
            session.add(version)
            await session.flush()
        content = version_spec.content()
        media_type = MEDIA_TYPES[version_spec.format]
        key = (
            f"datasets/{dataset_id}/versions/{version.id}/resources/"
            f"{resource_id}/original/resource.{version_spec.format}"
        )
        await _put_original(storage, key, content, media_type)
        resource = await session.get(Resource, resource_id)
        if resource is None:
            resource = Resource(
                id=resource_id,
                version_id=version.id,
                name=version_spec.filename,
                original_filename=version_spec.filename,
                media_type=media_type,
                format=version_spec.format,
                storage_backend=storage.backend_name,
                original_key=key,
                checksum_sha256=hashlib.sha256(content).hexdigest(),
                byte_size=len(content),
            )
            session.add(resource)
            await session.flush()
        if resource.status != ResourceStatus.READY:
            job = IngestionJob(
                dataset_id=dataset_id, resource_id=resource_id, job_type="resource_processing"
            )
            session.add(job)
            await session.flush()
            job_id = job.id
        version_id = version.id
        await session.commit()

    if job_id:
        await process_resource(resource_id, job_id)

    async with SessionLocal() as session:
        resource = await session.get(Resource, resource_id)
        job = await session.get(IngestionJob, job_id) if job_id else None
        if resource is None or resource.status != ResourceStatus.READY or (
            job is not None and job.status != JobStatus.SUCCEEDED
        ):
            error = resource.error_message if resource else "resource missing"
            raise RuntimeError(f"Seed resource processing failed for {spec.slug}: {error}")
        dataset = await session.scalar(
            select(Dataset)
            .where(Dataset.id == dataset_id)
            .options(
                selectinload(Dataset.versions).selectinload(DatasetVersion.resources),
                selectinload(Dataset.versions).selectinload(DatasetVersion.semantic_mappings),
            )
        )
        assert dataset is not None
        version = next(item for item in dataset.versions if item.id == version_id)
        if not dataset.license:
            raise RuntimeError(f"Seed dataset {spec.slug} has no license")
        if any(item.status != ResourceStatus.READY for item in version.resources):
            raise RuntimeError(f"Seed version {spec.slug} v{version.number} is not ready")
        if not any(item.resource_id == resource_id for item in version.semantic_mappings):
            nested = version_spec.format == "geojson"
            session.add(
                SemanticMapping(
                    version_id=version.id,
                    resource_id=resource_id,
                    observed_at_field="observed_at",
                    latitude_field=None if nested else "latitude",
                    longitude_field=None if nested else "longitude",
                    sensor_id_field=version_spec.sensor_field,
                    variable_units=dict(version_spec.variable_units),
                )
            )
        now = datetime.now(UTC)
        for item in dataset.versions:
            item.is_current = item.id == version.id
        version.status = VersionStatus.PUBLISHED
        version.published_at = now
        dataset.status = DatasetStatus.PUBLISHED
        dataset.published_at = dataset.published_at or now
        audit(session, "dataset.published", "dataset_version", version.id, SEED_OWNER, None)
        await session.commit()
    return outcome


async def seed() -> dict[str, list[str]]:
    """Load the illustrative catalog. Returns ``slug -> outcome per version``."""

    await initialize_database()
    storage = get_storage()
    await storage.ensure_ready()
    report: dict[str, list[str]] = {}
    for spec in SEED_DATASETS:
        dataset_id = await _ensure_dataset(spec)
        report[spec.slug] = [
            await _seed_version(storage, dataset_id, spec, version_spec)
            for version_spec in sorted(spec.versions, key=lambda item: item.number)
        ]
    for slug, outcomes in report.items():
        detail = ", ".join(
            f"v{number}: {outcome}" for number, outcome in enumerate(outcomes, start=1)
        )
        print(f"Dataset ilustrativo {slug} — {detail}")
    return report


async def main() -> None:
    try:
        await seed()
    finally:
        await close_database()


if __name__ == "__main__":
    asyncio.run(main())

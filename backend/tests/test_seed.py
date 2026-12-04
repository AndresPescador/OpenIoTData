from __future__ import annotations

from pathlib import Path

from httpx import AsyncClient
from sqlalchemy import func, select

from app.core.config import get_settings
from app.db.models import (
    AuditEvent,
    Dataset,
    DatasetStatus,
    DatasetVersion,
    IngestionJob,
    Resource,
    ResourceStatus,
    SemanticMapping,
    VersionStatus,
)
from app.db.session import SessionLocal
from app.seed import DEMO_SLUG, SEED_DATASETS, seed, seed_resource_id, serialize


async def _counts() -> dict[str, int]:
    async with SessionLocal() as session:
        counts = {}
        for name, model in {
            "datasets": Dataset,
            "versions": DatasetVersion,
            "resources": Resource,
            "jobs": IngestionJob,
            "mappings": SemanticMapping,
            "audit": AuditEvent,
        }.items():
            counts[name] = int(await session.scalar(select(func.count()).select_from(model)))
    return counts


def _stored_objects() -> list[Path]:
    root = Path(get_settings().local_storage_path)
    return sorted(path for path in root.rglob("*") if path.is_file())


async def test_seed_is_strictly_idempotent_and_publishes_seven_datasets(
    client: AsyncClient,
) -> None:
    first = await seed()
    assert len(first) == 7
    assert all(outcome == "creada" for outcomes in first.values() for outcome in outcomes)
    counts_after_first = await _counts()
    objects_after_first = _stored_objects()

    second = await seed()
    assert all(outcome == "omitida" for outcomes in second.values() for outcome in outcomes)
    assert await _counts() == counts_after_first
    assert _stored_objects() == objects_after_first

    assert counts_after_first["datasets"] == 7
    assert counts_after_first["versions"] == 8
    assert counts_after_first["resources"] == 8
    assert counts_after_first["mappings"] == 8
    # One original plus one normalized Parquet object per resource.
    assert len(objects_after_first) == 16

    async with SessionLocal() as session:
        datasets = list(await session.scalars(select(Dataset)))
        assert {item.status for item in datasets} == {DatasetStatus.PUBLISHED}
        assert all("ilustrativo" in item.description for item in datasets)
        assert all("demostración" in item.tags for item in datasets)
        assert len({item.license for item in datasets}) >= 6
        resources = list(await session.scalars(select(Resource)))
        assert {item.status for item in resources} == {ResourceStatus.READY}
        assert {item.format for item in resources} == {
            "csv",
            "tsv",
            "json",
            "ndjson",
            "geojson",
            "parquet",
        }
        noise = await session.scalar(select(Dataset).where(Dataset.slug == DEMO_SLUG))
        versions = list(
            await session.scalars(
                select(DatasetVersion)
                .where(DatasetVersion.dataset_id == noise.id)
                .order_by(DatasetVersion.number)
            )
        )
        assert [item.number for item in versions] == [1, 2]
        assert [item.status for item in versions] == [VersionStatus.PUBLISHED] * 2
        assert [item.is_current for item in versions] == [False, True]

    catalog = await client.get("/api/v1/datasets", params={"limit": 50})
    assert catalog.status_code == 200
    assert len(catalog.json()["items"]) == 7
    by_format = await client.get("/api/v1/datasets", params={"format": "geojson"})
    assert [item["slug"] for item in by_format.json()["items"]] == [
        "humedad-suelo-sabana-demostracion"
    ]
    by_license = await client.get("/api/v1/datasets", params={"license": "CC0 1.0"})
    assert len(by_license.json()["items"]) == 1
    historic = await client.get("/api/v1/datasets", params={"period": "historic"})
    assert [item["slug"] for item in historic.json()["items"]] == [
        "hidrometeorologia-manizales-demostracion"
    ]
    map_features = (await client.get("/api/v1/map/datasets")).json()["features"]
    assert len(map_features) == 7

    for spec in SEED_DATASETS:
        detail = await client.get(f"/api/v1/datasets/{spec.slug}")
        assert detail.status_code == 200, spec.slug
        current = next(item for item in detail.json()["versions"] if item["is_current"])
        preview = await client.get(f"/api/v1/datasets/{spec.slug}/preview", params={"limit": 5})
        assert preview.status_code == 200, preview.text
        assert preview.json()["returned"] == 5
        query = await client.post(
            f"/api/v1/datasets/{spec.slug}/query",
            json={"columns": ["observed_at"], "order_by": "observed_at", "limit": 3},
        )
        assert query.status_code == 200, query.text
        points = await client.get(f"/api/v1/datasets/{spec.slug}/points", params={"limit": 10})
        assert points.status_code == 200
        assert points.json()["features"], spec.slug
        resource_id = current["resources"][0]["id"]
        download = await client.get(
            f"/api/v1/datasets/{spec.slug}/resources/{resource_id}/download"
        )
        assert download.status_code == 200, spec.slug
        latest = max(spec.versions, key=lambda item: item.number)
        assert download.content == latest.content()
        assert resource_id == seed_resource_id(spec.slug, latest.number, latest.filename)


async def test_seed_resumes_an_unpublished_version_without_duplicates() -> None:
    await seed()
    async with SessionLocal() as session:
        noise = await session.scalar(select(Dataset).where(Dataset.slug == DEMO_SLUG))
        version = await session.scalar(
            select(DatasetVersion).where(
                DatasetVersion.dataset_id == noise.id, DatasetVersion.number == 2
            )
        )
        # Simulate a run interrupted before publication.
        version.status = VersionStatus.READY
        version.is_current = False
        await session.commit()
    counts = await _counts()
    report = await seed()
    assert report[DEMO_SLUG] == ["omitida", "reanudada"]
    after = await _counts()
    assert after["resources"] == counts["resources"]
    assert after["mappings"] == counts["mappings"]
    assert after["jobs"] == counts["jobs"]


def test_serializers_reject_unknown_format() -> None:
    try:
        serialize("xml", [{"observed_at": "2026-01-01T00:00:00Z"}])
    except ValueError as exc:
        assert "Unsupported" in str(exc)
    else:  # pragma: no cover - defensive
        raise AssertionError("serialize accepted an unknown format")

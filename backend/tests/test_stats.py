from __future__ import annotations

from datetime import UTC, datetime

from httpx import AsyncClient
from sqlalchemy import select

from app.db.models import Dataset, DatasetStatus
from app.db.session import SessionLocal
from app.seed import seed
from app.services.stats import build_catalog_stats


async def test_stats_on_empty_catalog_returns_zeroes(client: AsyncClient) -> None:
    response = await client.get("/api/v1/stats")
    assert response.status_code == 200
    body = response.json()
    assert body["totals"] == {
        "datasets": 0,
        "published_versions": 0,
        "resources": 0,
        "rows": 0,
        "bytes": 0,
        "downloads": 0,
    }
    assert body["by_topic"] == body["by_format"] == body["by_license"] == []
    assert body["geographic"] == {
        "datasets_with_location": 0,
        "datasets_without_location": 0,
        "bbox": None,
        "locations": [],
    }
    assert body["temporal"] == {
        "datasets_with_coverage": 0,
        "starts_at": None,
        "ends_at": None,
        "by_year": [],
    }


async def test_stats_aggregate_only_published_datasets(
    client: AsyncClient, published_dataset: dict[str, object]
) -> None:
    # A draft and an archived dataset must never leak into public metrics.
    draft = await client.post(
        "/api/v1/datasets",
        headers={"X-Dev-User": "publisher-one"},
        json={"title": "Borrador privado", "topic": "Secreto", "license": "CC0 1.0"},
    )
    assert draft.status_code == 201
    download = await client.get(
        f"/api/v1/datasets/{published_dataset['slug']}/resources/"
        f"{published_dataset['resource_id']}/download"
    )
    assert download.status_code == 200

    body = (await client.get("/api/v1/stats")).json()
    assert body["totals"] == {
        "datasets": 1,
        "published_versions": 1,
        "resources": 1,
        "rows": 2,
        "bytes": len(published_dataset["csv_data"]),
        "downloads": 1,
    }
    assert body["by_topic"] == [{"key": "Aire", "datasets": 1, "resources": 0, "rows": 0}]
    assert body["by_format"] == [{"key": "csv", "datasets": 1, "resources": 1, "rows": 2}]
    assert body["by_license"] == [{"key": "CC BY 4.0", "datasets": 1, "resources": 0, "rows": 0}]
    geographic = body["geographic"]
    assert geographic["datasets_with_location"] == 1
    assert geographic["bbox"] == [-74.0721, 4.711, -74.0721, 4.711]
    assert geographic["locations"][0]["slug"] == published_dataset["slug"]
    assert body["temporal"]["datasets_with_coverage"] == 1
    assert body["temporal"]["by_year"] == [{"year": 2026, "datasets": 1}]
    assert body["temporal"]["starts_at"].startswith("2026-08-01T00:00:00")

    archived = await client.post(
        f"/api/v1/datasets/{published_dataset['id']}/archive",
        headers={"X-Dev-User": "publisher-one"},
    )
    assert archived.status_code == 204
    assert (await client.get("/api/v1/stats")).json()["totals"]["datasets"] == 0


async def test_stats_over_seeded_catalog_cover_topics_formats_and_years(
    client: AsyncClient,
) -> None:
    await seed()
    body = (await client.get("/api/v1/stats")).json()
    assert body["totals"]["datasets"] == 7
    assert body["totals"]["published_versions"] == 8
    assert body["totals"]["resources"] == 7
    assert body["totals"]["rows"] == 144 + 216 + 192 + 192 + 144 + 120 + 120
    assert len(body["by_topic"]) == 7
    assert {item["key"] for item in body["by_format"]} == {
        "csv",
        "tsv",
        "json",
        "ndjson",
        "geojson",
        "parquet",
    }
    csv_bucket = next(item for item in body["by_format"] if item["key"] == "csv")
    assert csv_bucket == {"key": "csv", "datasets": 2, "resources": 2, "rows": 264}
    assert body["by_format"][0]["key"] == "csv"  # ranked by number of datasets
    assert body["by_license"][0] == {"key": "CC BY 4.0", "datasets": 2, "resources": 0, "rows": 0}
    west, south, east, north = body["geographic"]["bbox"]
    assert west < -76.5 and east > -73.2 and south < 3.5 and north > 10.9
    assert body["geographic"]["datasets_with_location"] == 7
    assert body["temporal"]["by_year"] == [
        {"year": 2023, "datasets": 1},
        {"year": 2026, "datasets": 6},
    ]


async def test_stats_service_handles_missing_metadata_and_bounds_years() -> None:
    await seed()
    async with SessionLocal() as session:
        from app.api.dependencies import dataset_graph_options

        datasets = list(
            (
                await session.scalars(
                    select(Dataset)
                    .where(Dataset.status == DatasetStatus.PUBLISHED)
                    .options(*dataset_graph_options())
                )
            ).unique()
        )
        target = datasets[0]
        target.topic = None
        target.license = "  "
        current = next(item for item in target.versions if item.is_current)
        current.temporal_coverage.starts_at = datetime(1000, 1, 1, tzinfo=UTC)
        current.temporal_coverage.ends_at = None
        stats = build_catalog_stats(datasets)
        assert any(bucket.key == "Sin tema" for bucket in stats.by_topic)
        assert any(bucket.key == "Sin licencia" for bucket in stats.by_license)
        assert stats.temporal.starts_at == datetime(1000, 1, 1, tzinfo=UTC)
        assert stats.temporal.by_year[0].year == 1000
        await session.rollback()


async def test_stats_version_without_current_flag_falls_back_to_latest() -> None:
    await seed()
    async with SessionLocal() as session:
        from app.api.dependencies import dataset_graph_options

        dataset = await session.scalar(
            select(Dataset)
            .where(Dataset.slug == "micromovilidad-bucaramanga-demostracion")
            .options(*dataset_graph_options())
        )
        for version in dataset.versions:
            version.is_current = False
        stats = build_catalog_stats([dataset])
        assert stats.totals.resources == 1
        assert stats.by_format[0].key == "csv"
        await session.rollback()


async def test_stats_endpoint_is_documented_in_openapi(client: AsyncClient) -> None:
    schema = (await client.get("/api/v1/openapi.json")).json()
    assert "/api/v1/stats" in schema["paths"]
    operation = schema["paths"]["/api/v1/stats"]["get"]
    assert operation["responses"]["200"]["content"]["application/json"]["schema"]["$ref"].endswith(
        "/CatalogStats"
    )

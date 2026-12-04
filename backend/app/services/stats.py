"""Aggregated, anonymous metrics over the published catalog."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Iterable
from datetime import UTC, datetime

from app.db.models import Dataset, VersionStatus
from app.schemas import (
    CatalogStats,
    StatsBucket,
    StatsGeographic,
    StatsLocation,
    StatsTemporal,
    StatsTotals,
    StatsYear,
)
from app.services.catalog import dataset_summary

NO_TOPIC = "Sin tema"
NO_LICENSE = "Sin licencia"
# A malformed coverage must not make the response unbounded.
MAX_YEARS_PER_DATASET = 200


def _as_utc(value: datetime) -> datetime:
    """SQLite returns naive datetimes; coverage timestamps are always stored as UTC."""
    return value if value.tzinfo else value.replace(tzinfo=UTC)


def _ranked(
    counter: Counter[str], extra: dict[str, dict[str, int]] | None = None
) -> list[StatsBucket]:
    extra = extra or {}
    return [
        StatsBucket(key=key, datasets=count, **extra.get(key, {}))
        for key, count in sorted(counter.items(), key=lambda item: (-item[1], item[0]))
    ]


def build_catalog_stats(datasets: Iterable[Dataset]) -> CatalogStats:
    """Aggregate the current published version of each dataset.

    Callers must pass only published, public datasets with their version graph loaded.
    """

    topics: Counter[str] = Counter()
    licenses: Counter[str] = Counter()
    format_datasets: Counter[str] = Counter()
    format_details: dict[str, dict[str, int]] = defaultdict(lambda: {"resources": 0, "rows": 0})
    years: Counter[int] = Counter()
    locations: list[StatsLocation] = []
    bounds: list[tuple[float, float, float, float]] = []
    starts: list[datetime] = []
    ends: list[datetime] = []
    totals = {"datasets": 0, "published_versions": 0, "resources": 0, "rows": 0, "bytes": 0}
    downloads = 0
    with_temporal = 0

    for dataset in datasets:
        summary = dataset_summary(dataset)
        totals["datasets"] += 1
        totals["published_versions"] += sum(
            1 for version in dataset.versions if version.status == VersionStatus.PUBLISHED
        )
        totals["resources"] += summary.resource_count
        totals["rows"] += summary.row_count
        totals["bytes"] += summary.byte_size
        downloads += summary.downloads
        topics[(summary.topic or "").strip() or NO_TOPIC] += 1
        licenses[(summary.license or "").strip() or NO_LICENSE] += 1

        current = next((item for item in dataset.versions if item.is_current), None)
        if current is None and dataset.versions:
            current = max(dataset.versions, key=lambda version: version.number)
        for resource in current.resources if current else []:
            format_details[resource.format]["resources"] += 1
            format_details[resource.format]["rows"] += resource.row_count or 0
        for resource_format in summary.formats:
            format_datasets[resource_format] += 1

        spatial = summary.spatial_coverage
        has_centroid = spatial is not None and spatial.centroid_latitude is not None
        if spatial and has_centroid and spatial.centroid_longitude is not None:
            locations.append(
                StatsLocation(
                    slug=summary.slug,
                    title=summary.title,
                    topic=summary.topic,
                    latitude=spatial.centroid_latitude,
                    longitude=spatial.centroid_longitude,
                )
            )
            bounds.append(
                spatial.bbox
                or (
                    spatial.centroid_longitude,
                    spatial.centroid_latitude,
                    spatial.centroid_longitude,
                    spatial.centroid_latitude,
                )
            )

        temporal = summary.temporal_coverage
        if temporal and (temporal.starts_at or temporal.ends_at):
            with_temporal += 1
            start = temporal.starts_at or temporal.ends_at
            end = temporal.ends_at or temporal.starts_at
            assert start is not None and end is not None
            start, end = _as_utc(start), _as_utc(end)
            starts.append(start)
            ends.append(end)
            first, last = sorted((start.year, end.year))
            for year in range(first, min(last, first + MAX_YEARS_PER_DATASET - 1) + 1):
                years[year] += 1

    bbox = (
        (
            min(item[0] for item in bounds),
            min(item[1] for item in bounds),
            max(item[2] for item in bounds),
            max(item[3] for item in bounds),
        )
        if bounds
        else None
    )
    return CatalogStats(
        generated_at=datetime.now(UTC),
        totals=StatsTotals(**totals, downloads=downloads),
        by_topic=_ranked(topics),
        by_format=_ranked(format_datasets, dict(format_details)),
        by_license=_ranked(licenses),
        geographic=StatsGeographic(
            datasets_with_location=len(locations),
            datasets_without_location=totals["datasets"] - len(locations),
            bbox=bbox,
            locations=sorted(locations, key=lambda item: item.title),
        ),
        temporal=StatsTemporal(
            datasets_with_coverage=with_temporal,
            starts_at=min(starts) if starts else None,
            ends_at=max(ends) if ends else None,
            by_year=[
                StatsYear(year=year, datasets=count) for year, count in sorted(years.items())
            ],
        ),
    )

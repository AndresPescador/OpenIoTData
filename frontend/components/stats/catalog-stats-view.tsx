"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, CalendarRange, Database, Download, Files, HardDrive, Layers, MapPinned, Rows3, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { DemoNotice } from "@/components/shared/demo-notice";
import { ErrorState, LoadingState } from "@/components/shared/query-state";
import { getCatalogStats } from "@/lib/api";
import type { CatalogStats, StatsBucket } from "@/lib/types";
import { formatDate, formatDateTime, formatNumber } from "@/lib/utils";

const percent = (value: number, total: number) => (total ? Math.round((value / total) * 100) : 0);

function formatBytes(bytes: number): string {
  if (!bytes) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toLocaleString("es-CO", { maximumFractionDigits: 1 })} ${units[index]}`;
}

const datasetsLabel = (count: number) => `${formatNumber(count)} ${count === 1 ? "dataset" : "datasets"}`;

function SummaryCards({ stats }: { stats: CatalogStats }) {
  const cards: Array<{ label: string; value: string; detail?: string; icon: LucideIcon }> = [
    { label: "Datasets publicados", value: formatNumber(stats.totals.datasets), detail: `${formatNumber(stats.totals.publishedVersions)} versiones publicadas`, icon: Database },
    { label: "Filas en versiones actuales", value: formatNumber(stats.totals.rows), icon: Rows3 },
    { label: "Recursos", value: formatNumber(stats.totals.resources), icon: Files },
    { label: "Descargas registradas", value: formatNumber(stats.totals.downloads), icon: Download },
    { label: "Volumen original", value: formatBytes(stats.totals.bytes), icon: HardDrive },
    { label: "Con cobertura geográfica", value: `${formatNumber(stats.geographic.withLocation)} de ${formatNumber(stats.totals.datasets)}`, icon: MapPinned },
  ];
  return (
    <dl className="stats-cards">
      {cards.map(({ label, value, detail, icon: Icon }) => (
        <div key={label}>
          <dt><Icon aria-hidden size={18} /> {label}</dt>
          <dd><strong>{value}</strong>{detail ? <span>{detail}</span> : null}</dd>
        </div>
      ))}
    </dl>
  );
}

function BarList({ title, description, items, total, detail, id }: { id: string; title: string; description: string; items: StatsBucket[]; total: number; detail?: (item: StatsBucket) => string }) {
  const max = Math.max(...items.map((item) => item.datasets), 1);
  return (
    <section className="stats-panel" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <p>{description}</p>
      {items.length ? (
        <ol className="stats-bars">
          {items.map((item) => (
            <li key={item.key}>
              <div className="stats-bars__label">
                <span>{item.key}</span>
                <span className="tabular">{datasetsLabel(item.datasets)} · {percent(item.datasets, total)} %</span>
              </div>
              <div className="stats-bars__track" aria-hidden="true"><span style={{ width: `${(item.datasets / max) * 100}%` }} /></div>
              {detail ? <small>{detail(item)}</small> : null}
            </li>
          ))}
        </ol>
      ) : <p className="stats-muted">Sin datos para este desglose.</p>}
    </section>
  );
}

// Left margin leaves room for latitude labels outside the frame.
const SHEET = { width: 420, height: 300, pad: 30, left: 62 };

function CoverageSheet({ stats }: { stats: CatalogStats }) {
  const { bbox, locations } = stats.geographic;
  if (!bbox || !locations.length) return <p className="stats-muted">Ningún dataset publicado declara cobertura geográfica.</p>;
  // Expand degenerate extents so a single point still renders centered.
  const margin = 0.5;
  const west = bbox[0] === bbox[2] ? bbox[0] - margin : bbox[0];
  const east = bbox[0] === bbox[2] ? bbox[2] + margin : bbox[2];
  const south = bbox[1] === bbox[3] ? bbox[1] - margin : bbox[1];
  const north = bbox[1] === bbox[3] ? bbox[3] + margin : bbox[3];
  const x = (longitude: number) => SHEET.left + ((longitude - west) / (east - west)) * (SHEET.width - SHEET.left - SHEET.pad);
  const y = (latitude: number) => SHEET.height - SHEET.pad - ((latitude - south) / (north - south)) * (SHEET.height - SHEET.pad * 2);
  const ticks = [0, 0.5, 1];
  const coord = (value: number) => value.toLocaleString("es-CO", { maximumFractionDigits: 2 });
  return (
    <figure className="stats-sheet">
      <svg viewBox={`0 0 ${SHEET.width} ${SHEET.height}`} role="img" aria-labelledby="stats-sheet-caption">
        <rect x={SHEET.left} y={SHEET.pad} width={SHEET.width - SHEET.left - SHEET.pad} height={SHEET.height - SHEET.pad * 2} className="stats-sheet__frame" />
        {ticks.map((tick) => {
          const gx = SHEET.left + tick * (SHEET.width - SHEET.left - SHEET.pad);
          const gy = SHEET.pad + tick * (SHEET.height - SHEET.pad * 2);
          return (
            <g key={tick} className="stats-sheet__grid">
              <line x1={gx} x2={gx} y1={SHEET.pad} y2={SHEET.height - SHEET.pad} />
              <line x1={SHEET.left} x2={SHEET.width - SHEET.pad} y1={gy} y2={gy} />
              <text x={gx} y={SHEET.height - 14} textAnchor="middle">{coord(west + tick * (east - west))}°</text>
              <text x={SHEET.left - 8} y={gy + 4} textAnchor="end">{coord(north - tick * (north - south))}°</text>
            </g>
          );
        })}
        {locations.map((location) => (
          <g key={location.slug} className="stats-sheet__point">
            <circle cx={x(location.longitude)} cy={y(location.latitude)} r={6} />
            <title>{`${location.title} (${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)})`}</title>
          </g>
        ))}
      </svg>
      <figcaption id="stats-sheet-caption">
        Centroides de {datasetsLabel(locations.length)} entre longitud {coord(bbox[0])}° y {coord(bbox[2])}°, latitud {coord(bbox[1])}° y {coord(bbox[3])}° (EPSG:4326).
      </figcaption>
      <details className="chart-table-alternative">
        <summary>Ver tabla de ubicaciones</summary>
        <div className="table-scroll">
          <table>
            <thead><tr><th scope="col">Dataset</th><th scope="col">Tema</th><th scope="col">Latitud</th><th scope="col">Longitud</th></tr></thead>
            <tbody>
              {locations.map((location) => (
                <tr key={location.slug}>
                  <td><Link className="text-link" href={`/datasets/${location.slug}`}>{location.title}</Link></td>
                  <td>{location.topic ?? "Sin tema"}</td>
                  <td className="tabular">{location.latitude.toFixed(4)}</td>
                  <td className="tabular">{location.longitude.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

function TemporalCoverage({ stats }: { stats: CatalogStats }) {
  const { start, end, byYear, withCoverage } = stats.temporal;
  const max = Math.max(...byYear.map((item) => item.datasets), 1);
  return (
    <section className="stats-panel" aria-labelledby="stats-temporal">
      <h2 id="stats-temporal"><CalendarRange aria-hidden="true" size={20} /> Cobertura temporal</h2>
      {start && end ? (
        <>
          <p>{datasetsLabel(withCoverage)} declaran periodo de observación: desde <strong>{formatDate(start.slice(0, 10))}</strong> hasta <strong>{formatDate(end.slice(0, 10))}</strong>.</p>
          <ol className="stats-years">
            {byYear.map((item) => (
              <li key={item.year}>
                <span className="tabular">{item.year}</span>
                <div className="stats-bars__track" aria-hidden="true"><span style={{ width: `${(item.datasets / max) * 100}%` }} /></div>
                <span className="tabular">{datasetsLabel(item.datasets)}</span>
              </li>
            ))}
          </ol>
        </>
      ) : <p className="stats-muted">Ningún dataset publicado declara cobertura temporal.</p>}
    </section>
  );
}

export function CatalogStatsDashboard({ stats, notice }: { stats: CatalogStats; notice?: string }) {
  const total = stats.totals.datasets;
  return (
    <>
      <DemoNotice notice={notice} />
      {total === 0 ? (
        <div className="query-state query-state--empty" role="status">
          <Layers aria-hidden="true" size={28} />
          <div>
            <strong>Aún no hay datasets publicados.</strong>
            <span>Las estadísticas aparecerán cuando se publique la primera versión.</span>
          </div>
          <Link className="button button--secondary button--small" href="/publish">Publicar datos</Link>
        </div>
      ) : (
        <>
          <SummaryCards stats={stats} />
          <div className="stats-grid">
            <BarList id="stats-topics" title="Temas" description="Datasets publicados por tema declarado." items={stats.byTopic} total={total} />
            <BarList id="stats-formats" title="Formatos" description="Datasets cuya versión actual incluye cada formato." items={stats.byFormat} total={total} detail={(item) => `${formatNumber(item.resources)} ${item.resources === 1 ? "recurso" : "recursos"} · ${formatNumber(item.rows)} filas`} />
            <BarList id="stats-licenses" title="Licencias" description="Licencia abierta declarada por cada dataset." items={stats.byLicense} total={total} />
          </div>
          <div className="stats-grid stats-grid--wide">
            <section className="stats-panel" aria-labelledby="stats-geo">
              <h2 id="stats-geo"><MapPinned aria-hidden="true" size={20} /> Cobertura geográfica</h2>
              <p>{datasetsLabel(stats.geographic.withLocation)} con ubicación declarada · {datasetsLabel(stats.geographic.withoutLocation)} sin ubicación.</p>
              <CoverageSheet stats={stats} />
            </section>
            <TemporalCoverage stats={stats} />
          </div>
        </>
      )}
      <p className="stats-footnote">Calculado el {formatDateTime(stats.generatedAt)} UTC sobre la versión actual de cada dataset publicado. No incluye borradores ni datasets archivados.</p>
    </>
  );
}

export function CatalogStatsView() {
  const query = useQuery({ queryKey: ["catalog-stats"], queryFn: getCatalogStats });
  return (
    <main className="page-shell stats-page" id="main-content">
      <header className="page-heading">
        <h1><BarChart3 aria-hidden="true" size={34} /> Estadísticas del catálogo</h1>
        <p>Cifras agregadas del catálogo público: cuántos datos hay, de qué temas, en qué formatos y licencias, y qué territorio y periodo cubren.</p>
      </header>
      {query.isLoading ? <LoadingState label="Calculando estadísticas del catálogo" /> : null}
      {query.isError ? <ErrorState message="No pudimos calcular las estadísticas del catálogo." retry={() => query.refetch()} /> : null}
      {query.data ? <CatalogStatsDashboard stats={query.data.data} notice={query.data.meta.notice} /> : null}
    </main>
  );
}

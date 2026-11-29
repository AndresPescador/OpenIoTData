import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogStatsDashboard } from "@/components/stats/catalog-stats-view";
import { computeCatalogStats } from "@/lib/api";
import { demoDatasets } from "@/lib/demo-data";
import type { CatalogStats } from "@/lib/types";

const stats = computeCatalogStats(demoDatasets, "2026-11-28T12:00:00Z");

const emptyStats: CatalogStats = {
  generatedAt: "2026-11-28T12:00:00Z",
  totals: { datasets: 0, publishedVersions: 0, resources: 0, rows: 0, bytes: 0, downloads: 0 },
  byTopic: [],
  byFormat: [],
  byLicense: [],
  geographic: { withLocation: 0, withoutLocation: 0, bbox: null, locations: [] },
  temporal: { withCoverage: 0, start: null, end: null, byYear: [] },
};

function renderWithClient(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("estadísticas del catálogo", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("calcula el demo con las mismas reglas que el endpoint", () => {
    expect(stats.totals).toMatchObject({ datasets: 7, publishedVersions: 8, resources: 7, rows: 1128 });
    expect(stats.byFormat[0]).toEqual({ key: "CSV", datasets: 2, resources: 2, rows: 264 });
    expect(stats.byLicense[0]).toMatchObject({ key: "CC BY 4.0", datasets: 2 });
    expect(stats.byTopic).toHaveLength(7);
    expect(stats.geographic.withLocation).toBe(7);
    expect(stats.temporal.byYear).toEqual([{ year: 2023, datasets: 1 }, { year: 2026, datasets: 6 }]);
    expect(stats.temporal.start).toBe("2023-03-01");
  });

  it("muestra tarjetas, desgloses textuales y coberturas accesibles", async () => {
    const user = userEvent.setup();
    render(<CatalogStatsDashboard stats={stats} notice="Datos ilustrativos de demostración" />);
    expect(screen.getByRole("status")).toHaveTextContent("Datos ilustrativos de demostración");
    expect(screen.getByText("Datasets publicados").closest("div")).toHaveTextContent("7");
    expect(screen.getByText("8 versiones publicadas")).toBeInTheDocument();

    const formats = screen.getByRole("region", { name: "Formatos" });
    const csv = within(formats).getAllByRole("listitem")[0];
    expect(csv).toHaveTextContent("CSV");
    expect(csv).toHaveTextContent("2 datasets · 29 %");
    expect(csv).toHaveTextContent("2 recursos · 264 filas");
    expect(within(screen.getByRole("region", { name: "Licencias" })).getAllByRole("listitem")).toHaveLength(6);

    const sheet = screen.getByRole("img", { name: /centroides de 7 datasets/i });
    expect(sheet.querySelectorAll("circle")).toHaveLength(7);
    await user.click(screen.getByText("Ver tabla de ubicaciones"));
    expect(screen.getByRole("link", { name: /micromovilidad compartida/i })).toHaveAttribute("href", "/datasets/micromovilidad-bucaramanga-demostracion");

    const temporal = screen.getByRole("region", { name: /cobertura temporal/i });
    expect(within(temporal).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["20231 dataset", "20266 datasets"]);
  });

  it("presenta un estado vacío sin errores", () => {
    render(<CatalogStatsDashboard stats={emptyStats} />);
    expect(screen.getByText("Aún no hay datasets publicados.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Publicar datos" })).toHaveAttribute("href", "/publish");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("indica la ausencia de coberturas cuando faltan metadatos", () => {
    const partial: CatalogStats = { ...emptyStats, totals: { ...emptyStats.totals, datasets: 1 }, byTopic: [{ key: "Sin tema", datasets: 1, resources: 0, rows: 0 }], geographic: { ...emptyStats.geographic, withoutLocation: 1 } };
    render(<CatalogStatsDashboard stats={partial} />);
    expect(screen.getByText(/ningún dataset publicado declara cobertura geográfica/i)).toBeInTheDocument();
    expect(screen.getByText(/ningún dataset publicado declara cobertura temporal/i)).toBeInTheDocument();
    expect(screen.getAllByText("Sin datos para este desglose.")).toHaveLength(2);
    expect(screen.getByText("Volumen original").closest("div")).toHaveTextContent("—");
  });

  it("adapta la respuesta del API y muestra el error sin datos demo", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test/api/v1");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "false");
    const payload = {
      generated_at: "2026-11-28T12:00:00Z",
      totals: { datasets: 1, published_versions: 2, resources: 1, rows: 10, bytes: 2048, downloads: 3 },
      by_topic: [{ key: "ruido", datasets: 1, resources: 0, rows: 0 }],
      by_format: [{ key: "ndjson", datasets: 1, resources: 1, rows: 10 }],
      by_license: [{ key: "CC0 1.0", datasets: 1, resources: 0, rows: 0 }],
      geographic: { datasets_with_location: 1, datasets_without_location: 0, bbox: [-74, 4, -74, 4], locations: [{ slug: "a", title: "A", topic: null, latitude: 4, longitude: -74 }] },
      temporal: { datasets_with_coverage: 1, starts_at: "2026-01-01T00:00:00Z", ends_at: "2026-02-01T00:00:00Z", by_year: [{ year: 2026, datasets: 1 }] },
    };
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(payload), { status: 200, headers: { "Content-Type": "application/json" } }));
    vi.stubGlobal("fetch", fetchMock);
    const api = await import("@/lib/api");
    const result = await api.getCatalogStats();
    expect(fetchMock.mock.calls[0][0]).toBe("http://api.test/api/v1/stats");
    expect(result.meta.source).toBe("api");
    expect(result.data.byFormat[0].key).toBe("NDJSON");
    expect(result.data.totals).toEqual({ datasets: 1, publishedVersions: 2, resources: 1, rows: 10, bytes: 2048, downloads: 3 });

    fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ detail: "fallo" }), { status: 500 }));
    await expect(api.getCatalogStats()).rejects.toThrow("fallo");

    fetchMock.mockResolvedValueOnce(new Response("{}", { status: 503 }));
    const { CatalogStatsView } = await import("@/components/stats/catalog-stats-view");
    renderWithClient(<CatalogStatsView />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/no pudimos calcular las estadísticas/i);
  });

  it("usa el catálogo demo cuando el modo demostración está activo", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    vi.stubEnv("NEXT_PUBLIC_DEMO_MODE", "true");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sin red")));
    const api = await import("@/lib/api");
    const result = await api.getCatalogStats();
    expect(result.meta.source).toBe("demo");
    expect(result.data.totals.datasets).toBe(7);
  });
});

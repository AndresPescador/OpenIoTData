import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bibtexKey,
  buildApa,
  buildBibtex,
  canonicalDatasetUrl,
  citationAuthor,
  citationInputFromDataset,
  citationYear,
  escapeBibtex,
  type CitationInput,
} from "@/lib/citation";
import { demoDatasets } from "@/lib/demo-data";

const url = "https://datos.example/datasets/ruido-ambiental-bogota-demostracion";

const base: CitationInput = {
  slug: "ruido-ambiental-bogota-demostracion",
  title: "Ruido ambiental en Bogotá — demostración",
  author: "Laboratorio urbano",
  publishedAt: "2026-08-01",
  version: "2",
  license: "CC BY 4.0",
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("citation helpers", () => {
  it("genera BibTeX @misc con metadatos reales y clave estable", () => {
    const bibtex = buildBibtex(base, { url, accessedAt: "2026-11-28" });
    expect(bibtex.startsWith("@misc{openiotdata_ruido_ambiental_bogota_demostracion_2026,\n")).toBe(true);
    expect(bibtex).toContain("author       = {{Laboratorio urbano}}");
    expect(bibtex).toContain("title        = {{Ruido ambiental en Bogotá — demostración}}");
    expect(bibtex).toContain("year         = {2026}");
    expect(bibtex).toContain("version      = {2}");
    expect(bibtex).toContain("publisher    = {OpenIoTData}");
    expect(bibtex).toContain(`howpublished = {\\url{${url}}}`);
    expect(bibtex).toContain(`url          = {${url}}`);
    expect(bibtex).toContain("urldate      = {2026-11-28}");
    expect(bibtex).toContain("note         = {Licencia: CC BY 4.0.}");
    expect(bibtex.trimEnd().endsWith("}")).toBe(true);
  });

  it("genera APA 7 para conjuntos de datos", () => {
    expect(buildApa(base, { url })).toBe(
      `Laboratorio urbano. (2026). Ruido ambiental en Bogotá — demostración (Versión 2) [Conjunto de datos]. OpenIoTData. ${url}`,
    );
  });

  it("maneja campos opcionales ausentes sin dejar separadores vacíos", () => {
    const minimal: CitationInput = { slug: "sin-metadatos", title: "  ", author: null, publishedAt: undefined, version: "", license: "Licencia no declarada" };
    const bibtex = buildBibtex(minimal, { url: "https://x.test/datasets/sin-metadatos" });
    expect(bibtex).not.toMatch(/year|version|note|urldate/);
    expect(bibtex).toContain("title        = {{sin-metadatos}}");
    expect(bibtex).toContain("author       = {{Publicador de OpenIoTData}}");
    expect(bibtexKey(minimal)).toBe("openiotdata_sin_metadatos");
    expect(buildApa(minimal, { url: "https://x.test/d" })).toBe(
      "Publicador de OpenIoTData. (s. f.). sin-metadatos [Conjunto de datos]. OpenIoTData. https://x.test/d",
    );
  });

  it("escapa caracteres especiales de LaTeX en metadatos", () => {
    expect(escapeBibtex("PM2.5 & NO_2 {50%} #1 $x ~ ^ \\")).toBe(
      "PM2.5 \\& NO\\_2 \\{50\\%\\} \\#1 \\$x \\textasciitilde{} \\textasciicircum{} \\textbackslash{}",
    );
    const bibtex = buildBibtex({ ...base, title: "Aire & ruido_50%" }, { url });
    expect(bibtex).toContain("{{Aire \\& ruido\\_50\\%}}");
  });

  it("nunca imprime sujetos internos como autor", () => {
    expect(citationAuthor("seed:openiotdata")).toBe("Equipo de demostración de OpenIoTData");
    expect(citationAuthor("3f2504e0-4f89-11d3-9a0c-0305e82c3301")).toBe("Publicador de OpenIoTData");
    expect(citationAuthor("  Red   agroclimática ")).toBe("Red agroclimática");
  });

  it("ignora fechas ausentes o de relleno", () => {
    expect(citationYear("1970-01-01")).toBeUndefined();
    expect(citationYear("fecha")).toBeUndefined();
    expect(citationYear("2025-03-22T10:00:00Z")).toBe("2025");
  });

  it("agrega aviso ilustrativo y no duplica el punto final del autor", () => {
    const input = { ...base, author: "Equipo S.A.", illustrative: true };
    expect(buildBibtex(input, { url })).toContain("Datos ilustrativos de demostración; no son mediciones oficiales.");
    expect(buildApa(input, { url }).startsWith("Equipo S.A. (2026).")).toBe(true);
  });

  it("construye la URL canónica desde la configuración o el origen", () => {
    expect(canonicalDatasetUrl("calidad aire", "https://a.test/")).toBe("https://a.test/datasets/calidad%20aire");
    expect(canonicalDatasetUrl("x")).toBe(`${window.location.origin}/datasets/x`);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://openiotdata.example/");
    expect(canonicalDatasetUrl("x", "https://ignored.test")).toBe("https://openiotdata.example/datasets/x");
  });

  it("deriva la entrada desde un dataset del catálogo", () => {
    const dataset = demoDatasets[0];
    expect(citationInputFromDataset(dataset)).toMatchObject({ slug: dataset.slug, title: dataset.title, license: dataset.license, version: dataset.version });
  });
});

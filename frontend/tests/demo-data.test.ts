import { describe, expect, it } from "vitest";
import { isIllustrative } from "@/lib/api";
import { demoDatasets } from "@/lib/demo-data";

describe("catálogo demo coherente con el seed", () => {
  it("expone los 7 datasets ilustrativos con slugs únicos", () => {
    expect(demoDatasets).toHaveLength(7);
    expect(new Set(demoDatasets.map((item) => item.slug)).size).toBe(7);
    expect(demoDatasets.map((item) => item.slug)).toContain("ruido-ambiental-bogota-demostracion");
  });

  it("cubre los seis formatos, varias licencias y ciudades", () => {
    const formats = new Set(demoDatasets.flatMap((item) => item.formats));
    expect([...formats].sort()).toEqual(["CSV", "GeoJSON", "JSON", "NDJSON", "Parquet", "TSV"]);
    expect(new Set(demoDatasets.map((item) => item.license)).size).toBeGreaterThanOrEqual(6);
    expect(new Set(demoDatasets.map((item) => item.location?.name)).size).toBe(7);
  });

  it("marca todo el contenido como ilustrativo", () => {
    for (const item of demoDatasets) {
      expect(item.illustrative).toBe(true);
      expect(item.description).toMatch(/ilustrativo de demostración/);
      expect(isIllustrative(item.tags)).toBe(true);
    }
    expect(isIllustrative(["aire", "bogotá"])).toBe(false);
    expect(isIllustrative(["Demostración"])).toBe(true);
  });
});

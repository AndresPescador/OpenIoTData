import React from "react";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FiltersPanel } from "@/components/catalog/filters-panel";
import { LicensesGuide } from "@/components/licenses/licenses-guide";
import { demoDatasets } from "@/lib/demo-data";
import { canonicalLicense, findLicense, LICENSE_IDS, LICENSES, licenseHref } from "@/lib/licenses";

describe("lista única de licencias", () => {
  it("ofrece las seis licencias con nombres canónicos y anclas únicas", () => {
    expect(LICENSE_IDS).toEqual(["CC BY 4.0", "CC BY-SA 4.0", "CC0 1.0", "ODC-By 1.0", "ODbL 1.0", "PDDL 1.0"]);
    expect(new Set(LICENSES.map((item) => item.anchor)).size).toBe(LICENSES.length);
    for (const license of LICENSES) {
      expect(license.legalUrl).toMatch(/^https:\/\/(creativecommons|opendatacommons)\.org\//);
      expect(license.summary.length).toBeGreaterThan(20);
      expect(license.whenToUse.length).toBeGreaterThan(20);
    }
  });

  it("refleja permisos y obligaciones de cada licencia", () => {
    const shareAlike = LICENSES.filter((item) => item.requires.shareAlike).map((item) => item.id);
    const noAttribution = LICENSES.filter((item) => !item.requires.attribution).map((item) => item.id);
    expect(shareAlike).toEqual(["CC BY-SA 4.0", "ODbL 1.0"]);
    expect(noAttribution).toEqual(["CC0 1.0", "PDDL 1.0"]);
    expect(LICENSES.every((item) => item.permits.copy && item.permits.modify && item.permits.commercial)).toBe(true);
  });

  it("resuelve grafías heredadas y valores desconocidos", () => {
    for (const legacy of ["ODC BY 1.0", "ODC-BY 1.0", "odc-by 1.0", " ODC-By 1.0 "]) expect(findLicense(legacy)?.id).toBe("ODC-By 1.0");
    expect(findLicense("cc by-sa 4.0")?.id).toBe("CC BY-SA 4.0");
    expect(findLicense("Licencia propia")).toBeUndefined();
    expect(findLicense("")).toBeUndefined();
    expect(canonicalLicense("ODC BY 1.0")).toBe("ODC-By 1.0");
    expect(canonicalLicense("  Licencia propia ")).toBe("Licencia propia");
    expect(licenseHref("ODbL 1.0")).toBe("/licencias#odbl-1-0");
    expect(licenseHref("Licencia no declarada")).toBe("/licencias");
  });

  it("cubre todas las licencias del catálogo ilustrativo", () => {
    for (const item of demoDatasets) expect(findLicense(item.license)?.id).toBe(item.license);
  });

  it("genera el filtro del catálogo desde la misma lista", () => {
    render(<FiltersPanel filters={{}} onChange={vi.fn()} onClear={vi.fn()} />);
    const select = screen.getByLabelText(/licencia/i);
    expect(within(select).getAllByRole("option").map((option) => option.textContent)).toEqual(["Todas las licencias", ...LICENSE_IDS]);
  });
});

describe("guía pública /licencias", () => {
  it("muestra aviso legal, comparación y una ficha enlazable por licencia", () => {
    render(<LicensesGuide />);
    expect(screen.getByRole("heading", { level: 1, name: /licencias de datos abiertos/i })).toBeInTheDocument();
    expect(screen.getByRole("note", { name: "Aviso legal" })).toHaveTextContent("no constituye asesoría jurídica");

    const table = screen.getByRole("table", { name: /permisos y obligaciones/i });
    const odbl = within(table).getByRole("row", { name: /odbl 1\.0/i });
    expect(within(odbl).getAllByText("Exige")).toHaveLength(2);
    const cc0 = within(table).getByRole("row", { name: /cc0 1\.0/i });
    expect(within(cc0).getAllByText("No exige")).toHaveLength(2);
    expect(within(cc0).getByRole("link", { name: "CC0 1.0" })).toHaveAttribute("href", "#cc0-1-0");

    for (const license of LICENSES) {
      const card = document.getElementById(license.anchor);
      expect(card).not.toBeNull();
      expect(within(card!).getByRole("heading", { level: 2 })).toHaveTextContent(license.name);
      expect(card).toHaveTextContent("Cuándo conviene usarla");
      const legal = within(card!).getByRole("link", { name: new RegExp(`texto legal oficial de ${license.id.replace(/[.]/g, "\.")}`, "i") });
      expect(legal).toHaveAttribute("href", license.legalUrl);
      expect(legal).toHaveAttribute("target", "_blank");
      expect(legal).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(screen.getByText(/se aplica a todas sus versiones publicadas/i)).toBeInTheDocument();
  });
});

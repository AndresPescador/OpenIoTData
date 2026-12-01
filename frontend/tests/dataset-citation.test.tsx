import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DatasetCitation } from "@/components/dataset/dataset-citation";
import { demoDatasets } from "@/lib/demo-data";
import type { Dataset } from "@/lib/types";

const dataset: Dataset = { ...demoDatasets[0], slug: "calidad-aire-demo", title: "Calidad del aire — demo", organization: "Laboratorio urbano", license: "CC BY 4.0", version: "2", publishedAt: "2025-01-14", illustrative: true };
const origin = "https://openiotdata.test";
const expectedUrl = `${origin}/datasets/calidad-aire-demo`;

function mockClipboard(writeText = vi.fn().mockResolvedValue(undefined)) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  return writeText;
}

describe("DatasetCitation", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("muestra cabecera, licencia, aviso ilustrativo y BibTeX por defecto", () => {
    render(<DatasetCitation dataset={dataset} origin={origin} />);
    expect(screen.getByRole("heading", { name: /citar este dataset/i })).toBeInTheDocument();
    const licenseLink = screen.getByRole("link", { name: /licencia declarada: cc by 4\.0/i });
    expect(licenseLink).toHaveTextContent("CC BY 4.0");
    expect(licenseLink).toHaveAttribute("href", "/licencias#cc-by-4-0");
    expect(screen.getByText(/no los cites como mediciones reales/i)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "BibTeX" })).toHaveAttribute("aria-selected", "true");
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveTextContent("@misc{openiotdata_calidad_aire_demo_2025");
    expect(panel).toHaveTextContent(expectedUrl);
  });

  it("alterna a APA con clic y con teclado", async () => {
    const user = userEvent.setup();
    render(<DatasetCitation dataset={dataset} origin={origin} />);
    await user.click(screen.getByRole("tab", { name: "APA" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent(
      `Laboratorio urbano. (2025). Calidad del aire — demo (Versión 2) [Conjunto de datos]. OpenIoTData. ${expectedUrl}`,
    );
    const apa = screen.getByRole("tab", { name: "APA" });
    expect(apa).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "BibTeX" })).toHaveAttribute("tabindex", "-1");
    fireEvent.keyDown(apa, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "BibTeX" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "BibTeX" })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("tab", { name: "BibTeX" }), { key: "End" });
    expect(screen.getByRole("tab", { name: "APA" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "APA" }), { key: "Home" });
    expect(screen.getByRole("tab", { name: "BibTeX" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "BibTeX" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "APA" })).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "APA" }), { key: "Enter" });
    expect(screen.getByRole("tab", { name: "APA" })).toHaveAttribute("aria-selected", "true");
  });

  it("copia la cita activa y muestra el feedback «Copiado» temporalmente", async () => {
    vi.useFakeTimers();
    const writeText = mockClipboard();
    render(<DatasetCitation dataset={dataset} origin={origin} />);
    fireEvent.click(screen.getByRole("tab", { name: "APA" }));
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /copiar cita/i })); });
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("[Conjunto de datos]"));
    expect(screen.getByRole("button", { name: "Copiado" })).toBeInTheDocument();
    expect(screen.getByText(/cita en formato apa copiada/i)).toBeInTheDocument();
    act(() => { vi.advanceTimersByTime(2100); });
    expect(screen.getByRole("button", { name: /copiar cita/i })).toBeInTheDocument();
  });

  it("copia el enlace canónico del dataset", async () => {
    // userEvent installs its own clipboard stub, so mock after setting it up.
    const user = userEvent.setup();
    const writeText = mockClipboard();
    render(<DatasetCitation dataset={dataset} origin={origin} />);
    await user.click(screen.getByRole("button", { name: /copiar enlace/i }));
    expect(writeText).toHaveBeenCalledWith(expectedUrl);
    expect(screen.getByRole("button", { name: /enlace copiado/i })).toBeInTheDocument();
  });

  it("informa un error accesible si el portapapeles no está disponible", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: undefined });
    render(<DatasetCitation dataset={dataset} origin={origin} />);
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /copiar cita/i })); });
    expect(screen.getByRole("alert")).toHaveTextContent(/cópialo manualmente/i);
  });

  it("usa la licencia de relleno cuando el dataset no declara licencia", () => {
    render(<DatasetCitation dataset={{ ...dataset, license: "Licencia no declarada", illustrative: false }} origin={origin} />);
    expect(screen.getByRole("link", { name: /licencia declarada: licencia no declarada/i })).toHaveAttribute("href", "/licencias");
    expect(screen.queryByText(/no los cites como mediciones reales/i)).not.toBeInTheDocument();
    expect(screen.getByRole("tabpanel")).not.toHaveTextContent("note");
  });
});

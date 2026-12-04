"use client";

import { Check, Clipboard, Link2, Quote, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { licenseHref } from "@/lib/licenses";
import { buildCitation, canonicalDatasetUrl, citationInputFromDataset, citationLicense, type CitationFormat } from "@/lib/citation";
import type { Dataset } from "@/lib/types";

const formats: Array<{ id: CitationFormat; label: string }> = [
  { id: "bibtex", label: "BibTeX" },
  { id: "apa", label: "APA" },
];

type CopyTarget = "citation" | "link";
type CopyState = { target: CopyTarget; status: "copied" | "error" } | null;

const FEEDBACK_MS = 2000;

async function writeClipboard(text: string) {
  if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
  await navigator.clipboard.writeText(text);
}

export function DatasetCitation({ dataset, origin, accessedAt }: { dataset: Dataset; origin?: string; accessedAt?: string }) {
  const [format, setFormat] = useState<CitationFormat>("bibtex");
  const [copyState, setCopyState] = useState<CopyState>(null);
  const timer = useRef<number | undefined>(undefined);
  const tabRefs = useRef<Record<CitationFormat, HTMLButtonElement | null>>({ bibtex: null, apa: null });
  const baseId = useId();
  const headingId = `${baseId}-heading`;

  const url = useMemo(() => canonicalDatasetUrl(dataset.slug, origin), [dataset.slug, origin]);
  const citation = useMemo(
    () => buildCitation(format, citationInputFromDataset(dataset), { url, accessedAt }),
    [format, dataset, url, accessedAt],
  );
  const license = citationLicense(dataset.license);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (target: CopyTarget) => {
    window.clearTimeout(timer.current);
    try {
      await writeClipboard(target === "citation" ? citation : url);
      setCopyState({ target, status: "copied" });
    } catch {
      setCopyState({ target, status: "error" });
    }
    timer.current = window.setTimeout(() => setCopyState(null), FEEDBACK_MS);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = formats.findIndex((item) => item.id === format);
    let next: number | undefined;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % formats.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + formats.length) % formats.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = formats.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    const nextFormat = formats[next].id;
    setFormat(nextFormat);
    setCopyState(null);
    tabRefs.current[nextFormat]?.focus();
  };

  const copied = (target: CopyTarget) => copyState?.target === target && copyState.status === "copied";
  const announcement = copyState
    ? copyState.status === "copied"
      ? copyState.target === "citation" ? `Cita en formato ${format === "bibtex" ? "BibTeX" : "APA"} copiada al portapapeles.` : "Enlace del dataset copiado al portapapeles."
      : "No se pudo acceder al portapapeles. Selecciona el texto y cópialo manualmente."
    : "";

  return (
    <section className="detail-section citation-card" aria-labelledby={headingId}>
      <div className="citation-card__header">
        <h2 id={headingId}><Quote aria-hidden="true" size={20} /> Citar este dataset</h2>
        <Link className="badge badge--link citation-card__license" href={licenseHref(dataset.license)} aria-label={`Licencia declarada: ${dataset.license}. Ver qué permite y qué exige`}>{license ?? dataset.license}</Link>
      </div>
      <p className="citation-card__intro">
        Si usas estos datos en una investigación, informe o aplicación, cita la versión {dataset.version} para que otras personas puedan reproducir tu trabajo.
      </p>
      {dataset.illustrative ? (
        <p className="citation-card__notice"><TriangleAlert aria-hidden="true" size={16} /> Datos ilustrativos de demostración: no los cites como mediciones reales.</p>
      ) : null}

      <div className="citation-tabs" role="tablist" aria-label="Formato de la cita">
        {formats.map((item) => (
          <button
            key={item.id}
            ref={(node) => { tabRefs.current[item.id] = node; }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-selected={format === item.id}
            aria-controls={`${baseId}-panel`}
            tabIndex={format === item.id ? 0 : -1}
            onClick={() => { setFormat(item.id); setCopyState(null); }}
            onKeyDown={onTabKeyDown}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="citation-block" role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${format}`}>
        <pre tabIndex={0} aria-label={`Cita en formato ${format === "bibtex" ? "BibTeX" : "APA"}`}><code>{citation}</code></pre>
      </div>

      <div className="citation-actions">
        <Button variant="primary" size="small" onClick={() => copy("citation")}>
          {copied("citation") ? <Check aria-hidden="true" size={16} /> : <Clipboard aria-hidden="true" size={16} />}
          {copied("citation") ? "Copiado" : "Copiar cita"}
        </Button>
        <Button variant="secondary" size="small" onClick={() => copy("link")}>
          {copied("link") ? <Check aria-hidden="true" size={16} /> : <Link2 aria-hidden="true" size={16} />}
          {copied("link") ? "Enlace copiado" : "Copiar enlace"}
        </Button>
        <code className="citation-url" title={url}>{url}</code>
      </div>
      {copyState?.status === "error" ? <p className="citation-error" role="alert">{announcement}</p> : null}
      <p className="sr-only" aria-live="polite">{copyState?.status === "copied" ? announcement : ""}</p>
    </section>
  );
}

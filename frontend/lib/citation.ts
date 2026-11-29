import type { Dataset } from "@/lib/types";

export type CitationFormat = "bibtex" | "apa";

export const PLATFORM_NAME = "OpenIoTData";

/** Placeholder license produced by the API adapter when the backend has none. */
const UNDECLARED_LICENSE = "Licencia no declarada";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CitationInput {
  slug: string;
  title: string;
  author?: string | null;
  publishedAt?: string | null;
  version?: string | null;
  license?: string | null;
  illustrative?: boolean;
}

export interface CitationOptions {
  /** Absolute canonical URL of the dataset page. */
  url: string;
  /** Access date (YYYY-MM-DD) for BibTeX `urldate`. Omitted when not provided. */
  accessedAt?: string;
}

const clean = (value: string | null | undefined) => value?.replace(/\s+/g, " ").trim() ?? "";

/**
 * Human-readable author for a citation. Internal identity subjects (Keycloak UUIDs or
 * `seed:` subjects) are never printed: they are replaced with a neutral platform label.
 */
export function citationAuthor(author: string | null | undefined): string {
  const value = clean(author);
  if (!value) return `Publicador de ${PLATFORM_NAME}`;
  if (value.toLowerCase().startsWith("seed:")) return `Equipo de demostración de ${PLATFORM_NAME}`;
  if (UUID_PATTERN.test(value)) return `Publicador de ${PLATFORM_NAME}`;
  return value;
}

/** Four-digit publication year, or undefined when the date is absent or a placeholder. */
export function citationYear(publishedAt: string | null | undefined): string | undefined {
  const match = /^(\d{4})-\d{2}-\d{2}/.exec(clean(publishedAt));
  if (!match || match[1] === "1970") return undefined;
  return match[1];
}

export function citationLicense(license: string | null | undefined): string | undefined {
  const value = clean(license);
  return value && value !== UNDECLARED_LICENSE ? value : undefined;
}

export function citationVersion(version: string | null | undefined): string | undefined {
  const value = clean(version).replace(/^v/i, "");
  return value || undefined;
}

/** Canonical public URL of a dataset page. Prefers the configured public site URL. */
export function canonicalDatasetUrl(slug: string, origin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const browserOrigin = typeof window === "undefined" ? undefined : window.location.origin;
  const base = (configured || origin || browserOrigin || "").replace(/\/+$/, "");
  return `${base}/datasets/${encodeURIComponent(slug)}`;
}

const BIBTEX_SPECIALS: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "{": "\\{",
  "}": "\\}",
  "&": "\\&",
  "%": "\\%",
  $: "\\$",
  "#": "\\#",
  _: "\\_",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};

/** Escape LaTeX special characters so user metadata cannot break the BibTeX entry. */
export function escapeBibtex(value: string): string {
  return clean(value).replace(/[\\{}&%$#_~^]/g, (character) => BIBTEX_SPECIALS[character]);
}

/** URLs keep their characters; only braces and backslashes would break the field. */
const escapeBibtexUrl = (value: string) => value.replace(/[{}\\]/g, encodeURIComponent);

export function bibtexKey(input: Pick<CitationInput, "slug" | "publishedAt">): string {
  const slug = input.slug.normalize("NFKD").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);
  return ["openiotdata", slug || "dataset", citationYear(input.publishedAt)].filter(Boolean).join("_");
}

export function buildBibtex(input: CitationInput, options: CitationOptions): string {
  const year = citationYear(input.publishedAt);
  const version = citationVersion(input.version);
  const license = citationLicense(input.license);
  const notes = [
    license ? `Licencia: ${license}` : undefined,
    input.illustrative ? "Datos ilustrativos de demostración; no son mediciones oficiales" : undefined,
  ].filter(Boolean);
  const fields: Array<[string, string | undefined]> = [
    // Double braces keep a corporate or free-text author as a single literal name.
    ["author", `{${escapeBibtex(citationAuthor(input.author))}}`],
    ["title", `{${escapeBibtex(clean(input.title) || input.slug)}}`],
    ["year", year],
    ["version", version ? escapeBibtex(version) : undefined],
    ["publisher", PLATFORM_NAME],
    ["howpublished", `\\url{${escapeBibtexUrl(options.url)}}`],
    ["url", escapeBibtexUrl(options.url)],
    ["urldate", options.accessedAt],
    ["note", notes.length ? `${escapeBibtex(notes.join(". "))}.` : undefined],
  ];
  const body = fields
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([name, value]) => `  ${name.padEnd(12)} = {${value}}`)
    .join(",\n");
  return `@misc{${bibtexKey(input)},\n${body}\n}`;
}

export function buildApa(input: CitationInput, options: CitationOptions): string {
  const author = citationAuthor(input.author);
  const year = citationYear(input.publishedAt) ?? "s. f.";
  const version = citationVersion(input.version);
  const title = clean(input.title) || input.slug;
  const authorPart = /[.!?]$/.test(author) ? author : `${author}.`;
  const titlePart = `${title}${version ? ` (Versión ${version})` : ""} [Conjunto de datos].`;
  return `${authorPart} (${year}). ${titlePart} ${PLATFORM_NAME}. ${options.url}`;
}

export function citationInputFromDataset(dataset: Dataset): CitationInput {
  return {
    slug: dataset.slug,
    title: dataset.title,
    author: dataset.organization || dataset.author,
    publishedAt: dataset.publishedAt,
    version: dataset.version,
    license: dataset.license,
    illustrative: dataset.illustrative,
  };
}

export function buildCitation(format: CitationFormat, input: CitationInput, options: CitationOptions): string {
  return format === "bibtex" ? buildBibtex(input, options) : buildApa(input, options);
}

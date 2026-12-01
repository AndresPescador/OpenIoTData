/**
 * Single source of truth for the open licenses OpenIoTData offers.
 *
 * The publish wizard, the catalog filter, the public /licencias guide and the license
 * badges all read this list, so a license is always written the same way. The backend
 * stores the license as free text; `id` is the canonical value that gets persisted.
 */

export type LicenseScope = "contenido" | "base de datos";

export interface OpenLicense {
  /** Canonical value stored in the dataset metadata. */
  id: string;
  /** URL fragment used by /licencias#anchor. */
  anchor: string;
  name: string;
  steward: "Creative Commons" | "Open Data Commons";
  scope: LicenseScope;
  /** One-line summary shown in the wizard and the guide. */
  summary: string;
  permits: { copy: boolean; modify: boolean; commercial: boolean };
  requires: { attribution: boolean; shareAlike: boolean };
  whenToUse: string;
  notes: string;
  legalUrl: string;
  /** Older spellings that must still resolve to this license. */
  aliases?: string[];
}

export const LICENSES: readonly OpenLicense[] = [
  {
    id: "CC BY 4.0",
    anchor: "cc-by-4-0",
    name: "Creative Commons Atribución 4.0 Internacional",
    steward: "Creative Commons",
    scope: "contenido",
    summary: "Reutilización libre, incluso comercial, siempre que se reconozca la autoría.",
    permits: { copy: true, modify: true, commercial: true },
    requires: { attribution: true, shareAlike: false },
    whenToUse: "Opción por defecto cuando quieres la máxima reutilización y que se cite la fuente.",
    notes: "Cubre también los derechos sui generis sobre bases de datos. La atribución debe indicar autoría, licencia, enlace y si hubo cambios.",
    legalUrl: "https://creativecommons.org/licenses/by/4.0/legalcode",
  },
  {
    id: "CC BY-SA 4.0",
    anchor: "cc-by-sa-4-0",
    name: "Creative Commons Atribución-CompartirIgual 4.0 Internacional",
    steward: "Creative Commons",
    scope: "contenido",
    summary: "Como CC BY, pero las adaptaciones que se compartan deben usar la misma licencia.",
    permits: { copy: true, modify: true, commercial: true },
    requires: { attribution: true, shareAlike: true },
    whenToUse: "Cuando quieres que las versiones derivadas sigan siendo abiertas en las mismas condiciones.",
    notes: "El compartir igual puede dificultar la combinación con datos publicados bajo otras licencias.",
    legalUrl: "https://creativecommons.org/licenses/by-sa/4.0/legalcode",
  },
  {
    id: "CC0 1.0",
    anchor: "cc0-1-0",
    name: "Creative Commons CC0 1.0 Universal (dedicación al dominio público)",
    steward: "Creative Commons",
    scope: "contenido",
    summary: "Renuncia a los derechos en la medida que lo permita la ley: uso sin condiciones.",
    permits: { copy: true, modify: true, commercial: true },
    requires: { attribution: false, shareAlike: false },
    whenToUse: "Cuando priorizas la integración sin fricción en otros sistemas y no necesitas exigir crédito.",
    notes: "Citar la fuente sigue siendo una buena práctica, aunque no es obligatorio.",
    legalUrl: "https://creativecommons.org/publicdomain/zero/1.0/legalcode",
  },
  {
    id: "ODC-By 1.0",
    anchor: "odc-by-1-0",
    name: "Open Data Commons Attribution License v1.0",
    steward: "Open Data Commons",
    scope: "base de datos",
    summary: "Licencia específica para bases de datos que exige atribución.",
    permits: { copy: true, modify: true, commercial: true },
    requires: { attribution: true, shareAlike: false },
    whenToUse: "Cuando lo valioso es la base de datos en sí (estructura y compilación) y quieres que se cite.",
    notes: "Licencia la base de datos, no necesariamente cada contenido individual; esos contenidos pueden tener sus propios derechos.",
    legalUrl: "https://opendatacommons.org/licenses/by/1-0/",
    aliases: ["ODC BY 1.0", "ODC-BY 1.0"],
  },
  {
    id: "ODbL 1.0",
    anchor: "odbl-1-0",
    name: "Open Data Commons Open Database License v1.0",
    steward: "Open Data Commons",
    scope: "base de datos",
    summary: "Base de datos con atribución y compartir igual para las bases derivadas que se publiquen.",
    permits: { copy: true, modify: true, commercial: true },
    requires: { attribution: true, shareAlike: true },
    whenToUse: "Cuando quieres que las mejoras a la base de datos vuelvan a quedar abiertas.",
    notes: "Las obras producidas (por ejemplo, un mapa o un gráfico) pueden publicarse con otros términos, indicando la fuente. Las bases adaptadas que se distribuyan deben conservar la ODbL y no quedar cerradas por medidas técnicas.",
    legalUrl: "https://opendatacommons.org/licenses/odbl/1-0/",
  },
  {
    id: "PDDL 1.0",
    anchor: "pddl-1-0",
    name: "Open Data Commons Public Domain Dedication and License v1.0",
    steward: "Open Data Commons",
    scope: "base de datos",
    summary: "Dedica la base de datos y su contenido al dominio público: uso sin condiciones.",
    permits: { copy: true, modify: true, commercial: true },
    requires: { attribution: false, shareAlike: false },
    whenToUse: "Equivalente a CC0 pensado para bases de datos, cuando no quieres imponer condiciones.",
    notes: "Open Data Commons recomienda acompañarla de normas comunitarias voluntarias, como citar la fuente.",
    legalUrl: "https://opendatacommons.org/licenses/pddl/1-0/",
  },
];

export const LICENSE_IDS = LICENSES.map((license) => license.id);

export const LICENSES_PATH = "/licencias";

const normalize = (value: string) => value.normalize("NFKD").toLowerCase().replace(/[\s_-]+/g, "");

/** Resolve a stored license string (canonical or legacy spelling) to its definition. */
export function findLicense(value: string | null | undefined): OpenLicense | undefined {
  if (!value?.trim()) return undefined;
  const key = normalize(value);
  return LICENSES.find((license) => [license.id, ...(license.aliases ?? [])].some((name) => normalize(name) === key));
}

/** Canonical spelling for a stored license; unknown values are returned trimmed. */
export function canonicalLicense(value: string): string {
  return findLicense(value)?.id ?? value.trim();
}

/** Link to the guide entry for a license, or to the guide itself when it is unknown. */
export function licenseHref(value: string | null | undefined): string {
  const license = findLicense(value);
  return license ? `${LICENSES_PATH}#${license.anchor}` : LICENSES_PATH;
}

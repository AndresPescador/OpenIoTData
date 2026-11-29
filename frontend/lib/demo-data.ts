import type { Dataset, ModerationItem, SensorReading } from "@/lib/types";

const downloadCsv = (title: string) =>
  `data:text/csv;charset=utf-8,${encodeURIComponent(`observed_at,sensor_id,value,unit\n2026-08-20T10:00:00Z,DEMO-01,42.7,illustrative\n# ${title}`)}`;

const commonSchema = (unit: string): Dataset["schema"] => [
  {
    name: "observed_at",
    type: "timestamp",
    nullable: false,
    nullRate: 0,
    semantic: "time",
    examples: ["2026-08-20T10:00:00Z"],
  },
  {
    name: "sensor_id",
    type: "string",
    nullable: false,
    nullRate: 0,
    semantic: "sensor",
    examples: ["SEN-BOG-014"],
  },
  {
    name: "value",
    type: "number",
    nullable: true,
    nullRate: 0.012,
    semantic: "measure",
    unit,
    examples: [42.7, 39.1],
  },
  {
    name: "latitude",
    type: "number",
    nullable: false,
    nullRate: 0,
    semantic: "latitude",
    examples: [4.711],
  },
  {
    name: "longitude",
    type: "number",
    nullable: false,
    nullRate: 0,
    semantic: "longitude",
    examples: [-74.0721],
  },
];

// The demo catalog mirrors backend/app/seed.py (same slugs, titles, topics, formats,
// licenses and places) so NEXT_PUBLIC_DEMO_MODE=true stays coherent with `make seed`.
const SEED_ORGANIZATION = "Equipo de demostración de OpenIoTData";
const ILLUSTRATIVE = "Dataset ilustrativo de demostración generado sintéticamente para validar OpenIoTData. No representa mediciones oficiales ni ha sido validado científicamente.";

function dataset(
  values: Pick<
    Dataset,
    | "id"
    | "slug"
    | "title"
    | "description"
    | "sensorType"
    | "variable"
    | "topic"
    | "license"
    | "formats"
    | "rows"
    | "size"
    | "downloads"
    | "updatedAt"
    | "publishedAt"
    | "location"
    | "temporal"
    | "version"
  > & { unit: string; tags: string[] },
): Dataset {
  const { unit, ...rest } = values;
  return {
    ...rest,
    description: `${values.description} ${ILLUSTRATIVE}`,
    organization: SEED_ORGANIZATION,
    author: SEED_ORGANIZATION,
    tags: [...values.tags, "demostración", "ilustrativo"],
    apiAvailable: true,
    schema: commonSchema(unit),
    resources: values.formats.map((format, index) => ({
      id: `${values.id}-r${index + 1}`,
      name: `${values.slug}.${format.toLowerCase()}`,
      format,
      size: values.size,
      rows: values.rows,
      checksum: `sha256:${values.id.repeat(12).slice(0, 48)}`,
      status: "ready",
      downloadUrl: downloadCsv(values.title),
    })),
    activity: [
      { id: `${values.id}-a1`, date: values.updatedAt, title: `Versión ${values.version} · published`, detail: "Datos ilustrativos cargados por el seed de demostración." },
      ...(values.version !== "1" ? [{ id: `${values.id}-a2`, date: values.publishedAt, title: "Versión 1 · published", detail: "Datos ilustrativos iniciales." }] : []),
    ],
    quality: { technical: "Aprobada", completeness: 100, provenance: "Verificada por checksum" },
    illustrative: true,
    status: "published",
  };
}

export const demoDatasets: Dataset[] = [
  dataset({
    id: "01",
    slug: "calidad-aire-medellin-demostracion",
    title: "Calidad del aire en Medellín — demostración",
    description: "Material particulado (PM2.5, PM10) y NO₂ horarios en tres estaciones del valle.",
    sensorType: "calidad del aire",
    variable: "pm25",
    topic: "calidad del aire",
    tags: ["calidad del aire", "pm2.5", "medellín"],
    license: "ODbL 1.0",
    formats: ["Parquet"],
    rows: 216,
    size: "9,8 KB",
    downloads: 12,
    updatedAt: "2026-11-28",
    publishedAt: "2026-11-28",
    version: "1",
    unit: "µg/m³",
    temporal: { start: "2026-07-10", end: "2026-07-12", frequency: "1 hora" },
    location: { name: "Medellín, Antioquia", latitude: 6.2463, longitude: -75.5731, precision: "exacta" },
  }),
  dataset({
    id: "02",
    slug: "ruido-ambiental-bogota-demostracion",
    title: "Ruido ambiental en Bogotá — demostración",
    description: "Niveles sonoros equivalentes (Leq) de sensores urbanos en Bogotá.",
    sensorType: "ruido",
    variable: "leq_db",
    topic: "ruido",
    tags: ["ruido", "bogotá"],
    license: "CC BY 4.0",
    formats: ["CSV"],
    rows: 144,
    size: "7,9 KB",
    downloads: 27,
    updatedAt: "2026-11-28",
    publishedAt: "2026-08-01",
    version: "2",
    unit: "dB(A)",
    temporal: { start: "2026-09-01", end: "2026-09-02", frequency: "1 hora" },
    location: { name: "Bogotá D.C.", latitude: 4.7048, longitude: -74.0768, precision: "exacta" },
  }),
  dataset({
    id: "03",
    slug: "trafico-vehicular-cali-demostracion",
    title: "Tráfico vehicular en Cali — demostración",
    description: "Aforos vehiculares y velocidad media por corredor con espiras simuladas.",
    sensorType: "movilidad",
    variable: "vehicles_per_hour",
    topic: "movilidad",
    tags: ["movilidad", "tráfico", "cali"],
    license: "CC BY-SA 4.0",
    formats: ["TSV"],
    rows: 192,
    size: "12,4 KB",
    downloads: 9,
    updatedAt: "2026-11-28",
    publishedAt: "2026-11-28",
    version: "1",
    unit: "veh/h",
    temporal: { start: "2026-06-02", end: "2026-06-03", frequency: "1 hora" },
    location: { name: "Cali, Valle del Cauca", latitude: 3.444, longitude: -76.5312, precision: "exacta" },
  }),
  dataset({
    id: "04",
    slug: "hidrometeorologia-manizales-demostracion",
    title: "Hidrometeorología en Manizales — demostración",
    description: "Temperatura, humedad, precipitación y nivel de cauce cada tres horas (2023).",
    sensorType: "hidrometeorología",
    variable: "precipitation_mm",
    topic: "hidrometeorología",
    tags: ["hidrometeorología", "lluvia", "manizales"],
    license: "CC0 1.0",
    formats: ["JSON"],
    rows: 192,
    size: "41,2 KB",
    downloads: 5,
    updatedAt: "2026-11-28",
    publishedAt: "2026-11-28",
    version: "1",
    unit: "mm",
    temporal: { start: "2023-03-01", end: "2023-03-12", frequency: "3 horas" },
    location: { name: "Manizales, Caldas", latitude: 5.0632, longitude: -75.5004, precision: "exacta" },
  }),
  dataset({
    id: "05",
    slug: "consumo-energetico-barranquilla-demostracion",
    title: "Consumo energético de edificios en Barranquilla — demostración",
    description: "Potencia activa y energía horaria de medidores en tres edificios públicos.",
    sensorType: "energía",
    variable: "energy_kwh",
    topic: "energía",
    tags: ["energía", "consumo", "barranquilla"],
    license: "ODC-By 1.0",
    formats: ["NDJSON"],
    rows: 144,
    size: "26,1 KB",
    downloads: 7,
    updatedAt: "2026-11-28",
    publishedAt: "2026-11-28",
    version: "1",
    unit: "kWh",
    temporal: { start: "2026-10-05", end: "2026-10-06", frequency: "1 hora" },
    location: { name: "Barranquilla, Atlántico", latitude: 10.9863, longitude: -74.7941, precision: "exacta" },
  }),
  dataset({
    id: "06",
    slug: "humedad-suelo-sabana-demostracion",
    title: "Humedad de suelo en la Sabana de Bogotá — demostración",
    description: "Sondas de humedad y temperatura de suelo en cinco parcelas agrícolas.",
    sensorType: "humedad de suelo",
    variable: "soil_moisture_pct",
    topic: "humedad de suelo",
    tags: ["humedad de suelo", "agricultura", "sabana"],
    license: "PDDL 1.0",
    formats: ["GeoJSON"],
    rows: 120,
    size: "28,7 KB",
    downloads: 4,
    updatedAt: "2026-11-28",
    publishedAt: "2026-11-28",
    version: "1",
    unit: "%",
    temporal: { start: "2026-04-14", end: "2026-04-15", frequency: "2 horas" },
    location: { name: "Sabana de Bogotá", latitude: 4.788, longitude: -74.145, precision: "aproximada" },
  }),
  dataset({
    id: "07",
    slug: "micromovilidad-bucaramanga-demostracion",
    title: "Micromovilidad compartida en Bucaramanga — demostración",
    description: "Disponibilidad horaria de bicicletas, patinetas y anclajes por estación.",
    sensorType: "micromovilidad",
    variable: "bikes_available",
    topic: "micromovilidad",
    tags: ["micromovilidad", "bicicletas", "bucaramanga"],
    license: "CC BY 4.0",
    formats: ["CSV"],
    rows: 120,
    size: "8,3 KB",
    downloads: 11,
    updatedAt: "2026-11-28",
    publishedAt: "2026-11-28",
    version: "1",
    unit: "unidades",
    temporal: { start: "2026-11-02", end: "2026-11-02", frequency: "1 hora" },
    location: { name: "Bucaramanga, Santander", latitude: 7.119, longitude: -73.1143, precision: "exacta" },
  }),
];

export const demoReadings: SensorReading[] = [
  { observedAt: "2026-08-20T06:00:00Z", value: 31.4, unit: "µg/m³", station: "SEN-BOG-014" },
  { observedAt: "2026-08-20T07:00:00Z", value: 38.9, unit: "µg/m³", station: "SEN-BOG-014" },
  { observedAt: "2026-08-20T08:00:00Z", value: 45.2, unit: "µg/m³", station: "SEN-BOG-014" },
  { observedAt: "2026-08-20T09:00:00Z", value: 42.7, unit: "µg/m³", station: "SEN-BOG-014" },
  { observedAt: "2026-08-20T10:00:00Z", value: 36.1, unit: "µg/m³", station: "SEN-BOG-014" },
  { observedAt: "2026-08-20T11:00:00Z", value: 33.8, unit: "µg/m³", station: "SEN-BOG-014" },
  { observedAt: "2026-08-20T12:00:00Z", value: 29.6, unit: "µg/m³", station: "SEN-BOG-014" },
];

export const demoModeration: ModerationItem[] = [
  { id: "M-104", datasetId: "demo-aforo", dataset: "Sensores de aforo peatonal", owner: "Laboratorio ciudadano", reason: "Privacidad", details: "Revisar posible identificador personal", state: "open", status: "Pendiente", reportedAt: "2026-08-23 14:10" },
  { id: "M-103", datasetId: "demo-clima", dataset: "Estaciones meteorológicas escolares", owner: "Aula abierta", reason: "Formato", details: "Archivo no coincide con el formato declarado", state: "quarantined", status: "En cuarentena", reportedAt: "2026-08-22 09:42" },
  { id: "M-102", datasetId: "demo-ruido", dataset: "Ruido de corredores viales", owner: "Nodo acústico", reason: "Ubicación sensible", details: "Coordenada sensible reportada", state: "resolved", status: "Revisado", reportedAt: "2026-08-21 18:07" },
];

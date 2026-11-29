import type { Metadata } from "next";
import { CatalogStatsView } from "@/components/stats/catalog-stats-view";

export const metadata: Metadata = {
  title: "Estadísticas",
  description: "Métricas agregadas del catálogo público de OpenIoTData: temas, formatos, licencias y cobertura geográfica y temporal.",
};

export default function StatsPage() { return <CatalogStatsView />; }

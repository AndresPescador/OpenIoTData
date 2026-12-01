import type { Metadata } from "next";
import { LicensesGuide } from "@/components/licenses/licenses-guide";

export const metadata: Metadata = {
  title: "Licencias",
  description: "Qué permite y qué exige cada licencia abierta disponible en OpenIoTData: CC BY 4.0, CC BY-SA 4.0, CC0 1.0, ODC-By 1.0, ODbL 1.0 y PDDL 1.0.",
};

export default function LicensesPage() { return <LicensesGuide />; }

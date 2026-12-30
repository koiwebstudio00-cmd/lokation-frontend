import { redirect } from "next/navigation";
import { ContractImporter, type ImportUsage, type PendingImport } from "@/components/rentals/contract-importer";
import { ApiError, apiFetch } from "@/lib/api";
import type { ImportDetail } from "@/lib/importar-contrato";

export const metadata = { title: "Cargar contrato existente — Cubiko AI" };

/** Carga de un contrato en PDF. Con ?lectura=<id> sigue la lectura o la revisión de ese archivo. */
export default async function ImportContractPage({ searchParams }: { searchParams: Promise<{ lectura?: string }> }) {
  const { lectura } = await searchParams;
  let detail: ImportDetail | null = null;
  if (lectura) {
    try {
      detail = await apiFetch<ImportDetail>(`/v1/rental-imports/${encodeURIComponent(lectura)}`);
    } catch (error) {
      if (!(error instanceof ApiError && [400, 404].includes(error.status))) throw error;
    }
    if (detail?.import.contractId) redirect(`/alquileres/contratos/${detail.import.contractId}`);
    if (!detail) redirect("/alquileres/contratos/importar");
  }
  const { data, usage } = await apiFetch<{ data: PendingImport[]; usage: ImportUsage }>("/v1/rental-imports");
  return <ContractImporter key={detail?.import.id ?? "nuevo"} detail={detail} pending={data} usage={usage} />;
}

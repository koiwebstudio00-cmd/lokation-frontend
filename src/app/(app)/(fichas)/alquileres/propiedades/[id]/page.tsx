import { notFound, redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";

/**
 * Página puente (plan §5.2): la propiedad ya no tiene ficha propia en
 * Alquileres; todo está en la ficha del contrato.
 * - Con contrato vigente o por comenzar, abre esa ficha.
 * - Si no, abre Contratos filtrado por la propiedad.
 * «Ver alquiler» de la ficha comercial llega acá y termina en el contrato vigente.
 */
export default async function PropertyBridge({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  let contracts: { id: string; display_status: string; startDate: string }[];
  try {
    ({ data: contracts } = await apiFetch<{ data: { id: string; display_status: string; startDate: string }[] }>(
      "/v1/rental-contracts", { query: { property_id: id, status: "vigente", limit: 10 } }));
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();
    throw error;
  }
  const current = contracts.find((c) => c.display_status === "vigente")
    ?? contracts.filter((c) => c.display_status === "por_comenzar").sort((x, y) => x.startDate.localeCompare(y.startDate))[0];
  if (current) redirect(`/alquileres/contratos/${current.id}`);
  redirect(`/alquileres/contratos?propiedad=${id}&status=todos`);
}

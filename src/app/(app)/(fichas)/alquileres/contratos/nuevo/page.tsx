import Link from "next/link";
import { notFound } from "next/navigation";
import { getProperty } from "@/lib/queries";
import { getCurrentUser } from "@/lib/api";
import { NuevoContrato } from "@/components/rentals/nuevo-contrato";

export const metadata = { title: "Nuevo contrato — Cubiko AI" };

export default async function NewContractPage({
  searchParams,
}: {
  searchParams: Promise<{ propiedad?: string }>;
}) {
  const { propiedad } = await searchParams;
  let initial;
  if (propiedad) {
    const [detail, me] = await Promise.all([
      getProperty(propiedad),
      getCurrentUser(),
    ]);
    if (
      !detail ||
      !me ||
      (me.rol === "agente" && detail.property.user_id !== me.id)
    )
      notFound();
    initial = { id: detail.property.id, label: detail.property.titulo };
  }
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/alquileres/contratos" className="text-sm underline">
        ← Contratos
      </Link>
      <div>
        <h1 className="text-2xl font-semibold">Nuevo contrato</h1>
        <p className="text-sm text-muted-foreground">
          Vinculá una propiedad con un propietario y un inquilino de esta
          inmobiliaria.
        </p>
      </div>
      <NuevoContrato initial={initial} />
    </div>
  );
}

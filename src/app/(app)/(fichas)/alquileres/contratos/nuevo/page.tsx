import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getProperty } from "@/lib/queries";
import { getCurrentUser } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { RentalWizard } from "@/components/rentals/rental-wizard";

export const metadata = { title: "Nuevo alquiler — Cubiko AI" };

/** Asistente «Nuevo alquiler» (plan §6.4). Con ?propiedad=<id> la propiedad viene elegida. */
export default async function NewRentalPage({ searchParams }: { searchParams: Promise<{ propiedad?: string }> }) {
  const { propiedad } = await searchParams;
  let initial;
  if (propiedad) {
    const [detail, me] = await Promise.all([getProperty(propiedad), getCurrentUser()]);
    if (!detail || !me || (me.rol === "agente" && detail.property.user_id !== me.id)) notFound();
    initial = { id: detail.property.id, label: detail.property.titulo };
  }
  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-6">
      <div className="space-y-1">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/alquileres/contratos"><ChevronLeft /> Contratos</Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Nuevo alquiler</h1>
        <p className="text-sm text-muted-foreground">Cargá la propiedad, las personas y las condiciones sin salir del asistente.</p>
      </div>
      <RentalWizard initialProperty={initial} />
    </div>
  );
}

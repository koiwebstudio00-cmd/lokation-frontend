import { getCurrentUser } from "@/lib/api";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPropertyLocations, getPropertyQuota, getResponsables } from "@/lib/queries";
import { createProperty } from "@/actions/properties";
import { AvisoCupo } from "@/components/properties/aviso-cupo";
import { PropertyForm } from "@/components/properties/property-form";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Nueva propiedad — Cubiko AI" };

export default async function NuevaPropiedadPage() {
  const me = await getCurrentUser();
  if (me?.rol === "community") redirect("/propiedades");
  const esAdmin = me?.rol === "admin" || me?.rol === "super_admin";
  const [locations, vendedores, cupo] = await Promise.all([
    getPropertyLocations(),
    esAdmin ? getResponsables() : Promise.resolve([]),
    getPropertyQuota(),
  ]);
  // Con el límite lleno se avisa antes de completar un formulario que la API va a rechazar.
  if (cupo?.limite != null && cupo.usadas >= cupo.limite) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-2xl font-semibold">Nueva propiedad</h1>
        <AvisoCupo cupo={cupo} />
        <Button asChild variant="outline">
          <Link href="/propiedades" prefetch={false}>Ver propiedades</Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Nueva propiedad</h1>
        <p className="text-sm text-muted-foreground">
          Guardala como borrador con título, operación, tipo y precio. Para publicarla, completá lo
          que falta en cada sección. Las fotos las podés agregar acá o después desde el detalle.
        </p>
      </div>
      <AvisoCupo cupo={cupo} />
      <PropertyForm
        locations={locations}
        action={createProperty}
        esAdmin={esAdmin}
        vendedores={vendedores}
        usuarioId={me?.id}
      />
    </div>
  );
}

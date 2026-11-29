import { getCurrentUser } from "@/lib/api";
import { redirect } from "next/navigation";
import { getPropertyLocations, getResponsables } from "@/lib/queries";
import { createProperty } from "@/actions/properties";
import { PropertyForm } from "@/components/properties/property-form";

export const metadata = { title: "Nueva propiedad — Cubiko AI" };

export default async function NuevaPropiedadPage() {
  const me = await getCurrentUser();
  if (me?.rol === "community") redirect("/propiedades");
  const esAdmin = me?.rol === "admin" || me?.rol === "super_admin";
  const [locations, vendedores] = await Promise.all([
    getPropertyLocations(),
    esAdmin ? getResponsables() : Promise.resolve([]),
  ]);
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Nueva propiedad</h1>
        <p className="text-sm text-muted-foreground">
          Guardala como borrador con título, operación, tipo y precio. Para publicarla, completá lo
          que falta en cada sección. Las fotos las podés agregar acá o después desde el detalle.
        </p>
      </div>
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

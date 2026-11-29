import { notFound, redirect } from "next/navigation";
import { updateProperty } from "@/actions/properties";
import { PropertyForm } from "@/components/properties/property-form";
import { PhotoManager } from "@/components/properties/photo-manager";
import { getCurrentUser } from "@/lib/api";
import { getProperty, getPropertyLocations, getResponsables } from "@/lib/queries";

export const metadata = { title: "Editar propiedad — Cubiko AI" };

export default async function EditarPropiedadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [detail, me, locations] = await Promise.all([getProperty(id), getCurrentUser(), getPropertyLocations()]);

  if (!detail) notFound();

  const { property, images } = detail;
  // El dueño edita lo suyo; el admin, cualquier propiedad del tenant (la RLS ya
  // lo permite). Solo se redirige a un vendedor que abre una propiedad ajena.
  const esAdmin = me?.rol === "admin" || me?.rol === "super_admin";
  if (me?.rol === "community" || (property.user_id !== me?.id && !esAdmin)) redirect(`/propiedades/${id}`);

  const action = updateProperty.bind(null, id);
  const vendedores = esAdmin ? await getResponsables() : [];

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <h1 className="text-2xl font-semibold">Editar propiedad</h1>
      <div className="rounded-xl border bg-background p-4 lg:mr-[calc(17rem+1.5rem)]">
        <PhotoManager propertyId={property.id} images={images} />
      </div>
      <PropertyForm
        locations={locations}
        action={action}
        property={property}
        esAdmin={esAdmin}
        vendedores={vendedores}
      />
    </div>
  );
}

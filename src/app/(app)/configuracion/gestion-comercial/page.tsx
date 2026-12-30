import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { GestionComercial } from "@/components/settings/gestion-comercial";
import { apiFetch, getCurrentUser } from "@/lib/api";
import type { Gestion } from "@/lib/gestion";

export default async function GestionPage() {
  const user = await getCurrentUser();
  if (user?.rol !== "admin") redirect("/configuracion");
  const config = await apiFetch<Gestion>("/v1/crm/gestion");
  return (
    <div className="@container space-y-5">
      <Link href="/configuracion?seccion=mi-inmobiliaria" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
        <ChevronLeft className="size-4" /> Mi inmobiliaria
      </Link>
      <h1 className="text-2xl font-semibold">Gestión comercial</h1>
      <GestionComercial key={config.version} config={config} />
    </div>
  );
}

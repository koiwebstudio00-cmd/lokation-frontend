import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { siteUrl } from "@/lib/site-url";
import { Button } from "@/components/ui/button";
import { AgencyForm, type AgencyProfile } from "@/components/site/agency-form";

export const metadata = { title: "Datos de la inmobiliaria — Cubiko AI" };

export default async function AgencyPage() {
  const [profile, { tenant }] = await Promise.all([
    apiFetch<AgencyProfile>("/v1/tenants/current/site", { query: { vista: "perfil" } }),
    apiFetch<{ tenant: { slug: string } }>("/v1/tenants/current"),
  ]);
  return (
    <div className="@container mx-auto max-w-5xl space-y-4">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/configuracion?seccion=mi-inmobiliaria"><ArrowLeft /> Mi inmobiliaria</Link>
      </Button>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Datos de la inmobiliaria</h1>
        <p className="text-sm text-muted-foreground">
          Guardá los cambios como borrador y publicalos desde{" "}
          <Link className="font-medium text-primary underline" href="/mi-sitio">Mi sitio web</Link>.
        </p>
      </div>
      <AgencyForm {...profile} base={siteUrl(tenant.slug)} />
    </div>
  );
}

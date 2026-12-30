import { Building2, CreditCard, Headset, UserRound } from "lucide-react";
import { redirect } from "next/navigation";
import { AgencySummary } from "@/components/account/agency-summary";
import { PlanSummary } from "@/components/account/plan-summary";
import { ProfileSection } from "@/components/account/profile-section";
import { SupportSection } from "@/components/account/support-section";
import { SectionTabs } from "@/components/nav/section-tabs";
import { apiFetch, getCurrentUser } from "@/lib/api";
import type { AccesoSoporte, Cuenta, Planes } from "@/lib/cuenta";
import { getSoporte } from "@/lib/queries";

export const metadata = { title: "Mi cuenta — Cubiko AI" };

const SECCIONES = [
  { id: "plan", title: "Plan y pagos", href: "/cuenta", icon: CreditCard }, { id: "inmobiliaria", title: "Mi inmobiliaria", href: "/cuenta?seccion=inmobiliaria", icon: Building2 },
  { id: "perfil", title: "Mi perfil", href: "/cuenta?seccion=perfil", icon: UserRound }, { id: "soporte", title: "Soporte", href: "/cuenta?seccion=soporte", icon: Headset }
];

export default async function CuentaPage({ searchParams }: { searchParams: Promise<{ seccion?: string }> }) {
  const [me, { seccion }] = await Promise.all([getCurrentUser(), searchParams]);
  if (!me) redirect("/api/auth/salir");
  // El plan y los datos de la inmobiliaria son del administrador; el resto ve su perfil.
  const admin = me.rol === "admin";
  const vista = !admin ? "perfil" : SECCIONES.find((s) => s.id === seccion)?.id ?? "plan";
  const [cuenta, planes, soporte] = await Promise.all([["plan", "inmobiliaria"].includes(vista) ? apiFetch<Cuenta>("/v1/cuenta") : null, vista === "plan" ? apiFetch<Planes>("/v1/cuenta/planes") : null,
    vista === "soporte" ? Promise.all([getSoporte(), apiFetch<{ data: AccesoSoporte[] }>("/v1/cuenta/soporte")]) : null]);
  return (
    <div className="@container mx-auto w-full max-w-6xl min-w-0 space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Mi cuenta</h1>
      {admin && <SectionTabs label="Mi cuenta" items={SECCIONES.map(({ id, ...s }) => ({ ...s, active: id === vista }))} />}
      {soporte ? <SupportSection contacto={soporte[0].contacto} accesos={soporte[1].data} mirando={me.soporte ?? false} /> : !cuenta ? <ProfileSection /> : planes ? <PlanSummary cuenta={cuenta} funciones={me.funciones} planes={planes} /> : <AgencySummary cuenta={cuenta} />}
    </div>
  );
}

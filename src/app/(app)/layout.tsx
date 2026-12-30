import { AvisosFijos } from "@/components/avisos/avisos-fijos";
import { SupportBanner } from "@/components/soporte/support-banner";
import { formatDateTime } from "@/lib/utils";
import { BandejaEnVivo } from "@/components/leads/bandeja-en-vivo";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { MobileNav } from "@/components/nav/mobile-nav";
import { Notifications } from "@/components/notifications";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ThemeSwitcher } from "@/components/nav/theme-switcher";
import { AppNav } from "@/components/nav/app-nav";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getCurrentUser } from "@/lib/api";
import { getAvisosFijos, getConsultasSinTomarCount, getSolicitudesAbiertasCount, getSoporte, getTareasImportantesCount } from "@/lib/queries";
import { PwaInit } from "@/components/pwa/pwa-init";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // El middleware ya frena a quien no tiene sesión; esto cubre el caso de un
  // access vencido entre medio y le da a la navegación el rol para filtrarse.
  const me = await getCurrentUser();
  if (!me) redirect("/api/auth/salir");
  const [consultasSinTomar, tareasImportantes, solicitudesPendientes, avisosFijos, soporte] = await Promise.all([
    me.rol === "community" ? 0 : getConsultasSinTomarCount(),
    ["admin", "agente", "community"].includes(me.rol) ? getTareasImportantesCount() : 0,
    ["admin", "agente"].includes(me.rol) && me.funciones.includes("alquileres") ? getSolicitudesAbiertasCount() : 0,
    ["admin", "agente"].includes(me.rol) && !me.soporte ? getAvisosFijos() : [],
    ["admin", "agente"].includes(me.rol) ? getSoporte() : null,
  ]);

  // `sidebar_state` la escribe el propio SidebarProvider al abrir o cerrar la
  // barra. Leerla acá, en el server, evita que la primera pintura muestre la
  // barra abierta y después salte a cerrada.
  const cookieStore = await cookies();
  const abiertaPorDefecto = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={abiertaPorDefecto}>
      {["agente", "admin"].includes(me.rol) && !me.soporte && <BandejaEnVivo key={me.id} />}
      <AppNav
        nombre={me.nombre}
        email={me.email}
        rol={me.rol}
        funciones={me.funciones}
        tenantNombre={me.tenant?.nombre ?? "Cubiko AI"}
        solicitudesPendientes={solicitudesPendientes}
        consultasSinTomar={consultasSinTomar}
        tareasImportantes={tareasImportantes}
      />
      <SidebarInset className="min-w-0 bg-muted/50 md:bg-background">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur-lg print:hidden">
          <SidebarTrigger className="hidden md:inline-flex" />
          <Link href="/" prefetch={false} className="flex min-w-0 items-center gap-2 font-semibold md:hidden" aria-label="Cubiko AI · Inicio">
            <Logo className="size-7" />
            <span className="truncate">Cubiko AI</span>
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1"><ThemeSwitcher /><Notifications /></div>
        </header>
        <div className="mx-auto w-full min-w-0 p-4 sm:p-6 print:p-0">{soporte?.acceso && <SupportBanner hasta={formatDateTime(soporte.acceso.hasta)} inmobiliaria={me.tenant?.nombre ?? ""} mirando={me.soporte ?? false} admin={me.rol === "admin"} />}<AvisosFijos avisos={avisosFijos} />{children}</div>
      <MobileNav rol={me.rol} count={consultasSinTomar}/>
      </SidebarInset>
      {/* Service worker de la app instalable y de los avisos push. */}
      <PwaInit />
    </SidebarProvider>
  );
}

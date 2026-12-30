"use client";

import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { usePathname } from "next/navigation";
import { cerrarSesionPanel } from "@/components/pwa/cerrar-sesion";
import {
  Building2,
  ChartNoAxesCombined,
  ChevronRight,
  Home,
  Inbox,
  ListTodo,
  Settings,
  Globe2,
  FileText,
  Megaphone,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { Logo } from "@/components/logo";
import { NavUser } from "@/components/nav/nav-user";
import { esAdmin } from "@/lib/permisos";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { rentalNavigation } from "@/lib/rental-navigation";
import type { Funcion } from "@/lib/cuenta";
import type { Rol } from "@/lib/types";

type Sub = {
  href: string;
  label: string;
  /** Se muestra si el plan de la inmobiliaria la incluye. */
  funcion?: Funcion;
  /** Rutas hijas que también marcan activo a este sub (ej. el detalle). */
  incluye?: string[];
};

type Item = {
  href?: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  soloAdmin: boolean;
  funcion?: Funcion;
  subs: Sub[];
};

/**
 * Navegación del panel. Las secciones con pantallas propias son grupos
 * desplegables: tocar el padre abre y cierra, no navega — el listado de la
 * sección es el primer hijo. Así cada fila hace una sola cosa, que en el
 * celular es la diferencia entre abrir el grupo y salir navegando sin querer.
 */
const ITEMS: Item[] = [
  { href: "/", label: "Inicio", icon: Home, soloAdmin: false, subs: [] },
  {
    label: "Propiedades",
    icon: Building2,
    soloAdmin: false,
    subs: [
      // El detalle y la edición cuelgan de /propiedades/:id, así que marcan
      // activo al listado. `nueva` es la excepción: tiene su propia fila.
      { href: "/propiedades", label: "Todas las propiedades", incluye: ["/propiedades/"] },
      { href: "/mis-propiedades", label: "Mis propiedades" },
      { href: "/propiedades/nueva", label: "Nueva propiedad" },
    ],
  },
  {
    label: "Consultas",
    icon: Inbox,
    soloAdmin: false,
    subs: [
      { href: "/consultas", label: "Todas las consultas", incluye: ["/consultas/"] },
      { href: "/consultas/nueva", label: "Nueva consulta" },
    ],
  },
  { href: "/tareas", label: "Tareas", icon: ListTodo, soloAdmin: false, subs: [] },
  {
    href: "/analiticas",
    label: "Analíticas",
    icon: ChartNoAxesCombined,
    soloAdmin: true,
    subs: [],
  },
  { href: "/feedback", label: "Feedback", icon: Megaphone, soloAdmin: false, subs: [] },
  {
    label: "WhatsApp",
    icon: WhatsappIcon,
    soloAdmin: true,
    subs: [
      { href: "/probar-agente", label: "Probar agente" },
      { href: "/whatsapp/ajustes-agente", label: "Ajustes del agente" },
      { href: "/whatsapp/plantillas", label: "Plantillas", funcion: "plantillas", incluye: ["/whatsapp/plantillas/"] },
      { href: "/whatsapp/conectar", label: "Canales de Martina" },
    ],
  },
  { label: "Alquileres", icon: FileText, soloAdmin: true, funcion: "alquileres", subs: rentalNavigation },
  { href: "/mi-sitio", label: "Mi sitio web", icon: Globe2, soloAdmin: true, funcion: "web", subs: [] },
  {
    href: "/configuracion",
    label: "Configuración",
    icon: Settings,
    soloAdmin: false,
    subs: [],
  },
];

/** "/" solo marca activo en su propia ruta; el resto también en sus hijos. */
function esActivo(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Un sub marca activo en su ruta exacta y, si lo declara, en los prefijos de
 * `incluye`. Se evalúan de más específico a menos: `/propiedades/nueva` gana
 * sobre el prefijo `/propiedades/` del listado.
 */
function subActivo(pathname: string, sub: Sub, hermanos: Sub[]) {
  if (pathname === sub.href) return true;
  if (!sub.incluye?.some((p) => pathname.startsWith(p))) return false;
  return !hermanos.some((h) => h !== sub && pathname === h.href);
}

export function AppNav({
  nombre,
  email,
  rol,
  funciones,
  tenantNombre,
  consultasSinTomar,solicitudesPendientes,tareasImportantes,
}: {
  nombre: string;
  email: string;
  rol: Rol;
  funciones: Funcion[];
  tenantNombre: string;
  consultasSinTomar: number; solicitudesPendientes:number;
  /** Abiertas de prioridad alta. */
  tareasImportantes: number;
}) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile, state } = useSidebar();
  const incluida = ({ funcion }: { funcion?: Funcion }) => !funcion || funciones.includes(funcion);
  const items = ITEMS.filter(incluida).map((item) => ({ ...item, subs: item.subs.filter(incluida) })).flatMap((item) => {
    if (rol === "agente" && item.label === "Alquileres") return [item];
    // La conexión y a Martina las maneja el administrador; las plantillas, todo el equipo.
    if (rol === "agente" && item.label === "WhatsApp") return [{ ...item, subs: item.subs.filter(sub => sub.href === "/whatsapp/plantillas") }];
    if (rol === "community") {
      if (item.label === "Propiedades") {
        return [{ ...item, subs: item.subs.filter(sub => sub.href === "/propiedades") }];
      }
      return ["Inicio", "Tareas", "Configuración", "Feedback"].includes(item.label) ? [item] : [];
    }
    return !item.soloAdmin || esAdmin(rol) ? [item] : [];
  }).filter((item) => item.href || item.subs.length);

  // En el celular el cajón tapa la pantalla: al tocar un link hay que cerrarlo.
  // En escritorio la barra es fija y no hay nada que cerrar.
  const alNavegar = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size="lg"
              className="h-16 gap-3 group-data-[collapsible=icon]:h-8 group-data-[collapsible=icon]:gap-0 [&>svg]:size-10"
            >
              <Link href="/" prefetch={false} onClick={alNavegar}>
                <Logo className="shrink-0" />
                <span className="min-w-0 font-semibold leading-tight">
                  <span className="block truncate">Cubiko <span className="text-[#ff5a00]">AI</span></span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">{tenantNombre}</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => {
                // Sección sin hijos: la fila es un link común.
                if (item.subs.length === 0) {
                  const agency = item.href === "/configuracion" && ["/equipo", "/archivos"].includes(pathname);
                  const activo = agency || esActivo(pathname, item.href!) ||
                    (item.href === "/feedback" && esActivo(pathname, "/sugerencias-y-reportes"));
                  const importantes = item.href === "/tareas" ? tareasImportantes : 0;
                  return (
                    <SidebarMenuItem key={item.label}>
                      <SidebarMenuButton asChild isActive={activo} tooltip={importantes > 0 ? `${item.label} (${importantes} de prioridad alta)` : item.label}>
                        <Link
                          href={agency ? "/configuracion?seccion=mi-inmobiliaria" : item.href!}
                          prefetch={false}
                          onClick={alNavegar}
                          aria-current={activo ? "page" : undefined}
                        >
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {importantes > 0 && (
                        <SidebarMenuBadge className="bg-status-danger-bg text-status-danger-fg" aria-label={`${importantes} de prioridad alta`}>
                          {importantes > 99 ? "99+" : importantes}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  );
                }

                // Grupo desplegable: arranca abierto si estás parado en alguno
                // de sus hijos, para que nunca tengas que buscar dónde estás.
                const hayHijoActivo = item.subs.some((s) => subActivo(pathname, s, item.subs));
                const pendientes = item.label === "Consultas" ? consultasSinTomar : 0;
                const tooltip =
                  pendientes > 0 ? `${item.label} (${pendientes} sin tomar)` : item.label;

                if (!isMobile && state === "collapsed") {
                  return <SidebarMenuItem key={item.label}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <SidebarMenuButton tooltip={tooltip} aria-label={tooltip} isActive={hayHijoActivo}>
                          <item.icon /><span>{item.label}</span>
                        </SidebarMenuButton>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent side="right" align="start" sideOffset={8}>
                        {item.subs.map((sub) => <DropdownMenuItem asChild key={sub.href}>
                          <Link href={sub.href} prefetch={false} aria-current={subActivo(pathname, sub, item.subs) ? "page" : undefined}>{sub.label}{sub.href==="/alquileres/solicitudes"&&solicitudesPendientes>0?` (${solicitudesPendientes})`:""}</Link>
                        </DropdownMenuItem>)}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </SidebarMenuItem>;
                }

                return (
                  <Collapsible
                    key={item.label}
                    asChild
                    defaultOpen={hayHijoActivo}
                    className="group/collapsible"
                  >
                    <SidebarMenuItem>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          isActive={hayHijoActivo}
                          tooltip={tooltip}
                          className={pendientes > 0 ? "pr-14" : undefined}
                        >
                          <item.icon />
                          <span>{item.label}</span>
                          <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      {pendientes > 0 ? (
                        <SidebarMenuBadge
                          className="right-7 bg-amber-100 text-amber-900"
                          aria-label={`${pendientes} consultas sin tomar`}
                        >
                          {pendientes > 99 ? "99+" : pendientes}
                        </SidebarMenuBadge>
                      ) : null}
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.subs.map((sub) => {
                            const activo = subActivo(pathname, sub, item.subs);
                            return (
                              <SidebarMenuSubItem key={sub.href}>
                                <SidebarMenuSubButton asChild isActive={activo}>
                                  <Link
                                    href={sub.href}
                                    prefetch={false}
                                    onClick={alNavegar}
                                    aria-current={activo ? "page" : undefined}
                                  >
                                    <span>{sub.label}{sub.href==="/alquileres/solicitudes"&&solicitudesPendientes>0?` (${solicitudesPendientes})`:""}</span>
                                  </Link>
                                </SidebarMenuSubButton>
                              </SidebarMenuSubItem>
                            );
                          })}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </SidebarMenuItem>
                  </Collapsible>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <NavUser nombre={nombre} email={email} onSignOut={cerrarSesionPanel} />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

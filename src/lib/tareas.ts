import type { BadgeVariant, Tone } from "@/lib/rental-labels";

export type Prioridad = "alta" | "normal" | "baja";
export type EstadoTarea = "pendiente" | "en_curso" | "completada" | "cancelada";
export type Miembro = { id: string; nombre: string; rol?: string };
export type PropiedadTarea = { id: string; titulo: string; direccion: string | null; zona?: string | null; ciudad?: string | null };
export type Tarea = {
  id: string; title: string; description: string; status: EstadoTarea; priority: Prioridad; dueDate: string | null; createdAt: string;
  assignedToId: string; assignedTo: Miembro; createdBy: { nombre: string }; property: PropiedadTarea | null;
  /** Última persona de afuera a la que se le pasó por WhatsApp. */
  sharedName: string | null; sharedPhone: string | null; sharedAt: string | null;
  consulta: { leadId: string; lead: { assignedTo: string | null; nombre: string; telefono: string | null; property: PropiedadTarea | null } } | null;
  /** Pedido de un inquilino o propietario que anotó Martina. */
  martina: { tipo: string; contacto: "inquilino" | "propietario" | "sin_verificar"; requestId: string | null; conversation: { leadId: string } | null } | null;
};
export type ListaTareas = { data: Tarea[]; meta: { total: number; page: number; limit: number; prioridades: Record<Prioridad, number>; vencidas: number } };
export type Contacto = { nombre: string; telefono: string | null };
export type EventoTarea = { accion: string; detalle: string | null; fecha: string; autor: string | null };

export const PRIORIDADES: Record<Prioridad, { label: string; badge: BadgeVariant; tono: Tone }> = {
  alta: { label: "Alta", badge: "destructive", tono: "danger" }, normal: { label: "Media", badge: "warning", tono: "warning" }, baja: { label: "Baja", badge: "neutral", tono: "neutral" }
};
export const ESTADOS_TAREA: Record<EstadoTarea, { label: string; badge: BadgeVariant }> = {
  pendiente: { label: "Pendiente", badge: "neutral" }, en_curso: { label: "En curso", badge: "info" },
  completada: { label: "Completada", badge: "success" }, cancelada: { label: "Cancelada", badge: "neutral" }
};
export const CONTACTOS = { inquilino: "Inquilino", propietario: "Propietario", sin_verificar: "Sin verificar" };
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** De la URL de la pantalla a la API. Un valor que no existe se ignora. */
export function filtrosTareas(f: Record<string, string | undefined>, rol: string) {
  const id = (valor?: string) => UUID.test(valor ?? "") ? valor : undefined;
  return {
    q: f.q?.slice(0, 160) || undefined, propertyId: id(f.propiedad), leadId: rol === "community" ? undefined : id(f.leadId), assignedToId: rol === "admin" ? id(f.responsable) : undefined,
    priority: Object.hasOwn(PRIORIDADES, f.prioridad ?? "") ? f.prioridad as Prioridad : undefined,
    status: f.estado === "todas" ? undefined : Object.hasOwn(ESTADOS_TAREA, f.estado ?? "") ? f.estado : "abierta"
  };
}
export const abierta = (estado: EstadoTarea) => estado === "pendiente" || estado === "en_curso";

const dia = (fecha: string) => fecha.slice(0, 10).split("-").reverse().join("/");
export function vencimiento(fecha: string | null, hoy: string) {
  if (!fecha) return null;
  const dias = Math.round((Date.parse(fecha.slice(0, 10)) - Date.parse(hoy)) / 86_400_000);
  return { vencida: dias < 0, texto: dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : dias === -1 ? "Venció ayer" : dias < 0 ? `Venció el ${dia(fecha)}` : dia(fecha) };
}

/** La propia o, si es de una consulta, la que le interesa a esa persona. */
export const propiedadDe = (t: Pick<Tarea, "property" | "consulta">) => t.property ?? t.consulta?.lead.property ?? null;
const lugar = (p: PropiedadTarea) =>
  [p.direccion && p.titulo.includes(p.direccion) ? null : p.titulo, p.direccion, p.zona, p.ciudad].filter(Boolean).join(", ") || p.titulo;

/** Lo que necesita quien va a resolverla, sin entrar a Cubiko. */
export function mensajeTarea(t: Pick<Tarea, "title" | "description" | "dueDate" | "property" | "consulta">) {
  const lead = t.consulta?.lead, propiedad = propiedadDe(t);
  // Lo que anota Martina ya trae la propiedad y el contacto.
  const repetida = propiedad?.direccion && t.description.includes(propiedad.direccion);
  return [`*${t.title}*`, t.description.trim(), [
    propiedad && !repetida && `Propiedad: ${lugar(propiedad)}`,
    lead && `Contacto: ${[lead.nombre, lead.telefono].filter(Boolean).join(", ")}`,
    t.dueDate && `Para el ${dia(t.dueDate)}`
  ].filter(Boolean).join("\n")].filter(Boolean).join("\n\n");
}

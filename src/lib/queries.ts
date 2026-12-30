/**
 * Capa de adaptación entre backend de Cubiko AI y las pantallas del panel.
 *
 * La API habla camelCase y manda los `numeric` como string (son Decimal en
 * Prisma). Los componentes hablan snake_case y esperan números. Toda esa
 * traducción vive acá: si cambia la API, se toca solo este archivo.
 */

import { cache } from "react";
import type { Contacto } from "@/lib/cuenta";
import { ETAPAS, type Pipeline, type Etapa } from "@/lib/types";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { esAdmin } from "@/lib/permisos";
import type { PropertyCardData } from "@/components/properties/property-card";
import type {
  AnalyticsLeads,
  AnalyticsOverview,
  AnalyticsProperties,
  AnalyticsSofia,
  ApiKey,
  ApiKeyScope,
  HiloConsulta,
  CanalLead,
  ChannelAccount,
  ClasificacionLead,
  EstadoLead,
  EstadoPropiedad,
  EstadoUsuario,
  Llaves,
  PushEstado,
  FeedbackDetalle,
  FeedbackEstado,
  FeedbackItem,
  FeedbackTipo,
  Invitacion,
  Lead,
  LeadDetalle,
  LeadStatusEvent,
  Moneda,
  Operacion,
  Property,
  PropertyImage,
  Rol,
  ScopeOption,
  TipoPropiedad,
  Usuario,
} from "@/lib/types";
import { MOTIVOS_DERIVACION } from "@/lib/types";
import type { RentalSummary } from "@/lib/rental-summary";
import type { AgentConfig, AvisoFijo, DerivacionLead, MotivoDerivacion } from "@/lib/types";

export const PAGE_SIZE = 24;

export function getPropertyLocations() {
  return apiFetch<{ branches?:{clave:string;nombre:string}[];zonas: string[]; ciudades: string[] }>("/v1/properties/locations");
}

export interface PropertyFilters {
  q?: string;
  operacion?: string;
  tipo?: string;
  estado?: string;
  vendedor?: string;
  dormitorios?: string;
  /** "true" → solo las que tienen zona vacía. */
  zona_revisar?: string;
  pagina?: number;
}

// --- Lo que devuelve la API -------------------------------------------------

interface ApiImage {
  id: string;
  propertyId: string;
  url: string;
  esPortada: boolean;
  orden: number;
  createdAt: string;
}

interface ApiProperty {
  id: string;
  tenantId: string;
  userId: string;
  titulo: string;
  operacion: Operacion;
  tipo: TipoPropiedad;
  precio: string;
  moneda: Moneda;
  precioAlquiler: string | null;
  monedaAlquiler: Moneda | null;
  descripcion: string | null;
  direccion: string | null;
  zona: string | null;
  puntoReferencia: string | null;
  ciudad: string | null;
  ambientes: number | null;
  dormitorios: number | null;
  banios: number | null;
  supCubierta: string | null;
  supTotal: string | null;
  managed?: boolean;
  administrationOnly?: boolean;
  estado: EstadoPropiedad;
  destacada: boolean;
  notas: string | null;
  requisitos: string | null;
  destino: Property["destino"];
  plazoContrato: Property["plazo_contrato"];
  plazoOtro: string | null;
  ajuste: Property["ajuste"];
  ajusteOtro: string | null;
  indiceAjuste: Property["indice_ajuste"];
  indiceFijoPct: string | null;
  expensas: string | null;
  mascotas: Property["mascotas"];
  amoblado: Property["amoblado"];
  lat: string | null;
  lng: string | null;
  webBranch?:string|null;webLocation?:string|null;webCenter?:string|null;webRequirements?:string|null;
  linkMaps: string | null;
  // Formulario único
  indiceOtro?: string | null;
  cochera?: Property["cochera"];
  cocheraCubierta?: boolean | null;
  ambientesLista?: string[];
  medidasLote?: string | null;
  comodidades?: string[];
  servicios?: string[];
  aceptaNinos?: Property["acepta_ninos"];
  garantia?: Property["garantia"];
  deposito?: Property["deposito"];
  depositoDetalle?: string | null;
  disponibilidad?: Property["disponibilidad"];
  /** ISO (columna date): se usa solo AAAA-MM-DD. */
  disponibleDesde?: string | null;
  /** Solo admin y vendedores (la API no se lo manda a community). */
  datosInternos?: { llaves: Llaves | null; visitas: string | null; garantiaDetalle: string | null } | null;
  faltantes?: string[];
  linkPublico?: string | null;
  createdAt: string;
  updatedAt: string;
  images?: ApiImage[];
  user?: { id: string; nombre: string } | null;
}

interface ListResponse {
  data: ApiProperty[];
  meta: { page: number; limit: number; total: number };
}

// --- Traducción -------------------------------------------------------------

const num = (v: string | null): number | null => (v === null ? null : Number(v));

function toCard(p: ApiProperty): PropertyCardData {
  return {
    id: p.id,
    titulo: p.titulo,
    operacion: p.operacion,
    tipo: p.tipo,
    precio: Number(p.precio),
    moneda: p.moneda,
    precio_alquiler: p.precioAlquiler != null ? Number(p.precioAlquiler) : null,
    moneda_alquiler: p.monedaAlquiler ?? null,
    estado: p.estado,
    destacada: p.destacada,
    zona: p.zona,
    dormitorios: p.dormitorios,
    faltantes: p.faltantes ?? [],
    link_publico: p.linkPublico ?? null,
    vendedor: p.user?.nombre ?? null,
    // En el listado la API manda solo la portada (o nada, si no hay fotos).
    portada: p.images?.[0]?.url ?? null,
    created_at: p.createdAt,
  };
}

function toProperty(p: ApiProperty): Property {
  return {
    id: p.id,
    tenant_id: p.tenantId,
    user_id: p.userId,
    titulo: p.titulo,
    operacion: p.operacion,
    tipo: p.tipo,
    precio: Number(p.precio),
    moneda: p.moneda,
    precio_alquiler: p.precioAlquiler != null ? Number(p.precioAlquiler) : null,
    moneda_alquiler: p.monedaAlquiler ?? null,
    descripcion: p.descripcion,
    direccion: p.direccion,
    zona: p.zona,
    punto_referencia: p.puntoReferencia,
    ciudad: p.ciudad,
    ambientes: p.ambientes,
    dormitorios: p.dormitorios,
    banios: p.banios,
    sup_cubierta: num(p.supCubierta),
    sup_total: num(p.supTotal),
    estado: p.estado,
    managed: p.managed,
    administrationOnly: p.administrationOnly,
    destacada: p.destacada,
    notas: p.notas,
    requisitos: p.requisitos,
    destino: p.destino,
    plazo_contrato: p.plazoContrato,
    plazo_otro: p.plazoOtro,
    ajuste: p.ajuste,
    ajuste_otro: p.ajusteOtro,
    indice_ajuste: p.indiceAjuste,
    indice_fijo_pct: num(p.indiceFijoPct),
    expensas: p.expensas,
    mascotas: p.mascotas,
    amoblado: p.amoblado,
    lat: num(p.lat),
    lng: num(p.lng),
    webLocation:p.webLocation,webBranch:p.webBranch,webCenter:p.webCenter,webRequirements:p.webRequirements,
    link_maps: p.linkMaps,
    indice_otro: p.indiceOtro ?? null,
    cochera: p.cochera ?? null,
    cochera_cubierta: p.cocheraCubierta ?? null,
    ambientes_lista: p.ambientesLista ?? [],
    medidas_lote: p.medidasLote ?? null,
    comodidades: p.comodidades ?? [],
    servicios: p.servicios ?? [],
    acepta_ninos: p.aceptaNinos ?? null,
    garantia: p.garantia ?? null,
    deposito: p.deposito ?? null,
    deposito_detalle: p.depositoDetalle ?? null,
    disponibilidad: p.disponibilidad ?? null,
    disponible_desde: p.disponibleDesde ? p.disponibleDesde.slice(0, 10) : null,
    datos_internos: p.datosInternos
      ? {
          llaves: p.datosInternos.llaves,
          visitas: p.datosInternos.visitas,
          garantia_detalle: p.datosInternos.garantiaDetalle,
        }
      : null,
    faltantes: p.faltantes ?? [],
    link_publico: p.linkPublico ?? null,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

function toImage(i: ApiImage): PropertyImage {
  return {
    id: i.id,
    property_id: i.propertyId,
    url: i.url,
    es_portada: i.esPortada,
    orden: i.orden,
    created_at: i.createdAt,
  };
}

// --- Filtros ----------------------------------------------------------------

const OPERACIONES = ["venta", "alquiler"] as const;
// `monoambiente` se acepta por links viejos: la API lo traduce a departamento
// con 0 dormitorios.
const TIPOS = [
  "monoambiente",
  "departamento",
  "casa",
  "duplex",
  "quinta",
  "local_comercial",
  "oficina",
  "galpon",
  "estacionamiento",
  "terreno",
  "otro",
] as const;
const ESTADOS = [
  "disponible",
  "reservado",
  "proximamente",
  "pausado",
  "vendida",
  "alquilada",
  "privado",
  "borrador",
] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Los filtros llegan de la query string, así que pueden traer cualquier cosa.
 * La API valida con zod y responde 400: preferimos ignorar el valor raro y
 * mostrar el listado sin ese filtro, como hacía la versión anterior.
 */
function oneOf<T extends string>(values: readonly T[], value?: string): T | undefined {
  return values.includes(value as T) ? (value as T) : undefined;
}

export function filtrosPropiedad(filters: PropertyFilters) {
  return {
    q: filters.q?.trim(),
    operacion: oneOf(OPERACIONES, filters.operacion),
    tipo: oneOf(TIPOS, filters.tipo),
    estado: oneOf(ESTADOS, filters.estado),
    vendedor: UUID.test(filters.vendedor ?? "") ? filters.vendedor : undefined,
    // Ignoramos valores no numéricos (query string).
    dormitorios: /^\d+$/.test(filters.dormitorios ?? "") ? Number(filters.dormitorios) : undefined,
    zona_revisar: filters.zona_revisar === "true" ? "true" : undefined,
  };
}

async function list(path: string, filters: PropertyFilters) {
  const page = Math.max(1, filters.pagina || 1);
  const { data, meta } = await apiFetch<ListResponse>(path, { query: { ...filtrosPropiedad(filters), page, limit: PAGE_SIZE } });

  return { properties: data.map(toCard), count: meta.total, page: meta.page };
}

// --- Consultas --------------------------------------------------------------

/** Todas las propiedades de la inmobiliaria. */
export function getProperties(filters: PropertyFilters) {
  return list("/v1/properties", filters);
}

export interface CupoPropiedades {
  usadas: number;
  /** `null`: el plan no tiene límite. */
  limite: number | null;
}

/**
 * Propiedades cargadas y límite de la inmobiliaria. Es informativo (la API corta
 * igual al llegar), así que si falla no tira la pantalla: devuelve null.
 */
export async function getPropertyQuota(): Promise<CupoPropiedades | null> {
  try {
    return await apiFetch<CupoPropiedades>("/v1/properties/quota");
  } catch (error) {
    if (error instanceof ApiError && error.status !== 401) return null;
    throw error;
  }
}

/** Solo las del usuario logueado; el filtro lo aplica la API. */
export function getMyProperties(filters: PropertyFilters) {
  return list("/v1/properties/mine", filters);
}

export interface PropertyDetail {
  property: Property;
  vendedor: string | null;
  images: PropertyImage[];
}

/** Devuelve null si no existe (o si el id ni siquiera es un uuid). */
export async function getProperty(id: string): Promise<PropertyDetail | null> {
  try {
    const { property } = await apiFetch<{ property: ApiProperty }>(`/v1/properties/${id}`);
    return {
      property: toProperty(property),
      vendedor: property.user?.nombre ?? null,
      images: (property.images ?? []).map(toImage),
    };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return null;
    }
    throw error;
  }
}

/** Para el filtro por vendedor. La API ordena por antigüedad; acá alfabético. */
export async function getVendedores(): Promise<{ id: string; nombre: string }[]> {
  const { data } = await apiFetch<{ data: { id: string; nombre: string }[] }>("/v1/users", {
    query: { estado: "activo" },
  });

  return data
    .map((u) => ({ id: u.id, nombre: u.nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/**
 * Responsables posibles de una propiedad (select del admin): admins y
 * vendedores activos. La API y la base vuelven a validarlo.
 */
export async function getResponsables(): Promise<{ id: string; nombre: string }[]> {
  const { data } = await apiFetch<{ data: { id: string; nombre: string; rol: string }[] }>("/v1/users", {
    query: { estado: "activo" },
  });
  return data
    .filter((u) => u.rol === "admin" || u.rol === "agente")
    .map((u) => ({ id: u.id, nombre: u.nombre }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

/** Avisos push del usuario (sección de avisos del perfil). Solo admin y vendedores. */
export async function getPushEstado(): Promise<PushEstado> {
  const r = await apiFetch<{
    vapid_public_key: string | null;
    notif_push: boolean;
    push_activo: boolean;
    dispositivos: { id: string; etiqueta: string | null; createdAt: string; ultimoUso: string | null }[];
  }>("/v1/push");
  return {
    vapid_public_key: r.vapid_public_key,
    notif_push: r.notif_push,
    push_activo: r.push_activo,
    dispositivos: r.dispositivos.map((d) => ({
      id: d.id,
      etiqueta: d.etiqueta,
      created_at: d.createdAt,
      ultimo_uso: d.ultimoUso,
    })),
  };
}

export interface Perfil {
  id: string;
  nombre: string;
  email: string;
  rol: string;
  created_at: string;
}

/**
 * Datos del usuario logueado para la pantalla de perfil. `/auth/me` no manda
 * la fecha de alta, así que la sacamos del listado de usuarios del tenant
 * solo para los roles que pueden consultarlo. Community usa sus datos de
 * sesión y no muestra esa fecha opcional: no tiene acceso al equipo.
 */
export async function getPerfil(): Promise<Perfil | null> {
  const me = await getCurrentUser();
  if (!me) return null;

  let createdAt = "";
  if (me.rol !== "community") {
    const { data } = await apiFetch<{ data: (Perfil & { createdAt: string })[] }>("/v1/users");
    createdAt = data.find((u) => u.id === me.id)?.createdAt ?? "";
  }

  return {
    id: me.id,
    nombre: me.nombre,
    email: me.email,
    rol: me.rol,
    created_at: createdAt,
  };
}

// ── CRM: consultas ───────────────────────────────────────────────────────────

interface ApiLead {
  webContext?:LeadDetalle["webContext"];
  recontactoVenceAt?: string | null;
  etapa?: Etapa;
  id: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  mensaje: string;
  canal: CanalLead;
  canalRef?: string | null;
  estado: EstadoLead;
  clasificacion?: ClasificacionLead | null;
  // La API aplana la última derivación del lead (ver crm/service.ts).
  derivacion?: { motivo: string; pendiente: boolean; asignado_at: string; vence_at?: string | null } | null;
  assignedTo: string | null;
  tomadoAt: string | null;
  tomadoPor: string | null;
  tomadoOrigen?: "panel" | "whatsapp_business_app" | "sistema" | null;
  createdAt: string;
  property?: { id: string; titulo: string; operacion?: Operacion; precio?: string } | null;
  assignee?: { id: string; nombre: string } | null;
  takenBy?: { id: string; nombre: string } | null;
  notes?: ApiLeadNote[];
  statusHistory?: {
    id: string;
    fromState: EstadoLead;
    toState: EstadoLead;
    operation: "venta" | "alquiler" | null;
    reason: string | null;
    note: string | null;
    createdAt: string;
    actor: { nombre: string };
  }[];
}

interface ApiLeadNote {
  id: string;
  nota: string;
  origen?: "humano" | "agente";
  createdAt: string;
  user?: { id: string; nombre: string } | null;
}

/** Descarta un motivo desconocido en vez de romper la lista. */
function derivacionDe(d: ApiLead["derivacion"]): DerivacionLead | null {
  if (!d) return null;
  const motivo = d.motivo as MotivoDerivacion;
  if (!(motivo in MOTIVOS_DERIVACION)) return { motivo: "otro", pendiente: d.pendiente, asignado_at: d.asignado_at, vence_at: d.vence_at };
  return { motivo, pendiente: d.pendiente, asignado_at: d.asignado_at, vence_at: d.vence_at };
}

function toLead(l: ApiLead): Lead {
  return {
    etapa: l.etapa,
    id: l.id,
    nombre: l.nombre,
    email: l.email,
    telefono: l.telefono,
    mensaje: l.mensaje,
    canal: l.canal,
    canal_ref: l.canalRef ?? null,
    estado: l.estado,
    clasificacion: l.clasificacion ?? null,
    derivacion: derivacionDe(l.derivacion),
    assigned_to: l.assignedTo,
    asignado: l.assignee?.nombre ?? null,
    tomado_at: l.tomadoAt,
    tomado_por: l.tomadoPor,
    tomado_origen: l.tomadoOrigen ?? null,
    tomado_por_nombre: l.takenBy?.nombre ?? null,
    propiedad: l.property
      ? {
          id: l.property.id,
          titulo: l.property.titulo,
          ...(l.property.operacion ? { operacion: l.property.operacion } : {}),
          ...(l.property.precio ? { precio: Number(l.property.precio) } : {}),
        }
      : null,
    created_at: l.createdAt,
  };
}

export interface LeadFilters {
  etapa?: string;
  temperatura?: string;
  propiedad?: string;
  sin_tomar?: string;
  cierres?: string;
  q?: string;
  estado?: string;
  canal?: string;
  clasificacion?: string;
  /** "true" → solo los que tienen una derivación sin tomar. */
  atencion?: string;
  asignado?: string;
  pagina?: number;
}

const ESTADOS_LEAD_VALUES = ["nueva", "en_contacto", "ganada", "perdida"] as const;
const CANALES_VALUES = ["web", "whatsapp", "instagram", "messenger", "tiktok", "manual"] as const;
const CLASIF_VALUES = ["potencial", "fantasma"] as const;

export function filtrosConsulta(f: LeadFilters) {
  return {
    q: f.q?.trim() || undefined,
    estado: oneOf(ESTADOS_LEAD_VALUES, f.estado),
    etapa: oneOf(Object.keys(ETAPAS), f.etapa),
    temperatura: oneOf(["fria", "tibia", "caliente", "sin_evaluar"], f.temperatura),
    canal: oneOf(CANALES_VALUES, f.canal),
    clasificacion: oneOf(CLASIF_VALUES, f.clasificacion),
    atencion: f.atencion === "true" ? "true" : undefined,
    sin_tomar: oneOf(["true", "false"], f.sin_tomar),
    assigned_to: UUID.test(f.asignado ?? "") ? f.asignado : undefined,
    property_id: UUID.test(f.propiedad ?? "") ? f.propiedad : undefined,
    excluir_agente_web: true,
  };
}

export async function getOpcionesConsultas() {
  const [opciones, props] = await Promise.all([
    apiFetch<{ diasCierres: number }>("/v1/leads/opciones"),
    apiFetch<{ data: {id: string; titulo: string}[] }>("/v1/leads/propiedades"),
  ]);
  return { ...opciones, propiedades: props.data };
}

export async function getPipeline(filters: LeadFilters, cursor?: string) {
  const resultado = await apiFetch<Pipeline>("/v1/leads/pipeline", { query: {
    ...filtrosConsulta(filters), cursor, limit: 12,
    cierres: filters.cierres === "todos" ? "todos" : "recientes",
  } });
  return { ...resultado, instante: Date.now() };
}

export async function getLeads(filters: LeadFilters) {
  const page = Math.max(1, filters.pagina || 1);
  const { data, meta } = await apiFetch<{
    data: ApiLead[];
    meta: { page: number; limit: number; total: number };
  }>("/v1/leads", { query: { ...filtrosConsulta(filters), page, limit: PAGE_SIZE } });

  const leads = data.map(toLead);
  return { leads, count: meta.total, page: meta.page };
}

/** Números del menú. Si uno falla no se muestra: el panel tiene que abrir igual. */
async function contar(ruta: string, query: Record<string, string | boolean>): Promise<number> {
  try {
    return (await apiFetch<{ meta: { total: number } }>(ruta, { query: { ...query, page: 1, limit: 1 } })).meta.total;
  } catch (error) {
    console.error(`No se pudo contar ${ruta}:`, error instanceof Error ? error.message : error);
    return 0;
  }
}
/** Resumen de alquileres para Inicio, que también tiene que abrir igual. */
export const getResumenAlquileres = () => apiFetch<RentalSummary>("/v1/rental-summary").catch((error: unknown) => {
  console.error("No se pudo cargar el resumen de alquileres:", error instanceof Error ? error.message : error);
  return null;
});
/** Avisos fijos de Cubiko. Si fallan no se muestran. */
export const getAvisosFijos = () => apiFetch<{ data: AvisoFijo[] }>("/v1/avisos-fijos").then((r) => r.data).catch((error: unknown) => {
  console.error("No se pudieron cargar los avisos fijos:", error instanceof Error ? error.message : error);
  return [];
});
/** Contacto de soporte y si puede ver el panel ahora. Si falla no se muestra. */
export const getSoporte = cache(() => apiFetch<{ contacto: Contacto; acceso: { hasta: string } | null }>("/v1/soporte").catch((error: unknown) => {
  console.error("No se pudo cargar el contacto de soporte:", error instanceof Error ? error.message : error);
  return { contacto: {}, acceso: null };
}));
/** Pendientes visibles para el usuario actual. */
export const getConsultasSinTomarCount = () => contar("/v1/leads", { sin_tomar: true, excluir_agente_web: true });
export const getTareasImportantesCount = () => contar("/v1/tasks", { status: "abierta", priority: "alta" });
export const getSolicitudesAbiertasCount = () => contar("/v1/rental-requests", { view: "hoy", status: "abiertas" });

export interface LeadStats {
  por_estado: Record<string, number>;
  por_canal: Record<string, number>;
  /** Cuenta por clasificación; los sin clasificar caen en "sin_clasificar". */
  por_clasificacion: Record<string, number>;
}

/** Métricas de consultas (solo admin). Devuelve null si la API responde 403. */
export async function getLeadStats(): Promise<LeadStats | null> {
  try {
    return await apiFetch<LeadStats>("/v1/leads/stats");
  } catch {
    return null;
  }
}

// ── Analíticas comerciales ─────────────────────────────────────────────────

export interface AnalyticsFilters {
  from?: string;
  to?: string;
  canal?: string;
  vendedor?: string;
  operacion?: string;
  tipo?: string;
  zona?: string;
  clasificacion?: string;
}

function analyticsQuery(filters: AnalyticsFilters) {
  return {
    from: filters.from,
    to: filters.to,
    timezone: "America/Argentina/Tucuman",
    canal: oneOf(CANALES_VALUES, filters.canal),
    seller_id: UUID.test(filters.vendedor ?? "") ? filters.vendedor : undefined,
    operacion: oneOf(["venta", "alquiler", "ambos"] as const, filters.operacion),
    tipo: oneOf(
      [
        "monoambiente",
        "departamento",
        "casa",
        "duplex",
        "local_comercial",
        "oficina",
        "galpon",
        "estacionamiento",
        "terreno",
        "otro",
      ] as const,
      filters.tipo
    ),
    zona: filters.zona?.trim(),
    clasificacion: oneOf(CLASIF_VALUES, filters.clasificacion),
  };
}

export function getAnalyticsOverview(filters: AnalyticsFilters) {
  return apiFetch<AnalyticsOverview>("/v1/analytics/overview", {
    query: analyticsQuery(filters),
  });
}

export function getAnalyticsLeads(filters: AnalyticsFilters) {
  return apiFetch<AnalyticsLeads>("/v1/analytics/leads", {
    query: analyticsQuery(filters),
  });
}

export function getAnalyticsSofia(filters: AnalyticsFilters) {
  return apiFetch<AnalyticsSofia>("/v1/analytics/sofia", {
    query: analyticsQuery(filters),
  });
}

export function getAnalyticsProperties(filters: AnalyticsFilters) {
  return apiFetch<AnalyticsProperties>("/v1/analytics/properties", {
    query: analyticsQuery(filters),
  });
}

export type PropertyCopyUsage = {
  period: { from: string; to: string };
  generations: number;
  input_tokens: number;
  output_tokens: number;
};

export async function getPropertyCopyUsage(): Promise<PropertyCopyUsage | null> {
  try {
    return await apiFetch<PropertyCopyUsage>("/v1/analytics/property-copy-usage");
  } catch {
    return null;
  }
}

/** Devuelve null si no existe o si el usuario no tiene permiso de verla. */
export async function getLead(id: string, sinNotas = false): Promise<LeadDetalle | null> {
  try {
    const { lead } = await apiFetch<{ lead: ApiLead }>(`/v1/leads/${id}`, { query: { sin_notas: sinNotas || undefined } });
    return {
      ...toLead(lead),webContext:lead.webContext,
      recontactoVenceAt: lead.recontactoVenceAt,
      historial_estados: (lead.statusHistory ?? []).map((event): LeadStatusEvent => ({
        id: event.id,
        from_state: event.fromState,
        to_state: event.toState,
        operation: event.operation,
        reason: event.reason,
        note: event.note,
        actor: event.actor.nombre,
        created_at: event.createdAt,
      })),
      asignado: lead.assignee?.nombre ?? null,
      notas: (lead.notes ?? []).map((n) => ({
        id: n.id,
        nota: n.nota,
        autor: n.user?.nombre ?? null,
        origen: n.origen ?? "humano",
        created_at: n.createdAt,
      })),
    };
  } catch (error) {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) return null;
    throw error;
  }
}

/** Una sola página de mensajes y actividad interna. La API vuelve a comprobar la asignación. */
export async function getHiloConsulta(leadId: string, cursor?: string) {
  if (!UUID.test(leadId)) return null;
  try {
    return await apiFetch<HiloConsulta>(`/v1/leads/${leadId}/hilo`, { query: { cursor, limit: 30 } });
  } catch (error) {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) return null;
    throw error;
  }
}

export type ValorFicha = string | number | string[] | null;

export type ReaccionPropiedad = "consulta" | "interes" | "descarte" | "solicitud_visita" | "reconsideracion";

export interface FichaRapida {
  version:number; editable:boolean; etapa:Etapa; etapa_version:number;
  conversacion_id:string|null; busqueda_id:string|null;
  busquedas:{id:string;nombre:string;principal:boolean;activa:boolean}[];
  compromiso:string|null; fecha:string|null; paso:string|null; falta:string[];
  datos:Record<string,ValorFicha>;
  fuentes:Record<string,{origen:string;fecha?:string;actor?:string;version?:number;motivo?:string;mensaje_id?:string;cita?:string}>;
  origen:{id:string;titulo:string}|null;
  compartidas:FichaMartina["propiedades_compartidas"]["data"];
  reacciones:NonNullable<FichaMartina["reacciones_propiedades"]>["data"];
}

export async function getFichaRapida(id:string, busqueda_id?:string) {
  try {
    return await apiFetch<FichaRapida>(`/v1/leads/${encodeURIComponent(id)}/ficha/rapida`, {query:{busqueda_id}});
  } catch (error) {
    if (error instanceof ApiError && [400,403,404].includes(error.status)) return null;
    throw error;
  }
}

interface FichaMartina {
  rapida:FichaRapida;
  ediciones:{version:number;actor:{nombre:string};campo:string;valor:ValorFicha;motivo:string;fecha:string;
    accion:"liberar"|"corregir";busqueda:{nombre:string}|null}[];
  siguiente_equipo:number|null;
  reacciones_propiedades?: {
    data: { id: string; mensaje_id:string; propiedad_id: string; titulo: string; tipo: ReaccionPropiedad;
      cita: string; motivo: string | null; fecha: string }[];
    siguiente: string | null;
  };
  actual: Record<string, ValorFicha>;
  historial: {
    mensaje_id: string;
    campo: string;
    valor: ValorFicha;
    cita: string;
    fecha: string;
  }[];
  siguiente: string | null;
  propiedades_compartidas: {
    data: { mensaje_id: string; propiedad_id: string; titulo: string; fecha: string; descartada?: boolean }[];
    siguiente: string | null;
  };
}

export async function getFichaMartina(id: string, cursor?: string, cursorPropiedades?: string, cursorReacciones?: string, busqueda_id?:string, cursor_equipo?:string) {
  try {
    return await apiFetch<FichaMartina>(`/v1/leads/${encodeURIComponent(id)}/ficha`, {
      query: { cursor, cursor_propiedades: cursorPropiedades, cursor_reacciones: cursorReacciones, busqueda_id, cursor_equipo },
    });
  } catch (error) {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) return null;
    throw error;
  }
}

// ── Equipo ───────────────────────────────────────────────────────────────────

interface ApiUsuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  estado: EstadoUsuario;
  createdAt: string;
}

/** Todos los del tenant, activos e inactivos. La API ordena por antigüedad. */
export async function getUsuarios(): Promise<Usuario[]> {
  const { data } = await apiFetch<{ data: ApiUsuario[] }>("/v1/users");
  return data.map((u) => ({
    id: u.id,
    nombre: u.nombre,
    email: u.email,
    rol: u.rol,
    estado: u.estado,
    created_at: u.createdAt,
  }));
}

/** Solo admin. Las vencidas y las ya aceptadas no vienen. */
export async function getInvitaciones(): Promise<Invitacion[]> {
  const { data } = await apiFetch<{
    data: { id: string; email: string; rol: Rol; expiresAt: string; createdAt: string }[];
  }>("/v1/invitations");
  return data.map((i) => ({
    id: i.id,
    email: i.email,
    rol: i.rol,
    expira: i.expiresAt,
    created_at: i.createdAt,
  }));
}

// ── Integraciones ────────────────────────────────────────────────────────────

/** Solo admin. Las revocadas no vienen. */
export async function getApiKeys(): Promise<ApiKey[]> {
  const { data } = await apiFetch<{
    data: {
      id: string;
      nombre: string;
      prefix: string;
      scopes: ApiKeyScope[];
      lastUsedAt: string | null;
      createdAt: string;
    }[];
  }>("/v1/integrations/api-keys");
  return data.map((k) => ({
    id: k.id,
    nombre: k.nombre,
    prefix: k.prefix,
    scopes: k.scopes ?? [],
    last_used_at: k.lastUsedAt,
    created_at: k.createdAt,
  }));
}

/**
 * Catálogo de permisos para armar el formulario. Se pide a la API en vez de
 * hardcodear las etiquetas: si mañana aparece un scope nuevo (un portal, otra
 * integración), el panel lo muestra sin tocar el código.
 */
export async function getApiKeyScopes(): Promise<ScopeOption[]> {
  const { data } = await apiFetch<{ data: ScopeOption[] }>("/v1/integrations/scopes");
  return data;
}

type Cupo = { usado: number; limite: number | null };
export interface FollowupSettings {
  /** La habilita Cubiko; `agentEnabled` es la pausa de la inmobiliaria. */
  martinaHabilitada: boolean;
  consumo: { mensajes_ia: Cupo; seguimientos: Cupo; seguimientos_plantilla?: Cupo };
  agentEnabled: boolean;
  agentConfig: AgentConfig | null;
  enabled: boolean;
  firstMessage: string;
  secondMessage: string;
}

export async function getFollowupSettings(): Promise<FollowupSettings> {
  const [{ tenant }, consumo] = await Promise.all([apiFetch<{
    tenant: {
      martinaHabilitada: boolean;
      agentEnabled: boolean;
      agentConfig: AgentConfig | null;
      followupEnabled: boolean;
      followupFirstMessage: string;
      followupSecondMessage: string;
    };
  }>("/v1/tenants/current"), apiFetch<FollowupSettings["consumo"]>("/v1/tenants/current/consumo")]);
  return {
    martinaHabilitada: tenant.martinaHabilitada,
    consumo,
    agentEnabled: tenant.agentEnabled,
    agentConfig: tenant.agentConfig,
    enabled: tenant.followupEnabled,
    firstMessage: tenant.followupFirstMessage,
    secondMessage: tenant.followupSecondMessage
  };
}

// ── Resumen de la home ───────────────────────────────────────────────────────

// El resumen de la home muestra tres contadores; no necesita todos los estados.
export interface Resumen {
  propiedades: Record<"disponible" | "reservado" | "vendida", number>;
  totalPropiedades: number;
  consultasNuevas: number;
  ultimasConsultas: Lead[];
  ultimasPropiedades: PropertyCardData[];
}

/**
 * Un contador por estado sale de pedir una página de tamaño 1 y quedarse con
 * `meta.total`: no traemos filas que no vamos a mostrar. Deliberadamente no usa
 * `/v1/leads/stats`, que es solo para admins.
 *
 * El vendedor ve su propio trabajo, no el de la inmobiliaria: sus propiedades
 * salen de `/v1/properties/mine` y sus consultas de filtrar por `assigned_to`.
 * RLS ya le impide ver lo ajeno; esto es para que la pantalla no le informe
 * números del negocio que no le corresponden.
 */
export async function getResumen(): Promise<Resumen> {
  const me = await getCurrentUser();
  const soloMio = me ? !esAdmin(me.rol) : false;

  const pathPropiedades = soloMio ? "/v1/properties/mine" : "/v1/properties";
  const misConsultas = soloMio && me ? { assigned_to: me.id } : {};

  const total = (estado: EstadoPropiedad) =>
    apiFetch<{ meta: { total: number } }>(pathPropiedades, {
      query: { estado, page: 1, limit: 1 },
    }).then((r) => r.meta.total);

  const [disponible, reservado, vendida, nuevas, consultas, propiedades] = await Promise.all([
    total("disponible"),
    total("reservado"),
    total("vendida"),
    apiFetch<{ meta: { total: number } }>("/v1/leads", {
      query: { ...misConsultas, estado: "nueva", excluir_agente_web: true, page: 1, limit: 1 },
    }).then((r) => r.meta.total),
    apiFetch<{ data: ApiLead[] }>("/v1/leads", {
      query: { ...misConsultas, excluir_agente_web: true, page: 1, limit: 5 },
    }),
    apiFetch<ListResponse>(pathPropiedades, { query: { page: 1, limit: 4 } }),
  ]);

  return {
    propiedades: { disponible, reservado, vendida },
    totalPropiedades: propiedades.meta.total,
    consultasNuevas: nuevas,
    ultimasConsultas: consultas.data.map(toLead),
    ultimasPropiedades: propiedades.data.map(toCard),
  };
}

/**
 * Listado liviano para el select de "cargar consulta": solo id y titulo de las
 * disponibles. Pide 100 (el máximo de la API) porque no tiene paginado: si
 * alguna vez hay más propiedades que eso, hay que cambiarlo por un buscador.
 */
export async function getPropiedadesParaSelect(): Promise<{ id: string; titulo: string }[]> {
  // Traemos TODAS las disponibles, no solo las primeras 100: la API topa el
  // limit en 100, asi que paginamos hasta juntarlas todas (si no, una propiedad
  // disponible "vieja" no aparecia en el selector).
  const acc: { id: string; titulo: string }[] = [];
  for (let page = 1; ; page++) {
    const { data, meta } = await apiFetch<ListResponse>("/v1/properties", {
      query: { estado: "disponible", page, limit: 100 },
    });
    acc.push(...data.map((p) => ({ id: p.id, titulo: p.titulo })));
    if (data.length === 0 || acc.length >= meta.total) break;
  }
  return acc.sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
}

// ── Sugerencias y reportes: canal de soporte con Koi ────────────────────────

interface ApiFeedback {
  id: string;
  tipo: FeedbackTipo;
  titulo: string;
  descripcion: string;
  estado: FeedbackEstado;
  urlContexto: string | null;
  userAgent?: string | null;
  createdAt: string;
  updatedAt: string;
  autor?: { id: string; nombre: string } | null;
  _count?: { adjuntos: number; comentarios: number };
  ultimaRespuestaAt?: string | null;
  adjuntos?: { id: string; url: string; orden: number }[];
  comentarios?: { id: string; cuerpo: string; createdAt: string; soporte?: boolean; autor?: { id: string; nombre: string } | null }[];
}

function toFeedback(f: ApiFeedback): FeedbackItem {
  return {
    id: f.id,
    tipo: f.tipo,
    titulo: f.titulo,
    descripcion: f.descripcion,
    estado: f.estado,
    url_contexto: f.urlContexto,
    autor: f.autor ? { id: f.autor.id, nombre: f.autor.nombre } : null,
    adjuntos_count: f._count?.adjuntos ?? 0,
    comentarios_count: f._count?.comentarios ?? 0,
    ultima_respuesta_at: f.ultimaRespuestaAt ?? null,
    created_at: f.createdAt,
    updated_at: f.updatedAt,
  };
}

export interface FeedbackListFilters {
  tipo?: string;
  estado?: string;
  q?: string;
  pagina?: number;
}

const FEEDBACK_TIPOS = ["error", "problema", "sugerencia"] as const;
const FEEDBACK_ESTADOS = ["nuevo", "en_revision", "planificada", "resuelta", "descartada"] as const;

export async function getFeedbackList(filters: FeedbackListFilters) {
  const page = Math.max(1, filters.pagina || 1);
  const { data, meta } = await apiFetch<{
    data: ApiFeedback[];
    meta: { page: number; limit: number; total: number };
  }>("/v1/feedback", {
    query: {
      tipo: oneOf(FEEDBACK_TIPOS, filters.tipo),
      estado: oneOf(FEEDBACK_ESTADOS, filters.estado),
      q: filters.q?.trim(),
      page,
      limit: PAGE_SIZE,
    },
  });
  return { items: data.map(toFeedback), count: meta.total, page: meta.page };
}

export async function getFeedbackItem(id: string): Promise<FeedbackDetalle | null> {
  try {
    const { item } = await apiFetch<{ item: ApiFeedback }>(`/v1/feedback/${id}`);
    return {
      ...toFeedback(item),
      user_agent: item.userAgent ?? null,
      adjuntos: (item.adjuntos ?? []).map((a) => ({ id: a.id, url: a.url, orden: a.orden })),
      comentarios: (item.comentarios ?? []).map((c) => ({
        id: c.id,
        cuerpo: c.cuerpo,
        soporte: Boolean(c.soporte),
        autor: { id: c.autor?.id ?? "", nombre: c.autor?.nombre ?? "Soporte" },
        created_at: c.createdAt,
      })),
    };
  } catch (error) {
    if (error instanceof ApiError && [400, 403, 404].includes(error.status)) return null;
    throw error;
  }
}

// ── Probador del agente ──────────────────────────────────────────────────────

export interface ConversacionPrueba {
  lead_id: string;
  session_id: string;
  estado: EstadoLead;
  created_at: string;
}

/**
 * Conversaciones de prueba: leads de canal `web` cuyo `canal_ref` (el session_id)
 * empieza con `prueba-`. Se sobre-traen y filtran en el cliente (bien mientras el
 * volumen sea bajo). Ordenadas de la más nueva a la más vieja.
 */
export async function getConversacionesPrueba(): Promise<ConversacionPrueba[]> {
  return (await apiFetch<{data:ConversacionPrueba[]}>("/v1/martina/simulaciones")).data;
}

/**
 * Cuentas de mensajería conectadas por Zernio (hoy solo WhatsApp). La API ya
 * las devuelve en snake_case porque `channelPayload` del backend las arma así
 * — es de las pocas respuestas que no hay que traducir acá.
 */
export async function getChannels(): Promise<ChannelAccount[]> {
  const { data } = await apiFetch<{ data: ChannelAccount[] }>("/v1/integrations/channels");
  return data;
}

export interface SeguimientoMartina {
  tomada:boolean; avances:{id:string;etapa:string;nota:string|null;creado_at:string;autor:string}[];
  ofertas_enviadas:{id:string;titulo:string}[];
  chat: string; permiso: boolean; responsable: boolean; abierta: boolean;
  busquedas: { id: string; nombre: string; activa: boolean; principal: boolean; criterios: Record<string, ValorFicha>;
    siguiente_paso: string | null; fecha_paso: string | null }[];
  oportunidades: { id: string; busqueda_id: string; afinidades:string[]; titulo: string; importe: string; moneda: string; zona: string | null; ciudad: string | null }[];
}
export async function getSeguimientoMartina(lead: string) {
  try { return await apiFetch<SeguimientoMartina>(`/v1/leads/${encodeURIComponent(lead)}/busquedas`); }
  catch (error) { if (error instanceof ApiError && [403,404].includes(error.status)) return null; throw error; }
}

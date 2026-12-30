import type { Funcion } from "@/lib/cuenta";
import type { ArchivoSolicitud } from "@/lib/rental-requests";
// Modelo que consumen los componentes del panel, en snake_case.
// La API (backend de Cubiko AI) habla camelCase: la traducción vive en src/lib/queries.ts
// y ningún componente conoce el formato de la API.

export type Operacion = "venta" | "alquiler" | "ambos";
// `monoambiente` quedó en el tipo solo por datos viejos: ya no se ofrece. Un
// monoambiente es un departamento con 0 dormitorios.
export type TipoPropiedad =
  | "monoambiente"
  | "departamento"
  | "casa"
  | "duplex"
  | "quinta"
  | "local_comercial"
  | "oficina"
  | "galpon"
  | "estacionamiento"
  | "terreno"
  | "otro";
export type Moneda = "ARS" | "USD";
export type EstadoPropiedad =
  | "disponible"
  | "reservado"
  | "proximamente"
  | "pausado"
  | "vendida"
  | "alquilada"
  | "privado"
  | "borrador";

// Campos de alquiler (enums de la API). "otro" habilita el texto acompañante.
export type DestinoAlquiler = "vivienda" | "comercial" | "profesional" | "otro";
export type PlazoContrato = "meses_12" | "meses_18" | "meses_24" | "meses_36" | "otro" | "a_convenir";
export type AjusteAlquiler = "trimestral" | "cuatrimestral" | "semestral" | "anual" | "otro";
export type IndiceAjuste = "icl" | "ipc" | "fijo" | "casa_propia" | "otro" | "a_convenir";
export type MascotasAlquiler = "se_permiten" | "no_se_permiten" | "sin_especificar" | "a_convenir";
export type AmobladoAlquiler = "amoblado" | "sin_amoblar" | "sin_especificar" | "semiamoblado";

// Formulario único de propiedades (docs/PLAN_FORM_UNICO_Y_PWA.md del repo raíz).
export type Cochera = "no_tiene" | "un_auto" | "dos_autos" | "tres_o_mas";
export type SiNoConvenir = "si" | "no" | "a_convenir";
export type Garantia = "recibo_sueldo" | "especial";
export type Deposito = "sin_deposito" | "un_mes" | "dos_meses" | "dolares" | "otro";
export type Disponibilidad = "inmediata" | "mostrar_desde" | "se_desocupa" | "a_convenir";
export type Llaves = "oficina" | "propietario" | "inquilino" | "encargado" | "sin_llaves";

/** Datos internos: solo admin y vendedores. Nunca salen al sitio, al agente ni a community. */
export type DatosInternos = {
  llaves: Llaves | null;
  visitas: string | null;
  /** Detalle de la garantía especial: qué pide el propietario. */
  garantia_detalle: string | null;
};

export type Rol = "super_admin" | "admin" | "agente" | "community";

/** GET /v1/push: avisos de la campana también en el celular (PWA). */
/** Aviso de Cubiko que queda arriba en el panel. */
export type AvisoFijo = { id: string; clase: "novedad" | "mantenimiento" | "importante"; titulo: string; texto: string };

export type PushEstado = {
  /** null = el servidor no tiene claves VAPID: no se ofrece activar. */
  vapid_public_key: string | null;
  notif_push: boolean;
  /** Avisos prendidos y al menos un dispositivo registrado. */
  push_activo: boolean;
  dispositivos: { id: string; etiqueta: string | null; created_at: string; ultimo_uso: string | null }[];
};

// ── Analíticas comerciales (cohortes con datos actuales) ────────────────────

export type AnalyticsPeriod = {
  from: string;
  to: string;
  timezone: string;
  /** Período de comparación: mes calendario anterior si el rango es un mes
   * completo; si no, los mismos días inmediatamente antes. */
  previous: { from: string; to: string } | null;
  cohort_definition: string;
};

export type AnalyticsOverview = {
  period: AnalyticsPeriod;
  kpis: {
    leads_created: number;
    leads_taken: number;
    take_rate: number;
    median_take_minutes: number | null;
    nuevas: number;
    en_contacto: number;
    ganadas: number;
    perdidas: number;
    cohort_conversion_rate: number;
    sofia_conversations: number;
    handed_off_conversations: number;
    handoff_rate: number;
    active_properties: number;
    active_properties_without_leads: number;
  };
  previous_kpis: {
    leads_created: number;
    leads_taken: number;
    take_rate: number;
    median_take_minutes: number | null;
    ganadas: number;
    perdidas: number;
    cohort_conversion_rate: number;
    sofia_conversations: number;
    handed_off_conversations: number;
    handoff_rate: number;
  } | null;
};

export type AnalyticsLeads = {
  comercial: {
    consultas: number; pendientes: number; visitas: number; recuperados: number; resueltos: number;
    recuperacion: number | null; exito: number | null; ganadas: number; total: number;
    etapas: { etapa: Etapa; minutos: number }[];
    cierres: { canal: string; vendedor_id: string | null; vendedor: string | null; total: number; ganadas: number }[];
  };
  period: AnalyticsPeriod;
  summary: {
    total: number;
    taken: number;
    untaken: number;
    take_rate: number;
    assigned: number;
    unassigned: number;
    median_take_minutes: number | null;
    p90_take_minutes: number | null;
  };
  previous_summary: {
    total: number;
    taken: number;
    untaken: number;
    take_rate: number;
    median_take_minutes: number | null;
    p90_take_minutes: number | null;
  } | null;
  by_channel: Record<string, number>;
  by_state: Record<string, number>;
  by_classification: Record<string, number>;
  by_property_relation: Record<string, number>;
  by_taken_origin: Record<string, number>;
  pending_by_age: Record<string, number>;
  daily: { date: string; canal: string; count: number }[];
  /** Ranking de propiedades por consultas recibidas en el período — ver
   * DestacarButton, es donde el admin decide qué destacar con este dato. */
  top_properties: {
    property_id: string;
    titulo: string;
    destacada: boolean;
    consultas: number;
  }[];
};

export type AnalyticsSofiaSummary = {
  conversations: number;
  handed_off: number;
  handoff_rate: number;
  median_handoff_take_minutes: number | null;
  lead_messages: number;
  ai_messages: number;
  seller_messages: number;
  median_lead_messages: number | null;
  followed_up: number;
  recovered_by_followup: number;
  recovery_rate: number;
  still_with_bot: number;
};

export type AnalyticsSofia = {
  period: AnalyticsPeriod;
  summary: AnalyticsSofiaSummary;
  previous_summary: AnalyticsSofiaSummary | null;
  reactivacion?: {propiedad_id:string;titulo:string;canal:string;responsable:string;leads:number;detectadas:number;enviadas:number;respondidas:number;visitas:number;reservas:number;ganadas:number}[];
  por_vendedor?: {id:string;nombre:string;leads:number;intentos:number;vencidos:number;pendientes:number;respondidos:number;minutos_respuesta:number|null;ganadas:number;perdidas:number}[];
  by_handoff_result: Record<string, number>;
  by_temperature: Record<string, number>;
  by_intent: Record<string, number>;
  by_classification: Record<string, number>;
  /** 24 filas (hora 0–23, zona horaria de Tucumán). */
  by_hour: { bucket: number; count: number }[];
  /** 7 filas (1 = lunes … 7 = domingo). */
  by_weekday: { bucket: number; count: number }[];
};

export type AnalyticsPropertiesSummary = {
  created: number;
  leads_with_property: number;
  properties_with_leads: number;
  available_without_leads: number;
};

export type AnalyticsProperties = {
  period: AnalyticsPeriod;
  summary: AnalyticsPropertiesSummary & { available: number };
  previous_summary: AnalyticsPropertiesSummary | null;
  inventory_by_state: Record<string, number>;
  available_by_type: Record<string, number>;
  leads_by_type: Record<string, number>;
  leads_by_operation: Record<string, number>;
  demand_by_zone: { zona: string; consultas: number; disponibles: number }[];
  searched_zones: Record<string, number>;
  searched_types: Record<string, number>;
  top_properties: AnalyticsLeads["top_properties"];
  idle_properties: {
    property_id: string;
    titulo: string;
    zona: string | null;
    operacion: string;
    tipo: string;
    created_at: string;
    days_published: number;
  }[];
};

export type Tenant = {
  id: string;
  nombre: string;
  slug: string;
}

/** Lo que devuelve GET /v1/auth/me. Ojo: ahi la API no manda created_at. */
export type SessionUser = {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  tenantId: string;
  tenant: Tenant | null;
  /** Las que incluye el plan de su inmobiliaria. */
  funciones: Funcion[];
  /** Es soporte de Cubiko mirando el panel, sin poder guardar. */
  soporte?: boolean;
}

export type UserProfile = {
  id: string;
  tenant_id: string;
  nombre: string;
  email: string;
  created_at: string;
}

export type Property = {
  managed?: boolean;
  administrationOnly?: boolean;
  id: string;
  tenant_id: string;
  user_id: string;
  titulo: string;
  operacion: Operacion;
  tipo: TipoPropiedad;
  precio: number;
  moneda: Moneda;
  // operacion=ambos: precio/moneda = venta; estos = alquiler (null si no aplica).
  precio_alquiler: number | null;
  moneda_alquiler: Moneda | null;
  descripcion: string | null;
  direccion: string | null;
  zona: string | null;
  punto_referencia: string | null;
  ciudad: string | null;
  ambientes: number | null;
  dormitorios: number | null;
  banios: number | null;
  sup_cubierta: number | null;
  sup_total: number | null;
  estado: EstadoPropiedad;
  destacada: boolean;
  notas: string | null;
  requisitos: string | null;
  // Alquiler (nullable)
  destino: DestinoAlquiler | null;
  plazo_contrato: PlazoContrato | null;
  plazo_otro: string | null;
  ajuste: AjusteAlquiler | null;
  ajuste_otro: string | null;
  indice_ajuste: IndiceAjuste | null;
  indice_fijo_pct: number | null;
  expensas: string | null;
  mascotas: MascotasAlquiler | null;
  amoblado: AmobladoAlquiler | null;
  // Ubicación en el mapa
  lat: number | null;
  lng: number | null;
  webBranch?:string|null;webLocation?:string|null;webCenter?:string|null;webRequirements?:string|null;
  link_maps: string | null;
  // Formulario único
  indice_otro: string | null;
  cochera: Cochera | null;
  cochera_cubierta: boolean | null;
  ambientes_lista: string[];
  medidas_lote: string | null;
  comodidades: string[];
  servicios: string[];
  acepta_ninos: SiNoConvenir | null;
  garantia: Garantia | null;
  deposito: Deposito | null;
  deposito_detalle: string | null;
  disponibilidad: Disponibilidad | null;
  /** AAAA-MM-DD */
  disponible_desde: string | null;
  /** null si quien mira no los puede ver (community) o si nunca se cargaron. */
  datos_internos: DatosInternos | null;
  /** Lo que le falta para publicarse (lo calcula la API). Vacío si está completa. */
  faltantes: string[];
  /** Dirección de la ficha en la web, o null si un visitante no la puede abrir. */
  link_publico: string | null;
  created_at: string;
  updated_at: string;
}

export type PropertyImage = {
  id: string;
  property_id: string;
  url: string;
  es_portada: boolean;
  orden: number;
  created_at: string;
}

// Constantes para UI
export const OPERACIONES: { value: Operacion; label: string }[] = [
  { value: "venta", label: "Venta" },
  { value: "alquiler", label: "Alquiler" },
  { value: "ambos", label: "Venta y alquiler" },
];

// Los que se ofrecen al cargar y filtrar. Sin monoambiente: es un departamento
// con 0 dormitorios.
export const TIPOS: { value: TipoPropiedad; label: string }[] = [
  { value: "departamento", label: "Departamento" },
  { value: "casa", label: "Casa" },
  { value: "duplex", label: "Dúplex" },
  { value: "quinta", label: "Quinta / Country" },
  { value: "local_comercial", label: "Local comercial" },
  { value: "oficina", label: "Oficina" },
  { value: "galpon", label: "Galpón / Depósito" },
  { value: "estacionamiento", label: "Estacionamiento / Cochera" },
  { value: "terreno", label: "Terreno / Lote" },
  { value: "otro", label: "Otro" },
];

/** Etiqueta de cualquier tipo, incluido el viejo `monoambiente`. */
export function tipoLabel(tipo: TipoPropiedad): string {
  if (tipo === "monoambiente") return "Monoambiente";
  return TIPOS.find((t) => t.value === tipo)?.label ?? tipo;
}

/** Para listados: un departamento con 0 dormitorios se muestra "Departamento · Monoambiente". */
export function tipoConDormitorios(tipo: TipoPropiedad, dormitorios: number | null | undefined): string {
  if (tipo === "departamento" && dormitorios === 0) return "Departamento · Monoambiente";
  return tipoLabel(tipo);
}

export const MONEDAS: { value: Moneda; label: string }[] = [
  { value: "ARS", label: "ARS" },
  { value: "USD", label: "USD" },
];

export const ESTADOS: { value: EstadoPropiedad; label: string }[] = [
  { value: "disponible", label: "Disponible" },
  { value: "reservado", label: "Reservado" },
  { value: "proximamente", label: "Próximamente" },
  { value: "pausado", label: "Pausado" },
  { value: "vendida", label: "Vendida" },
  { value: "alquilada", label: "Alquilada" },
  { value: "privado", label: "Privado (no se publica)" },
  { value: "borrador", label: "Borrador" },
];

/** Estados que se eligen al publicar (sin borrador: para eso está su botón). */
export const ESTADOS_PUBLICADOS = ESTADOS.filter((e) => e.value !== "borrador");

// ── Opciones de alquiler (etiqueta ↔ valor canónico de la API) ───────────────
export const DESTINOS: { value: DestinoAlquiler; label: string }[] = [
  { value: "vivienda", label: "Vivienda" },
  { value: "comercial", label: "Comercial" },
  { value: "profesional", label: "Profesional" },
  { value: "otro", label: "Otro" },
];

export const PLAZOS: { value: PlazoContrato; label: string }[] = [
  { value: "meses_12", label: "12 meses" },
  { value: "meses_18", label: "18 meses" },
  { value: "meses_24", label: "24 meses" },
  { value: "meses_36", label: "36 meses" },
  { value: "otro", label: "Otro" },
  { value: "a_convenir", label: "A convenir" },
];

export const AJUSTES: { value: AjusteAlquiler; label: string }[] = [
  { value: "trimestral", label: "Trimestral" },
  { value: "cuatrimestral", label: "Cuatrimestral" },
  { value: "semestral", label: "Semestral" },
  { value: "anual", label: "Anual" },
  { value: "otro", label: "Otro" },
];

export const INDICES: { value: IndiceAjuste; label: string }[] = [
  { value: "icl", label: "ICL" },
  { value: "ipc", label: "IPC" },
  { value: "fijo", label: "Fijo (%)" },
  { value: "casa_propia", label: "Casa Propia" },
  { value: "otro", label: "Otro" },
  { value: "a_convenir", label: "A convenir con el propietario" },
];

export const MASCOTAS: { value: MascotasAlquiler; label: string }[] = [
  { value: "se_permiten", label: "Se permiten" },
  { value: "no_se_permiten", label: "No se permiten" },
  { value: "a_convenir", label: "A convenir" },
  { value: "sin_especificar", label: "Sin especificar" },
];

export const AMOBLADO_OPCIONES: { value: AmobladoAlquiler; label: string }[] = [
  { value: "amoblado", label: "Amoblado" },
  { value: "semiamoblado", label: "Semiamoblado" },
  { value: "sin_amoblar", label: "Sin amoblar" },
  { value: "sin_especificar", label: "Sin especificar" },
];

// ── Formulario único: listas con los valores canónicos de la API ────────────
export const DORMITORIOS_OPCIONES = [
  { value: "0", label: "Monoambiente" },
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4 o más" },
] as const;

export const COCHERA_OPCIONES: { value: Cochera; label: string }[] = [
  { value: "no_tiene", label: "No tiene" },
  { value: "un_auto", label: "1 auto" },
  { value: "dos_autos", label: "2 autos" },
  { value: "tres_o_mas", label: "3 o más" },
];

export const SI_NO_CONVENIR: { value: SiNoConvenir; label: string }[] = [
  { value: "si", label: "Sí" },
  { value: "no", label: "No" },
  { value: "a_convenir", label: "A convenir" },
];

export const GARANTIAS: { value: Garantia; label: string }[] = [
  { value: "recibo_sueldo", label: "Solicitante y garante con recibo de sueldo" },
  { value: "especial", label: "Especial (detallar)" },
];

export const DEPOSITOS: { value: Deposito; label: string }[] = [
  { value: "sin_deposito", label: "Sin depósito" },
  { value: "un_mes", label: "1 mes" },
  { value: "dos_meses", label: "2 meses" },
  { value: "dolares", label: "En dólares (indicar monto)" },
  { value: "otro", label: "Otro (detallar)" },
];

export const DISPONIBILIDADES: { value: Disponibilidad; label: string }[] = [
  { value: "inmediata", label: "Disponible, ingreso inmediato" },
  { value: "mostrar_desde", label: "Se puede mostrar a partir del…" },
  { value: "se_desocupa", label: "Alquilado, se desocupa el…" },
  { value: "a_convenir", label: "A convenir con el propietario" },
];

export const LLAVES_OPCIONES: { value: Llaves; label: string }[] = [
  { value: "oficina", label: "En la oficina" },
  { value: "propietario", label: "Con el propietario" },
  { value: "inquilino", label: "Con el inquilino" },
  { value: "encargado", label: "Con el encargado" },
  { value: "sin_llaves", label: "Sin llaves aún" },
];

// Se guarda la etiqueta tal cual (la API valida contra la misma lista).
export const AMBIENTES_LISTA = [
  "Cocina", "Kitchenette", "Comedor", "Comedor diario", "Living", "Living-comedor", "Toilet",
  "Lavadero", "Escritorio", "Dep. de servicio", "Vestidor", "Placards", "Altillo", "Sótano", "Baulera",
] as const;

export const COMODIDADES = [
  "Balcón", "Terraza", "Patio", "Jardín", "Galería", "Quincho", "Parrilla", "Pileta", "Ascensor",
  "Seguridad 24 h", "Portero",
] as const;

export const SERVICIOS = [
  "Agua corriente", "Energía eléctrica", "Cloacas", "Internet", "Gas natural", "Gas envasado", "Todo eléctrico",
] as const;

// ── CRM: consultas que entran por el sitio público o se cargan a mano ────────

export type EstadoLead = "nueva" | "en_contacto" | "ganada" | "perdida";
export type CanalLead = "web" | "whatsapp" | "instagram" | "messenger" | "tiktok" | "manual";
/** Clasificación comercial: cliente potencial vs fantasma (curioso). */
export type ClasificacionLead = "potencial" | "fantasma";

/** Propiedad por la que consultaron. La API manda solo lo mínimo para el link. */
export type LeadPropiedad = {
  id: string;
  titulo: string;
  operacion?: Operacion;
  precio?: number;
};

export const ETAPAS = {
  con_agente: "Con Martina", para_contactar: "Para contactar", en_seguimiento: "En seguimiento",
  visita: "Visita", negociacion: "Negociación", dormida: "Dormida", recontacto: "Recontacto",
  ganada: "Ganada", perdida: "Perdida",
} as const;
export type Etapa = keyof typeof ETAPAS;
export const TEMPERATURAS = { fria: "Fría", tibia: "Tibia", caliente: "Caliente" } as const;
export type TarjetaCRM = {
  id: string; nombre: string; canal: CanalLead; etapa: Etapa; etapaVersion: number;
  etapaDesde: string; etapaEstimada: boolean; puedeMover: boolean; tomadoAt: string | null;
  assignee: { id: string; nombre: string } | null; property: { id: string; titulo: string } | null;
  atencion: boolean; venceAt: string | null; temperatura: keyof typeof TEMPERATURAS | null;
  operacion: string | null; tipos: string[]; zonas: string[]; ciudad: string | null;
  moneda: string | null; presupuestoMin: number | null; presupuestoMax: number | null;
  otrasBusquedas:number; pasoSugerido:boolean; siguientePaso: string | null; fechaPaso: string | null;
};
export type ColumnaCRM = { etapa: Etapa; total: number; tarjetas: TarjetaCRM[]; siguiente: string | null };
export type Pipeline = { columnas: ColumnaCRM[]; cierres_desde: string | null };
export type VistaConsultas = "tabla" | "cards" | "pipeline";

export type Lead = {
  etapa?: Etapa;
  id: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  mensaje: string;
  canal: CanalLead;
  canal_ref: string | null;
  estado: EstadoLead;
  clasificacion: ClasificacionLead | null;
  derivacion: DerivacionLead | null;
  assigned_to: string | null;
  /** Nombre del vendedor asignado, ya resuelto por la API (null si sin asignar). */
  asignado: string | null;
  tomado_at: string | null;
  tomado_por: string | null;
  tomado_origen: "panel" | "whatsapp_business_app" | "sistema" | null;
  /** Nombre de quien tomó la consulta por primera vez. */
  tomado_por_nombre: string | null;
  propiedad: LeadPropiedad | null;
  created_at: string;
};

export type OrigenNota = "humano" | "agente";

export type LeadNota = {
  id: string;
  nota: string;
  autor: string | null;
  /** Quién la escribió: el equipo (`humano`) o el agente de IA (`agente`). */
  origen: OrigenNota;
  created_at: string;
};

export type LeadStatusEvent = {
  id: string;
  from_state: EstadoLead;
  to_state: EstadoLead;
  operation: "venta" | "alquiler" | null;
  reason: string | null;
  note: string | null;
  actor: string;
  created_at: string;
};

export const MOTIVOS_CIERRE: Record<string, string> = {
  no_califica: "No califica",
  sin_respuesta: "Sin respuesta",
  sin_interes: "Sin interés",
  presupuesto: "Presupuesto insuficiente",
  eligio_otra: "Eligió otra propiedad",
  otro: "Otro motivo",
};

export type LeadDetalle = Lead & {
  webContext?:{motivo:string;origen:string;sucursal?:string;propiedad?:string;
   tasacion?:{tipo:string;operacion:string;direccion:string;ciudad:string;superficie:number}}|null;
  recontactoVenceAt?: string | null;
  /** Nombre del vendedor asignado, ya resuelto por la API. */
  asignado: string | null;
  notas: LeadNota[];
  historial_estados: LeadStatusEvent[];
};

// ── Agente de IA: conversaciones ─────────────────────────────────────────────
// Ojo: estos endpoints (`/v1/conversations/*`) ya devuelven snake_case, a
// diferencia del resto de la API. La adaptación en queries.ts es casi identidad,
// pero pasa por ahí igual para que ningún componente dependa del formato crudo.

export type EstadoConversacion = "bot" | "esperando_humano" | "humano" | "cerrada";
export type CanalConversacion = "tiktok" | "whatsapp" | "instagram" | "web";
export type RolMensaje = "lead" | "agente_ia" | "vendedor" | "sistema";
export type TipoMensaje = "texto" | "audio" | "imagen" | "documento" | "plantilla";

/** Lo que el agente fue infiriendo de lo que busca el lead. Todo opcional. */
export type PerfilConversacion = {
  intencion: string | null;
  tipo_propiedad: string[] | null;
  ciudad: string | null;
  zonas: string[] | null;
  presupuesto_min: number | null;
  presupuesto_max: number | null;
  moneda: Moneda | null;
  dormitorios_min: number | null;
  property_id: string | null;
  temperatura: string | null;
};

export type Conversacion = {
  canal_conectado: boolean;
  salida_activa: boolean;
  /** En WhatsApp, falso si pasaron 24 horas del último mensaje: solo se puede enviar una plantilla. */
  ventana_abierta: boolean;
  martina_habilitada: boolean;
  asignacion_id: string | null;
  id: string;
  canal: CanalConversacion;
  resumen: { estado: string | null; detalles: string[]; siguiente: string | null; fecha: string | null } | null;
  estado: EstadoConversacion;
  bot_activo: boolean;
  vendedor_id: string | null;
  perfil: PerfilConversacion;
};

export type EstadoEnvio = "pendiente" | "enviando" | "aceptado" | "entregado" | "leido" | "fallido" | "incierto";

export type EventoConsulta = {
  id: string;
  fecha: string;
  autor: string | null;
  datos:
    | { tipo: "mensaje"; rol: RolMensaje; formato: TipoMensaje; contenido: string; media_url: string | null; estado_envio: EstadoEnvio | null; anuncio?: string; archivos?: ArchivoSolicitud[] }
    | { tipo: "nota"; contenido: string; origen: OrigenNota }
    | { tipo: "toma"; origen: Lead["tomado_origen"] }
    | { tipo: "pase"; motivo: MotivoDerivacion; resultado: string }
    | { tipo: "asignacion"; anterior: string | null; responsable: string | null; asignada: boolean }
    | { tipo: "avance"; avance: "contacto" | "visita_agendada" | "visita_realizada" | "reserva"; contenido: string | null }
    | { tipo: "etapa"; anterior: Etapa | null; etapa: Etapa; contenido: string | null };
};

export type HiloConsulta = { ambito: string; conversacion: Conversacion | null; data: EventoConsulta[]; siguiente: string | null };

export const ESTADOS_CONVERSACION: { value: EstadoConversacion; label: string }[] = [
  { value: "bot", label: "Atiende el bot" },
  { value: "esperando_humano", label: "Esperando que la tomen" },
  { value: "humano", label: "La tomó un vendedor" },
  { value: "cerrada", label: "Cerrada" },
];

// ── Equipo ───────────────────────────────────────────────────────────────────

export type EstadoUsuario = "activo" | "inactivo";

export type Usuario = {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  estado: EstadoUsuario;
  created_at: string;
};

/** Invitación pendiente: la API solo lista las no aceptadas y sin vencer. */
export type Invitacion = {
  id: string;
  email: string;
  rol: Rol;
  expira: string;
  created_at: string;
};

// ── Integraciones ────────────────────────────────────────────────────────────

/**
 * Permisos de una key de integración. La lista la manda el backend
 * (`lib/scopes.ts`); acá se replica solo la unión porque TypeScript la necesita
 * en tiempo de compilación. Las etiquetas NO se duplican: salen del catálogo
 * `GET /v1/integrations/scopes` (ver `getApiKeyScopes` en queries.ts).
 */
export type ApiKeyScope = "export:read" | "agent:read" | "agent:write";

/** Una opción del catálogo de scopes, tal como la sirve la API. */
export type ScopeOption = { scope: ApiKeyScope; label: string };

/**
 * Key de un sistema externo: hoy el sitio público (`export:read`) y el agente
 * de IA (`agent:read` + `agent:write`). La key completa se ve una sola vez, al
 * crearla: en la base queda solo el hash y el prefijo.
 */
/**
 * Canales de mensajería que se pueden conectar por Zernio. Hoy solo WhatsApp:
 * el backend acota el `check` de la columna a propósito, y lo amplía cuando
 * haya pedido explícito de Instagram.
 */
export type ChannelCanal = "whatsapp" | "instagram" | "web";

export type ChannelEstado = "activa" | "desconectada" | "error";

/**
 * Una cuenta de mensajería conectada. `display_name` y `display_phone` son un
 * snapshot que guarda el backend al conectar, para no ir a pedirle los datos a
 * Zernio cada vez que se abre la pantalla.
 */
export type ChannelAccount = {
  id: string;
  canal: ChannelCanal;
  url_chat?: string;
  display_name: string | null;
  display_phone: string | null;
  estado: ChannelEstado;
  conectada_por: string | null;
  creada_at: string;
  actualizada_at: string;
};

export type ApiKey = {
  id: string;
  nombre: string;
  prefix: string;
  scopes: ApiKeyScope[];
  last_used_at: string | null;
  created_at: string;
};

// Constantes para UI

export const ESTADOS_LEAD: { value: EstadoLead; label: string }[] = [
  { value: "nueva", label: "Nueva" },
  { value: "en_contacto", label: "En contacto" },
  { value: "ganada", label: "Ganada" },
  { value: "perdida", label: "Perdida" },
];

/** Motivos con los que Agente IA deriva a un humano (contrato del agente). */
export type MotivoDerivacion =
  | "otro"
  | "visita"
  | "reserva"
  | "tasacion"
  | "pedido_humano"
  | "fuera_de_alcance"
  | "limite_mensual";

export const MOTIVOS_DERIVACION: Record<MotivoDerivacion, string> = {
  otro: "Requiere atención",
  visita: "Quiere visitar",
  reserva: "Quiere reservar",
  tasacion: "Tasación / quiere vender",
  pedido_humano: "Pidió hablar con alguien",
  fuera_de_alcance: "Fuera de alcance",
  limite_mensual: "Martina completó su cupo del mes",
};

/** Última derivación del lead; `pendiente` = nadie la tomó todavía. */
export interface DerivacionLead {
  vence_at?: string | null;
  motivo: MotivoDerivacion;
  pendiente: boolean;
  asignado_at: string;
}

export const CLASIFICACIONES: { value: ClasificacionLead; label: string }[] = [
  { value: "potencial", label: "Cliente potencial" },
  { value: "fantasma", label: "Fantasma (curioso)" },
];

export const CANALES: { value: CanalLead; label: string }[] = [
  { value: "web", label: "Web" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "messenger", label: "Messenger" },
  { value: "tiktok", label: "TikTok" },
  { value: "manual", label: "Carga manual" },
];

export const ROLES: { value: "admin" | "agente" | "community"; label: string }[] = [
  { value: "admin", label: "Administrador" },
  { value: "agente", label: "Vendedor" },
  { value: "community", label: "Community" },
];

// ── Sugerencias y reportes: canal de soporte con Koi ────────────────────────

export type FeedbackTipo = "error" | "problema" | "sugerencia";
export type FeedbackEstado = "nuevo" | "en_revision" | "planificada" | "resuelta" | "descartada";

export type FeedbackAutor = { id: string; nombre: string };

export type FeedbackItem = {
  id: string;
  tipo: FeedbackTipo;
  titulo: string;
  descripcion: string;
  estado: FeedbackEstado;
  url_contexto: string | null;
  autor: FeedbackAutor | null;
  adjuntos_count: number;
  comentarios_count: number;
  /** Cuándo llegó la última respuesta del hilo (null si no tiene). */
  ultima_respuesta_at: string | null;
  created_at: string;
  updated_at: string;
};

export const TIPOS_FEEDBACK: { value: FeedbackTipo; label: string; ayuda: string }[] = [
  { value: "error", label: "Error", ayuda: "Algo del sistema no funciona como debería." },
  { value: "problema", label: "Problema", ayuda: "Algo te traba o no sabés cómo hacerlo." },
  { value: "sugerencia", label: "Sugerencia", ayuda: "Una idea para mejorar el sistema." },
];

/** Los errores y problemas aceptan capturas; las sugerencias no. */
export const TIPOS_CON_ADJUNTOS: FeedbackTipo[] = ["error", "problema"];

export type FeedbackAdjunto = { id: string; url: string; orden: number };

export type FeedbackComentario = {
  id: string;
  cuerpo: string;
  /** "Soporte" (id "soporte") cuando responde Koi. */
  autor: FeedbackAutor;
  soporte: boolean;
  created_at: string;
};

export type FeedbackDetalle = FeedbackItem & {
  user_agent: string | null;
  adjuntos: FeedbackAdjunto[];
  comentarios: FeedbackComentario[];
};

export const ESTADOS_FEEDBACK: { value: FeedbackEstado; label: string }[] = [
  { value: "nuevo", label: "Nuevo" },
  { value: "en_revision", label: "En revisión" },
  { value: "planificada", label: "Planificada" },
  { value: "resuelta", label: "Resuelta" },
  { value: "descartada", label: "Descartada" },
];

/** Lo que cada inmobiliaria ajusta de Martina. Todo es opcional: la guía de atención es común. */
export type AgentConfig = Partial<Record<"nombre" | "presentacion" | "quien_atiende" | "ciudad" | "tono" |
  "faq" | "reglas_catalogo" | "instructions" | "model", string>>;

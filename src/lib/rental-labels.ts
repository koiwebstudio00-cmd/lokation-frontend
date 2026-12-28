import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";
export const periodo = (date: string) =>
  new Intl.DateTimeFormat("es-AR", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date.slice(0, 7) + "-01T12:00:00Z"));

/* ── Plan de Alquileres §3.3: un solo mapa de estado → variante de badge. ── */
export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

/**
 * Tonos de estado (plan 2 §2.1): verde cobrado o vigente, ámbar pendiente o
 * borrador, rojo vencido o rescindido, azul en curso o nueva y gris para lo
 * cerrado. `toneSolid` es el color pleno para íconos, barras y gráficos.
 */
export type Tone = "success" | "warning" | "danger" | "info" | "neutral";
export const toneSolid: Record<Tone, string> = {
  success: "var(--status-success-solid)",
  warning: "var(--status-warning-solid)",
  danger: "var(--status-danger-solid)",
  info: "var(--status-info-solid)",
  neutral: "var(--status-neutral-solid)",
};
export const toneSoft: Record<Tone, string> = {
  success: "bg-status-success-bg text-status-success-fg",
  warning: "bg-status-warning-bg text-status-warning-fg",
  danger: "bg-status-danger-bg text-status-danger-fg",
  info: "bg-status-info-bg text-status-info-fg",
  neutral: "bg-status-neutral-bg text-status-neutral-fg",
};

export const estadoContratoBadge: Record<string, [string, BadgeVariant]> = {
  vigente: ["Vigente", "success"],
  por_comenzar: ["Por comenzar", "info"],
  borrador: ["Borrador", "warning"],
  finalizado: ["Finalizado", "neutral"],
  rescindido: ["Rescindido", "destructive"],
  eliminado: ["Eliminado", "neutral"],
};

/** Pago del mes del contrato (cargos del período actual). */
export const pagoDelMesBadge: Record<string, [string, BadgeVariant]> = {
  pagado: ["Al día", "success"],
  pendiente: ["Pendiente", "warning"],
  parcial: ["Pendiente", "warning"],
  vencido: ["Vencido", "destructive"],
};

/** Saldo de un cargo. */
export const saldoBadge: Record<string, [string, BadgeVariant]> = {
  pendiente: ["Pendiente", "warning"],
  parcial: ["Parcial", "warning"],
  vencido: ["Vencido", "destructive"],
  pagado: ["Pagado", "success"],
};

export const tipoSolicitud: Record<string, string> = {
  consulta: "Consulta",
  reparacion: "Mantenimiento",
  reclamo: "Reclamo",
  otro: "Otro",
};
/** Color del tipo de solicitud (plan 2 §3.1 y §3.4). */
export const tipoSolicitudTone: Record<string, BadgeVariant> = {
  consulta: "info",
  reparacion: "warning",
  reclamo: "destructive",
  otro: "neutral",
};
export const prioridadSolicitud: Record<string, [string, BadgeVariant]> = {
  urgente: ["Urgente", "destructive"],
  alta: ["Alta", "warning"],
  normal: ["Media", "neutral"],
  baja: ["Baja", "outline"],
};
export const estadoSolicitudBadge: Record<string, [string, BadgeVariant]> = {
  nueva: ["Nueva", "info"],
  en_curso: ["En gestión", "info"],
  esperando_cliente: ["En espera", "warning"],
  resuelta: ["Resuelta", "success"],
  cancelada: ["Cancelada", "neutral"],
};
export const estadoSolicitud: Record<string, string> = {
  nueva: "Nueva",
  en_curso: "En gestión",
  esperando_cliente: "En espera",
  resuelta: "Resuelta",
  cancelada: "Cancelada",
};

/** «ARS 420.000,00» a partir del decimal que devuelve la API. */
export function formatMoney(currency: string, value: string | number) {
  const amount = typeof value === "number" ? value : Number(value);
  return `${currency} ${new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`;
}

/** dd/mm/aaaa de una fecha (date o timestamp). */
export function formatDay(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

/** dd/mm/aaaa hh:mm en hora de Argentina. */
export function formatDayTime(value: string) {
  const parts = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires", day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}/${get("month")}/${get("year")} ${get("hour")}:${get("minute")}`;
}

/** Fecha de hoy en Argentina (aaaa-mm-dd). */
export function todayAR() {
  return new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
}

/** Filtro por tipo del registro de actividad (plan §8.3). */
export const ACTIVITY_TYPES = [
  { value: "todos", label: "Todo" },
  { value: "contrato", label: "Contrato" },
  { value: "pagos", label: "Pagos" },
  { value: "personas", label: "Personas" },
  { value: "documentos", label: "Documentos" },
  { value: "solicitudes", label: "Solicitudes" },
];

/**
 * Importe escrito en formato argentino a decimal de la API.
 * «420.000,50», «385.000» y «420000.50» → «420000.50» / «385000» / «420000.50».
 * Devuelve "" si está vacío e "invalid" si no se entiende.
 */
export function parseAmount(value: string) {
  const clean = value.trim().replace(/\s/g, "");
  if (!clean) return "";
  const normalized = clean.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(clean)
    ? clean.replace(/\./g, "").replace(",", ".") : clean;
  return /^\d{1,12}(\.\d{1,2})?$/.test(normalized) ? normalized : "invalid";
}

/** Medios de pago (plan de Alquileres B-10). */
export const PAYMENT_METHODS = [
  ["transferencia", "Transferencia"], ["efectivo", "Efectivo"], ["deposito", "Depósito"],
  ["cheque", "Cheque"], ["mercado_pago", "Mercado Pago"], ["otro", "Otro"],
] as const;
export const methodLabel = (method: string) => PAYMENT_METHODS.find(([v]) => v === method)?.[1] ?? method;

/** Recibo en PDF de un cobro. */
export const receiptUrl = (batchId: string) => `/api/recibos/${batchId}`;

/** Sube un comprobante por el proxy del panel. Devuelve el mensaje de error, si hubo. */
export async function uploadReceipt(target: { batchId?: string; settlementId?: string; kind?: "comprobante" | "factura" }, file: File) {
  if (file.size > 10 * 1024 * 1024) return "El archivo supera los 10 MB.";
  const query = new URLSearchParams({ nombre: file.name,
    ...(target.batchId ? { lote: target.batchId } : { liquidacion: target.settlementId!, tipo: target.kind ?? "comprobante" }) });
  const response = await fetch(`/api/comprobantes?${query}`, { method: "POST", body: file, headers: { "Content-Type": "application/octet-stream" } });
  if (response.ok) return null;
  const body = await response.json().catch(() => null) as { error?: string | { message?: string } } | null;
  return typeof body?.error === "string" ? body.error : body?.error?.message ?? "No pudimos subir el comprobante.";
}

/** Estado del acceso al portal de una persona. */
export const PORTAL_STATE: Record<"activo" | "pendiente" | "desactivado" | "sin_invitar", [string, BadgeVariant]> = {
  activo: ["Activo", "success"],
  pendiente: ["Invitado", "warning"],
  desactivado: ["Desactivado", "neutral"],
  sin_invitar: ["Sin invitar", "outline"],
};

/** «DNI 30.123.456» o «CUIT 20-30123456-7» para mostrar debajo del nombre. */
export function personId(person: { dni?: string | null; cuit?: string | null }) {
  if (person.cuit && /^\d{11}$/.test(person.cuit)) return `CUIT ${person.cuit.slice(0, 2)}-${person.cuit.slice(2, 10)}-${person.cuit.slice(10)}`;
  if (person.dni) return `DNI ${/^\d+$/.test(person.dni) ? Number(person.dni).toLocaleString("es-AR") : person.dni}`;
  return null;
}

/** Tipos de propiedad que se pueden cargar desde un alquiler. */
export const PROPERTY_TYPES: [string, string][] = [
  ["departamento", "Departamento"], ["casa", "Casa"], ["duplex", "Dúplex"], ["quinta", "Quinta / Country"],
  ["local_comercial", "Local comercial"], ["oficina", "Oficina"], ["galpon", "Galpón"], ["estacionamiento", "Cochera"],
  ["terreno", "Terreno"], ["otro", "Otro"],
];
export const propertyType = (tipo: string) => PROPERTY_TYPES.find(([value]) => value === tipo)?.[1] ?? tipo;
/** Solo números y una coma decimal (hasta 2 decimales), para porcentajes. */
export function onlyPercent(value: string) {
  const [int = "", ...rest] = value.replace(/\./g, ",").replace(/[^\d,]/g, "").split(",");
  return rest.length ? `${int.slice(0, 3)},${rest.join("").slice(0, 2)}` : int.slice(0, 3);
}

/** Condiciones del contrato (actualización y base de la comisión). */
export const adjustmentLabels: Record<string, string> = { sin_actualizacion: "Sin actualización", manual: "Acuerdo manual", ICL: "ICL", IPC: "IPC", fijo: "Porcentaje fijo", otro: "Otro índice o acuerdo" };
export const commissionLabels: Record<string, string> = { alquiler_cobrado: "Alquiler cobrado", alquiler_periodo: "Alquiler del período" };

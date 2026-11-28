import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "@/components/ui/badge";
import type { StatusTone } from "@/components/ui/status-badge";
export const etiquetas: Record<string, [string, StatusTone]> = {
  sin_activar: ["Sin activar", "neutral"],
  borrador: ["Sin activar", "neutral"],
  por_comenzar: ["Por comenzar", "info"],
  vigente: ["Vigente", "success"],
  por_vencer: ["Por vencer", "warning"],
  finalizado: ["Finalizado", "neutral"],
  pagado: ["Pagado", "success"],
  pendiente: ["Pendiente", "neutral"],
  parcial: ["Parcial", "warning"],
  vencido: ["Vencido", "danger"],
  alquilada: ["Alquilada", "success"],
  libre: ["Libre", "neutral"],
  preparada: ["Por pagar", "warning"],
  pagada: ["Pagado", "success"],
};
export const periodo = (date: string) =>
  new Intl.DateTimeFormat("es-AR", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date.slice(0, 7) + "-01T12:00:00Z"));
export function estadoContrato(c: {
  status: string;
  startDate: string;
  endDate: string;
}) {
  if (c.status === "borrador") return "sin_activar";
  if (c.status !== "vigente") return c.status;
  const today = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10);
  return c.startDate.slice(0, 10) > today
    ? "por_comenzar"
    : (Date.parse(c.endDate) - Date.parse(today)) / 86400000 <= 60
      ? "por_vencer"
      : "vigente";
}

/* ── Plan de Alquileres §3.3: un solo mapa de estado → variante de badge. ── */
export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export const estadoContratoBadge: Record<string, [string, BadgeVariant]> = {
  vigente: ["Vigente", "success"],
  por_comenzar: ["Por comenzar", "info"],
  borrador: ["Borrador", "secondary"],
  finalizado: ["Finalizado", "secondary"],
  rescindido: ["Rescindido", "warning"],
  eliminado: ["Eliminado", "destructive"],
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
  pendiente: ["Pendiente", "secondary"],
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
export const prioridadSolicitud: Record<string, [string, BadgeVariant]> = {
  urgente: ["Urgente", "destructive"],
  alta: ["Alta", "warning"],
  normal: ["Normal", "secondary"],
  baja: ["Baja", "outline"],
};
export const estadoSolicitudBadge: Record<string, [string, BadgeVariant]> = {
  nueva: ["Nueva", "info"],
  en_curso: ["En curso", "warning"],
  esperando_cliente: ["Espera al cliente", "secondary"],
  resuelta: ["Resuelta", "success"],
  cancelada: ["Cancelada", "secondary"],
};
export const estadoSolicitud: Record<string, string> = {
  nueva: "Nueva",
  en_curso: "En curso",
  esperando_cliente: "Espera al cliente",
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
export const PORTAL_STATE: Record<"activo" | "pendiente" | "sin_invitar", [string, BadgeVariant]> = {
  activo: ["Activo", "success"],
  pendiente: ["Invitación pendiente", "warning"],
  sin_invitar: ["Sin invitar", "secondary"],
};

/** «DNI 30.123.456» o «CUIT 20-30123456-7» para mostrar debajo del nombre. */
export function personId(person: { dni?: string | null; cuit?: string | null }) {
  if (person.cuit && /^\d{11}$/.test(person.cuit)) return `CUIT ${person.cuit.slice(0, 2)}-${person.cuit.slice(2, 10)}-${person.cuit.slice(10)}`;
  if (person.dni) return `DNI ${/^\d+$/.test(person.dni) ? Number(person.dni).toLocaleString("es-AR") : person.dni}`;
  return null;
}

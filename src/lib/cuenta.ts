export type EstadoCuenta = "suspendida" | "prueba" | "al_dia" | "vencida" | "sin_vencimiento";
export const FUNCIONES = { martina: "Martina", alquileres: "Alquileres", web: "Página web", plantillas: "Plantillas de WhatsApp" } as const;
export type Funcion = keyof typeof FUNCIONES;
export type PlanOfrecido = { id: string; nombre: string; descripcion: string | null; moneda: string; precio_mensual: number | null; precio_anual: number | null;
  limites: Record<string, number | null>; funciones: Funcion[]; recomendado: boolean; actual: boolean };
export type Planes = { planes: PlanOfrecido[]; pedido: { planId: string; createdAt: string } | null };
export type Pago = { acuerdoId?: string | null; id: string; fecha: string; desde: string; hasta: string; moneda: string; importe: string; medio: string; /** Nombre del archivo. */ comprobante: string | null };
export type Transferencia = { alias?: string; titular?: string; indicaciones?: string };
/** De soporte de Cubiko. */
export type Contacto = { whatsapp?: string; correo?: string; horario?: string };
export type AccesoSoporte = { id: string; hasta: string; cortadoAt: string | null; createdAt: string; administrador: { nombre: string }; entradas: { id: string; operador: string; createdAt: string }[] };
export type Cuota = { numero: number; importe: string; saldo: string; vencimiento: string; hasta: string };
export type Acuerdo = { id: string; moneda: string; precio: string; saldo: string; desde: string; hasta: string;
  proximo: string | null; cubierto: string | null; cuotas: Cuota[] };
export type Cuenta = { acuerdo?: Acuerdo | null;
  estado: EstadoCuenta; desde: string; vence: string | null; ciclo: "mensual" | "anual";
  plan: string | null;
  /** Lo que paga por período. */
  precio: { moneda: string; importe: number } | null;
  transferencia: Transferencia | null;
  plan_siguiente: { nombre: string; desde: string } | null;
  /** Ausente o `null`: sin límite. */
  limites: Record<string, number | null>; uso: Record<string, number>;
  inmobiliaria: Partial<Record<"nombre" | "razon_social" | "cuit" | "telefono" | "email" | "direccion" | "ciudad" | "logo", string | null>>;
  pagos: Pago[];
  solicitud: { createdAt: string; enviadaAt: string | null; user: { nombre: string; email: string } } | null;
};

export const ESTADOS_CUENTA: Record<EstadoCuenta, string> = { prueba: "Prueba gratis", al_dia: "Al día", sin_vencimiento: "Activo", vencida: "Vencido", suspendida: "Suspendido" };
export const MEDIOS: Record<string, string> = { transferencia: "Transferencia", efectivo: "Efectivo", tarjeta: "Tarjeta", otro: "Otro medio" };

const DIA = 86_400_000;
const formato = (opciones: Intl.DateTimeFormatOptions) => (fecha: string) => new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...opciones }).format(new Date(fecha.slice(0, 10)));
/** "10 de febrero de 2027" */
export const fechaLarga = formato({ day: "numeric", month: "long", year: "numeric" });
/** "10 feb 2027" */
export const fechaCorta = (fecha: string) => formato({ day: "numeric", month: "short", year: "numeric" })(fecha).replace(/ de |-/g, " ").replace(".", "");

/** El día que era en Argentina en ese momento. */
export const diaDe = (momento: string) => new Date(momento).toLocaleDateString("en-CA", { timeZone: "America/Argentina/Tucuman" });

/** Nombre del mes de una fecha, o de los que siguen. */
export const mesDe = (fecha: string, despues = 0) => formato({ month: "long" })(new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1 + despues, 1)).toISOString());

/** Días que faltan y cuánto pasó del período, de 0 a 100. Sin vencimiento, `null`. */
export function periodoDe({ estado, desde, vence }: Pick<Cuenta, "estado" | "desde" | "vence">, hoy: string) {
  if (!vence) return null;
  const dias = Math.round((Date.parse(vence) - Date.parse(hoy)) / DIA), total = Math.max(1, Math.round((Date.parse(vence) - Date.parse(desde)) / DIA));
  const n = `${Math.abs(dias)} ${Math.abs(dias) === 1 ? "día" : "días"}`;
  const texto = dias < 0 ? `El plan venció hace ${n}` : estado === "prueba" ? (dias ? `Te ${dias === 1 ? "queda" : "quedan"} ${n} de prueba` : "La prueba termina hoy")
    : dias ? `${dias === 1 ? "Falta" : "Faltan"} ${n} para el próximo pago` : "El plan vence hoy";
  return { texto, avance: Math.min(100, Math.max(0, ((total - dias) / total) * 100)) };
}

export function usoDe(usado: number, limite: number | null | undefined) {
  if (limite == null) return { porcentaje: 0, resto: "Sin límite", completo: false };
  if (limite === 0) return { porcentaje: 0, resto: "No incluido", completo: false };
  const libres = limite - usado;
  return { porcentaje: Math.min(100, (usado / limite) * 100), resto: libres > 0 ? `${libres === 1 ? "Queda" : "Quedan"} ${libres.toLocaleString("es-AR")}` : "Completo", completo: libres <= 0 };
}

export const dineroCuenta = (importe: string | number, moneda: string) =>
  (moneda === "ARS" ? "$" : moneda) + " " + Number(importe).toLocaleString("es-AR", { maximumFractionDigits: 2 });

export function estadoCuota(q: Cuota, hoy: string) {
  if (Number(q.saldo) === 0) return "Pagada";
  if (q.vencimiento < hoy) return "Vencida";
  if (q.vencimiento === hoy) return "Vence hoy";
  return Number(q.saldo) < Number(q.importe) ? "Pago parcial" : "Pendiente";
}

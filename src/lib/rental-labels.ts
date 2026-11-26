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

import type { Portfolio } from "@/components/rentals/portfolio-chart";

/* Respuesta de `/v1/rental-summary`. El vendedor recibe solo lo de sus inmuebles. */
export type TodoKind = "cobro" | "ajuste" | "vencimiento" | "pago_propietario" | "solicitud";
export type Todo = { kind: TodoKind; id: string; contractId: string | null; title: string; subtitle: string | null;
  period: string | null; date: string; amount: string | null; currency: string | null };

export type RentalSummary = {
  date: string;
  empty: boolean;
  indicators: {
    contracts: { vigentes: number; porComenzar: number; borradores: number; managed: number; rented: number };
    collected: { currency: string; paid: string; expected: string }[];
    receivable: { currency: string; balance: string; overdue: number; dueSoon: number }[];
    requests: { open: number; urgent: number; awaiting: number };
  };
  requests: { id: string; number: number; type: string; title: string; property: string; priority: string; status: string;
    awaitingTeam: boolean; createdAt: string }[];
  series: { month: string; currency: string; expected: string; collected: string }[];
  portfolio: Portfolio;
  todo: { items: Todo[]; counts: Partial<Record<TodoKind, number>>; total: number };
};

const DAY = 86_400_000;
const days = (from: string, to: string) => Math.round((Date.parse(to.slice(0, 10)) - Date.parse(from.slice(0, 10))) / DAY);

/** «hoy», «hace 3 días». */
export function since(date: string, today: string) {
  const n = days(date, today);
  return n <= 0 ? "hoy" : n === 1 ? "hace 1 día" : `hace ${n} días`;
}
/** «hoy», «mañana», «en 3 días». */
export function until(date: string, today: string) {
  const n = days(today, date);
  return n <= 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`;
}

import { Download, Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { CollectDialog } from "@/components/rentals/collect-dialog";
import { DateRangeFilter } from "@/components/rentals/date-range-filter";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { ReceivedFeed, type ReceivedRow } from "@/components/rentals/payment-detail";
import { SettlementList, type Settlement } from "@/components/rentals/settlement-list";
import { StatusFilter } from "@/components/rentals/status-filter";
import { PAYMENT_METHODS, formatMoney } from "@/lib/rental-labels";

export const metadata = { title: "Pagos — Cubiko AI" };

type Totals = { currency: string; collected: string; pending: string; overdue: number }[];

const METHOD_OPTIONS = [{ value: "", label: "Medio: todos" }, ...PAYMENT_METHODS.map(([value, label]) => ({ value, label }))];

/**
 * Pagos (plan 2 §3.3): Recibidos (lo que entra a la inmobiliaria: cobros y
 * saldos por cobrar) y Realizados (pagos a propietarios). Búsqueda por
 * inquilino, propietario, propiedad o DNI; rango de fechas; medio y estado.
 */
export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  // Direcciones anteriores: «Por cobrar» es Recibidos con saldo; «A propietarios», Realizados.
  const vista = q.vista === "realizados" || q.vista === "propietarios" ? "realizados" : "recibidos";
  const estado = q.estado ?? (q.vista === "por-cobrar" ? "por_cobrar" : undefined);
  const common = { q: q.q, desde: q.desde, hasta: q.hasta, medio: q.medio };

  const received = vista === "recibidos"
    ? await apiFetch<{ data: ReceivedRow[]; totals: Totals; meta: { page: number; limit: number; total: number } }>(
        "/v1/rental-received", { query: { ...common, estado, page: q.page } })
    : null;
  const settlements = vista === "realizados"
    ? await apiFetch<{ data: Settlement[]; meta: { page: number; limit: number; total: number } }>(
        "/v1/rental-settlements", { query: { ...common, estado, page: q.page } })
    : null;

  const totals = received?.totals ?? [];
  const description = received
    ? totals.length
      ? totals.map((t) => `Cobrado ${formatMoney(t.currency, t.collected)} · por cobrar ${formatMoney(t.currency, t.pending)}`).join(" · ")
      : "Sin movimientos con estos filtros"
    : `${settlements!.meta.total} ${settlements!.meta.total === 1 ? "pago a propietario" : "pagos a propietarios"}`;
  const filterQuery = { vista: vista === "realizados" ? "realizados" : undefined, ...common, estado };
  const exportQuery = new URLSearchParams(Object.entries({ ...common, estado }).filter((e): e is [string, string] => Boolean(e[1])));
  const filtered = Boolean(q.q || q.desde || q.hasta || q.medio || estado);

  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader title="Pagos" description={description} primary={<CollectDialog />} />
      <div className="space-y-3">
        <div className="flex min-w-0 items-center gap-2">
          <StatusFilter className="min-w-0 flex-1" label="Vista" param="vista" value={vista} defaultValue="recibidos"
            options={[{ value: "recibidos", label: "Recibidos" }, { value: "realizados", label: "Realizados" }]} />
          {received && (
            <Button asChild variant="outline" size="icon" className="size-11 shrink-0 md:size-9">
              <a href={`/alquileres/pagos/exportar?${exportQuery}`} download aria-label="Exportar la lista en CSV" title="Exportar CSV">
                <Download />
              </a>
            </Button>
          )}
        </div>
        <ListFilters
          key={vista}
          search={{ placeholder: "Inquilino, propietario, propiedad o DNI", label: "Buscar pagos" }}
          extra={<DateRangeFilter label="Fecha" />}
          extraParams={["desde", "hasta"]}
          selects={[
            { name: "medio", label: "Medio de pago", options: METHOD_OPTIONS },
            received
              ? { name: "estado", label: "Estado", options: [
                  { value: "", label: "Estado: todos" },
                  { value: "por_cobrar", label: "Por cobrar (con saldo)" },
                  { value: "cobrado", label: "Cobrado" },
                  { value: "parcial", label: "Parcial" },
                  { value: "pendiente", label: "Pendiente" },
                  { value: "vencido", label: "Vencido" },
                  { value: "revertido", label: "Revertido" },
                ] }
              : { name: "estado", label: "Estado", options: [
                  { value: "", label: "Estado: todos" },
                  { value: "preparada", label: "Por pagar" },
                  { value: "pagada", label: "Pagado" },
                  { value: "cancelada", label: "Cancelado" },
                ] },
          ]}
        />
      </div>

      {received && (received.data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
            <EmptyTitle>{filtered ? "No hay pagos con estos filtros" : "Todavía no hay cobros"}</EmptyTitle>
            <EmptyDescription>{filtered ? "Probá con otras fechas o quitá algún filtro." : "Registrá el primer cobro de un alquiler vigente."}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <ReceivedFeed key={q.cobro ?? "lista"} rows={received.data} initialOpen={q.cobro} />
          <Pager meta={received.meta} query={filterQuery} path="/alquileres/pagos" />
        </>
      ))}

      {settlements && (settlements.data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
            <EmptyTitle>{filtered ? "No hay pagos a propietarios con estos filtros" : "No hay pagos a propietarios"}</EmptyTitle>
            <EmptyDescription>Se preparan desde la pestaña Pagos de cada contrato, con el período ya cobrado.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <SettlementList rows={settlements.data} />
          <Pager meta={settlements.meta} query={filterQuery} path="/alquileres/pagos" />
        </>
      ))}
    </section>
  );
}

import Link from "next/link";
import { Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CollectDialog } from "@/components/rentals/collect-dialog";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { ReceivedList, ReceiptUpload, SettlementPay, type Received } from "@/components/rentals/payment-detail";
import { StatusFilter } from "@/components/rentals/status-filter";
import type { PeriodoCartera, Resultado } from "@/lib/cartera";
import { PAYMENT_METHODS, formatDay, formatMoney, periodo, saldoBadge, todayAR, type BadgeVariant } from "@/lib/rental-labels";

export const metadata = { title: "Pagos — Cubiko AI" };

type Settlement = {
  id: string; contract_id: string; period: string; property: string; owner: string | null; gross: string; commission: string;
  expenses: string; net: string; currency: string; status: string; paid_at: string | null;
  attachments: { id: string; name: string; mime: string; kind: string }[];
};
const SETTLEMENT_STATE: Record<string, [string, BadgeVariant]> = {
  preparada: ["Por pagar", "warning"], pagada: ["Pagado", "success"], cancelada: ["Cancelado", "secondary"],
};

/** Últimos 12 meses (valor aaaa-mm). */
function lastMonths() {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(`${todayAR().slice(0, 7)}-01T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - i);
    return { value: d.toISOString().slice(0, 7), label: new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(d) };
  });
}

/** Pagos (plan §6.6): Recibidos, Por cobrar y A propietarios. */
export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const vista = q.vista === "por-cobrar" || q.vista === "propietarios" ? q.vista : "recibidos";
  const mes = q.mes ?? todayAR().slice(0, 7);
  const months = lastMonths();

  const received = vista === "recibidos"
    ? await apiFetch<{ data: Received[]; totals: { currency: string; amount: string }[]; meta: { page: number; limit: number; total: number } }>(
        "/v1/rental-payments", { query: { mes, medio: q.medio, comprobante: q.comprobante, q: q.q, revertidos: q.revertidos, page: q.page } })
    : null;
  const pending = vista === "por-cobrar"
    ? await apiFetch<Resultado<PeriodoCartera>>("/v1/rental-charges", { query: { estado: "adeudado", page: q.page } })
    : null;
  const settlements = vista === "propietarios"
    ? await apiFetch<{ data: Settlement[]; meta: { page: number; limit: number; total: number } }>("/v1/rental-settlements",
        { query: { mes: q.mes, estado: q.estado, page: q.page } })
    : null;

  const description = received
    ? received.totals.length ? `Cobrado: ${received.totals.map((t) => formatMoney(t.currency, t.amount)).join(" · ")}` : "Sin cobros en el período"
    : pending ? `${pending.meta.total} ${pending.meta.total === 1 ? "período con saldo" : "períodos con saldo"}`
    : `${settlements!.meta.total} ${settlements!.meta.total === 1 ? "pago a propietario" : "pagos a propietarios"}`;
  const exportQuery = new URLSearchParams(Object.entries({ mes: q.mes, medio: q.medio, comprobante: q.comprobante, q: q.q, revertidos: q.revertidos })
    .filter((e): e is [string, string] => Boolean(e[1])));

  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title="Pagos"
        description={description}
        primary={<CollectDialog />}
        actions={vista === "recibidos" ? [{ label: "Exportar CSV", href: `/alquileres/pagos/exportar?${exportQuery}`, download: true }] : []}
      />
      <div className="space-y-3">
        <StatusFilter label="Vista" param="vista" value={vista} defaultValue="recibidos"
          options={[{ value: "recibidos", label: "Recibidos" }, { value: "por-cobrar", label: "Por cobrar" }, { value: "propietarios", label: "A propietarios" }]} />
        {received && (
          <ListFilters
            search={{ placeholder: "Inquilino, pagador o propiedad", label: "Buscar cobros" }}
            selects={[
              { name: "mes", label: "Mes", options: months.map((m, i) => ({ value: i === 0 ? "" : m.value, label: m.label })) },
              { name: "medio", label: "Medio", options: [{ value: "", label: "Medio: todos" }, ...PAYMENT_METHODS.map(([value, label]) => ({ value, label }))] },
              { name: "comprobante", label: "Comprobante", options: [{ value: "", label: "Comprobante: todos" }, { value: "con", label: "Con comprobante" }, { value: "sin", label: "Sin comprobante" }] },
              { name: "revertidos", label: "Revertidos", options: [{ value: "", label: "Sin revertidos" }, { value: "true", label: "Mostrar revertidos" }] },
            ]}
          />
        )}
        {settlements && (
          <ListFilters selects={[
            { name: "mes", label: "Período", options: [{ value: "", label: "Período: todos" }, ...months] },
            { name: "estado", label: "Estado", options: [{ value: "", label: "Estado: todos" }, { value: "preparada", label: "Por pagar" }, { value: "pagada", label: "Pagado" }, { value: "cancelada", label: "Cancelado" }] },
          ]} />
        )}
      </div>

      {received && (received.data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
            <EmptyTitle>No hay cobros con estos filtros</EmptyTitle>
            <EmptyDescription>Elegí otro mes o registrá un cobro.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <ReceivedList key={q.cobro ?? "lista"} rows={received.data} initialOpen={q.cobro} />
          <Pager meta={received.meta} query={{ mes: q.mes, medio: q.medio, comprobante: q.comprobante, q: q.q, revertidos: q.revertidos }} path="/alquileres/pagos" />
        </>
      ))}

      {pending && (pending.data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
            <EmptyTitle>No hay saldos por cobrar</EmptyTitle>
            <EmptyDescription>Todos los períodos están pagos.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <ItemGroup className="rounded-lg border bg-card lg:hidden">
            {pending.data.map((b, i) => {
              const [label, variant] = saldoBadge[b.status] ?? [b.status, "secondary" as const];
              return (
                <div key={b.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full truncate">
                        <Link href={`/alquileres/contratos/${b.contract_id}?tab=pagos`} className="truncate hover:underline">{b.titulo}</Link>
                      </ItemTitle>
                      <ItemDescription className="truncate tabular-nums">{periodo(b.period)} · vence {formatDay(b.due_date)}</ItemDescription>
                    </ItemContent>
                    <ItemActions className="flex-col items-end gap-1">
                      <span className="text-sm font-medium tabular-nums">{formatMoney(b.currency, b.balance)}</span>
                      <Badge variant={variant}>{label}</Badge>
                    </ItemActions>
                    <div className="basis-full"><CollectDialog contractId={b.contract_id} chargeId={b.id} label="Cobrar" variant="outline" className="h-11 w-full" /></div>
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
          <Card className="hidden py-0 lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Propiedad</TableHead>
                  <TableHead>Período</TableHead>
                  <TableHead className="hidden xl:table-cell">Concepto</TableHead>
                  <TableHead>Vence</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead><span className="sr-only">Cobrar</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pending.data.map((b) => {
                  const [label, variant] = saldoBadge[b.status] ?? [b.status, "secondary" as const];
                  return (
                    <TableRow key={b.id}>
                      <TableCell className="max-w-36 truncate xl:max-w-64">
                        <Link href={`/alquileres/contratos/${b.contract_id}?tab=pagos`} className="font-medium hover:underline">{b.titulo}</Link>
                      </TableCell>
                      <TableCell>{periodo(b.period)}</TableCell>
                      <TableCell className="hidden xl:table-cell">{b.concept === "alquiler" ? "Alquiler" : b.concept}</TableCell>
                      <TableCell className="tabular-nums">{formatDay(b.due_date)}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoney(b.currency, b.balance)}</TableCell>
                      <TableCell><Badge variant={variant}>{label}</Badge></TableCell>
                      <TableCell className="text-right"><CollectDialog contractId={b.contract_id} chargeId={b.id} label="Cobrar" variant="outline" size="sm" /></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
          <Pager meta={pending.meta} query={{ vista: "por-cobrar" }} path="/alquileres/pagos" />
        </>
      ))}

      {settlements && (settlements.data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
            <EmptyTitle>No hay pagos a propietarios</EmptyTitle>
            <EmptyDescription>Se preparan desde la pestaña Pagos de cada contrato, con el período ya cobrado.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <ItemGroup className="rounded-lg border bg-card">
            {settlements.data.map((s, i) => {
              const [label, variant] = SETTLEMENT_STATE[s.status] ?? [s.status, "secondary" as const];
              const invoice = s.attachments.find((a) => a.kind === "factura");
              const receipt = s.attachments.find((a) => a.kind === "comprobante");
              return (
                <div key={s.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full truncate">{s.owner ?? "Propietario"} · {periodo(s.period)}</ItemTitle>
                      <ItemDescription className="truncate">
                        <Link href={`/alquileres/contratos/${s.contract_id}?tab=pagos`} className="hover:underline">{s.property}</Link>
                      </ItemDescription>
                      <ItemDescription className="tabular-nums">
                        Cobrado {formatMoney(s.currency, s.gross)} · comisión {formatMoney(s.currency, s.commission)} · gastos {formatMoney(s.currency, s.expenses)}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions className="flex-col items-end gap-1">
                      <span className="text-sm font-medium tabular-nums">Neto {formatMoney(s.currency, s.net)}</span>
                      <Badge variant={variant}>{label}{s.paid_at ? ` ${formatDay(s.paid_at)}` : ""}</Badge>
                    </ItemActions>
                    <div className="flex basis-full flex-wrap gap-2">
                      {s.status === "preparada" && (
                        <SettlementPay contractId={s.contract_id} id={s.id} label={`${s.owner ?? "Propietario"} · ${periodo(s.period)} · neto ${formatMoney(s.currency, s.net)}`} />
                      )}
                      {s.status !== "cancelada" && (
                        <>
                          <ReceiptUpload settlementId={s.id} kind="comprobante" label={receipt ? "Reemplazar comprobante" : "Adjuntar comprobante"} />
                          <ReceiptUpload settlementId={s.id} kind="factura" label={invoice ? "Reemplazar factura" : "Adjuntar factura"} />
                        </>
                      )}
                      {[receipt, invoice].filter((a): a is NonNullable<typeof a> => Boolean(a)).map((a) => (
                        <a key={a.id} href={`/api/comprobantes/${a.id}?preview=1`} target="_blank" rel="noopener noreferrer"
                          className="inline-flex h-11 items-center text-sm underline-offset-4 hover:underline md:h-9">
                          {a.kind === "factura" ? "Ver factura" : "Ver comprobante"}
                        </a>
                      ))}
                    </div>
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
          <Pager meta={settlements.meta} query={{ vista: "propietarios", mes: q.mes, estado: q.estado }} path="/alquileres/pagos" />
        </>
      ))}
    </section>
  );
}

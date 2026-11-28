import Link from "next/link";
import { ChevronRight, Wallet } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Cobrar } from "@/components/rentals/cobrar";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { StatusFilter } from "@/components/rentals/status-filter";
import type { PeriodoCartera, Resultado } from "@/lib/cartera";
import { formatDay, formatMoney, periodo, saldoBadge, todayAR } from "@/lib/rental-labels";

export const metadata = { title: "Pagos — Cubiko AI" };

type Received = {
  id: string; paidAt: string; amount: string; currency: string; method: string; reference: string | null;
  voidedAt: string | null; contractId: string; property: string; tenant: string | null; payer: string | null;
  period: string; concept: string; createdBy: string | null;
};

/**
 * Pagos (plan §6.6), primera versión: Recibidos y Por cobrar. La vista
 * «A propietarios», los comprobantes y el cobro en varios períodos llegan en
 * la Etapa 3.
 */
export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const vista = q.vista === "por-cobrar" ? "por-cobrar" : "recibidos";
  const mes = q.mes ?? todayAR().slice(0, 7);
  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(`${todayAR().slice(0, 7)}-01T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - i);
    const value = d.toISOString().slice(0, 7);
    return { value: i === 0 ? "" : value, label: new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(d) };
  });

  const received = vista === "recibidos"
    ? await apiFetch<{ data: Received[]; totals: { currency: string; amount: string }[]; meta: { page: number; limit: number; total: number } }>(
        "/v1/rental-payments", { query: { mes, page: q.page, revertidos: q.revertidos } })
    : null;
  const pending = vista === "por-cobrar"
    ? await apiFetch<Resultado<PeriodoCartera>>("/v1/rental-charges", { query: { estado: "adeudado", page: q.page } })
    : null;

  const description = received
    ? received.totals.length
      ? `Cobrado en el mes: ${received.totals.map((t) => formatMoney(t.currency, t.amount)).join(" · ")}`
      : "Sin cobros en el mes"
    : `${pending!.meta.total} ${pending!.meta.total === 1 ? "período con saldo" : "períodos con saldo"}`;

  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader title="Pagos" description={description} primary={<Cobrar />} />
      <div className="space-y-3">
        <StatusFilter
          label="Vista"
          param="vista"
          value={vista}
          defaultValue="recibidos"
          options={[
            { value: "recibidos", label: "Recibidos" },
            { value: "por-cobrar", label: "Por cobrar" },
          ]}
        />
        {received && (
          <ListFilters
            selects={[
              { name: "mes", label: "Mes", options: months },
              { name: "revertidos", label: "Revertidos", options: [
                { value: "", label: "Sin revertidos" },
                { value: "true", label: "Mostrar revertidos" },
              ] },
            ]}
          />
        )}
      </div>

      {received &&
        (received.data.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon"><Wallet /></EmptyMedia>
              <EmptyTitle>No hay cobros en este mes</EmptyTitle>
              <EmptyDescription>Elegí otro mes o registrá un cobro.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <ItemGroup className="rounded-lg border bg-card lg:hidden">
              {received.data.map((p, i) => (
                <div key={p.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item asChild size="sm">
                    <Link href={`/alquileres/contratos/${p.contractId}?tab=cuenta`} className="min-h-11">
                      <ItemContent className="min-w-0">
                        <ItemTitle className="w-full truncate tabular-nums">{formatDay(p.paidAt)} · {p.tenant ?? "Sin inquilino"}</ItemTitle>
                        <ItemDescription className="truncate">{p.property} · {periodo(p.period)}</ItemDescription>
                      </ItemContent>
                      <ItemActions className="flex-col items-end gap-1">
                        <span className="text-sm font-medium tabular-nums">{formatMoney(p.currency, p.amount)}</span>
                        {p.voidedAt && <Badge variant="destructive">Revertido</Badge>}
                      </ItemActions>
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </Link>
                  </Item>
                </div>
              ))}
            </ItemGroup>
            <Card className="hidden py-0 lg:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Inquilino</TableHead>
                    <TableHead>Propiedad</TableHead>
                    <TableHead className="hidden xl:table-cell">Período</TableHead>
                    <TableHead className="hidden xl:table-cell">Medio</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {received.data.map((p) => (
                    <TableRow key={p.id} className="relative">
                      <TableCell className="tabular-nums">{formatDay(p.paidAt)}</TableCell>
                      <TableCell className="max-w-48">
                        <Link href={`/alquileres/contratos/${p.contractId}?tab=cuenta`} className="block truncate font-medium after:absolute after:inset-0 hover:underline">
                          {p.tenant ?? "Sin inquilino"}
                        </Link>
                        {p.payer && <span className="block truncate text-xs text-muted-foreground">Pagó: {p.payer}</span>}
                      </TableCell>
                      <TableCell className="max-w-56 truncate">{p.property}</TableCell>
                      <TableCell className="hidden xl:table-cell">{periodo(p.period)}{p.concept !== "alquiler" ? ` · ${p.concept}` : ""}</TableCell>
                      <TableCell className="hidden capitalize xl:table-cell">{p.method.toLowerCase()}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoney(p.currency, p.amount)}</TableCell>
                      <TableCell>{p.voidedAt ? <Badge variant="destructive">Revertido</Badge> : <Badge variant="success">Registrado</Badge>}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
            <Pager meta={received.meta} query={{ vista: undefined, mes: q.mes, revertidos: q.revertidos }} path="/alquileres/pagos" />
          </>
        ))}

      {pending &&
        (pending.data.length === 0 ? (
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
                          <Link href={`/alquileres/contratos/${b.contract_id}?tab=cuenta`} className="truncate hover:underline">{b.titulo}</Link>
                        </ItemTitle>
                        <ItemDescription className="truncate tabular-nums">{periodo(b.period)} · vence {formatDay(b.due_date)}</ItemDescription>
                      </ItemContent>
                      <ItemActions className="flex-col items-end gap-1">
                        <span className="text-sm font-medium tabular-nums">{formatMoney(b.currency, b.balance)}</span>
                        <Badge variant={variant}>{label}</Badge>
                      </ItemActions>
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
                          <Link href={`/alquileres/contratos/${b.contract_id}?tab=cuenta`} className="font-medium hover:underline">{b.titulo}</Link>
                        </TableCell>
                        <TableCell>{periodo(b.period)}</TableCell>
                        <TableCell className="hidden xl:table-cell">{b.concept === "alquiler" ? "Alquiler" : b.concept}</TableCell>
                        <TableCell className="tabular-nums">{formatDay(b.due_date)}</TableCell>
                        <TableCell className="text-right tabular-nums">{formatMoney(b.currency, b.balance)}</TableCell>
                        <TableCell><Badge variant={variant}>{label}</Badge></TableCell>
                        <TableCell className="text-right"><Cobrar initial={b.contract_id} cargo={b.id} /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </Card>
            <Pager meta={pending.meta} query={{ vista: "por-cobrar" }} path="/alquileres/pagos" />
          </>
        ))}
    </section>
  );
}

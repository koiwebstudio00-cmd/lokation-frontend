import Link from "next/link";
import { ChevronRight, Home, Plus } from "lucide-react";
import { apiFetch, getCurrentUser } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Progress } from "@/components/ui/progress";
import { CollectDialog } from "@/components/rentals/collect-dialog";
import { CollectionsChart } from "@/components/rentals/collections-chart";
import { RentalPageHeader } from "@/components/rentals/page-header";
import {
  estadoSolicitud,
  formatDay,
  formatMoney,
  periodo,
  prioridadSolicitud,
  saldoBadge,
  tipoSolicitud,
} from "@/lib/rental-labels";

export const metadata = { title: "Resumen de alquileres — Cubiko AI" };

type Summary = {
  date: string;
  empty: boolean;
  indicators: {
    contracts: { vigentes: number; porComenzar: number; borradores: number; managed: number; rented: number };
    collected: { currency: string; paid: string; expected: string }[];
    receivable: { currency: string; balance: string; overdue: number; dueSoon: number }[];
    requests: { open: number; urgent: number; awaiting: number };
  };
  charges: { id: string; contractId: string; tenant: string | null; property: string; period: string; dueDate: string;
    balance: string; currency: string; concept: string; status: string }[];
  requests: { id: string; number: number; type: string; title: string; property: string; priority: string; status: string;
    awaitingTeam: boolean; createdAt: string }[];
  series: { month: string; currency: string; expected: string; collected: string }[];
  methods: { method: string; currency: string; amount: string; count: number }[];
  upcoming: { ending: number; adjustments: number; renewals: number;
    endingContracts: { id: string; property: string; tenant: string | null; endDate: string }[] };
};

function age(date: string, today: string) {
  const days = Math.max(0, Math.round((Date.parse(today) - Date.parse(date.slice(0, 10))) / 86_400_000));
  return days === 0 ? "hoy" : days === 1 ? "hace 1 día" : `hace ${days} días`;
}

function Indicator({ href, title, value, children }: { href: string; title: string; value: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Link href={href} className="group rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
      <Card className="h-full gap-2 py-4 transition-colors group-hover:bg-accent/40">
        <CardHeader className="px-4">
          <CardDescription>{title}</CardDescription>
          <CardTitle className="text-xl tabular-nums md:text-2xl">{value}</CardTitle>
        </CardHeader>
        {children && <CardContent className="space-y-1 px-4 text-xs text-muted-foreground">{children}</CardContent>}
      </Card>
    </Link>
  );
}

function BlockHeader({ title, description, href, label }: { title: string; description?: string; href?: string; label?: string }) {
  return (
    <CardHeader className="flex flex-row items-start justify-between gap-2">
      <div className="min-w-0 space-y-1.5">
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </div>
      {href && (
        <Button asChild variant="ghost" size="sm" className="-my-1 shrink-0">
          <Link href={href}>
            {label}
            <ChevronRight />
          </Link>
        </Button>
      )}
    </CardHeader>
  );
}

export default async function SummaryPage() {
  const [summary, me] = await Promise.all([apiFetch<Summary>("/v1/rental-summary"), getCurrentUser()]);
  const admin = me?.rol === "admin";
  const { indicators: ind } = summary;
  const newRental = (
    <Button asChild variant="outline">
      <Link href="/alquileres/contratos/nuevo">
        <Plus />
        Nuevo alquiler
      </Link>
    </Button>
  );
  const actions = [
    { label: "Nuevo alquiler", href: "/alquileres/contratos/nuevo" },
    ...(admin ? [{ label: "Actividad", href: "/alquileres/actividad" }] : []),
  ];

  if (summary.empty) {
    return (
      <section className="min-w-0 space-y-6">
        <RentalPageHeader title="Resumen de alquileres" description={`Estado al ${formatDay(summary.date)}`} actions={admin ? actions.slice(1) : []} />
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Home />
            </EmptyMedia>
            <EmptyTitle>Todavía no cargaste alquileres</EmptyTitle>
            <EmptyDescription>Cargá el primero para ver acá la cartera, los cobros y los vencimientos.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild>
              <Link href="/alquileres/contratos/nuevo">Nuevo alquiler</Link>
            </Button>
          </EmptyContent>
        </Empty>
      </section>
    );
  }

  const occupancy = ind.contracts.managed ? Math.round((ind.contracts.rented / ind.contracts.managed) * 100) : 0;
  const currencies = [...new Set(summary.series.map((s) => s.currency))];
  const overdue = ind.receivable.reduce((n, r) => n + r.overdue, 0);
  const dueSoon = ind.receivable.reduce((n, r) => n + r.dueSoon, 0);

  const chargesBlock = (
    <Card className="min-w-0">
      <BlockHeader title="Cobros por realizar" description="Vencidos primero" href="/alquileres/pagos?vista=por-cobrar" label="Ver todos" />
      <CardContent>
        {summary.charges.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay cobros pendientes.</p>
        ) : (
          <ItemGroup>
            {summary.charges.map((c, i) => {
              const [label, variant] = saldoBadge[c.status] ?? [c.status, "secondary" as const];
              return (
                <div key={c.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm" className="px-0 md:px-0">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full truncate">
                        <Link href={`/alquileres/contratos/${c.contractId}`} className="truncate hover:underline">
                          {c.tenant ?? "Sin inquilino"} · {c.property}
                        </Link>
                      </ItemTitle>
                      <ItemDescription className="tabular-nums">
                        {c.concept === "alquiler" ? "Alquiler" : c.concept} {periodo(c.period)} · vence {formatDay(c.dueDate)}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions className="flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-sm font-medium tabular-nums">{formatMoney(c.currency, c.balance)}</span>
                        <Badge variant={variant}>{label}</Badge>
                      </div>
                      <span className="hidden sm:block">
                        <CollectDialog contractId={c.contractId} chargeId={c.id} label="Cobrar" variant="outline" size="sm" />
                      </span>
                    </ItemActions>
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
        )}
      </CardContent>
    </Card>
  );

  const requestsBlock = (
    <Card className="min-w-0">
      <BlockHeader title="Solicitudes activas" href="/alquileres/solicitudes" label="Ver todas" />
      <CardContent>
        {summary.requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay solicitudes abiertas.</p>
        ) : (
          <ItemGroup>
            {summary.requests.map((r, i) => {
              const [priority, variant] = prioridadSolicitud[r.priority] ?? [r.priority, "secondary" as const];
              return (
                <div key={r.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item asChild size="sm" className="px-0 md:px-0">
                    <Link href={`/alquileres/solicitudes/${r.id}`} className="min-h-11">
                      <ItemContent className="min-w-0">
                        <ItemTitle className="w-full truncate">{r.title}</ItemTitle>
                        <ItemDescription className="truncate">
                          {tipoSolicitud[r.type] ?? r.type} · {r.property} · {age(r.createdAt, summary.date)}
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions className="flex-col items-end gap-1">
                        <Badge variant={variant}>{priority}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {r.awaitingTeam ? "Espera respuesta" : (estadoSolicitud[r.status] ?? r.status)}
                        </span>
                      </ItemActions>
                    </Link>
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
        )}
      </CardContent>
    </Card>
  );

  const upcomingBlock = (
    <Card className="min-w-0">
      <BlockHeader title="Próximos 30 días" />
      <CardContent>
        <ItemGroup>
          <Item asChild size="sm" className="px-0 md:px-0">
            <Link href="/alquileres/contratos?vence=30" className="min-h-11">
              <ItemContent>
                <ItemTitle>Contratos que terminan</ItemTitle>
                {summary.upcoming.endingContracts.length > 0 && (
                  <ItemDescription className="line-clamp-2">
                    {summary.upcoming.endingContracts.map((c) => `${c.property} (${formatDay(c.endDate)})`).join(" · ")}
                  </ItemDescription>
                )}
              </ItemContent>
              <ItemActions className="tabular-nums">{summary.upcoming.ending}</ItemActions>
            </Link>
          </Item>
          <ItemSeparator />
          <Item asChild size="sm" className="px-0 md:px-0">
            <Link href="/alquileres/contratos?status=vigente" className="min-h-11">
              <ItemContent>
                <ItemTitle>Ajustes a aplicar</ItemTitle>
              </ItemContent>
              <ItemActions className="tabular-nums">{summary.upcoming.adjustments}</ItemActions>
            </Link>
          </Item>
          <ItemSeparator />
          <Item asChild size="sm" className="px-0 md:px-0">
            <Link href="/alquileres/contratos?vence=90" className="min-h-11">
              <ItemContent>
                <ItemTitle>Renovaciones a 90 días</ItemTitle>
              </ItemContent>
              <ItemActions className="tabular-nums">{summary.upcoming.renewals}</ItemActions>
            </Link>
          </Item>
        </ItemGroup>
      </CardContent>
    </Card>
  );

  const monthMethods = summary.methods;
  const chartBlock = (
    <Card className="min-w-0">
      <BlockHeader title="Cobros de los últimos 6 meses" description="Esperado y cobrado" />
      <CardContent className="space-y-4">
        {currencies.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay cargos.</p>
        ) : (
          currencies.map((currency) => (
            <div key={currency} className="space-y-1">
              {currencies.length > 1 && <p className="text-sm font-medium">{currency}</p>}
              <CollectionsChart currency={currency} points={summary.series.filter((s) => s.currency === currency)} />
            </div>
          ))
        )}
        <div>
          <p className="mb-2 text-sm font-medium">Cobrado este mes por medio</p>
          {monthMethods.length === 0 ? (
            <p className="text-sm text-muted-foreground">Sin cobros este mes.</p>
          ) : (
            <ItemGroup>
              {monthMethods.map((m) => (
                <Item key={`${m.method}-${m.currency}`} size="sm" className="px-0 py-1 md:px-0">
                  <ItemContent>
                    <ItemDescription className="capitalize text-foreground">{m.method.toLowerCase()}</ItemDescription>
                  </ItemContent>
                  <ItemActions className="text-sm tabular-nums">{formatMoney(m.currency, m.amount)}</ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title="Resumen de alquileres"
        description={`Estado al ${formatDay(summary.date)}`}
        primary={
          <>
            <span className="hidden md:contents">{newRental}</span>
            <CollectDialog />
          </>
        }
        actions={actions}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicator href="/alquileres/contratos?status=vigente" title="Alquileres vigentes" value={ind.contracts.vigentes}>
          <p>
            de {ind.contracts.managed} {ind.contracts.managed === 1 ? "propiedad" : "propiedades"} · {occupancy} % ocupado
          </p>
        </Indicator>
        <Indicator
          href="/alquileres/pagos?vista=recibidos"
          title="Cobrado en el mes"
          value={ind.collected.length ? formatMoney(ind.collected[0]!.currency, ind.collected[0]!.paid) : formatMoney("ARS", 0)}
        >
          {ind.collected.map((c) => (
            <div key={c.currency} className="space-y-1">
              <Progress value={Number(c.expected) ? Math.min(100, (Number(c.paid) / Number(c.expected)) * 100) : 0} aria-label={`Cobrado en ${c.currency}`} />
              <p className="tabular-nums">
                {ind.collected.length > 1 && `${formatMoney(c.currency, c.paid)} `}de {formatMoney(c.currency, c.expected)}
              </p>
            </div>
          ))}
        </Indicator>
        <Indicator
          href="/alquileres/pagos?vista=por-cobrar"
          title="Por cobrar"
          value={ind.receivable.length ? formatMoney(ind.receivable[0]!.currency, ind.receivable[0]!.balance) : formatMoney("ARS", 0)}
        >
          {ind.receivable.slice(1).map((r) => (
            <p key={r.currency} className="tabular-nums">{formatMoney(r.currency, r.balance)}</p>
          ))}
          <p>
            {overdue} {overdue === 1 ? "vencido" : "vencidos"} · {dueSoon} {dueSoon === 1 ? "vence" : "vencen"} en 7 días
          </p>
        </Indicator>
        <Indicator href="/alquileres/solicitudes" title="Solicitudes activas" value={ind.requests.open}>
          <p>
            {ind.requests.urgent} {ind.requests.urgent === 1 ? "urgente" : "urgentes"} · {ind.requests.awaiting}{" "}
            {ind.requests.awaiting === 1 ? "espera" : "esperan"} respuesta
          </p>
        </Indicator>
      </div>

      {/* Celular: Cobros, Solicitudes, Próximos 30 días y el gráfico al final. Escritorio: 2fr / 1fr. */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
          {chargesBlock}
          {requestsBlock}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <div className="order-2 lg:order-1">{chartBlock}</div>
          <div className="order-1 lg:order-2">{upcomingBlock}</div>
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileSignature,
  HandCoins,
  History,
  Home,
  MessageCircle,
  MessagesSquare,
  Plus,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { apiFetch, getCurrentUser } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CollectDialog } from "@/components/rentals/collect-dialog";
import { CollectionsChart } from "@/components/rentals/collections-chart";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { PortfolioChart, type Portfolio } from "@/components/rentals/portfolio-chart";
import { StatCard } from "@/components/rentals/stat-card";
import { cn } from "@/lib/utils";
import {
  adjustmentLabels,
  estadoSolicitudBadge,
  formatDay,
  formatMoney,
  periodo,
  tipoSolicitud,
  tipoSolicitudTone,
  toneSoft,
  type Tone,
} from "@/lib/rental-labels";

export const metadata = { title: "Resumen de alquileres — Cubiko AI" };

type TodoKind = "cobro" | "ajuste" | "vencimiento" | "pago_propietario" | "solicitud";
type Todo = { kind: TodoKind; id: string; contractId: string | null; title: string; subtitle: string | null;
  period: string | null; date: string; amount: string | null; currency: string | null };

type Summary = {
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

function since(date: string, today: string) {
  const n = days(date, today);
  return n <= 0 ? "hoy" : n === 1 ? "hace 1 día" : `hace ${n} días`;
}
function until(date: string, today: string) {
  const n = days(today, date);
  return n <= 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`;
}

const TODO_META: Record<TodoKind, { icon: LucideIcon; tone: Tone; label: string }> = {
  cobro: { icon: Wallet, tone: "danger", label: "Cobros vencidos" },
  ajuste: { icon: TrendingUp, tone: "info", label: "Ajustes" },
  vencimiento: { icon: CalendarClock, tone: "warning", label: "Vencimientos" },
  pago_propietario: { icon: HandCoins, tone: "success", label: "Pagos a propietarios" },
  solicitud: { icon: MessageCircle, tone: "warning", label: "Seguimiento pendiente" },
};

function TodoAction({ item }: { item: Todo }) {
  const contract = `/alquileres/contratos/${item.contractId}`;
  const link = (href: string, label: string) => (
    <Button asChild variant="outline" size="sm">
      <Link href={href}>{label}</Link>
    </Button>
  );
  switch (item.kind) {
    case "cobro":
      return <CollectDialog contractId={item.contractId!} chargeId={item.id} label="Cobrar" variant="outline" size="sm" />;
    case "ajuste":
      return link("/alquileres/ajustes", "Revisar ajuste");
    case "vencimiento":
      return link(`${contract}?accion=renovar`, "Renovar");
    case "pago_propietario":
      return link(`${contract}?tab=pagos`, "Pagar");
    case "solicitud":
      return link(`/alquileres/solicitudes/${item.id}`, "Ver solicitud");
  }
}

function todoText(item: Todo, today: string) {
  const money = item.amount && item.currency ? formatMoney(item.currency, item.amount) : null;
  switch (item.kind) {
    case "cobro":
      return { title: item.title, detail: `${item.subtitle} · alquiler ${periodo(item.period!)} · venció ${since(item.date, today)}`, money };
    case "ajuste":
      return { title: item.title, detail: `Ajuste ${adjustmentLabels[item.subtitle ?? ""] ?? item.subtitle ?? ""} desde ${periodo(item.date)}`, money };
    case "vencimiento":
      return { title: item.title, detail: `${item.subtitle ? `${item.subtitle} · ` : ""}vence el ${formatDay(item.date)} (${until(item.date, today)})`, money };
    case "pago_propietario":
      return { title: item.title, detail: `${item.subtitle} · pago${item.period ? ` de ${periodo(item.period)}` : ""} listo para transferir`, money };
    case "solicitud":
      return { title: item.title, detail: `${tipoSolicitud[item.subtitle ?? ""] ?? "Solicitud"} · seguimiento del ${formatDay(item.date)}`, money };
  }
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

  if (summary.empty) {
    return (
      <section className="min-w-0 space-y-6">
        <RentalPageHeader title="Resumen de alquileres" description={`Estado al ${formatDay(summary.date)}`} />
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Home />
            </EmptyMedia>
            <EmptyTitle>Todavía no cargaste alquileres</EmptyTitle>
            <EmptyDescription>Cargá el primero, o subí el PDF de un contrato que ya tenés.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/alquileres/contratos/nuevo">Nuevo alquiler</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/alquileres/contratos/importar">Importar un contrato en PDF</Link>
              </Button>
            </div>
          </EmptyContent>
        </Empty>
      </section>
    );
  }

  const occupancy = ind.contracts.managed ? Math.round((ind.contracts.rented / ind.contracts.managed) * 100) : 0;
  const currencies = [...new Set(summary.series.map((s) => s.currency))];
  const collected = ind.collected[0];
  const overdue = ind.receivable.reduce((n, r) => n + r.overdue, 0);
  const dueSoon = ind.receivable.reduce((n, r) => n + r.dueSoon, 0);
  const counts = (Object.keys(TODO_META) as TodoKind[]).filter((k) => summary.todo.counts[k]);

  // Listas de abajo (Para hacer y Solicitudes): misma altura máxima y scroll
  // propio, para que las dos tarjetas queden parejas.
  const listaConScroll = "[&>[data-slot=scroll-area-viewport]]:max-h-[22rem]";

  const todoBlock = (
    <Card className="flex h-full min-w-0 flex-col">
      <BlockHeader
        title="Para hacer"
        description={summary.todo.total ? `${summary.todo.total} ${summary.todo.total === 1 ? "pendiente" : "pendientes"}, lo más antiguo primero` : undefined}
      />
      <CardContent className="space-y-4">
        {counts.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {counts.map((kind) => {
              const meta = TODO_META[kind];
              return (
                <span key={kind} className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium", toneSoft[meta.tone])}>
                  <meta.icon className="size-3.5" aria-hidden="true" />
                  {meta.label}: {summary.todo.counts[kind]}
                </span>
              );
            })}
          </div>
        )}
        {summary.todo.items.length === 0 ? (
          <Empty className="border border-dashed py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CheckCircle2 />
              </EmptyMedia>
              <EmptyTitle>Nada pendiente</EmptyTitle>
              <EmptyDescription>No hay cobros vencidos, ajustes, vencimientos, pagos ni solicitudes con seguimiento pendiente.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ScrollArea className={cn(listaConScroll, "-mr-3 pr-3")}>
          <ItemGroup>
            {summary.todo.items.map((item, i) => {
              const meta = TODO_META[item.kind];
              const text = todoText(item, summary.date);
              return (
                <div key={`${item.kind}-${item.id}`}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm" className="flex-wrap px-0 sm:flex-nowrap md:px-0">
                    <ItemMedia variant="icon" className={cn("size-9 rounded-lg border-0", toneSoft[meta.tone])}>
                      <meta.icon />
                    </ItemMedia>
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full truncate">{text.title}</ItemTitle>
                      <ItemDescription className="line-clamp-2">{text.detail}</ItemDescription>
                    </ItemContent>
                    <ItemActions className="ml-auto gap-3 max-sm:w-full max-sm:justify-between max-sm:pl-13">
                      {text.money && <span className="text-sm font-medium whitespace-nowrap tabular-nums">{text.money}</span>}
                      <TodoAction item={item} />
                    </ItemActions>
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );

  const portfolioBlock = (
    <Card className="flex h-full min-w-0 flex-col">
      <BlockHeader title="Estado de la cartera" href="/alquileres/contratos" label="Contratos" />
      <CardContent className="flex flex-1 items-center">
        <div className="w-full">
          <PortfolioChart portfolio={summary.portfolio} />
        </div>
      </CardContent>
    </Card>
  );

  const chartBlock = (
    <Card className="flex h-full min-w-0 flex-col">
      <BlockHeader title="Cobranza de los últimos 6 meses" description="Cobrado y pendiente de cada mes" href="/alquileres/pagos" label="Pagos" />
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
      </CardContent>
    </Card>
  );

  const requestsBlock = (
    <Card className="flex h-full min-w-0 flex-col">
      <BlockHeader title="Solicitudes recientes" href="/alquileres/solicitudes" label="Ver todas" />
      <CardContent>
        {summary.requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay solicitudes abiertas.</p>
        ) : (
          <ScrollArea className={cn(listaConScroll, "-mr-3 pr-3")}>
          <ItemGroup>
            {summary.requests.map((r, i) => {
              const [status, statusVariant] = estadoSolicitudBadge[r.status] ?? [r.status, "neutral" as const];
              return (
                <div key={r.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item asChild size="sm" className="px-0 md:px-0">
                    <Link href={`/alquileres/solicitudes/${r.id}`} className="min-h-11">
                      <ItemContent className="min-w-0 gap-1.5">
                        <ItemTitle className="w-full truncate">{r.title}</ItemTitle>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                          <Badge variant={tipoSolicitudTone[r.type] ?? "neutral"}>{tipoSolicitud[r.type] ?? r.type}</Badge>
                          {r.awaitingTeam ? <Badge variant="warning">Seguimiento pendiente</Badge> : <Badge variant={statusVariant}>{status}</Badge>}
                          <span>{since(r.createdAt, summary.date)}</span>
                        </div>
                      </ItemContent>
                    </Link>
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
          </ScrollArea>
        )}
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
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard href="/alquileres/contratos?status=vigente" icon={FileSignature} tone="success" title="Vigentes"
          value={ind.contracts.vigentes} progress={occupancy}>
          <p>{occupancy} % de {ind.contracts.managed} {ind.contracts.managed === 1 ? "propiedad" : "propiedades"}</p>
        </StatCard>
        <StatCard
          href="/alquileres/pagos"
          icon={Wallet}
          tone="info"
          title="Cobrado en el mes"
          value={collected ? formatMoney(collected.currency, collected.paid) : formatMoney("ARS", 0)}
          progress={collected && Number(collected.expected) ? (Number(collected.paid) / Number(collected.expected)) * 100 : 0}
        >
          {ind.collected.map((c) => (
            <p key={c.currency} className="tabular-nums">
              {ind.collected.length > 1 && `${formatMoney(c.currency, c.paid)} `}de {formatMoney(c.currency, c.expected)}
            </p>
          ))}
        </StatCard>
        <StatCard
          href="/alquileres/pagos?estado=por_cobrar"
          icon={overdue ? AlertTriangle : Clock}
          tone={overdue ? "danger" : "warning"}
          title="Por cobrar"
          value={ind.receivable.length ? formatMoney(ind.receivable[0]!.currency, ind.receivable[0]!.balance) : formatMoney("ARS", 0)}
        >
          {ind.receivable.slice(1).map((r) => (
            <p key={r.currency} className="tabular-nums">{formatMoney(r.currency, r.balance)}</p>
          ))}
          <p>
            <span className={overdue ? "font-medium text-status-danger-fg" : undefined}>
              {overdue} {overdue === 1 ? "vencido" : "vencidos"}
            </span>
            {" "}· {dueSoon} en 7 días
          </p>
        </StatCard>
        <StatCard href="/alquileres/solicitudes" icon={MessagesSquare} tone={ind.requests.awaiting ? "warning" : "info"}
          title="Solicitudes" value={ind.requests.open}>
          <p>
            {ind.requests.awaiting} con seguimiento pendiente
            {ind.requests.urgent > 0 && ` · ${ind.requests.urgent} ${ind.requests.urgent === 1 ? "urgente" : "urgentes"}`}
          </p>
        </StatCard>
      </div>

      {/* Escritorio: dos columnas iguales. Arriba cobranza y cartera, abajo Para
          hacer y solicitudes; cada fila con sus dos tarjetas a la misma altura.
          Celular: primero lo accionable (Para hacer, solicitudes, cartera, cobranza). */}
      <div className="grid min-w-0 gap-6 lg:grid-cols-2">
        <div className="order-4 min-w-0 lg:order-1">{chartBlock}</div>
        <div className="order-3 min-w-0 lg:order-2">{portfolioBlock}</div>
        <div className="order-1 min-w-0 lg:order-3">{todoBlock}</div>
        <div className="order-2 min-w-0 lg:order-4">{requestsBlock}</div>
      </div>

      {admin && (
        <div className="flex justify-center">
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground">
            <Link href="/alquileres/actividad">
              <History />
              Ver el registro de actividad
            </Link>
          </Button>
        </div>
      )}
    </section>
  );
}

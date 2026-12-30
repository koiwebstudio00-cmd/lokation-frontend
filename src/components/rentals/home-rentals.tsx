import Link from "next/link";
import { ArrowRight, CircleCheck, FileText } from "lucide-react";
import { HomeCard } from "@/components/home-card";
import { TodoList } from "@/components/rentals/todo-list";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { mesDe } from "@/lib/cuenta";
import { formatMoney } from "@/lib/rental-labels";
import type { RentalSummary } from "@/lib/rental-summary";
import { cn } from "@/lib/utils";

/** Sin centavos: «ARS 12.300.000». */
const redondo = (moneda: string, valor: string) => formatMoney(moneda, Math.round(Number(valor))).slice(0, -3);

function Dato({ href, nombre, alerta, children }: { href: string; nombre: string; alerta?: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} prefetch={false} className="group min-w-0 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
      <dt className="text-xs text-muted-foreground">{nombre}</dt>
      <dd className={cn("mt-0.5 font-semibold tabular-nums group-hover:text-primary", alerta && "text-status-danger-fg")}>{children}</dd>
    </Link>
  );
}

function Numeros({ date, indicators: { collected, receivable, contracts } }: RentalSummary) {
  const [principal = { currency: "ARS", paid: "0", expected: "0" }, ...otras] = collected;
  const porcentaje = Number(principal.expected) ? Math.min(100, Math.round((Number(principal.paid) / Number(principal.expected)) * 100)) : 0;
  const vencidos = receivable.reduce((total, r) => total + r.overdue, 0);
  return (
    <div className="shrink-0 space-y-4 border-b p-4">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Cobrado en {mesDe(date)}</p>
        <p className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">{redondo(principal.currency, principal.paid)}</span>
          <span className="text-sm text-muted-foreground tabular-nums">de {redondo(principal.currency, principal.expected)}</span>
        </p>
        <Progress value={porcentaje} aria-label={`Cobrado el ${porcentaje} % del mes`} className="h-2 bg-muted [&>[data-slot=progress-indicator]]:bg-status-success-solid" />
        {otras.map((c) => <p key={c.currency} className="text-sm text-muted-foreground tabular-nums"><span className="font-medium text-foreground">{redondo(c.currency, c.paid)}</span> de {redondo(c.currency, c.expected)}</p>)}
      </div>
      <dl className="flex flex-wrap justify-between gap-x-6 gap-y-3">
        <Dato href="/alquileres/pagos?estado=por_cobrar" nombre="Por cobrar">{receivable.map((r) => redondo(r.currency, r.balance)).join(" + ") || "Nada"}</Dato>
        <Dato href="/alquileres/pagos?estado=vencido" nombre="Vencidos" alerta={vencidos > 0}>{vencidos}</Dato>
        <Dato href="/alquileres/contratos?status=vigente" nombre="Contratos">{contracts.vigentes}</Dato>
      </dl>
    </div>
  );
}

/** Alquileres en Inicio: cómo viene el mes y qué hay que resolver. `null`: no se pudo cargar. */
export function HomeRentals({ resumen }: { resumen: RentalSummary | null }) {
  const tarjeta = {
    icon: FileText, title: "Alquileres",
    action: <Button asChild variant="ghost" size="sm"><Link href="/alquileres" prefetch={false}>Ver resumen <ArrowRight /></Link></Button>
  };
  if (!resumen) return <HomeCard {...tarjeta}><p className="m-auto p-6 text-center text-sm text-muted-foreground">No pudimos cargar los alquileres. Actualizá la página para volver a probar.</p></HomeCard>;
  if (resumen.empty) return (
    <HomeCard {...tarjeta}>
      <Empty className="py-8">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText /></EmptyMedia>
          <EmptyTitle>Todavía no cargaste alquileres</EmptyTitle>
          <EmptyDescription>Cargá el primero, o subí el PDF de un contrato que ya tenés.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row flex-wrap justify-center">
          <Button asChild size="sm"><Link href="/alquileres/contratos/nuevo" prefetch={false}>Nuevo alquiler</Link></Button>
          <Button asChild size="sm" variant="outline"><Link href="/alquileres/contratos/importar" prefetch={false}>Importar un PDF</Link></Button>
        </EmptyContent>
      </Empty>
    </HomeCard>
  );
  const { items, total } = resumen.todo;
  return (
    <HomeCard {...tarjeta} fijo={<Numeros {...resumen} />}>
      {items.length ? <>
        <h3 className="border-b bg-muted/40 px-4 py-2 text-sm font-medium">Para hacer <span className="ml-1 text-muted-foreground tabular-nums">{total}</span></h3>
        <div className="px-4"><TodoList items={items} today={resumen.date} /></div>
      </> : <p className="m-auto flex items-center gap-2 p-6 text-sm text-muted-foreground"><CircleCheck className="size-4 text-status-success-solid" />No hay cobros vencidos ni otros pendientes.</p>}
    </HomeCard>
  );
}

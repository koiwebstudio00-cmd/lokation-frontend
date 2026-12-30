import Link from "next/link";
import { Banknote, Building2, Check, CreditCard, FileText, HardDrive, Landmark, MessageCircle, MessagesSquare, ReceiptText, Repeat2, Users, Wallet, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { dineroCuenta, estadoCuota, type Acuerdo, ESTADOS_CUENTA, fechaCorta, FUNCIONES, MEDIOS, mesDe, periodoDe, type Cuenta, type Funcion, type Pago, type Planes, type Transferencia } from "@/lib/cuenta";
import { todayAR } from "@/lib/rental-labels";
import { cn } from "@/lib/utils";
import { PlanOptions } from "./plan-options";
import { TransferDetails } from "./transfer-details";
import { UsageRing } from "./usage-ring";

const CAPACIDAD = [{ clave: "propiedades", nombre: "Propiedades", icon: Building2 }, { clave: "usuarios", nombre: "Usuarios", icon: Users }, { clave: "canales", nombre: "Canales", icon: MessageCircle }, { clave: "espacio_mb", nombre: "Archivos, en MB", icon: HardDrive }];
const CONSUMO = [{ clave: "mensajes_ia", nombre: "Mensajes de Martina", icon: MessagesSquare }, { clave: "seguimientos", nombre: "Seguimientos", icon: Repeat2 }, { clave: "seguimientos_plantilla", nombre: "Seguimientos con plantilla", icon: Repeat2 }, { clave: "contratos_ia", nombre: "Contratos leídos", icon: FileText }];
const ICONO_MEDIO: Record<string, LucideIcon> = { transferencia: Landmark, efectivo: Banknote, tarjeta: CreditCard, otro: Wallet };

/** El plan y el período que corre. Es la pieza principal de la pantalla. */
function PlanPanel({ cuenta, funciones, otros }: { cuenta: Cuenta; funciones: Funcion[]; otros: boolean }) {
  const { plan, estado, desde, vence, ciclo, acuerdo } = cuenta, periodo = periodoDe(cuenta, todayAR()), vencida = estado === "vencida";
  const precio = acuerdo && (acuerdo.proximo || (acuerdo.hasta >= todayAR() && ciclo === "anual"))
    ? { importe: Number(acuerdo.precio), moneda: acuerdo.moneda } : cuenta.precio;
  return (
    <section aria-label="Tu plan" className={cn("relative isolate flex min-h-72 flex-col justify-between gap-10 overflow-hidden rounded-2xl p-5 text-white sm:p-7",
      vencida ? "bg-[oklch(0.43_0.13_25)]" : "bg-[color-mix(in_oklch,var(--primary),black_18%)] dark:bg-[color-mix(in_oklch,var(--primary),black_28%)]")}>
      <span aria-hidden className="absolute -right-14 -bottom-16 -z-10 sm:-right-10"><Logo className="size-72 text-white/10 sm:size-80" /></span>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-3xl font-semibold tracking-tight break-words">{plan ? `Plan ${plan}` : "Sin plan asignado"}</h2>
          {precio && <p className="mt-1 text-white/90">{precio.importe ? <><span className="tabular-nums">{dineroCuenta(precio.importe, precio.moneda)}</span> {ciclo === "anual" ? "por año" : "por mes"}</> : "Sin cargo"}</p>}
        </div>
        <span className={cn("rounded-full bg-white px-3 py-1 text-sm font-medium", vencida ? "text-[oklch(0.43_0.13_25)]" : "text-[color-mix(in_oklch,var(--primary),black_35%)]")}>{ESTADOS_CUENTA[estado]}</span>
      </div>
      <div className="space-y-4">
        {funciones.length > 0 && <ul aria-label="Incluye" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">{funciones.map((f) => <li key={f} className="flex items-center gap-1.5"><Check aria-hidden className="size-4" />{FUNCIONES[f]}</li>)}</ul>}
        {cuenta.plan_siguiente && <p className="text-sm text-white/90">Desde el {fechaCorta(cuenta.plan_siguiente.desde)} pasás al plan {cuenta.plan_siguiente.nombre}.</p>}
        {otros && <Button asChild className="h-11 bg-white/15 text-white hover:bg-white/25 md:h-9"><Link href="#planes">Comparar planes</Link></Button>}
      </div>
      {periodo && (
        <div className="space-y-3">
          <p className="text-xl font-medium text-balance">{cuenta.acuerdo?.proximo && estado !== "prueba" ? (vencida ? "La cobertura terminó el " : "Cobertura hasta el ") + fechaCorta(vence!) : periodo.texto}</p>
          <div className="relative h-2.5 rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white" style={{ width: `${periodo.avance}%` }} />
            {!vencida && <span aria-hidden className="absolute top-1/2 size-5 -translate-1/2 rounded-full border-4 border-white bg-primary" style={{ left: `clamp(0.625rem, ${periodo.avance}%, calc(100% - 0.625rem))` }} />}
          </div>
          <div className="flex justify-between gap-4 text-sm text-white/90"><span>{fechaCorta(desde)}</span><span>{fechaCorta(vence!)}</span></div>
          {vencida && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
              <Button asChild className="h-11 bg-white text-[oklch(0.43_0.13_25)] hover:bg-white/90 md:h-9"><Link href="/feedback" prefetch={false}>Avisar un pago</Link></Button>
              <p className="text-sm text-white/90">Podés seguir usando Cubiko.</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function Payment({ pago }: { pago: Pago }) {
  const Icon = ICONO_MEDIO[pago.medio] ?? Wallet;
  return (
    <li className="flex items-center gap-3 py-3">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-status-success-bg text-status-success-fg"><Icon className="size-5" /></span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-medium">{pago.acuerdoId && "Abono a cuotas · "}{fechaCorta(pago.desde)} al {fechaCorta(pago.hasta)}</p>
        <p className="text-muted-foreground">{MEDIOS[pago.medio] ?? pago.medio}, {fechaCorta(pago.fecha)}</p>
        {pago.comprobante && <a href={`/api/pagos-cubiko/${pago.id}`} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">Ver comprobante</a>}
      </div>
      <p className="shrink-0 font-semibold tabular-nums">{dineroCuenta(Number(pago.importe), pago.moneda)}</p>
    </li>
  );
}

function Payments({ pagos, prueba, transferencia }: { pagos: Pago[]; prueba: boolean; transferencia: Transferencia | null }) {
  const recientes = pagos.slice(0, 4), anteriores = pagos.slice(4);
  return (
    <Card className="flex flex-col rounded-2xl">
      <CardHeader className="pb-1"><CardTitle className="text-lg">Pagos</CardTitle></CardHeader>
      {pagos.length ? (
        <CardContent>
          <ul className="divide-y">{recientes.map((p) => <Payment key={p.id} pago={p} />)}</ul>
          {anteriores.length > 0 && (
            <details className="border-t pt-3">
              <summary className="cursor-pointer text-sm font-medium text-primary">Ver {anteriores.length} {anteriores.length === 1 ? "anterior" : "anteriores"}</summary>
              <ul className="divide-y">{anteriores.map((p) => <Payment key={p.id} pago={p} />)}</ul>
            </details>
          )}
        </CardContent>
      ) : (
        <Empty className="p-6">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ReceiptText /></EmptyMedia>
            <EmptyTitle>Todavía no hay pagos</EmptyTitle>
            <EmptyDescription>{prueba ? "Estás en la prueba gratis. Cuando acreditemos el primero, lo vas a ver acá." : "Cuando acreditemos uno, lo vas a ver acá."}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {transferencia && <CardContent className="mt-auto"><TransferDetails {...transferencia} /></CardContent>}
    </Card>
  );
}

function AnnualSchedule({ acuerdo: a, hoy }: { acuerdo: Acuerdo; hoy: string }) {
  const proxima = a.cuotas.find(q => Number(q.saldo) > 0);
  return <Card className="rounded-2xl">
    <CardHeader>
      <CardTitle className="text-lg">Cuotas anuales</CardTitle>
      <CardDescription>Del {fechaCorta(a.desde)} al {fechaCorta(a.hasta)} · Total acordado {dineroCuenta(a.precio,a.moneda)}</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-4">
        <div><p className="text-sm text-muted-foreground">Saldo anual</p>
          <p className="text-2xl font-semibold tabular-nums">{dineroCuenta(a.saldo,a.moneda)}</p></div>
        {proxima ? <div>
          <p className="text-sm text-muted-foreground">Cuota {proxima.numero} · {proxima.vencimiento < hoy ? "Venció" : "Vence"} el {fechaCorta(proxima.vencimiento)}</p>
          <p className="text-lg font-medium tabular-nums">{dineroCuenta(proxima.saldo,a.moneda)}</p>
        </div> : <p className="font-medium">Año pagado</p>}
      </div>
      <ul className="divide-y">{a.cuotas.map(q => <li key={q.numero} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
        <div><p className="font-medium">Cuota {q.numero} · {dineroCuenta(q.importe,a.moneda)}</p>
          <p className="text-muted-foreground">Vencimiento {fechaCorta(q.vencimiento)} · Período hasta el {fechaCorta(q.hasta)}</p></div>
        <p className={cn("font-medium", Number(q.saldo) > 0 && q.vencimiento < hoy && "text-destructive")}>
          {estadoCuota(q,hoy)}{Number(q.saldo) > 0 && " · "+dineroCuenta(q.saldo,a.moneda)}
        </p>
      </li>)}</ul>
      <p className="text-sm text-muted-foreground">{a.cubierto ? "Cobertura pagada hasta el "+fechaCorta(a.cubierto)+"." : "La cobertura comienza al completar la primera cuota."}</p>
    </CardContent>
  </Card>;
}

/** Plan, pagos y uso de la inmobiliaria en Cubiko. */
export function PlanSummary({ cuenta, funciones, planes }: { cuenta: Cuenta; funciones: Funcion[]; planes: Planes }) {
  const { uso, limites } = cuenta;
  const hoy = todayAR();
  const completos = CAPACIDAD.filter(({ clave }) => limites[clave] != null && (uso[clave] ?? 0) >= limites[clave]!).map((c) => c.nombre.toLowerCase());
  const grupos = [
    { titulo: "Lo que incluye tu plan", items: CAPACIDAD, detalle: completos.length ? <>Completaste {completos.join(" y ")}. <Link href="/feedback" prefetch={false} className="font-medium text-primary underline-offset-4 hover:underline">Pedir más lugar</Link></> : "Todavía tenés lugar para crecer." },
    { titulo: `Consumo de ${mesDe(hoy)}`, items: CONSUMO
      .filter(c => c.clave !== "seguimientos_plantilla" || c.clave in limites)
      .map(c => c.clave === "seguimientos" && "seguimientos_plantilla" in limites ? { ...c, nombre: "Recordatorios y novedades" } : c), detalle: `Se renueva el 1 de ${mesDe(hoy, 1)}.` }
  ];
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 @4xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <PlanPanel cuenta={cuenta} funciones={funciones} otros={planes.planes.some((p) => !p.actual)} />
        <Payments pagos={cuenta.pagos} prueba={cuenta.estado === "prueba"} transferencia={cuenta.transferencia} />
      </div>
      {cuenta.acuerdo && <AnnualSchedule acuerdo={cuenta.acuerdo} hoy={hoy} />}
      <div className="grid grid-cols-1 gap-5 @4xl:grid-cols-2">
        {grupos.map(({ titulo, detalle, items }) => (
          <Card key={titulo} className="rounded-2xl">
            <CardHeader><CardTitle className="text-lg">{titulo}</CardTitle><CardDescription>{detalle}</CardDescription></CardHeader>
            <CardContent className={cn("grid gap-5 pt-1", items.length === 4 ? "@md:grid-cols-4" : "@md:grid-cols-3")}>
              {items.map(({ clave, nombre, icon }) => <UsageRing key={clave} nombre={nombre} icon={icon} usado={uso[clave] ?? 0} limite={limites[clave]} />)}
            </CardContent>
          </Card>
        ))}
      </div>
      <PlanOptions {...planes} ciclo={cuenta.ciclo} />
    </div>
  );
}

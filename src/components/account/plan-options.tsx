"use client";

import { useTransition } from "react";
import { Check, Clock, Minus } from "lucide-react";
import { toast } from "sonner";
import { pedirPlan } from "@/actions/cuenta";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { diaDe, fechaLarga, FUNCIONES, type Cuenta, type Funcion, type PlanOfrecido, type Planes } from "@/lib/cuenta";
import { cn, formatPrice } from "@/lib/utils";

const LIMITES = [["propiedades", "propiedades"], ["usuarios", "usuarios"], ["mensajes_ia", "mensajes de Martina por mes"]] as const;
const cantidad = (n: number | null | undefined, nombre: string) => n == null ? `Sin límite de ${nombre}` : n ? `${n.toLocaleString("es-AR")} ${n === 1 ? nombre.replace(/^propiedades/, "propiedad").replace(/^usuarios/, "usuario") : nombre}` : null;

/** Los planes que ofrece Cubiko. El cambio se pide acá y lo confirma Cubiko. */
export function PlanOptions({ planes, pedido, ciclo }: Planes & Pick<Cuenta, "ciclo">) {
  const [pendiente, iniciar] = useTransition();
  if (!planes.some((p) => !p.actual)) return null;
  const pedida = planes.find((p) => p.id === pedido?.planId), anual = ciclo === "anual";
  const pedir = (plan: PlanOfrecido) => iniciar(async () => {
    const { error } = await pedirPlan(plan.id);
    if (error) toast.error(error); else toast.success(`Pediste pasar a ${plan.nombre}. Te avisamos cuando esté.`);
  });
  return (
    <section id="planes" className="scroll-mt-20 space-y-4">
      <div className="space-y-1"><h2 className="text-lg font-semibold tracking-tight">Planes</h2>
        <p className="text-sm text-muted-foreground">{pedido ? <span className="inline-flex items-center gap-2"><Clock aria-hidden className="size-4 shrink-0" />{`Pediste pasar a ${pedida?.nombre ?? "otro plan"} el ${fechaLarga(diaDe(pedido.createdAt))}. Te avisamos cuando esté.`}</span> : "Elegí el que mejor te queda. Cubiko te confirma el cambio."}</p></div>
      <ul className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
        {planes.map((p) => {
          const precio = anual ? p.precio_anual ?? p.precio_mensual : p.precio_mensual ?? p.precio_anual, porAnio = precio != null && precio === p.precio_anual && (anual || p.precio_mensual == null);
          return (
            <li key={p.id} className="flex"><Card className={cn("flex flex-1 flex-col gap-5 rounded-2xl p-5", p.actual && "border-primary")}>
              <div className="space-y-1.5"><h3 className="flex flex-wrap items-center gap-2 font-semibold">{p.nombre}{p.actual ? <Badge variant="secondary">Tu plan</Badge> : p.recomendado && <Badge>Recomendado</Badge>}</h3>
                {p.descripcion && <p className="text-sm text-muted-foreground">{p.descripcion}</p>}
                {precio != null && <p className="pt-1"><span className="text-2xl font-semibold tracking-tight tabular-nums">{formatPrice(precio, p.moneda)}</span> <span className="text-sm text-muted-foreground">{porAnio ? "por año" : "por mes"}</span></p>}</div>
              <ul className="flex-1 space-y-2 text-sm">
                {(Object.keys(FUNCIONES) as Funcion[]).map((f) => { const si = p.funciones.includes(f), Icon = si ? Check : Minus;
                  return <li key={f} className={cn("flex items-center gap-2", !si && "text-muted-foreground")}><Icon aria-hidden className={cn("size-4 shrink-0", si && "text-primary")} />{FUNCIONES[f]}{!si && <span className="sr-only">, no incluida</span>}</li>; })}
                {LIMITES.map(([clave, nombre]) => { const texto = (clave !== "mensajes_ia" || p.funciones.includes("martina")) && cantidad(p.limites[clave], nombre);
                  return texto && <li key={clave} className="flex items-center gap-2"><Check aria-hidden className="size-4 shrink-0 text-primary" />{texto}</li>; })}
              </ul>
              {!p.actual && <Button variant={p.recomendado ? "default" : "outline"} className="h-11 w-full md:h-9" disabled={pendiente || Boolean(pedido)} onClick={() => pedir(p)}>{pedida?.id === p.id ? "Pedido en curso" : `Pasar a ${p.nombre}`}</Button>}
            </Card></li>
          );
        })}
      </ul>
    </section>
  );
}

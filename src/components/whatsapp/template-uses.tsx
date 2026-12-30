"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { guardarUsos } from "@/actions/plantillas";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { estadoDe, titulo, type Plantilla, type Uso, type Usos } from "@/lib/plantillas";

/** Qué plantilla manda Martina sola, y cuándo. */
export function UsosPlantillas({ usos, activos, plantillas }: { usos: Usos; activos: boolean; plantillas: Plantilla[] }) {
  const [d, setD] = useState(usos);
  const [guardando, start] = useTransition();
  const opciones = (uso: Uso) => plantillas.filter((p) => p.usos_posibles.includes(uso));
  const elegir = (uso: Uso, id: string, vacia: string) => (
    <NativeSelect id={`uso-${uso}`} className="h-11 md:h-9" value={d[uso].plantilla_id ?? ""} onChange={(e) => setD({ ...d, [uso]: { ...d[uso], plantilla_id: e.target.value || null } })} aria-describedby={id}>
      <NativeSelectOption value="">{vacia}</NativeSelectOption>
      {opciones(uso).map((p) => <NativeSelectOption key={p.id} value={p.id}>{titulo(p.nombre)}{p.estado === "APPROVED" ? "" : ` · ${estadoDe(p.estado).label.toLowerCase()}`}</NativeSelectOption>)}
    </NativeSelect>
  );
  const enEspera = (["seguimientos", "novedades"] as const).some((uso) => { const p = plantillas.find((x) => x.id === d[uso].plantilla_id); return p && p.estado !== "APPROVED"; });
  return (
    <Card>
      <CardHeader>
        <CardTitle>Envíos automáticos</CardTitle>
        <CardDescription>Elegí qué plantilla manda Martina cuando ya pasaron 24 horas y WhatsApp no deja escribir libremente.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup className="grid gap-5 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="uso-seguimientos">Recordatorio a quien no respondió</FieldLabel>
            {elegir("seguimientos", "ayuda-seguimientos", "No enviar")}
            {d.seguimientos.plantilla_id && (
              <NativeSelect aria-label="Cuándo se envía" className="h-11 md:h-9" value={d.seguimientos.dias} onChange={(e) => setD({ ...d, seguimientos: { ...d.seguimientos, dias: Number(e.target.value) } })}>
                {[1, 2, 3, 5, 7, 10, 15].concat([1, 2, 3, 5, 7, 10, 15].includes(d.seguimientos.dias) ? [] : [d.seguimientos.dias]).sort((x, y) => x - y)
                  .map((n) => <NativeSelectOption key={n} value={n}>{n === 1 ? "Al día siguiente" : `A los ${n} días`} de su último mensaje</NativeSelectOption>)}
              </NativeSelect>
            )}
            <FieldDescription id="ayuda-seguimientos">Sale una sola vez, después de los recordatorios del mismo día. No se manda a quien se despidió o pidió que no le escriban.</FieldDescription>
            {d.seguimientos.plantilla_id && !activos && <FieldDescription>Hoy no sale: Martina o sus seguimientos están apagados. Prendelos en <Link href="/whatsapp/ajustes-agente">Ajustes del agente</Link>.</FieldDescription>}
          </Field>
          <Field>
            <FieldLabel htmlFor="uso-novedades">Aviso de una propiedad nueva</FieldLabel>
            {elegir("novedades", "ayuda-novedades", "Avisar solo dentro de las 24 horas")}
            <FieldDescription id="ayuda-novedades">Para quienes pidieron que les avisen. La plantilla tiene que llevar el enlace a la propiedad.</FieldDescription>
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="flex-wrap gap-3">
        <Button className="h-11 max-sm:w-full md:h-9" disabled={guardando} onClick={() => start(async () => { const { error } = await guardarUsos(d); if (error) toast.error(error); else toast.success("Envíos automáticos guardados"); })}>
          {guardando && <Spinner />}{guardando ? "Guardando…" : "Guardar"}
        </Button>
        {enEspera && <p className="text-sm text-muted-foreground">Las que no están aprobadas empiezan a usarse cuando Meta las apruebe.</p>}
      </CardFooter>
    </Card>
  );
}

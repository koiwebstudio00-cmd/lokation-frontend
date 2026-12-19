"use client";

import { useState, useTransition } from "react";
import { CalendarClock, History } from "lucide-react";
import { toast } from "sonner";
import { calcularEjemplo, guardarGestion } from "@/actions/gestion";
import { Card, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { avisos, type Gestion, type Reglas, type Tipo } from "@/lib/gestion";

const opciones: [Tipo, string, number][] = [
  ["asignacion", "Minutos hábiles", 10080], ["avance", "Horas hábiles", 720],
  ["silencio", "Días corridos", 365], ["sin_respuesta", "Horas hábiles", 720], ["respuesta", "", 0],
];
const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const hora = (m: number) => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

export function GestionComercial({ config }: { config: Gestion }) {
  const [reglas, cambiar] = useState(config.reglas);
  const [ejemplo, mostrar] = useState<Gestion["ejemplo"] | null>(config.ejemplo);
  const [ocupado, iniciar] = useTransition();
  const fecha = (iso: string) => new Date(Date.parse(iso) + config.zona * 3600000)
    .toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

  function editar(cambios: Partial<Reglas>) {
    cambiar({ ...reglas, ...cambios });
    mostrar(null);
  }
  function confirmar() {
    iniciar(async () => {
      if (!ejemplo) {
        const res = await calcularEjemplo(reglas);
        if ("error" in res) toast.error(res.error);
        else mostrar(res.ejemplo);
      } else {
        const res = await guardarGestion(config.version, reglas);
        if ("error" in res) toast.error(res.error);
        else toast.success("Gestión comercial actualizada");
      }
    });
  }
  return (
    <form className="space-y-4" onSubmit={e => { e.preventDefault(); confirmar(); }}>
      <fieldset disabled={ocupado} className="grid min-w-0 gap-4 @3xl:grid-cols-2">
        <Card className="flex flex-col gap-4 p-5">
          <CardTitle>Tablero de consultas</CardTitle>
          <Label className="flex flex-wrap items-center gap-2">Mostrar cierres de los últimos
            <Input className="w-24" type="number" min={1} max={365} required value={reglas.diasCierres || ""}
              onChange={e => editar({ diasCierres: Number(e.target.value) })} /> días
          </Label>
          <Label className="flex items-center gap-2"><Switch checked={reglas.automatizaciones} disabled={!config.escritura}
            onCheckedChange={v => editar({ automatizaciones: v, avisos: v && reglas.avisos })} /> Seguimiento automático</Label>
          <Label className="flex items-center gap-2"><Switch checked={reglas.avisos} disabled={!config.escritura || !reglas.automatizaciones}
            onCheckedChange={avisos => editar({ avisos })} /> Avisos de seguimiento</Label>
          <p className="text-sm text-muted-foreground">
            {!config.escritura && "El seguimiento requiere habilitar la edición del tablero. "}
            La reasignación es independiente. Los cierres siempre son manuales.
          </p>
        </Card>
        {opciones.map(([tipo, unidad, max]) => {
          const r = reglas[tipo];
          const nombre = tipo === "asignacion" ? "Reasignación por falta de toma" : avisos[tipo];
          const actualizar = (cambio: Partial<typeof r>) => editar({ [tipo]: { ...r, ...cambio } });
          return (
            <Card key={tipo} className="flex min-w-0 flex-col gap-4 p-5">
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{nombre}</CardTitle>
                <Switch aria-label={nombre} checked={r.activa} onCheckedChange={activa => actualizar({ activa })} />
              </div>
              <fieldset disabled={!r.activa} className="min-w-0 space-y-3 disabled:opacity-60">
                <div className={max ? "grid grid-cols-2 gap-3 @xl:grid-cols-3" : "grid grid-cols-2 gap-3"}>
                  {max > 0 && <Label className="col-span-2 grid min-w-0 gap-2 @xl:col-span-1">{unidad}
                    <Input type="number" min={1} max={max} required value={r.plazo || ""}
                      aria-label={nombre + " " + unidad} onChange={e => actualizar({ plazo: Number(e.target.value) })} />
                  </Label>}
                  {(["desde", "hasta"] as const).map(campo => (
                    <Label key={campo} className="grid min-w-0 gap-2">{campo === "desde" ? "Desde" : "Hasta"}
                      <Input type="time" required value={hora(r[campo])} aria-label={nombre + " " + campo}
                        onChange={e => actualizar({ [campo]: minutos(e.target.value) || (campo === "hasta" ? 1440 : 0) })} />
                    </Label>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1" role="group" aria-label={"Días de " + nombre}>
                  {[1, 2, 3, 4, 5, 6, 0].map(d => {
                    const activo = r.dias.includes(d);
                    return <Button key={d} type="button" variant={activo ? "secondary" : "outline"} className="px-0 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                      aria-label={dias[d]} aria-pressed={activo} disabled={activo && r.dias.length === 1}
                      onClick={() => actualizar({ dias: activo ? r.dias.filter(i => i !== d) : [...r.dias, d] })}>
                      {dias[d].slice(0, 2)}
                    </Button>;
                  })}
                </div>
                {tipo === "respuesta" && <p className="text-sm text-muted-foreground">Se avisa al recibir la respuesta o en el próximo horario habilitado.</p>}
              </fieldset>
            </Card>
          );
        })}
      </fieldset>
      <Card className="flex flex-col gap-3 p-5" aria-live="polite">
        <CardTitle className="flex items-center gap-2"><CalendarClock className="size-4 text-primary" /> Ejemplo de vencimientos · UTC{config.zona}</CardTitle>
        {ejemplo && <>
          <p className="text-sm">Para un ciclo iniciado el {fecha(ejemplo.desde)}, con las reglas habilitadas.</p>
          <dl className="grid gap-2 text-sm @xl:grid-cols-2">
            {opciones.map(([tipo]) => {
              if (tipo === "respuesta") return null;
              const vence = ejemplo[tipo];
              return <div key={tipo} className="rounded-lg bg-muted/60 p-3">
                <dt className="text-muted-foreground">{tipo === "asignacion" ? "Reasignación" : avisos[tipo]}</dt>
                <dd className="font-medium">{vence ? fecha(vence) : "Desactivada"}</dd>
              </div>;
            })}
          </dl>
        </>}
        <p className="text-sm text-muted-foreground">Los horarios y plazos se aplican a nuevos ciclos. Los avisos fuera de horario esperan al siguiente turno. Si desactivás una regla se cancelan sus avisos pendientes.</p>
        <Button className="self-start" type="submit" disabled={ocupado || reglas === config.reglas}>
          {ejemplo ? "Guardar cambios" : "Calcular vencimientos"}
        </Button>
      </Card>
      {config.historial.length > 0 && <Card className="flex flex-col gap-2 p-5">
        <CardTitle className="flex items-center gap-2"><History className="size-4" /> Últimos cambios</CardTitle>
        {config.historial.map(h => <p className="text-sm text-muted-foreground" key={h.version}>
          {fecha(h.fecha)} · {h.nombre} · Versión {h.version}
        </p>)}
      </Card>}
    </form>
  );
}

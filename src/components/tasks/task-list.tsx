"use client";

import { Fragment, useTransition } from "react";
import Link from "next/link";
import { Bot, Circle, CircleCheck, CircleX, Forward } from "lucide-react";
import { toast } from "sonner";
import { changeTaskStatus } from "@/actions/tasks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { toneSolid } from "@/lib/rental-labels";
import { abierta, ESTADOS_TAREA, PRIORIDADES, propiedadDe, vencimiento, type EstadoTarea, type Prioridad, type Tarea } from "@/lib/tareas";
import { cn } from "@/lib/utils";

/** Cambia el estado y ofrece deshacerlo. */
export async function cambiarEstado(tarea: { id: string; status: EstadoTarea }, status: EstadoTarea) {
  const { error } = await changeTaskStatus(tarea.id, status);
  if (error) return void toast.error(error);
  toast.success(status === "completada" ? "Tarea completada" : status === "cancelada" ? "Tarea cancelada" : status === "en_curso" ? "Tarea en curso" : "Tarea pendiente", {
    action: { label: "Deshacer", onClick: async () => { const r = await changeTaskStatus(tarea.id, tarea.status); if (r.error) toast.error(r.error); } }
  });
}

function Fila({ tarea: t, hoy, equipo, enFicha }: { tarea: Tarea; hoy: string; equipo: boolean; enFicha: boolean }) {
  const [cambiando, start] = useTransition();
  const activa = abierta(t.status), vence = vencimiento(t.dueDate, hoy);
  const Icono = t.status === "completada" ? CircleCheck : t.status === "cancelada" ? CircleX : Circle;
  const propiedad = propiedadDe(t);
  const datos = [!enFicha && t.consulta?.lead.nombre, !enFicha && propiedad && (propiedad.direccion ?? propiedad.titulo), equipo && t.assignedTo.nombre].filter(Boolean).join(" · ");
  return (
    <Item size="sm" className="flex-nowrap items-start gap-1 p-0 pl-1">
      <Button variant="ghost" size="icon" className="my-1 size-11 shrink-0 text-muted-foreground hover:text-primary" disabled={cambiando}
        aria-label={activa ? `Completar «${t.title}»` : `Reabrir «${t.title}»`} onClick={() => start(() => cambiarEstado(t, activa ? "completada" : "pendiente"))}>
        {cambiando ? <Spinner /> : <Icono className={cn("size-5", t.status === "completada" && "text-status-success-fg")} />}
      </Button>
      <Link href={`/tareas/${t.id}`} prefetch={false} className="flex min-w-0 flex-1 flex-wrap items-start gap-x-3 gap-y-1 rounded-md py-3.5 pr-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        <ItemContent className="min-w-0 basis-48">
          <ItemTitle className={cn("w-full break-words", !activa && "text-muted-foreground line-through")}>{t.title}</ItemTitle>
          {datos && <ItemDescription className="line-clamp-1">{datos}</ItemDescription>}
        </ItemContent>
        <span className="flex flex-wrap items-center gap-1.5 text-xs">
          {t.status === "en_curso" && <Badge variant={ESTADOS_TAREA.en_curso.badge}>En curso</Badge>}
          {t.sharedName && <Badge variant="neutral" className="max-w-44 gap-1"><Forward className="size-3 shrink-0" aria-hidden /><span className="truncate">{t.sharedName}</span></Badge>}
          {t.martina && <Badge variant="secondary" className="gap-1"><Bot className="size-3" aria-hidden />Martina</Badge>}
          {activa && vence && <span className={cn("tabular-nums", vence.vencida ? "font-medium text-status-danger-fg" : "text-muted-foreground")}>{vence.texto}</span>}
        </span>
      </Link>
    </Item>
  );
}

/** Con `totales`, agrupa por prioridad y muestra cuántas hay en cada una. `enFicha`: dentro de la consulta o la propiedad, que ya están a la vista. */
export function TaskList({ tareas, hoy, equipo = false, enFicha = false, totales, className }: { tareas: Tarea[]; hoy: string; equipo?: boolean; enFicha?: boolean; totales?: Record<Prioridad, number>; className?: string }) {
  return (
    <ItemGroup className={cn("rounded-xl border bg-card", className)}>
      {tareas.map((t, i) => {
        const nueva = totales && t.priority !== tareas[i - 1]?.priority;
        return (
          <Fragment key={t.id}>
            {i > 0 && <ItemSeparator />}
            {nueva && (
              <div className={cn("flex items-center gap-2 border-b bg-muted/40 px-4 py-2 text-sm font-medium", i === 0 && "rounded-t-[inherit]")}>
                <span className="size-2.5 rounded-full" style={{ background: toneSolid[PRIORIDADES[t.priority].tono] }} aria-hidden />
                <h2>Prioridad {PRIORIDADES[t.priority].label.toLowerCase()}</h2>
                <span className="text-muted-foreground tabular-nums">{totales[t.priority]}</span>
              </div>
            )}
            <div role="listitem"><Fila tarea={t} hoy={hoy} equipo={equipo} enFicha={enFicha} /></div>
          </Fragment>
        );
      })}
    </ItemGroup>
  );
}

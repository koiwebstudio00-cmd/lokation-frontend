import Link from "next/link";
import { ListTodo, Plus, X } from "lucide-react";
import { redirect } from "next/navigation";
import { ExportButton } from "@/components/export-button";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { StatusFilter } from "@/components/rentals/status-filter";
import { TaskList } from "@/components/tasks/task-list";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { apiFetch, getCurrentUser } from "@/lib/api";
import { todayAR } from "@/lib/rental-labels";
import { filtrosTareas, PRIORIDADES, type ListaTareas, type Miembro } from "@/lib/tareas";

export const metadata = { title: "Tareas — Cubiko AI" };

const ESTADOS = [
  { value: "", label: "Abiertas" }, { value: "pendiente", label: "Pendientes" }, { value: "en_curso", label: "En curso" },
  { value: "completada", label: "Completadas" }, { value: "cancelada", label: "Canceladas" }, { value: "todas", label: "Todas" }
];

export default async function TareasPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [me, params] = await Promise.all([getCurrentUser(), searchParams]);
  if (!me || !["admin", "agente", "community"].includes(me.rol)) redirect("/");
  const admin = me.rol === "admin";
  const valores = Object.fromEntries(Object.entries(params).flatMap(([k, v]) => typeof v === "string" ? [[k, v] as const] : []));
  const { priority: prioridad, status, ...filtros } = filtrosTareas(valores, me.rol);
  const estado = status === "abierta" ? "" : status ?? "todas";
  const page = Math.min(Math.max(Math.trunc(Number(valores.page)) || 1, 1), 100_000);
  const [{ data, meta }, equipo] = await Promise.all([
    apiFetch<ListaTareas>("/v1/tasks", { query: { ...filtros, page, priority: prioridad, status } }),
    admin ? apiFetch<{ data: Miembro[] }>("/v1/users", { query: { estado: "activo" } }) : { data: [] }
  ]);
  const { alta, normal, baja } = meta.prioridades, filtrada = Boolean(prioridad || estado || Object.values(filtros).some(Boolean));
  const vinculo = filtros.propertyId ? data[0]?.property?.titulo ?? "Una propiedad" : filtros.leadId ? "Una consulta" : null;
  const query = { q: filtros.q, estado, prioridad, propiedad: filtros.propertyId, leadId: filtros.leadId, responsable: filtros.assignedToId };
  const agrupar = !estado || estado === "pendiente" || estado === "en_curso";
  const nueva = <Button asChild><Link href="/tareas/nueva" prefetch={false}><Plus />Nueva tarea</Link></Button>;
  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-5">
      <RentalPageHeader title="Tareas" primary={admin && nueva}
        description={meta.vencidas ? `${meta.vencidas} ${meta.vencidas === 1 ? "vencida" : "vencidas"}. Primero, las más importantes.` : "Primero, las más importantes."} />
      <div className="space-y-3">
        <div className="flex min-w-0 items-center gap-2">
          <StatusFilter className="min-w-0 flex-1" param="prioridad" label="Prioridad" value={prioridad ?? "todas"} defaultValue="todas" options={[
            { value: "todas", label: "Todas", count: alta + normal + baja },
            ...(["alta", "normal", "baja"] as const).map((p) => ({ value: p, label: PRIORIDADES[p].label, count: meta.prioridades[p], tone: PRIORIDADES[p].tono }))
          ]} />
          {admin && meta.total > 0 && <ExportButton href="/exportar/tareas" query={query} />}
        </div>
        <ListFilters search={{ placeholder: "Buscar tarea o propiedad…", label: "Buscar tareas" }} selects={[
          { name: "estado", label: "Estado", options: ESTADOS },
          ...(equipo.data.length > 1 ? [{ name: "responsable", label: "Responsable", options: [{ value: "", label: "Todo el equipo" }, ...equipo.data.map((m) => ({ value: m.id, label: m.nombre }))] }] : [])
        ]} />
        {vinculo && <Button asChild variant="secondary" size="sm" className="h-11 max-w-full md:h-8"><Link href="/tareas" aria-label={`Quitar el filtro ${vinculo}`}><span className="truncate">{vinculo}</span><X /></Link></Button>}
      </div>
      {data.length ? <TaskList tareas={data} hoy={todayAR()} equipo={equipo.data.length > 1} totales={agrupar ? meta.prioridades : undefined} /> : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ListTodo /></EmptyMedia>
            <EmptyTitle>{filtrada ? "No hay tareas con estos filtros" : "No hay tareas pendientes"}</EmptyTitle>
            <EmptyDescription>{filtrada ? "Probá con otro estado o quitá algún filtro." : admin ? "Anotá un arreglo, una visita o un trámite. Martina también suma acá los reclamos de los inquilinos." : "Cuando te asignen una, la vas a ver acá."}</EmptyDescription>
          </EmptyHeader>
          {filtrada && <EmptyContent><Button asChild variant="outline" className="h-11 md:h-9"><Link href="/tareas">Ver las abiertas</Link></Button></EmptyContent>}
        </Empty>
      )}
      <Pager meta={meta} path="/tareas" query={query} />
    </div>
  );
}

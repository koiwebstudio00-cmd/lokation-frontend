import { apiFetch } from "@/lib/api";
import { ActivityTimeline, type ActivityEntry } from "@/components/rentals/activity-timeline";
import { ActivityDateRange } from "@/components/rentals/activity-date-range";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { StatusFilter } from "@/components/rentals/status-filter";
import { ACTIVITY_TYPES } from "@/lib/rental-labels";

export const metadata = { title: "Actividad de alquileres — Cubiko AI" };


/** Alquileres → Actividad (plan §8.3): todo el registro de la inmobiliaria. Solo Admin. */
export default async function ActivityPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const tipo = q.tipo ?? "todos";
  const filters = {
    tipo: tipo === "todos" ? undefined : tipo,
    actor_id: q.usuario,
    contract_id: q.contrato,
    person_id: q.persona,
    property_id: q.propiedad,
    desde: q.desde,
    hasta: q.hasta,
  };
  const result = await apiFetch<{ data: ActivityEntry[]; actors: { id: string; name: string }[]; meta: { page: number; limit: number; total: number } }>(
    "/v1/rental-activity",
    { query: { ...filters, page: q.page, limit: 30 } },
  );
  const query = { tipo: q.tipo, usuario: q.usuario, contrato: q.contrato, persona: q.persona, propiedad: q.propiedad, desde: q.desde, hasta: q.hasta };
  const exportHref = `/alquileres/actividad/exportar?${new URLSearchParams(
    Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])),
  )}`;
  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title="Actividad"
        description={`${result.meta.total} ${result.meta.total === 1 ? "operación registrada" : "operaciones registradas"}`}
        actions={[
          { label: "Exportar CSV", href: exportHref, download: true },
          { label: "Volver al resumen", href: "/alquileres", separated: true },
        ]}
      />
      <div className="space-y-3">
        <StatusFilter label="Tipo de operación" param="tipo" value={tipo} defaultValue="todos" options={ACTIVITY_TYPES} />
        <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-end">
          <ListFilters
            selects={[
              { name: "usuario", label: "Usuario", options: [{ value: "", label: "Usuario: todos" }, ...result.actors.map((a) => ({ value: a.id, label: a.name }))] },
            ]}
          />
          <ActivityDateRange />
        </div>
      </div>
      <ActivityTimeline entries={result.data} showProperty emptyText="No hay operaciones con estos filtros." />
      <Pager meta={result.meta} query={query} path="/alquileres/actividad" />
    </section>
  );
}

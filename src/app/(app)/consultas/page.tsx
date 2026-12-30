import Link from "next/link";
import { Inbox, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExportButton } from "@/components/export-button";
import { LeadFilters, VistaConsultasToggle } from "@/components/leads/lead-filters";
import { LeadRow } from "@/components/leads/lead-row";
import { LeadTable } from "@/components/leads/lead-table";
import { PipelineBoard } from "@/components/leads/pipeline-board";
import { Pagination } from "@/components/pagination";
import { RefreshButton } from "@/components/refresh-button";
import { getCurrentUser } from "@/lib/api";
import { getLeads, getLeadStats, getOpcionesConsultas, getPipeline, getVendedores } from "@/lib/queries";
import { getVistaConsultas } from "@/lib/vista";

export const metadata = { title: "Consultas — Cubiko AI" };

export default async function ConsultasPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = Object.fromEntries(Object.entries(await searchParams).flatMap(([k,v]) =>
    typeof v === "string" ? [[k,v] as const] : []));
  const [me, opciones, vista] = await Promise.all([
    getCurrentUser(), getOpcionesConsultas(), getVistaConsultas(params.vista),
  ]);
  const esAdmin = me?.rol === "admin" || me?.rol === "super_admin";
  const tablero = vista === "pipeline";
  const filtros = { ...params, pagina: Number(params.pagina) || 1 };
  const [lista, pipeline, vendedores, stats] = await Promise.all([
    tablero ? null : getLeads(filtros), tablero ? getPipeline(filtros) : null,
    esAdmin ? getVendedores() : [], esAdmin && !tablero ? getLeadStats() : null,
  ]);
  const total = lista?.count ?? pipeline?.columnas.reduce((s, c) => s + c.total, 0) ?? 0;
  const retorno = "?volver=" + encodeURIComponent(new URLSearchParams({ ...params, vista }).toString());
  const clasif = stats?.por_clasificacion;

  return <div className="@container min-w-0 space-y-4">
    <div className="flex flex-wrap items-center gap-3">
      <h1 className="mr-auto flex items-center gap-2.5 text-2xl font-semibold tracking-tight">Consultas
        <span className="rounded-full bg-muted px-2.5 py-0.5 text-sm tabular-nums tracking-normal">{total}</span>
      </h1>
      <div className="order-last w-full @min-[44rem]:order-none @min-[44rem]:w-auto">
        <VistaConsultasToggle vista={vista} />
      </div>
      <div className="flex items-center gap-2">
        {me?.rol === "admin" && total > 0 && <ExportButton href="/exportar/consultas" query={params} className="h-8 md:h-8" />}
        <RefreshButton label="Actualizar consultas" />
        <Button asChild size="sm"><Link href="/consultas/nueva" prefetch={false}>
          <Plus /><span className="hidden @sm:inline">Cargar consulta</span><span className="@sm:hidden">Nueva</span>
        </Link></Button>
      </div>
    </div>
    {clasif && <div className="grid grid-cols-3 gap-2">
      {[["Potenciales", clasif.potencial], ["Fantasmas", clasif.fantasma], ["Sin clasificar", clasif.sin_clasificar]]
        .map(([label, value]) => <div key={label} className="rounded-xl border bg-background p-3">
          <p className="text-2xl font-semibold tabular-nums">{value ?? 0}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>)}
    </div>}
    <LeadFilters diasCierres={opciones.diasCierres} vendedores={vendedores} propiedades={opciones.propiedades} pipeline={tablero} />
    {pipeline && <PipelineBoard instante={pipeline.instante} key={retorno} data={pipeline} filtros={filtros} retorno={retorno} />}
    {lista && <>
      {!lista.leads.length ? <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-12 text-center">
        <Inbox className="size-8 text-muted-foreground" /><p>No hay consultas para mostrar</p>
      </div> : vista === "tabla" ? <LeadTable leads={lista.leads} retorno={retorno} /> :
        <ul className="space-y-2">{lista.leads.map(lead => <LeadRow key={lead.id} lead={lead} retorno={retorno} />)}</ul>}
      <Pagination page={lista.page} count={lista.count} basePath="/consultas" searchParams={params} />
    </>}
  </div>;
}

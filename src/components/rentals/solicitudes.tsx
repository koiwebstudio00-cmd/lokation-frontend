import Link from "next/link";
import { ChevronRight, MessageSquare } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { portalRequest } from "@/lib/rental-portal";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { EditorSolicitud } from "./solicitud-editor";
import { ListFilters } from "./list-filters";
import { RentalPageHeader } from "./page-header";
import { Pager } from "./pager";
import { StatusFilter } from "./status-filter";
import { type ListaSolicitudes, type Solicitud } from "@/lib/rental-requests";
import { estadoSolicitudBadge, formatDay, prioridadSolicitud, tipoSolicitud } from "@/lib/rental-labels";

export type Filtros = Record<string, string | undefined>;

/** Filtro de estado de la pantalla Solicitudes (plan §6.7) → parámetros de la API. */
const ESTADOS = [
  { value: "abiertas", label: "Abiertas", api: { status: "abiertas" } },
  { value: "hoy", label: "Para hoy", api: { status: "abiertas", view: "hoy" } },
  { value: "sin_asignar", label: "Sin asignar", api: { status: "abiertas", view: "sin_asignar" } },
  { value: "resueltas", label: "Resueltas", api: { status: "resuelta" } },
  { value: "canceladas", label: "Canceladas", api: { status: "cancelada" } },
] as const;
const TIPOS = [{ value: "todos", label: "Todos" }, ...Object.entries(tipoSolicitud).map(([value, label]) => ({ value, label }))];

function Estado({ r }: { r: Solicitud }) {
  const [label, variant] = estadoSolicitudBadge[r.status] ?? [r.status, "secondary" as const];
  return <Badge variant={variant}>{label}</Badge>;
}
function Prioridad({ r }: { r: Solicitud }) {
  const [label, variant] = prioridadSolicitud[r.priority] ?? [r.priority, "secondary" as const];
  return <Badge variant={variant}>{label}</Badge>;
}

export async function Lista({
  params = {},
  slug,
  propertyId,
  contractId,
  active = true,
}: {
  params?: Filtros;
  slug?: string;
  propertyId?: string;
  contractId?: string;
  active?: boolean;
}) {
  const main = !slug && !contractId && !propertyId;
  // Pantalla principal: estado por toggle-group (Abiertas por defecto). Fichas
  // y portal conservan el parámetro «estado» con los valores de la API.
  const estado = main ? ESTADOS.find((e) => e.value === params.estado) ?? ESTADOS[0] : null;
  const tipo = params.tipo && params.tipo in tipoSolicitud ? params.tipo : undefined;
  const query = new URLSearchParams();
  for (const [name, val] of Object.entries({
    q: params.q,
    status: estado ? estado.api.status : params.estado ?? "abiertas",
    view: estado && "view" in estado.api ? estado.api.view : undefined,
    priority: params.prioridad,
    type: tipo,
    assignee: params.responsable,
    contract_id: contractId ?? params.contrato,
    property_id: propertyId ?? params.propiedad,
    page: params.page ?? params.pagina,
  }))
    if (val) query.set(name, val);
  const result = slug
    ? await portalRequest<ListaSolicitudes>(slug, "/solicitudes?" + query, {
        authenticated: true,
      })
    : await apiFetch<ListaSolicitudes>("/v1/rental-requests?" + query);
  const base = (slug ? "/portal/" + slug : "/alquileres") + "/solicitudes";
  const total = `${result.meta.total} ${result.meta.total === 1 ? "solicitud" : "solicitudes"}`;
  const pagerQuery = Object.fromEntries(Object.entries(params).filter(([k]) => k !== "page" && k !== "pagina"));
  const filtered = Boolean(params.q || params.prioridad || params.responsable || tipo || params.propiedad);

  // En la ficha de un contrato o propiedad, la propiedad es siempre la misma.
  const propertyCol = contractId || propertyId ? "hidden" : main ? "table-cell" : "hidden lg:table-cell";
  const list = result.data.length === 0 ? (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><MessageSquare /></EmptyMedia>
        <EmptyTitle>No hay solicitudes{main && !filtered ? ` ${estado!.label.toLowerCase()}` : " con estos filtros"}</EmptyTitle>
        <EmptyDescription>{filtered ? "Probá con otro estado o quitá algún filtro." : "Las consultas, mantenimientos y reclamos aparecen acá."}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  ) : (
    <>
      {/* Celular y tableta: lista de ítems (§4.3). */}
      <ItemGroup className={main ? "rounded-lg border bg-card lg:hidden" : "rounded-lg border bg-card md:hidden"}>
        {result.data.map((r, i) => (
          <div key={r.id}>
            {i > 0 && <ItemSeparator />}
            <Item asChild size="sm">
              <Link href={base + "/" + r.id} className="min-h-11">
                <ItemContent className="min-w-0">
                  <ItemTitle className="w-full truncate">{r.code} · {r.title}</ItemTitle>
                  <ItemDescription className="truncate">
                    {tipoSolicitud[r.type] ?? r.type} · {r.property}
                  </ItemDescription>
                </ItemContent>
                {main && <ItemContent><ItemDescription>{r.assignee ?? "Sin asignar"} · {r.follow_up ? formatDay(r.follow_up) : "Sin fecha"}</ItemDescription></ItemContent>}
                <ItemActions><Estado r={r} /></ItemActions>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </Item>
          </div>
        ))}
      </ItemGroup>
      {/* Escritorio: tabla con la fila completa clicable. */}
      <Card className={main ? "hidden py-0 lg:block" : "hidden py-0 md:block"}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">Código</TableHead>
              <TableHead>Asunto</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className={propertyCol}>Propiedad</TableHead>
              <TableHead className={main ? "" : "hidden xl:table-cell"}>{main ? "Responsable" : "Pedido por"}</TableHead>
              <TableHead>Prioridad</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">{main ? "Seguimiento" : "Última actividad"}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((r) => (
              <TableRow key={r.id} className="relative">
                <TableCell className="font-mono text-xs tabular-nums">{r.code}</TableCell>
                <TableCell className="max-w-64">
                  <Link href={base + "/" + r.id} className="font-medium after:absolute after:inset-0 hover:underline">
                    <span className="block truncate">{r.title}</span>
                  </Link>
                  {main && <span className="text-xs text-muted-foreground">{r.next_step}</span>}
                </TableCell>
                <TableCell>{tipoSolicitud[r.type] ?? r.type}</TableCell>
                <TableCell className={`max-w-44 truncate ${propertyCol}`}>{r.property}</TableCell>
                <TableCell className={main ? "max-w-36 truncate" : "hidden max-w-36 truncate xl:table-cell"}>{main ? r.assignee ?? "Sin asignar" : r.requester}</TableCell>
                <TableCell><Prioridad r={r} /></TableCell>
                <TableCell><Estado r={r} /></TableCell>
                <TableCell className="text-right tabular-nums">{main ? (r.follow_up ? formatDay(r.follow_up) : "Sin fecha") : formatDay(r.last_message_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );

  if (main) {
    return (
      <section className="min-w-0 space-y-6">
        <RentalPageHeader title="Solicitudes" description={total} primary={active ? <EditorSolicitud /> : undefined} />
        <div className="space-y-3">
          <StatusFilter label="Estado" param="estado" value={estado!.value} defaultValue="abiertas" options={ESTADOS.map(({ value, label }) => ({ value, label }))} />
          <StatusFilter label="Tipo" param="tipo" value={tipo ?? "todos"} defaultValue="todos" options={TIPOS} />
          <ListFilters
            search={{ placeholder: "Asunto, código, persona, DNI o propiedad", label: "Buscar solicitudes" }}
            selects={[
              { name: "prioridad", label: "Prioridad", options: [{ value: "", label: "Prioridad: todas" },
                ...Object.entries(prioridadSolicitud).map(([value, [label]]) => ({ value, label }))] },
              { name: "responsable", label: "Responsable", options: [{ value: "", label: "Responsable: todo el equipo" }, { value: "mias", label: "Asignadas a mí" }] },
            ]}
          />
        </div>
        {list}
        <Pager meta={result.meta} query={pagerQuery} path={base} />
      </section>
    );
  }
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <CardTitle>Solicitudes</CardTitle>
          <CardDescription>{total}</CardDescription>
        </div>
        {active && !slug && <EditorSolicitud slug={slug} contractId={contractId} propertyId={propertyId} className="h-11 md:h-9" />}
      </CardHeader>
      <CardContent className="space-y-4">
        {list}
        {slug && <Pager meta={result.meta} query={pagerQuery} path={base} />}
      </CardContent>
    </Card>
  );
}

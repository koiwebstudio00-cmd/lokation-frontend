import Link from "next/link";
import { ChevronRight, Info, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { notFound } from "next/navigation";
import { apiFetch, ApiError, getCurrentUser } from "@/lib/api";
import { portalRequest } from "@/lib/rental-portal";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetHeader } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Adjunto, ActualizarHilo, DatosSolicitud, EditorSolicitud } from "./solicitud-editor";
import { ListFilters } from "./list-filters";
import { RentalPageHeader } from "./page-header";
import { Pager } from "./pager";
import { StatusFilter } from "./status-filter";
import { type ListaSolicitudes, type Hilo, type Solicitud } from "@/lib/rental-requests";
import { estadoSolicitudBadge, formatDay, prioridadSolicitud, tipoSolicitud } from "@/lib/rental-labels";

export type Filtros = Record<string, string | undefined>;

/** Filtro de estado de la pantalla Solicitudes (plan §6.7) → parámetros de la API. */
const ESTADOS = [
  { value: "abiertas", label: "Abiertas", api: { status: "abiertas" } },
  { value: "esperan", label: "Esperan respuesta", api: { status: "abiertas", awaiting_team: "true" } },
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
    awaiting_team: estado && "awaiting_team" in estado.api ? estado.api.awaiting_team : params.pendientes,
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
  const propertyCol = contractId || propertyId ? "hidden" : main ? "hidden xl:table-cell" : "hidden lg:table-cell";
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
                  <ItemTitle className="w-full truncate">#{r.number} · {r.title}</ItemTitle>
                  <ItemDescription className="truncate">
                    {r.awaiting_team ? "Espera respuesta · " : ""}{tipoSolicitud[r.type] ?? r.type} · {r.property}
                  </ItemDescription>
                </ItemContent>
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
              <TableHead className="w-16">N.º</TableHead>
              <TableHead>Asunto</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className={propertyCol}>Propiedad</TableHead>
              <TableHead className="hidden xl:table-cell">Pedido por</TableHead>
              <TableHead>Prioridad</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Última actividad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.data.map((r) => (
              <TableRow key={r.id} className="relative">
                <TableCell className="tabular-nums">{r.number}</TableCell>
                <TableCell className="max-w-64">
                  <Link href={base + "/" + r.id} className="font-medium after:absolute after:inset-0 hover:underline">
                    <span className="block truncate">{r.title}</span>
                  </Link>
                  {r.awaiting_team && <span className="text-xs text-muted-foreground">Espera respuesta</span>}
                </TableCell>
                <TableCell>{tipoSolicitud[r.type] ?? r.type}</TableCell>
                <TableCell className={`max-w-44 truncate ${propertyCol}`}>{r.property}</TableCell>
                <TableCell className="hidden max-w-36 truncate xl:table-cell">{r.requester}</TableCell>
                <TableCell><Prioridad r={r} /></TableCell>
                <TableCell><Estado r={r} /></TableCell>
                <TableCell className="text-right tabular-nums">{formatDay(r.last_message_at)}</TableCell>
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
            search={{ placeholder: "Asunto o propiedad", label: "Buscar solicitudes" }}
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
        {active && <EditorSolicitud slug={slug} contractId={contractId} propertyId={propertyId} className="h-11 md:h-9" />}
      </CardHeader>
      <CardContent className="space-y-4">
        {list}
        {slug && <Pager meta={result.meta} query={pagerQuery} path={base} />}
      </CardContent>
    </Card>
  );
}
export async function Conversacion({
  id,
  slug,
}: {
  id: string;
  slug?: string;
}) {
  let hilo: Hilo;
  try {
    hilo = slug
      ? await portalRequest<Hilo>(slug, "/solicitudes/" + id, {
          authenticated: true,
        })
      : await apiFetch<Hilo>("/v1/rental-requests/" + id);
  } catch (e) {
    if (e instanceof ApiError && [400, 404].includes(e.status)) notFound();
    throw e;
  }
  const { item, messages } = hilo;
  const admin = !slug && (await getCurrentUser())?.rol === "admin";
  const team = admin
    ? (
        await apiFetch<{ data: { id: string; nombre: string; rol: string }[] }>(
          "/v1/users",
          { query: { estado: "activo" } },
        )
      ).data.filter((u) => ["admin", "agente"].includes(u.rol))
    : [];
  const files = messages.flatMap((m) => m.attachments);
  const details = (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la solicitud</CardTitle>
        <Button asChild variant="link">
          <Link href={"/alquileres/propiedades/" + item.property_id}>
            {item.property}
          </Link>
        </Button>
        {item.contract_id && (
          <Button asChild variant="link">
            <Link href={"/alquileres/contratos/" + item.contract_id}>
              Ver contrato
            </Link>
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <CardDescription>Pedido por {item.requester}</CardDescription>
        <DatosSolicitud item={item} users={team} />
        {files.map((f) => (
          <Adjunto key={f.id} file={f} />
        ))}
      </CardContent>
    </Card>
  );
  return (
    <section className="space-y-4">
      <ActualizarHilo />
      <Button asChild variant="ghost">
        <Link
          href={
            slug
              ? "/portal/" +
                slug +
                "/contratos/" +
                item.contract_id +
                "?seccion=solicitudes"
              : "/alquileres/solicitudes"
          }
        >
          Volver
        </Link>
      </Button>
      <h1 className="break-words text-2xl font-semibold">
        #{item.number} · {item.title}
      </h1>
      <div className="flex flex-wrap items-center gap-2">
        <Estado r={item} />
        <Badge variant="secondary">{tipoSolicitud[item.type] ?? item.type}</Badge>
        <Prioridad r={item} />
      {!slug && (
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="ml-auto h-11 lg:hidden">
              <Info /> Datos
            </Button>
          </SheetTrigger>
          <SheetContent className="overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Datos de la solicitud</SheetTitle>
            </SheetHeader>
            {details}
          </SheetContent>
        </Sheet>
      )}
      </div>
      <section
        className={
          slug ? "space-y-4" : "grid items-start gap-4 lg:grid-cols-[1fr_280px]"
        }
      >
        <Card>
          <CardContent className="space-y-4 pt-4">
            {messages.map((m, i) => (
              <section key={m.id} className="space-y-2">
                {(!i ||
                  messages[i - 1]!.created_at.slice(0, 10) !==
                    m.created_at.slice(0, 10)) && (
                  <CardDescription>
                    {new Date(m.created_at).toLocaleDateString("es-AR")}
                  </CardDescription>
                )}
                {m.kind==="evento"?<CardDescription className="text-center text-xs">{m.author} · {m.body}</CardDescription>:<Card
                  className={
                    m.internal ? "bg-[var(--status-warning-bg)] p-4" : "p-4"
                  }
                >
                  <CardDescription className="flex flex-wrap items-center gap-2"><Avatar className="size-7"><AvatarFallback>{m.author.split(/\s+/).slice(0,2).map(n=>n[0]).join("")}</AvatarFallback></Avatar>
                    {m.author}
                    {m.role ? " · " + m.role : ""} ·{" "}
                    {new Date(m.created_at).toLocaleTimeString("es-AR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {m.internal ? " · Nota interna · el cliente no la ve" : ""}
                  </CardDescription>
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {m.body}
                  </p>
                  {m.attachments.map((f) => (
                    <Adjunto key={f.id} file={f} slug={slug} />
                  ))}
                </Card>}
              </section>
            ))}
            {!["resuelta", "cancelada"].includes(item.status) && (
              <EditorSolicitud id={id} slug={slug} />
            )}
          </CardContent>
        </Card>
        {!slug && <aside className="hidden lg:block">{details}</aside>}
      </section>
    </section>
  );
}

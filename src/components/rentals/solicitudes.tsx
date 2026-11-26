import Link from "next/link";
import {Avatar,AvatarFallback} from "@/components/ui/avatar";
import Form from "next/form";
import { notFound } from "next/navigation";
import { apiFetch, ApiError, getCurrentUser } from "@/lib/api";
import { portalRequest } from "@/lib/rental-portal";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetHeader,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {RentalOptionPicker} from "./option-picker";
import { NativeSelect } from "@/components/ui/native-select";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Adjunto,
  ActualizarHilo,
  DatosSolicitud,
  EditorSolicitud,
  Opciones,
} from "./solicitud-editor";
import {
  estados,
  prioridades,
  tipos,
  tonoSolicitud,
  type ListaSolicitudes,
  type Hilo,
  type Solicitud,
} from "@/lib/rental-requests";

export type Filtros = Record<string, string | undefined>;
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
  const query = new URLSearchParams();
  for (const [name, val] of Object.entries({
    q: params.q,
    status: params.estado ?? "abiertas",
    priority: params.prioridad,
    type: params.tipo,
    assignee: params.responsable,
    contract_id: contractId ?? params.contrato,
    property_id: propertyId ?? params.propiedad,
    page: params.pagina,
    awaiting_team: params.pendientes,
  }))
    if (val) query.set(name, val);
  const result = slug
    ? await portalRequest<ListaSolicitudes>(slug, "/solicitudes?" + query, {
        authenticated: true,
      })
    : await apiFetch<ListaSolicitudes>("/v1/rental-requests?" + query);
  const base = (slug ? "/portal/" + slug : "/alquileres") + "/solicitudes";
  const link = (r: Solicitud) => (
    <Button asChild size="sm" variant="outline">
      <Link href={base + "/" + r.id}>Ver</Link>
    </Button>
  );
  const badge = (r: Solicitud) => (
    <StatusBadge tone={tonoSolicitud[r.status]}>
      {estados[r.status]}
    </StatusBadge>
  );
  const prioridad = (r: Solicitud) => (
    <StatusBadge
      tone={
        r.priority === "urgente"
          ? "danger"
          : r.priority === "alta"
            ? "warning"
            : "neutral"
      }
    >
      {prioridades[r.priority]}
    </StatusBadge>
  );
  const pageUrl = (n: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) p.set(k, v);
    p.set("pagina", String(n));
    return "?" + p;
  };
  return (
    <Card>
      <CardHeader>
        {propertyId || contractId ? (
          <CardTitle>Solicitudes</CardTitle>
        ) : (
          <h1 className="text-2xl font-semibold">Solicitudes</h1>
        )}
        <CardDescription>{result.meta.total} solicitudes</CardDescription>
        {active && (
          <EditorSolicitud
            slug={slug}
            contractId={contractId}
            propertyId={propertyId}
          />
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {!contractId && !propertyId && (
          <Form action={base} className="flex flex-wrap gap-2"><RentalOptionPicker kind="managed" optional name="propiedad" title="Filtrar por propiedad" initial={params.propiedad?{id:params.propiedad,label:"Propiedad seleccionada"}:undefined}/>
            <Input
              name="q"
              defaultValue={params.q}
              placeholder="Buscar por asunto o propiedad"
              aria-label="Buscar solicitudes"
              className="max-w-xs"
            />
            <NativeSelect
              name="estado"
              aria-label="Estado"
              defaultValue={params.estado ?? "abiertas"}
            >
              <Opciones
                values={{
                  abiertas: "Abiertas",
                  "": "Todos los estados",
                  ...estados,
                }}
              />
            </NativeSelect>
            <NativeSelect
              name="tipo"
              aria-label="Tipo"
              defaultValue={params.tipo ?? ""}
            >
              <Opciones values={{ "": "Todos los tipos", ...tipos }} />
            </NativeSelect>
            <NativeSelect
              name="prioridad"
              aria-label="Prioridad"
              defaultValue={params.prioridad ?? ""}
            >
              <Opciones
                values={{ "": "Todas las prioridades", ...prioridades }}
              />
            </NativeSelect>
            <NativeSelect
              name="responsable"
              aria-label="Responsable"
              defaultValue={params.responsable ?? ""}
            >
              <Opciones values={{ "": "Todo el equipo", mias: "Mías" }} />
            </NativeSelect>
            <Button>Filtrar</Button>
          </Form>
        )}
        {result.data.length === 0 ? (
          <Card className="border-dashed p-8 text-center text-sm text-muted-foreground">
            No hay solicitudes con estos filtros.
          </Card>
        ) : (
          <>
            <section className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    {[
                      "N.º",
                      "Asunto",
                      "Tipo",
                      "Propiedad",
                      "Pedido por",
                      "Prioridad",
                      "Estado",
                      "Última actividad",
                      "",
                    ].map((t) => (
                      <TableHead key={t}>{t}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {result.data.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.number}</TableCell>
                      <TableCell>
                        {r.awaiting_team && (
                          <Badge variant="secondary">Espera respuesta</Badge>
                        )}{" "}
                        {r.title}
                      </TableCell>
                      <TableCell>{tipos[r.type]}</TableCell>
                      <TableCell>{r.property}</TableCell>
                      <TableCell>{r.requester}</TableCell>
                      <TableCell>{prioridad(r)}</TableCell>
                      <TableCell>{badge(r)}</TableCell>
                      <TableCell>
                        {new Date(r.last_message_at).toLocaleDateString(
                          "es-AR",
                        )}
                      </TableCell>
                      <TableCell>{link(r)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </section>
            <section className="grid gap-3 md:hidden">
              {result.data.map((r) => (
                <Card key={r.id} className="p-4">
                  <CardTitle>
                    #{r.number} · {r.title}
                  </CardTitle>
                  <CardDescription>{r.property}</CardDescription>
                  {prioridad(r)} {badge(r)} {link(r)}
                </Card>
              ))}
            </section>
          </>
        )}
        {result.meta.total > result.meta.limit && (
          <nav aria-label="Páginas de solicitudes">
            {result.meta.page > 1 && (
              <Button asChild variant="ghost">
                <Link href={pageUrl(result.meta.page - 1)}>Anterior</Link>
              </Button>
            )}
            {result.meta.page * result.meta.limit < result.meta.total && (
              <Button asChild variant="ghost">
                <Link href={pageUrl(result.meta.page + 1)}>Siguiente</Link>
              </Button>
            )}
          </nav>
        )}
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
      <h1 className="text-2xl font-semibold">
        #{item.number} · {item.title}
      </h1>
      <StatusBadge tone={tonoSolicitud[item.status]}>
        {estados[item.status]}
      </StatusBadge>{" "}
      <Badge variant="secondary">
        {tipos[item.type]} · {prioridades[item.priority]}
      </Badge>
      {!slug && (
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="lg:hidden">
              Detalles
            </Button>
          </SheetTrigger>
          <SheetContent className="overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Detalles</SheetTitle>
            </SheetHeader>
            {details}
          </SheetContent>
        </Sheet>
      )}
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

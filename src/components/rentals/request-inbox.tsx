/**
 * Solicitudes como bandeja de conversaciones (plan 2 §3.4).
 * - `RequestInbox`: lista de conversaciones con búsqueda y filtros.
 * - `RequestChat`: hilo con el inquilino, entrada de mensajes y panel lateral
 *   (contacto del inquilino y del propietario, datos de la solicitud, otras
 *   solicitudes de la persona y archivos).
 * El mismo hilo se usa en el portal del inquilino, sin panel ni notas.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, FileStack, Info, Lock, Mail, MessageSquare, MessagesSquare, Paperclip, Phone, X } from "lucide-react";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { portalRequest } from "@/lib/rental-portal";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { estadoSolicitudBadge, prioridadSolicitud, tipoSolicitud, tipoSolicitudTone, toneSoft, type Tone } from "@/lib/rental-labels";
import type { Contacto, Hilo, ListaSolicitudes, Solicitud } from "@/lib/rental-requests";
import { FiltersDialog } from "./filters-dialog";
import { ListFilters } from "./list-filters";
import { Pager } from "./pager";
import { RequestAttachment } from "./request-attachment";
import { RequestComposer } from "./request-composer";
import { ChatScroll, MarkRead } from "./request-live";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "./responsive-dialog";
import { ActualizarHilo, DatosSolicitud } from "./solicitud-editor";
import { StatusFilter } from "./status-filter";

export type InboxParams = Record<string, string | undefined>;

/** Equipo para el filtro «Responsable» (solo Admin). */
export async function inboxUsers() {
  const me = await getCurrentUser();
  if (me?.rol !== "admin") return [];
  const { data } = await apiFetch<{ data: { id: string; nombre: string; rol: string }[] }>("/v1/users", { query: { estado: "activo" } });
  return data.filter((u) => ["admin", "agente"].includes(u.rol));
}

const ESTADOS = [
  { value: "abiertas", label: "Abiertas", api: { status: "abiertas" } },
  { value: "esperan", label: "Esperan respuesta", api: { status: "abiertas", awaiting_team: "true" } },
  { value: "resueltas", label: "Resueltas", api: { status: "resuelta" } },
  { value: "canceladas", label: "Canceladas", api: { status: "cancelada" } },
] as const;

const TYPE_TONE: Record<string, Tone> = { consulta: "info", reparacion: "warning", reclamo: "danger", otro: "neutral" };
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((n) => n[0]!.toUpperCase()).join("") || "?";
const AR = "America/Argentina/Buenos_Aires";
function when(value: string) {
  const date = new Date(value);
  const day = (d: Date) => d.toLocaleDateString("es-AR", { timeZone: AR });
  if (day(date) === day(new Date())) return date.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: AR });
  return date.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", timeZone: AR });
}
const dayLabel = (value: string) => new Date(value).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", timeZone: AR });
const time = (value: string) => new Date(value).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: AR });

function TypeBadge({ type }: { type: string }) {
  return <Badge variant={tipoSolicitudTone[type] ?? "neutral"}>{tipoSolicitud[type] ?? type}</Badge>;
}
function StateBadge({ item }: { item: Solicitud }) {
  if (item.awaiting_team && !["resuelta", "cancelada"].includes(item.status)) return <Badge variant="warning">Espera respuesta</Badge>;
  const [label, variant] = estadoSolicitudBadge[item.status] ?? [item.status, "neutral" as const];
  return <Badge variant={variant}>{label}</Badge>;
}
function PersonAvatar({ name, type, className }: { name: string; type: string; className?: string }) {
  return (
    <Avatar className={cn("size-10", className)}>
      <AvatarFallback className={cn("text-xs font-semibold", toneSoft[TYPE_TONE[type] ?? "neutral"])}>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

function apiQuery(params: InboxParams) {
  const estado = ESTADOS.find((e) => e.value === params.estado) ?? ESTADOS[0];
  const query: Record<string, string | undefined> = {
    status: estado.api.status,
    awaiting_team: "awaiting_team" in estado.api ? estado.api.awaiting_team : undefined,
    type: params.tipo && params.tipo in tipoSolicitud ? params.tipo : undefined,
    priority: params.prioridad,
    assignee: params.responsable,
    person_id: params.persona,
    q: params.q,
    page: params.page,
    limit: "30",
  };
  return { estado, query };
}
const keep = (params: InboxParams) =>
  new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => Boolean(e[1]) && e[0] !== "page")).toString();

/** Bandeja: búsqueda, filtros y lista de conversaciones. */
export async function RequestInbox({ params, selectedId, users = [] }: {
  params: InboxParams; selectedId?: string; users?: { id: string; nombre: string }[];
}) {
  const { estado, query } = apiQuery(params);
  const result = await apiFetch<ListaSolicitudes>("/v1/rental-requests", { query });
  const qs = keep(params);
  const person = params.persona ? result.data.find((r) => r.requester_id === params.persona)?.requester : null;
  const filtered = Boolean(params.q || params.tipo || params.prioridad || params.responsable || params.persona);
  return (
    <div className="flex min-h-0 flex-col">
      <div className="space-y-2 border-b p-3">
        {/* Como una bandeja de chat: buscador y «Filtros» arriba, estados como chips. */}
        <div className="flex items-center gap-1">
          <div className="min-w-0 flex-1">
            <ListFilters rounded searchClassName="min-w-0 w-full"
              search={{ placeholder: "Nombre, DNI o propiedad", label: "Buscar solicitudes por nombre, DNI o propiedad" }} />
          </div>
          <FiltersDialog groups={[
            { name: "tipo", label: "Tipo", icon: "tag", options: [{ value: "", label: "Todos los tipos" },
              ...Object.entries(tipoSolicitud).map(([value, label]) => ({ value, label }))] },
            { name: "prioridad", label: "Prioridad", icon: "flag", options: [{ value: "", label: "Todas" },
              ...Object.entries(prioridadSolicitud).map(([value, [label]]) => ({ value, label }))] },
            // Responsable: solo el Admin elige a otra persona del equipo.
            { name: "responsable", label: "Responsable", icon: "user", options: [{ value: "", label: "Todo el equipo" },
              { value: "mias", label: "Asignadas a mí" }, ...users.map((u) => ({ value: u.id, label: u.nombre }))] },
          ]} />
        </div>
        <StatusFilter appearance="chips" label="Estado" param="estado" value={estado.value} defaultValue="abiertas"
          options={ESTADOS.map(({ value, label }) => ({ value, label }))} />
        {params.persona && (
          <div className="flex items-center gap-2 text-sm">
            <span className="min-w-0 truncate">Solicitudes de <strong>{person ?? "esta persona"}</strong></span>
            <Button asChild variant="ghost" size="icon" className="size-8" aria-label="Quitar el filtro por persona">
              <Link href={`/alquileres/solicitudes?${keep({ ...params, persona: undefined })}`}><X /></Link>
            </Button>
          </div>
        )}
      </div>
      {result.data.length === 0 ? (
        <Empty className="m-3 border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquare /></EmptyMedia>
            <EmptyTitle>{filtered ? "No hay solicitudes con estos filtros" : `No hay solicitudes ${estado.label.toLowerCase()}`}</EmptyTitle>
            <EmptyDescription>Las consultas, mantenimientos y reclamos de los inquilinos llegan acá.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <nav aria-label="Conversaciones" className="min-h-0 flex-1 overflow-y-auto">
          <ul className="divide-y">
            {result.data.map((r) => {
              const last = r.last_message;
              const preview = last
                ? (last.kind === "evento" ? "· " : !last.fromClient ? (last.internal ? "Nota: " : "Vos: ") : "") +
                  (last.body || (last.attachments ? `${last.attachments === 1 ? "Archivo" : `${last.attachments} archivos`}` : ""))
                : "";
              const active = r.id === selectedId;
              return (
                <li key={r.id}>
                  <Link href={`/alquileres/solicitudes/${r.id}${qs ? `?${qs}` : ""}`} aria-current={active ? "page" : undefined}
                    className={cn("flex gap-3 px-3 py-3 transition-colors hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-none",
                      active && "bg-accent")}>
                    <PersonAvatar name={r.requester} type={r.type} />
                    <span className="min-w-0 flex-1 space-y-0.5">
                      <span className="flex items-baseline gap-2">
                        <span className={cn("min-w-0 flex-1 truncate text-sm", r.unread ? "font-semibold" : "font-medium")}>{r.requester}</span>
                        <span className={cn("shrink-0 text-xs tabular-nums", r.unread ? "font-medium text-primary" : "text-muted-foreground")}>
                          {when(r.last_message_at)}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="font-mono">{r.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{tipoSolicitud[r.type] ?? r.type}</span>
                        {r.priority === "urgente" && <Badge variant="destructive" className="px-1.5 py-0 text-[10px]">Urgente</Badge>}
                      </span>
                      <span className="flex items-center gap-2">
                        <span className={cn("min-w-0 flex-1 truncate text-sm", r.unread ? "text-foreground" : "text-muted-foreground")}>
                          {last?.attachments ? <Paperclip className="mr-1 inline size-3.5" aria-hidden="true" /> : null}
                          {preview || r.title}
                        </span>
                        {r.unread && <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-label="Sin leer" />}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="p-3">
            <Pager meta={result.meta} query={Object.fromEntries(new URLSearchParams(qs))} path={selectedId ? `/alquileres/solicitudes/${selectedId}` : "/alquileres/solicitudes"} />
          </div>
        </nav>
      )}
    </div>
  );
}

function ContactCard({ title, person, href }: { title: string; person: Contacto | null | undefined; href?: string }) {
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{title}</h3>
      {person ? (
        <div className="space-y-1 text-sm">
          {href ? <Link href={href} className="font-medium hover:underline">{person.nombre}</Link> : <p className="font-medium">{person.nombre}</p>}
          {person.telefono && (
            <a href={`tel:${person.telefono.replace(/[^\d+]/g, "")}`} className="flex min-h-9 items-center gap-2 hover:underline">
              <Phone className="size-4 text-muted-foreground" />{person.telefono}
            </a>
          )}
          {person.email && (
            <a href={`mailto:${person.email}`} className="flex min-h-9 min-w-0 items-center gap-2 hover:underline">
              <Mail className="size-4 shrink-0 text-muted-foreground" /><span className="truncate">{person.email}</span>
            </a>
          )}
        </div>
      ) : <p className="text-sm text-muted-foreground">Sin datos</p>}
    </section>
  );
}

function SidePanel({ hilo, users }: { hilo: Hilo; users: { id: string; nombre: string }[] }) {
  const { item } = hilo;
  const clientFiles = (hilo.files ?? []).filter((f) => f.from_client);
  return (
    <div className="space-y-5">
      <ContactCard title="Inquilino" person={hilo.contacts?.tenant} href={hilo.contacts?.tenant ? `/alquileres/personas/${hilo.contacts.tenant.id}` : undefined} />
      <ContactCard title="Propietario" person={hilo.contacts?.owner} href={hilo.contacts?.owner ? `/alquileres/personas/${hilo.contacts.owner.id}` : undefined} />
      <Separator />
      <section className="space-y-3">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Solicitud</h3>
        <dl className="grid grid-cols-2 gap-2 text-sm">
          <dt className="text-muted-foreground">Código</dt><dd className="font-mono">{item.code}</dd>
          <dt className="text-muted-foreground">Tipo</dt><dd><TypeBadge type={item.type} /></dd>
          {item.created_at && (<><dt className="text-muted-foreground">Fecha</dt>
            <dd className="tabular-nums">{new Date(item.created_at).toLocaleDateString("es-AR", { timeZone: AR })}</dd></>)}
          {item.contract_id && (<><dt className="text-muted-foreground">Alquiler</dt>
            <dd className="min-w-0"><Link href={`/alquileres/contratos/${item.contract_id}`} className="block truncate hover:underline">{item.property}</Link></dd></>)}
        </dl>
        <DatosSolicitud item={item} users={users} />
      </section>
      <Separator />
      <section className="space-y-2">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Otras solicitudes</h3>
        {hilo.requesterId && (hilo.others ?? 0) > 0 ? (
          <Button asChild variant="outline" className="w-full justify-between">
            <Link href={`/alquileres/solicitudes?estado=abiertas&persona=${hilo.requesterId}`}>
              <span className="flex items-center gap-2"><FileStack />{hilo.others} {hilo.others === 1 ? "solicitud más" : "solicitudes más"}</span>
              <ChevronRight />
            </Link>
          </Button>
        ) : <p className="text-sm text-muted-foreground">Es la única solicitud de esta persona.</p>}
      </section>
      <Separator />
      <section className="space-y-2">
        <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Archivos del inquilino ({clientFiles.length})</h3>
        {clientFiles.length ? (
          <div className="flex flex-wrap gap-2">
            {clientFiles.map((f) => <RequestAttachment key={f.id} file={f} compact />)}
          </div>
        ) : <p className="text-sm text-muted-foreground">Todavía no envió archivos.</p>}
      </section>
    </div>
  );
}

/** Hilo de la solicitud, para el equipo (con panel lateral) o el portal (`slug`). */
export async function RequestChat({ id, slug, params = {}, backHref }: { id: string; slug?: string; params?: InboxParams; backHref?: string }) {
  let hilo: Hilo;
  try {
    hilo = slug
      ? await portalRequest<Hilo>(slug, "/solicitudes/" + id, { authenticated: true })
      : await apiFetch<Hilo>("/v1/rental-requests/" + id);
  } catch (e) {
    if (e instanceof ApiError && [400, 404].includes(e.status)) notFound();
    throw e;
  }
  const { item, messages } = hilo;
  const staff = !slug;
  const me = staff ? await getCurrentUser() : null;
  const users = me?.rol === "admin"
    ? (await apiFetch<{ data: { id: string; nombre: string; rol: string }[] }>("/v1/users", { query: { estado: "activo" } })).data
        .filter((u) => ["admin", "agente"].includes(u.rol))
    : [];
  const closed = ["resuelta", "cancelada"].includes(item.status);
  const qs = keep(params);
  const back = backHref ?? (slug
    ? `/portal/${slug}/contratos/${item.contract_id}?seccion=solicitudes`
    : `/alquileres/solicitudes${qs ? `?${qs}` : ""}`);
  const panel = staff ? <SidePanel hilo={hilo} users={users} /> : null;

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      <ActualizarHilo />
      {staff && <MarkRead id={id} count={messages.length} />}
      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-label={`Conversación ${item.code}`}>
        <header className="flex items-center gap-3 border-b p-3">
          <Button asChild variant="ghost" size="icon" className={cn("size-11 shrink-0", staff && "lg:hidden")} aria-label="Volver a la bandeja">
            <Link href={back}><ArrowLeft /></Link>
          </Button>
          <PersonAvatar name={item.requester} type={item.type} className="max-sm:hidden" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold">{staff ? item.requester : item.title}</h1>
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span className="font-mono">{item.code}</span>
              <TypeBadge type={item.type} />
              <StateBadge item={item} />
            </div>
            {staff && <p className="truncate text-xs text-muted-foreground">{item.title}</p>}
          </div>
          {panel && (
            <ResponsiveDialog desktop="sheet">
              <ResponsiveDialogTrigger asChild>
                <Button variant="outline" size="icon" className="size-11 shrink-0 xl:hidden md:size-9" aria-label="Datos de la solicitud"><Info /></Button>
              </ResponsiveDialogTrigger>
              <ResponsiveDialogContent>
                <ResponsiveDialogHeader>
                  <ResponsiveDialogTitle>{item.code}</ResponsiveDialogTitle>
                  <ResponsiveDialogDescription>{item.title}</ResponsiveDialogDescription>
                </ResponsiveDialogHeader>
                <ResponsiveDialogBody>{panel}</ResponsiveDialogBody>
              </ResponsiveDialogContent>
            </ResponsiveDialog>
          )}
        </header>
        <ChatScroll count={messages.length} className="min-h-0 flex-1 space-y-3 bg-muted/30 p-3 sm:p-4">
          {messages.map((m, i) => {
            const newDay = !i || dayLabel(messages[i - 1]!.created_at) !== dayLabel(m.created_at);
            const mine = staff ? !m.role : Boolean(m.role);
            return (
              <div key={m.id} className="space-y-3">
                {newDay && (
                  <div className="flex justify-center">
                    <span className="rounded-full bg-background px-3 py-1 text-xs text-muted-foreground shadow-xs first-letter:uppercase">{dayLabel(m.created_at)}</span>
                  </div>
                )}
                {m.kind === "evento" ? (
                  <p className="text-center text-xs text-muted-foreground">{m.author} · {m.body} · {time(m.created_at)}</p>
                ) : (
                  <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[85%] space-y-2 rounded-2xl px-3.5 py-2.5 shadow-xs sm:max-w-[75%]",
                      m.internal ? "border border-dashed border-status-warning-solid bg-status-warning-bg text-status-warning-fg"
                        : mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-background")}>
                      {(!mine || m.internal) && (
                        <p className={cn("flex items-center gap-1 text-xs font-medium", !m.internal && "text-primary")}>
                          {m.internal && <Lock className="size-3" />}
                          {m.author}{m.role ? ` · ${m.role}` : ""}{m.internal ? " · nota interna" : ""}
                        </p>
                      )}
                      {m.body && <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>}
                      {m.attachments.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {m.attachments.map((f) => <RequestAttachment key={f.id} file={f} slug={slug} />)}
                        </div>
                      )}
                      <p className={cn("text-right text-[11px] tabular-nums", mine && !m.internal ? "text-primary-foreground/80" : "text-muted-foreground")}>
                        {mine && !m.internal && staff ? `${m.author} · ` : ""}{time(m.created_at)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </ChatScroll>
        {closed ? (
          <p className="border-t p-4 text-center text-sm text-muted-foreground">
            La solicitud está {item.status === "resuelta" ? "resuelta" : "cancelada"}.{staff ? " Para seguir la conversación, cambiá el estado." : " Si necesitás algo más, abrí una solicitud nueva."}
          </p>
        ) : (
          <RequestComposer id={id} slug={slug} staff={staff} />
        )}
      </section>
      {panel && <aside className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l p-4 xl:flex" aria-label="Datos de la solicitud">{panel}</aside>}
    </div>
  );
}

/** Columna central vacía de la bandeja en escritorio. */
export function InboxPlaceholder() {
  return (
    <div className="flex flex-1 items-center justify-center bg-muted/30 p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><MessagesSquare /></EmptyMedia>
          <EmptyTitle>Elegí una conversación</EmptyTitle>
          <EmptyDescription>Las solicitudes sin leer tienen un punto. Respondé desde acá con texto, fotos, documentos o audio.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  );
}

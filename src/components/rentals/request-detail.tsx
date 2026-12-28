import { ArrowLeft, BookUser, CircleCheck, ClipboardList, FileText, Flag, History, ListChecks, LockKeyhole, Paperclip, ReceiptText, Wallet, Wrench, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { portalRequest } from "@/lib/rental-portal";
import { estados, prioridades, tipos, type Hilo } from "@/lib/rental-requests";
import { estadoSolicitudBadge, formatDay, formatDayTime, formatMoney, prioridadSolicitud, tipoSolicitudTone, toneSoft, type Tone } from "@/lib/rental-labels";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { DatosSolicitud, EditorSolicitud } from "./solicitud-editor";
import { RequestAttachment } from "./request-attachment";
import { PersonContactActions } from "./person-contact-actions";

type RecordRow = Hilo["messages"][number];

function Panel({title, children, action, icon: Icon, tone}: {title:string; children:ReactNode; action?:ReactNode; icon:LucideIcon; tone:Tone}) {
  return <Card><CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
    <CardTitle className="flex min-w-0 items-center gap-2.5"><span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${toneSoft[tone]}`}><Icon aria-hidden className="size-4" /></span>{title}</CardTitle>{action}</CardHeader><CardContent className="space-y-4">{children}</CardContent></Card>;
}

function RecordItem({row, slug}: {row:RecordRow; slug?:string}) {
  return <div className="space-y-1 border-b pb-3 last:border-0 last:pb-0">
    <p className="whitespace-pre-wrap break-words">{row.body}</p>
    {row.entry?.section === "avance" && row.entry.status && <Badge variant={estadoSolicitudBadge[row.entry.status][1]}>{estados[row.entry.status]}</Badge>}
    {row.entry?.next_step && <p>Tarea programada · {row.entry.next_step}</p>}
    {row.entry?.follow_up && <p>Seguimiento · {formatDay(row.entry.follow_up)}</p>}
    {row.entry?.reason && <p>{row.entry.reason}</p>}
    <p className="text-sm text-muted-foreground">{row.author} · {formatDayTime(row.created_at)}
      {row.entry?.section === "avance" && !slug && (row.internal ? " · Interno" : " · Compartido en el portal")}</p>
    {row.attachments.map(f => <RequestAttachment key={f.id} file={f} slug={slug}/>)}
  </div>;
}

function Work({work, rows, id, closed}: {work:RecordRow; rows:RecordRow[]; id:string; closed:boolean}) {
  const related = rows.filter(m => m.entry?.work_id === work.id);
  const selections = related.filter(m => m.entry?.section === "seleccion");
  const selected = selections.at(-1)?.entry?.quote_id;
  const quote = related.find(m => m.id === selected);
  return <Panel title={work.body} icon={Wrench} tone="neutral">
    <p className="text-sm text-muted-foreground">{work.author} · {formatDayTime(work.created_at)}</p>
    {work.attachments.map(f => <RequestAttachment key={f.id} file={f}/>)}
    {related.map(row => {
      const entry = row.entry!;
      if (entry.section === "seleccion") return <div key={row.id}><Badge variant="secondary">Elección · {related.find(q => q.id === entry.quote_id)?.entry?.provider}</Badge><RecordItem row={row}/></div>;
      const expense = entry.section === "gasto";
      return <Card key={row.id}><CardHeader><CardTitle className="flex items-center gap-2">{expense ? <ReceiptText aria-hidden className="size-4 text-status-warning-fg"/> : <FileText aria-hidden className="size-4 text-status-info-fg"/>}{expense ? "Gasto" : "Presupuesto"} · {entry.provider}</CardTitle>
        {selected === row.id && <Badge variant="success"><CircleCheck aria-hidden/>Seleccionado</Badge>}</CardHeader>
        <CardContent className="space-y-2"><p className="font-semibold">{formatMoney(entry.currency!,entry.amount!)}</p>
        <p className="text-sm text-muted-foreground">{entry.date && formatDay(entry.date) + " · "}A cargo de {entry.payer?.replaceAll("_"," ")}</p>
        {expense && <p>{entry.quote_id ? "Según presupuesto de " + related.find(q => q.id === entry.quote_id)?.entry?.provider : "Gasto directo"}</p>}
        <RecordItem row={row}/>
        {!closed && !expense && selected !== row.id && <EditorSolicitud id={id} section="seleccion" workId={work.id} quoteId={row.id}/>}</CardContent></Card>;
    })}
    {!closed && <div className="flex flex-wrap gap-2"><EditorSolicitud id={id} section="presupuesto" workId={work.id}/>
      <EditorSolicitud id={id} section="gasto" workId={work.id} quoteId={selected} defaults={quote?.entry ?? undefined}/></div>}
  </Panel>;
}

async function staffUsers() {
  const me = await getCurrentUser();
  if (me?.rol !== "admin") return [];
  const {data} = await apiFetch<{data:{id:string;nombre:string;rol:string}[]}>("/v1/users",{query:{estado:"activo"}});
  return data.filter(u => ["admin","agente"].includes(u.rol));
}

export async function RequestDetail({id,slug}: {id:string;slug?:string}) {
  let result: Hilo;
  try {
    result = slug ? await portalRequest<Hilo>(slug, "/solicitudes/"+id, {authenticated:true}) : await apiFetch<Hilo>("/v1/rental-requests/"+id);
  } catch (e) {
    if (e instanceof ApiError && [400,403,404].includes(e.status)) notFound();
    throw e;
  }
  const {item,messages,contacts} = result;
  const closed = ["resuelta","cancelada"].includes(item.status);
  const bySection = (section:string) => messages.filter(m => m.entry?.section === section);
  const records = (rows:RecordRow[], empty:string) => rows.length ? rows.map(m => <RecordItem key={m.id} row={m} slug={slug}/>) : <p className="text-sm text-muted-foreground">{empty}</p>;
  const back = slug ? "/portal/"+slug+(item.contract_id ? "/contratos/"+item.contract_id+"?seccion=solicitudes" : "") : "/alquileres/solicitudes";
  const legacy = messages.filter(m => !m.entry?.section);
  const initial = legacy[0];
  const original = bySection("pedido")[0] ?? (!item.description && initial?.kind === "mensaje" && !initial.internal &&
    (initial.author === item.requester || (item.created_at && Math.abs(Date.parse(initial.created_at) - Date.parse(item.created_at)) < 2000)) ? initial : undefined);
  const notes = messages.filter(m => ["nota","informacion"].includes(m.entry?.section ?? "") ||
    (!m.entry?.section && m.kind === "mensaje" && m.internal && m.id !== original?.id));
  const activity = messages.filter(m => ["gestion","avance"].includes(m.entry?.section ?? "") ||
    (!m.entry?.section && m.id !== original?.id && (!m.internal || m.kind === "evento"))).reverse();
  return <section className="min-w-0 space-y-5">
    <Button variant="link" asChild className="px-0"><Link href={back}><ArrowLeft aria-hidden />Volver {slug ? "al contrato" : "a solicitudes"}</Link></Button>
    <header className="space-y-2"><p className="text-sm text-muted-foreground"><span className="font-mono">{item.code}</span> · {item.property}</p>
      <h1 className="text-2xl font-semibold">{item.title}</h1><div className="flex flex-wrap gap-2"><Badge variant={tipoSolicitudTone[item.type]}>{tipos[item.type]}</Badge><Badge variant={estadoSolicitudBadge[item.status][1]}>{estados[item.status]}</Badge><Badge variant={prioridadSolicitud[item.priority][1]}><Flag aria-hidden/>Prioridad {prioridades[item.priority].toLowerCase()}</Badge></div>
    </header>
    <div className={slug ? "space-y-4" : "grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]"}>
      <Panel title="Solicitud del cliente" icon={ClipboardList} tone="info">
        <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">{original?.body || item.description || item.title}</p>
        {original && original.attachments.length > 0 && <div className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-medium"><Paperclip aria-hidden className="size-4 text-muted-foreground"/>Pruebas del pedido</h3>
          {original.attachments.map(f => <RequestAttachment key={f.id} file={f} slug={slug}/>)}
        </div>}
        <Separator />
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Quién lo solicitó</dt><dd className="font-medium">{item.requester}</dd></div>
          {!slug && <div><dt className="text-muted-foreground">Registro de la solicitud</dt><dd className="font-medium">{item.registered_by || (original?.role ? "Ingresó por el portal" : original?.author === "Martina" ? "Martina, desde el chat" : "Autor sin identificar")}</dd>
            {item.created_at && <dd>{formatDayTime(item.created_at)}</dd>}</div>}
        </dl>
      </Panel>
      {!slug && contacts && (contacts.tenant || contacts.owner) && <Panel title="Contactos del contrato" icon={BookUser} tone="info">
        {([["Inquilino",contacts.tenant],["Propietario",contacts.owner]] as const).map(([role,p]) => p && <Item key={role} variant="outline" className="items-start">
          <ItemMedia><Avatar><AvatarFallback className={role === "Inquilino" ? toneSoft.info : toneSoft.neutral}>{p.nombre.split(/\s+/).slice(0,2).map(n => n[0]).join("")}</AvatarFallback></Avatar></ItemMedia>
          <ItemContent className="min-w-0"><ItemDescription>{role}</ItemDescription>
            <ItemTitle>{p.nombre}</ItemTitle><PersonContactActions name={p.nombre} contact={p}/>
          </ItemContent></Item>)}
      </Panel>}
    </div>
    {!slug && <Panel title="Estado actual" icon={ListChecks} tone="info" action={<DatosSolicitud key={[item.status,item.follow_up,item.next_step,item.assignee_user_id,item.priority].join("/")} item={item} users={await staffUsers()}/>}>
      <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div><dt className="text-muted-foreground">Responsable</dt><dd>{item.assignee || "Sin asignar"}</dd></div>
        <div><dt className="text-muted-foreground">Estado</dt><dd>{estados[item.status]}</dd></div>
        <div><dt className="text-muted-foreground">Tarea pendiente</dt><dd>{item.next_step || "Sin tarea programada"}</dd></div>
        <div><dt className="text-muted-foreground">Fecha para retomar</dt><dd>{item.follow_up ? formatDay(item.follow_up) : "Sin fecha"}</dd></div>
      </dl>
    </Panel>}
    {!slug && <>
      <Panel title="Notas internas y adjuntos" icon={LockKeyhole} tone="warning" action={!closed && <EditorSolicitud id={id} section="nota"/>}>
        {records(notes,"Sin notas internas.")}
      </Panel>
      <Panel title="Trabajos, presupuestos y gastos" icon={Wallet} tone="success" action={!closed && <EditorSolicitud id={id} section="elemento"/>}>
        {bySection("trabajo").length ? bySection("trabajo").map(work => <Work key={work.id} work={work} rows={messages} id={id} closed={closed}/>) : <p className="text-sm text-muted-foreground">Sin presupuestos ni gastos registrados.</p>}
            {(item.provider_name || item.provider_phone || item.cost != null || item.cost_payer) && <div><h3 className="font-medium">Datos de costo anteriores</h3><p>{[item.provider_name,item.provider_phone,item.cost == null ? null : formatMoney(item.cost_currency ?? "ARS",item.cost),item.cost_payer].filter(Boolean).join(" · ")}</p></div>}
      </Panel>
    </>}
    <Panel title="Actividad registrada" icon={History} tone="neutral" action={!slug && !closed && <EditorSolicitud id={id} section="avance"/>}>
      {records(activity,"Todavía no se registraron avances.")}
    </Panel>
  </section>;
}

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Bot, ChevronLeft } from "lucide-react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { ShareTask } from "@/components/tasks/share-task";
import { TaskActions } from "@/components/tasks/task-actions";
import { TaskEditor } from "@/components/tasks/task-editor";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { formatDay, todayAR } from "@/lib/rental-labels";
import { abierta, CONTACTOS, ESTADOS_TAREA, PRIORIDADES, propiedadDe, vencimiento, type Contacto, type EstadoTarea, type EventoTarea, type Miembro, type Prioridad, type Tarea } from "@/lib/tareas";
import { cn, formatDateTime, waLink } from "@/lib/utils";

export const metadata = { title: "Tarea — Cubiko AI" };

function evento({ accion, detalle, autor }: EventoTarea) {
  const quien = autor ?? "Cubiko", d = detalle ?? "";
  switch (accion) {
    case "creada": return autor ? `${autor} la creó` : "Martina la anotó";
    case "estado": return `${quien} la marcó como ${ESTADOS_TAREA[d as EstadoTarea].label.toLowerCase()}`;
    case "prioridad": return `${quien} cambió la prioridad a ${PRIORIDADES[d as Prioridad].label.toLowerCase()}`;
    case "responsable": return `${quien} se la asignó a ${d}`;
    case "vencimiento": return d ? `${quien} la puso para el ${formatDay(d)}` : `${quien} le quitó la fecha`;
    case "compartida": return `${quien} se la pasó a ${d} por WhatsApp`;
    default: return `${quien} editó los datos`;
  }
}

export default async function TareaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  if (!me || !["admin", "agente", "community"].includes(me.rol)) redirect("/");
  const admin = me.rol === "admin";
  const [{ task: t, historial, contactos }, equipo] = await Promise.all([
    apiFetch<{ task: Tarea; historial: EventoTarea[]; contactos: Contacto[] }>(`/v1/tasks/${encodeURIComponent(id)}`)
      .catch((error) => { if (error instanceof ApiError && [400, 404].includes(error.status)) notFound(); throw error; }),
    admin ? apiFetch<{ data: Miembro[] }>("/v1/users", { query: { estado: "activo" } }) : { data: [] }
  ]);
  const propiedad = propiedadDe(t);
  const vence = vencimiento(t.dueDate, todayAR()), enlace = "font-medium text-primary underline-offset-4 hover:underline";
  const datos: [string, React.ReactNode][] = [
    ["Propiedad", propiedad && <Link href={`/propiedades/${propiedad.id}`} className={enlace}>{[propiedad.titulo, propiedad.direccion].filter((v, i, a) => v && a.indexOf(v) === i).join(" · ")}</Link>],
    ["Para cuándo", vence && <span className={cn(vence.vencida && abierta(t.status) && "font-medium text-status-danger-fg")}>{vence.texto}</span>],
    ["Responsable", (equipo.data.length > 1 || !admin) && t.assignedTo.nombre],
    ["Pasada a", t.sharedName && <span className="flex flex-wrap items-center gap-x-3 gap-y-1">{t.sharedName}
      {t.sharedPhone && <a href={waLink(t.sharedPhone)} target="_blank" rel="noopener noreferrer" className={cn("inline-flex items-center gap-1", enlace)}><WhatsappIcon className="size-4" />Escribirle</a>}</span>],
    ["Consulta", t.consulta && <Link href={`/consultas/${t.consulta.leadId}`} prefetch={false} className={enlace}>{t.consulta.lead.nombre}</Link>],
    ["Pedido", t.martina && <span className="flex flex-wrap items-center gap-x-3 gap-y-1">{CONTACTOS[t.martina.contacto]}
      {t.martina.requestId && me.rol !== "community" && me.funciones.includes("alquileres") && <Link href={`/alquileres/solicitudes/${t.martina.requestId}`} prefetch={false} className={enlace}>Ver solicitud</Link>}
      {t.martina.conversation && <Link href={`/consultas/${t.martina.conversation.leadId}`} prefetch={false} className={enlace}>Ver chat</Link>}</span>]
  ];
  return (
    <div className="mx-auto w-full max-w-3xl min-w-0 space-y-5">
      <Link href="/tareas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"><ChevronLeft className="size-4" /> Tareas</Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight break-words">{t.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={PRIORIDADES[t.priority].badge}>Prioridad {PRIORIDADES[t.priority].label.toLowerCase()}</Badge>
          <Badge variant={ESTADOS_TAREA[t.status].badge}>{ESTADOS_TAREA[t.status].label}</Badge>
          {t.martina && <Badge variant="secondary" className="gap-1"><Bot className="size-3" aria-hidden />Martina</Badge>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 max-sm:*:flex-auto">
        <TaskActions id={t.id} status={t.status} />
        {abierta(t.status) && <ShareTask task={t} contactos={contactos} />}
        {admin && <TaskEditor task={t} members={equipo.data.map(({ id: miembro, nombre, rol }) => ({ id: miembro, nombre, rol }))} />}
      </div>
      <Card>
        <CardContent className="space-y-4 pt-6 text-sm">
          {t.description && <p className="break-words whitespace-pre-wrap">{t.description}</p>}
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {datos.filter(([, v]) => v).map(([label, v]) => <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words">{v}</dd></div>)}
          </dl>
          {!t.description && !datos.some(([, v]) => v) && <p className="text-muted-foreground">Sin más datos.</p>}
        </CardContent>
      </Card>
      <section className="space-y-2" aria-labelledby="historial">
        <h2 id="historial" className="font-semibold">Historial</h2>
        <ul className="divide-y rounded-xl border bg-card text-sm">
          {historial.map((e, i) => <li key={i} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-3"><span className="min-w-0 break-words">{evento(e)}</span><time dateTime={e.fecha} className="text-muted-foreground">{formatDateTime(e.fecha)}</time></li>)}
        </ul>
      </section>
    </div>
  );
}

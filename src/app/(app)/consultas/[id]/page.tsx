import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, MessageSquareText, Building2, ContactRound, History, Mail, Phone, UserRound } from "lucide-react";
import { TareasConsulta } from "@/components/tasks/tareas-consulta";
import { LeadClients } from "@/components/clients/lead-clients";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CanalBadge, LeadAtencionBadge, LeadFantasmaBadge, LeadSinTomarBadge } from "@/components/leads/estado-badge";
import { EtapaBadge } from "@/components/leads/etapa";
import { MOTIVOS_CIERRE, type LeadDetalle } from "@/lib/types";
import { LeadAssignSelect } from "@/components/leads/lead-assign-select";
import { ActividadConsulta } from "@/components/leads/actividad-consulta";
import { LeadConversation, ResumenConsulta } from "@/components/leads/lead-conversation";
import { LeadEditarDatos } from "@/components/leads/lead-editar-datos";
import { LeadEliminar } from "@/components/leads/lead-eliminar";
import { LeadEstadoSelect } from "@/components/leads/lead-estado-select";
import { LeadClasificacionSelect } from "@/components/leads/lead-clasificacion-select";
import { LeadPerfil } from "@/components/leads/lead-perfil";
import { LeadTakeButton } from "@/components/leads/lead-take-button";
import {redirect} from "next/navigation";
import { apiFetch,getCurrentUser } from "@/lib/api";
import { getFichaRapida, getHiloConsulta, getLead, getVendedores } from "@/lib/queries";
import { formatDateTime, waLink } from "@/lib/utils";

export const metadata = { title: "Consulta — Cubiko AI" };

function MensajeOriginal({ lead }: { lead: LeadDetalle }) {
  const web=lead.webContext,v=web?.tasacion,id=lead.id;
  async function convert(){
    "use server";
    const {item}=await apiFetch<{item:{id:string}}>("/v1/captations/from-lead/"+id,{method:"POST",body:{revisada:true}});
    redirect("/captaciones/"+item.id);
  }
  const tel = lead.telefono?.replace(/[^+\d]/g, "");
  return <div className="space-y-3 rounded-xl border bg-background p-4 shadow-xs">
    <p className="text-xs font-medium text-muted-foreground">
      {lead.canal === "manual" ? "Carga manual" : lead.canal === "web" ? "Formulario web" : "Mensaje original"}
      {" · "}{formatDateTime(lead.created_at)}
    </p>
    {web&&<div className="space-y-2 rounded-lg bg-muted p-3 text-sm [overflow-wrap:anywhere]">
      <strong className="capitalize">{web.motivo} · {web.origen}</strong>
      {web.sucursal&&<p>Sucursal · {web.sucursal}</p>}
      {web.propiedad&&<p>Propiedad · {web.propiedad}</p>}
      {v&&<form action={convert} className="space-y-2">
        <p>{v.operacion} · {v.tipo} · {v.superficie} m²</p><p>{v.direccion}, {v.ciudad}</p>
        <label className="block"><input type="checkbox" required/> Revisé la solicitud de tasación</label>
        <Button type="submit" variant="outline" size="sm">Crear o abrir captación</Button>
      </form>}
    </div>}
    <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{lead.mensaje}</p>
    <div className="flex flex-wrap gap-2 empty:hidden">
      {tel && /\d/.test(tel) && <>
        <Button variant="outline" size="sm" asChild><a href={"tel:" + tel}><Phone />Llamar</a></Button>
        <Button variant="outline" size="sm" asChild>
          <a href={waLink(tel)} target="_blank" rel="noopener noreferrer"><WhatsappIcon className="text-emerald-600" />WhatsApp</a>
        </Button>
      </>}
      {lead.email && <Button variant="outline" size="sm" asChild><a href={"mailto:" + lead.email}><Mail />Enviar email</a></Button>}
    </div>
  </div>;
}

function Historial({ lead }: { lead: LeadDetalle }) {
  return <Card>
    <details>
      <summary className="cursor-pointer p-4 text-sm font-semibold">
        <History className="mr-2 inline size-4 text-primary" />Historial de estado
      </summary>
      <CardContent className="space-y-3 text-sm">
        {!lead.historial_estados.length && <p className="text-muted-foreground">Sin cambios registrados.</p>}
        {lead.historial_estados.map(e => (
          <div key={e.id} className="border-l-2 border-primary/30 pl-3">
            <p className="font-medium">
              {{ ganada: "Ganada", perdida: "Perdida", en_contacto: "En contacto", nueva: "Nueva" }[e.to_state]}
              {e.operation && (e.operation === "venta" ? " · Venta" : " · Alquiler")}
              {e.reason && " · " + (MOTIVOS_CIERRE[e.reason] ?? e.reason)}
            </p>
            {e.note && <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{e.note}</p>}
            <p className="text-xs text-muted-foreground">{e.actor} · {formatDateTime(e.created_at)}</p>
          </div>
        ))}
      </CardContent>
    </details>
  </Card>;
}

export default async function ConsultaPage({ params, searchParams }: {
  searchParams: Promise<{ volver?: string; busqueda_id?:string }>; params: Promise<{ id: string }>;
}) {
  const [{ id }, { volver, busqueda_id }] = await Promise.all([params, searchParams]);
  const origen = typeof volver === "string" ? "?" + new URLSearchParams(volver).toString() : "";
  const [lead, me, hilo] = await Promise.all([getLead(id, true), getCurrentUser(), getHiloConsulta(id)]);
  if (!lead || !me || !hilo) notFound();

  const chat = hilo.conversacion;
  const social = ["whatsapp", "instagram", "tiktok"].includes(lead.canal);
  const resumen = chat?.resumen;
  const conOrigen = lead.canal === "manual" || (lead.canal === "web" && !lead.canal_ref);
  const admin = me.rol === "admin";
  const asignada = lead.assigned_to === me.id;
  const gestion = admin || asignada;
  const responsable = asignada && chat?.vendedor_id === me.id;
  const abierta = !["ganada", "perdida"].includes(lead.estado);
  // En un chat conectado, el administrador puede tomarlo mientras otra persona no lo atienda.
  const libre = chat?.estado !== "humano" || !chat.vendedor_id;
  const tomar = abierta && (chat?.canal_conectado ? responsable || (admin && libre) : gestion || !lead.assigned_to);
  const [vendedores, ficha] = await Promise.all([
    admin && !(chat?.canal_conectado && abierta) ? getVendedores() : [],
    gestion ? getFichaRapida(id,busqueda_id) : null,
  ]);
  const iniciales = lead.nombre.trim().split(/\s+/).slice(0, 2).map(p => p[0]).join("").toUpperCase();
  const clave = [id, me.id, lead.assigned_to, chat?.id, chat?.asignacion_id, chat?.vendedor_id, abierta].join(":");

  const perfil = ficha && <>
    <LeadPerfil id={id} ficha={ficha} compacta={social} />
    <Button variant="outline" size="sm" className="w-full" asChild>
      <Link href={{pathname:`/consultas/${id}/ficha`,query:{busqueda_id}}} prefetch={false}>
        Ver ficha de Martina<ArrowUpRight /></Link>
    </Button>
  </>;

  return <div className="@container min-w-0">
    <div className="flex h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] min-h-[28rem] flex-col gap-3 md:h-[calc(100dvh-6.5rem)]">
      <header className="flex flex-wrap items-center gap-2 @min-[44rem]:gap-3">
        <Button asChild size="sm" variant="ghost" className="-ml-2 mr-auto text-muted-foreground @min-[44rem]:mr-0">
          <Link href={"/consultas" + origen} prefetch={false}><ArrowLeft />Volver</Link>
        </Button>
        {social ? <>
          <span className="mr-auto hidden text-xs text-muted-foreground @min-[44rem]:block">Ingreso · {formatDateTime(lead.created_at)}</span>
          <EtapaBadge etapa={lead.etapa} estado={lead.estado} />
        </> : (
          <div className="order-last w-full min-w-0 @min-[44rem]:order-none @min-[44rem]:mr-auto @min-[44rem]:w-auto @min-[44rem]:flex-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-base font-semibold text-primary">{iniciales}</span>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{lead.nombre}</h1>
                <CanalBadge canal={lead.canal} />
                <EtapaBadge etapa={lead.etapa} estado={lead.estado} />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><UserRound className="size-3.5" />{lead.asignado ?? "Sin asignar"}</span>
                {lead.derivacion?.pendiente && abierta ? <LeadAtencionBadge motivo={lead.derivacion.motivo} /> :
                  !lead.tomado_at && abierta && chat?.estado !== "bot" && <LeadSinTomarBadge />}
                {lead.clasificacion === "fantasma" && <LeadFantasmaBadge />}
              </div>
            </div>
          </div>
        </div>
        )}
        <div className="flex max-w-full flex-wrap items-center gap-2 empty:hidden">
          {!lead.tomado_at && tomar && (!chat || (chat.estado === "humano" && (responsable || !chat.canal_conectado))) && <LeadTakeButton leadId={id} />}
          {!social && gestion && <LeadEstadoSelect leadId={id} estado={lead.estado} />}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 @min-[55rem]:grid-cols-[minmax(0,1fr)_clamp(20rem,26cqw,24rem)] @min-[55rem]:grid-rows-[minmax(0,1fr)]">
        <ResumenConsulta>
          {social && <>
            {perfil}
            {chat && <Card>
              <CardHeader className="flex-row items-center gap-2 space-y-0 py-3">
                <MessageSquareText className="size-4 text-primary" /><CardTitle className="text-sm">Resumen de la conversación</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm leading-relaxed [overflow-wrap:anywhere]">
                {resumen?.estado && <p>{resumen.estado}</p>}
                {!!resumen?.detalles.length && <ul className="list-disc space-y-1 pl-4">
                  {resumen.detalles.map((detalle,i)=><li key={i}>{detalle}</li>)}
                </ul>}
                {resumen?.siguiente && !ficha?.paso && <p>{resumen.siguiente}</p>}
                {!resumen?.estado && !resumen?.detalles.length && !resumen?.siguiente &&
                  <p className="text-muted-foreground">Martina todavía no generó un resumen.</p>}
                {resumen?.fecha && <p className="text-xs text-muted-foreground">Actualizado · {formatDateTime(resumen.fecha)}</p>}
              </CardContent>
            </Card>}
            <Card>
              <details>
                <summary className="cursor-pointer p-4 text-sm font-semibold">
                  <History className="mr-2 inline size-4 text-primary" />Historial de acciones y notas
                </summary>
                <ActividadConsulta key={hilo.ambito} inicial={hilo} leadId={id} nombre={lead.nombre} modo="historial" />
              </details>
            </Card>
          </>}
          <Card>
            <CardHeader className="flex-row items-center gap-2 space-y-0 py-3">
              <ContactRound className="size-4 text-primary" /><CardTitle className="mr-auto text-sm">{social ? "Datos del lead" : "Contacto"}</CardTitle>
              {gestion && <LeadEditarDatos leadId={id} nombre={lead.nombre} email={lead.email} />}
            </CardHeader>
            <CardContent className="space-y-3 text-sm [overflow-wrap:anywhere]">
              {social && <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <CanalBadge canal={lead.canal} />
                  <EtapaBadge etapa={lead.etapa} estado={lead.estado} />
                  {lead.clasificacion === "fantasma" && <LeadFantasmaBadge />}
                  {abierta && (lead.derivacion?.pendiente ? <LeadAtencionBadge motivo={lead.derivacion.motivo} />
                    : !lead.tomado_at && <LeadSinTomarBadge />)}
                </div>
                <p className="font-medium">{lead.nombre}</p>
                {!vendedores.length && <p className="text-xs text-muted-foreground">Responsable · {lead.asignado ?? "Sin asignar"}</p>}
              </div>}
              <div className="space-y-1.5">
                {lead.telefono && <a href={"tel:" + lead.telefono.replace(/\s/g, "")} className="flex items-center gap-2 hover:underline">
                  <Phone className="size-3.5 shrink-0 text-muted-foreground" />{lead.telefono}</a>}
                {lead.email && <a href={"mailto:" + lead.email} className="flex items-center gap-2 hover:underline">
                  <Mail className="size-3.5 shrink-0 text-muted-foreground" />{lead.email}</a>}
                {!lead.telefono && !lead.email && <p className="text-muted-foreground">Sin teléfono ni email registrados</p>}
                {chat && !chat.canal_conectado && (lead.canal === "whatsapp" || conOrigen) && lead.telefono &&
                  <Button variant="outline" size="sm" asChild><a href={waLink(lead.telefono)} target="_blank" rel="noopener noreferrer">
                    <WhatsappIcon className="text-emerald-600" />Abrir WhatsApp</a></Button>}
              </div>
              <p className="text-xs text-muted-foreground">Ingreso · {formatDateTime(lead.created_at)}</p>
              {lead.tomado_at && <p className="text-xs text-muted-foreground">
                {lead.tomado_origen === "whatsapp_business_app" ? "WhatsApp Business" : "Tomada por " + (lead.tomado_por_nombre ?? "el equipo")}
                {" · "}{formatDateTime(lead.tomado_at)}
              </p>}
              {lead.etapa === "recontacto" && lead.recontactoVenceAt && <p className="rounded-md bg-muted p-2 text-sm">
                Vencimiento del recontacto · {formatDateTime(lead.recontactoVenceAt)}
              </p>}
              {admin && <LeadClients leadId={id} />}
              {social && gestion && <div className="space-y-1.5 border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground">Estado de la consulta</p>
                <LeadEstadoSelect leadId={id} estado={lead.estado} />
              </div>}
              {!!vendedores.length && <div className="space-y-1.5 border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground">Responsable</p>
                <LeadAssignSelect leadId={id} assignedTo={lead.assigned_to} vendedores={vendedores} />
              </div>}
              {gestion && <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Clasificación</p>
                <LeadClasificacionSelect leadId={id} clasificacion={lead.clasificacion} />
              </div>}
            </CardContent>
          </Card>
          {gestion && <TareasConsulta lead={lead} admin={admin} />}
          {lead.propiedad && <Card>
            <Link href={"/propiedades/" + lead.propiedad.id} prefetch={false} className="block space-y-2 p-4 text-sm hover:text-primary">
              <span className="flex items-center gap-2 font-semibold"><Building2 className="size-4 text-primary" />
                Propiedad<ArrowUpRight className="ml-auto size-4" /></span>
              <p className="[overflow-wrap:anywhere]">{lead.propiedad.titulo}</p>
              {lead.propiedad.operacion && <p className="text-xs capitalize text-muted-foreground">{lead.propiedad.operacion}</p>}
            </Link>
          </Card>}
          {!social && perfil}
          <Historial lead={lead} />
          {admin && <LeadEliminar leadId={id} />}
        </ResumenConsulta>
        <LeadConversation key={clave} leadId={id} nombre={lead.nombre} hilo={hilo} abierta={abierta}
          identidad={social ? { iniciales, canal:lead.canal, telefono: lead.telefono, asignado:lead.asignado } : undefined}
          externa={lead.tomado_origen === "whatsapp_business_app"} puedeTomar={tomar} responsable={responsable}
          venceAt={lead.derivacion?.vence_at}
          origen={!chat || conOrigen ? { texto: lead.mensaje, vista: <MensajeOriginal lead={lead} /> } : undefined} />
      </div>
    </div>
  </div>;
}

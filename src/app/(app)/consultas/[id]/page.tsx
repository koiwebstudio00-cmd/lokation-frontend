import { LeadClients } from "@/components/clients/lead-clients";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Home, Mail, MessageSquare, Phone, UserCheck } from "lucide-react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CanalBadge,
  LeadAtencionBadge,
  LeadFantasmaBadge,
  LeadSinTomarBadge,
} from "@/components/leads/estado-badge";
import { MOTIVOS_CIERRE, MOTIVOS_DERIVACION } from "@/lib/types";
import { LeadAssignSelect } from "@/components/leads/lead-assign-select";
import { LeadConversation } from "@/components/leads/lead-conversation";
import { LeadEditarDatos } from "@/components/leads/lead-editar-datos";
import { LeadEliminar } from "@/components/leads/lead-eliminar";
import { LeadEstadoSelect } from "@/components/leads/lead-estado-select";
import { LeadClasificacionSelect } from "@/components/leads/lead-clasificacion-select";
import { LeadNotes } from "@/components/leads/lead-notes";
import { LeadPerfil } from "@/components/leads/lead-perfil";
import { LeadTakeButton } from "@/components/leads/lead-take-button";
import { getCurrentUser } from "@/lib/api";
import { getConversacionDeLead, getLead, getVendedores } from "@/lib/queries";
import { formatDateTime, waLink } from "@/lib/utils";

export const metadata = { title: "Consulta — Cubiko AI" };

export default async function ConsultaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [lead, me, chat] = await Promise.all([
    getLead(id),
    getCurrentUser(),
    getConversacionDeLead(id),
  ]);

  if (!lead) notFound();

  const esAdmin = me?.rol === "admin" || me?.rol === "super_admin";
  const conectado = chat?.conversacion.canal_conectado;
  const esResponsable = Boolean(me && lead.assigned_to === me.id && chat?.conversacion.vendedor_id === me.id);
  const abierta = lead.estado !== "ganada" && lead.estado !== "perdida";
  const puedeTomar = abierta && (conectado ? esResponsable : esAdmin || !lead.assigned_to || lead.assigned_to === me?.id);
  const puedeTomarseDesdeChat =
    chat?.conversacion.estado === "bot" || chat?.conversacion.estado === "esperando_humano";
  const vendedores = esAdmin ? await getVendedores() : [];

  // El brief del agente se guarda como nota con origen "agente"; se muestra en
  // su propia card, aparte de las notas que escribe el equipo.
  const notasAgente = lead.notas.filter((n) => n.origen === "agente");
  const notasHumanas = lead.notas.filter((n) => n.origen !== "agente");

  return (
    // En lg el detalle ocupa el alto de pantalla (100dvh menos header 3.5rem +
    // padding 3rem del layout) y cada columna scrollea por dentro; en mobile es
    // flujo normal y scrollea la página.
    <div className="space-y-4 lg:flex lg:h-[calc(100dvh-6.5rem)] lg:flex-col">
      <div className="space-y-4 lg:shrink-0">
        <Button asChild variant="outline" size="sm">
          <Link href="/consultas" prefetch={false}>
            <ArrowLeft /> Volver
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold">{lead.nombre}</h1>
            <p className="text-sm text-muted-foreground">
              {lead.telefono ? `${lead.telefono} · ` : ""}Entró el {formatDateTime(lead.created_at)}
            </p>
            {me?.rol === "admin" && <LeadClients leadId={lead.id} />}
            {(lead.derivacion?.pendiente || lead.clasificacion === "fantasma") && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {lead.derivacion?.pendiente && (
                  <LeadAtencionBadge motivo={lead.derivacion.motivo} />
                )}
                {lead.clasificacion === "fantasma" && <LeadFantasmaBadge />}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Columna principal: la conversación (o la consulta suelta) */}
        <div className="min-w-0 space-y-4 lg:min-h-0 lg:overflow-hidden">
          {!lead.tomado_at && puedeTomar && !puedeTomarseDesdeChat ? (
            <div className="rounded-xl flex flex-wrap items-center justify-between gap-3 border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-start gap-2">
                <UserCheck className="mt-0.5 size-5 shrink-0 text-amber-700" />
                <div>
                  <p className="text-sm font-medium text-amber-950">
                    Consulta pendiente de atención
                  </p>
                  {lead.derivacion?.pendiente && (
                    <p className="text-sm font-medium text-amber-900">
                      Agente IA la derivó: {MOTIVOS_DERIVACION[lead.derivacion.motivo].toLowerCase()} ·
                      esperando desde {formatDateTime(lead.derivacion.asignado_at)}
                    </p>
                  )}
                  <p className="text-sm text-amber-800">
                    Al tomarla, se te asignará y quedará registrada a tu nombre.
                  </p>
                </div>
              </div>
              <LeadTakeButton leadId={lead.id} />
            </div>
          ) : null}

          {chat ? (
            <LeadConversation
              key={`${chat.conversacion.id}:${chat.conversacion.asignacion_id ?? ""}`}
              puedeTomar={puedeTomar}
              puedeResponder={Boolean(conectado && abierta && esResponsable)}
              venceAt={lead.derivacion?.vence_at}
              conversacion={chat.conversacion}
              mensajes={chat.mensajes}
              leadNombre={lead.nombre}
              atencionExterna={lead.tomado_origen === "whatsapp_business_app"}
            />
          ) : (
            <Card>
              <CardHeader className="flex-row items-center gap-2 space-y-0 border-b bg-muted/40 py-3">
                <MessageSquare className="size-5 text-primary" />
                <CardTitle className="text-base">La consulta</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <p className="whitespace-pre-wrap text-sm">{lead.mensaje}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar: datos del lead, resumen del agente y notas internas.
            Scrollea por dentro en lg para ver toda la info sin mover la página. */}
        <div className="space-y-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b bg-muted/40 py-3">
              <CardTitle className="text-base">Datos del lead</CardTitle>
              <LeadEditarDatos leadId={lead.id} nombre={lead.nombre} email={lead.email} />
            </CardHeader>
            <CardContent className="space-y-4 pt-4 text-sm">
              <div className="space-y-1.5">
                <p className="text-muted-foreground">Estado</p>
                <LeadEstadoSelect leadId={lead.id} estado={lead.estado} />
              </div>

              <div className="space-y-1.5">
                <p className="text-muted-foreground">Clasificación</p>
                <LeadClasificacionSelect leadId={lead.id} clasificacion={lead.clasificacion} />
              </div>

              {lead.derivacion && (
                <div className="space-y-1.5">
                  <p className="text-muted-foreground">Derivación de Agente IA</p>
                  <p className="font-medium">{MOTIVOS_DERIVACION[lead.derivacion.motivo]}</p>
                  <p className="text-xs text-muted-foreground">
                    {lead.derivacion.pendiente ? "Sin tomar · " : "Ya tomada · "}
                    {formatDateTime(lead.derivacion.asignado_at)}
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-muted-foreground">Asignado</p>
                {esAdmin && !(conectado && abierta) ? (
                  <LeadAssignSelect
                    leadId={lead.id}
                    assignedTo={lead.assigned_to}
                    vendedores={vendedores}
                  />
                ) : (
                  <p className="font-medium">{lead.asignado ?? "Sin asignar"}</p>
                )}
              </div>

              <div className="space-y-1.5 border-t pt-3">
                <p className="text-muted-foreground">Atención</p>
                {lead.tomado_at ? (
                  <div>
                    <p className="font-medium">
                      {lead.tomado_origen === "whatsapp_business_app"
                        ? "Atendida desde WhatsApp Business"
                        : `Tomada por ${lead.tomado_por_nombre ?? "un usuario del equipo"}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(lead.tomado_at)}
                    </p>
                  </div>
                ) : (
                  <LeadSinTomarBadge />
                )}
              </div>

              <dl className="space-y-2 border-t pt-3">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Origen</dt>
                  <dd>
                    <CanalBadge canal={lead.canal} />
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Teléfono</dt>
                  <dd className="text-right font-medium">
                    {lead.telefono ? (
                      <a
                        href={`tel:${lead.telefono.replace(/\s/g, "")}`}
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <Phone className="size-3.5" /> {lead.telefono}
                      </a>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="text-right font-medium">
                    {lead.email ? (
                      <a
                        href={`mailto:${lead.email}`}
                        className="inline-flex items-center gap-1 break-all hover:underline"
                      >
                        <Mail className="size-3.5" /> {lead.email}
                      </a>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
              </dl>

              {!conectado && lead.canal === "whatsapp" && lead.telefono && (
                <Button asChild variant="outline" size="sm" className="w-full">
                  <a href={waLink(lead.telefono)} target="_blank" rel="noopener noreferrer">
                    <WhatsappIcon /> Abrir WhatsApp
                  </a>
                </Button>
              )}
            </CardContent>
          </Card>

          {(lead.historial_estados.length > 0 || lead.estado === "ganada" || lead.estado === "perdida") && (
            <Card>
              <CardHeader className="border-b bg-muted/40 py-3">
                <CardTitle className="text-base">Historial de estado</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 pt-4">
                {lead.historial_estados.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Cierre anterior sin detalles registrados.</p>
                ) : lead.historial_estados.map((event) => (
                  <div key={event.id} className="border-l-2 border-primary/30 pl-3 text-sm">
                    <p className="font-medium">
                      {event.to_state === "ganada" ? "Ganada" : event.to_state === "perdida" ? "Perdida" : event.to_state === "en_contacto" ? "En contacto" : "Nueva"}
                      {event.operation ? ` · ${event.operation === "venta" ? "Venta" : "Alquiler"}` : ""}
                      {event.reason ? ` · ${MOTIVOS_CIERRE[event.reason] ?? event.reason}` : ""}
                    </p>
                    {event.note && <p className="whitespace-pre-wrap">{event.note}</p>}
                    <p className="text-xs text-muted-foreground">{event.actor} · {formatDateTime(event.created_at)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {(chat || notasAgente.length > 0) && (
            <Card>
              <CardHeader className="border-b bg-muted/40 py-3">
                <CardTitle className="text-base">Resumen del agente</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-4">
                {chat && <LeadPerfil perfil={chat.conversacion.perfil} />}
                {chat && (esAdmin || lead.assigned_to === me?.id) && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/consultas/${lead.id}/ficha`} prefetch={false}>
                      Ver ficha de Martina
                    </Link>
                  </Button>
                )}
                {notasAgente.length > 0 && (
                  <div className="space-y-3 border-t pt-3">
                    {notasAgente.map((n) => (
                      <div key={n.id}>
                        <p className="whitespace-pre-wrap text-sm">{n.nota}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDateTime(n.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {lead.propiedad && (
            <Card>
              <CardHeader className="flex-row items-center gap-2 space-y-0 border-b bg-muted/40 py-3">
                <Home className="size-5 text-primary" />
                <CardTitle className="text-base">Consultó por</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 pt-4">
                <div className="min-w-0">
                  <p className="truncate font-medium">{lead.propiedad.titulo}</p>
                  {lead.propiedad.operacion && (
                    <p className="text-sm capitalize text-muted-foreground">
                      {lead.propiedad.operacion}
                    </p>
                  )}
                </div>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href={`/propiedades/${lead.propiedad.id}`} prefetch={false}>
                    Ver la propiedad
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="border-b bg-muted/40 py-3">
              <CardTitle className="text-base">Notas internas</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <LeadNotes leadId={lead.id} notas={notasHumanas} />
            </CardContent>
          </Card>

          {esAdmin && <LeadEliminar leadId={lead.id} />}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bot,
  Building2,
  CirclePause,
  CirclePlay,
  ExternalLink,
  Handshake,
  ListChecks,
  MessageSquareText,
  Paperclip,
  Search,
  Shuffle,
  Settings2,
  Wrench
} from "lucide-react";
import { toast } from "sonner";
import { setAgentEnabled } from "@/actions/followups";
import { FollowupSettingsForm } from "@/components/settings/followup-settings-form";
import { AgentConfigForm } from "@/components/settings/agent-config-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FollowupSettings } from "@/lib/queries";

type Tab = "behavior" | "followups" | "tools";

const TABS: Array<{ id: Tab; label: string; icon: typeof Settings2 }> = [
  { id: "behavior", label: "Comportamiento", icon: Settings2 },
  { id: "followups", label: "Seguimientos", icon: MessageSquareText },
  { id: "tools", label: "Herramientas", icon: Wrench }
];

const TOOLS = [
  {
    name: "Buscar propiedades",
    icon: Search,
    description: "Busca opciones reales por operación, tipo, zonas, dormitorios y presupuesto. No repite las que la persona ya vio o descartó ni supera su tope."
  },
  {
    name: "Buscar parecidas",
    icon: Shuffle,
    description: "A partir de una propiedad, ofrece otras similares y cuenta en qué cambian. Sirve cuando esa ya no está disponible."
  },
  {
    name: "Identificar propiedad",
    icon: Building2,
    description: "Reconoce una publicación por dirección, título, identificador, slug o enlace propio."
  },
  {
    name: "Ver propiedad",
    icon: ExternalLink,
    description: "Recupera los datos actualizados y el enlace de una propiedad ya identificada."
  },
  {
    name: "Leer audios, imágenes y archivos",
    icon: Paperclip,
    description: "Transcribe audios y lee fotos, capturas, PDF, Word y planillas. El archivo queda en el chat para el equipo. Los videos se guardan, pero Martina pide que le cuenten qué muestran."
  },
  {
    name: "Anotar pedidos de alquileres",
    icon: ListChecks,
    description: "Convierte consultas y reclamos de inquilinos y propietarios en tareas, con su prioridad."
  },
  {
    name: "Pasar a una persona",
    icon: Handshake,
    description: "Asigna la conversación por visita, reserva, tasación o pedido de la persona, con un resumen de lo hablado."
  }
];

const cupo = ({ usado, limite }: FollowupSettings["consumo"]["mensajes_ia"]) =>
  usado.toLocaleString("es-AR") + (limite === null ? "" : " de " + limite.toLocaleString("es-AR"));

export function AgentSettingsPanel({
  settings,
  connectedNumbers
}: {
  settings: FollowupSettings;
  connectedNumbers: number;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("behavior");
  const [pending, startTransition] = useTransition();
  const operational = settings.agentEnabled && connectedNumbers > 0;

  function changeAgentStatus(enabled: boolean) {
    startTransition(async () => {
      const error = await setAgentEnabled(enabled);
      if (error) {
        toast.error(error);
        return;
      }
      toast.success(enabled ? "El agente quedó encendido." : "El agente quedó apagado para todos los chats.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <section className="rounded-xl border bg-background">
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center border",
                operational ? "border-primary/30 bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              )}
            >
              <Bot className="size-5" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">Estado del agente</h2>
                <Badge variant={operational ? "default" : "secondary"}>
                  {!settings.martinaHabilitada
                    ? "No habilitada"
                    : !settings.agentEnabled
                    ? "Apagado"
                    : connectedNumbers > 0
                      ? "Operativo"
                      : "Sin número conectado"}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {!settings.martinaHabilitada
                  ? "Martina no está incluida en tu cuenta. Las consultas llegan igual y las atiende tu equipo. Escribinos para activarla."
                  : !settings.agentEnabled
                  ? "El agente no responderá mensajes nuevos en ninguna conversación."
                  : connectedNumbers > 0
                    ? `El agente está atendiendo en ${connectedNumbers} número${connectedNumbers === 1 ? "" : "s"} de WhatsApp.`
                    : "El agente está encendido, pero necesita un número de WhatsApp activo para recibir mensajes."}
              </p>
              {settings.martinaHabilitada && <p className="text-sm text-muted-foreground">
                Este mes: {cupo(settings.consumo.mensajes_ia)} mensajes y {cupo(settings.consumo.seguimientos)} {settings.consumo.seguimientos_plantilla
                  ? <>recordatorios y novedades. Seguimientos con plantilla aprobada de WhatsApp: {cupo(settings.consumo.seguimientos_plantilla)}.</>
                  : "seguimientos."}
              </p>}
            </div>
          </div>

          {!settings.martinaHabilitada ? null : settings.agentEnabled ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={pending}>
                  <CirclePause /> Apagar agente
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Apagar el agente en todas las conversaciones?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Dejará de responder mensajes nuevos y se cancelarán los seguimientos pendientes.
                    Las conversaciones y sus mensajes no se borran.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={() => changeAgentStatus(false)}>
                    Apagar agente
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button onClick={() => changeAgentStatus(true)} disabled={pending}>
              <CirclePlay /> {pending ? "Encendiendo..." : "Encender agente"}
            </Button>
          )}
        </div>
      </section>

      <section className="rounded-xl border bg-background">
        <div
          role="tablist"
          aria-label="Secciones de ajustes del agente"
          className="flex overflow-x-auto border-b bg-muted/30"
        >
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`panel-${item.id}`}
                id={`tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex min-w-max items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition-colors",
                  active
                    ? "border-primary bg-background text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon className="size-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {tab === "followups" ? (
          <div role="tabpanel" id="panel-followups" aria-labelledby="tab-followups">
            <div className="border-b px-4 py-3">
              <h3 className="font-semibold">Seguimiento de leads por WhatsApp</h3>
              <p className="text-xs text-muted-foreground">
                Los plazos corren de forma continua, incluso fuera del horario de atención.
              </p>
            </div>
            <FollowupSettingsForm settings={settings} />
          </div>
        ) : tab === "behavior" ? (
          <div
            role="tabpanel"
            id="panel-behavior"
            aria-labelledby="tab-behavior"
            className="space-y-4 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-semibold">Comportamiento del agente</h3>
                <p className="text-sm text-muted-foreground">
                  Martina ya sabe conversar, buscar y derivar. Acá ajustás lo propio de tu inmobiliaria; todo es opcional.
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/probar-agente">Probar agente</Link>
              </Button>
            </div>
            <AgentConfigForm config={settings.agentConfig} />
          </div>
        ) : (
          <div
            role="tabpanel"
            id="panel-tools"
            aria-labelledby="tab-tools"
            className="space-y-4 p-4"
          >
            <div>
              <h3 className="font-semibold">Qué puede hacer Martina</h3>
              <p className="text-sm text-muted-foreground">Consulta y registra siempre dentro de tu inmobiliaria.</p>
            </div>
            <div className="rounded-xl divide-y border">
              {TOOLS.map((tool) => (
                <article key={tool.name} className="flex items-start gap-3 p-4">
                  <div className="flex size-9 shrink-0 items-center justify-center bg-primary/10 text-primary">
                    <tool.icon className="size-4" />
                  </div>
                  <div>
                    <h4 className="font-medium">{tool.name}</h4>
                    <p className="text-sm text-muted-foreground">{tool.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

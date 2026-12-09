"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bot, MessageSquare, Paperclip, RefreshCw, Undo2, UserCheck } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { enviarRespuesta, releaseConversacion, takeConversacion } from "@/actions/conversations";
import { cn, formatDateTime } from "@/lib/utils";
import type { Conversacion, ConversacionMensaje, EstadoEnvio, RolMensaje } from "@/lib/types";

// Quién escribe cada mensaje: define alineación y estilo de la burbuja. El lead
// va a la izquierda; el equipo (bot y vendedor) a la derecha; el sistema, al
// centro y en chico, porque son avisos, no parte de la charla.
const ROL: Record<RolMensaje, { lado: "izq" | "der" | "centro"; etiqueta: string }> = {
  lead: { lado: "izq", etiqueta: "Lead" },
  agente_ia: { lado: "der", etiqueta: "Agente IA" },
  vendedor: { lado: "der", etiqueta: "Vendedor" },
  sistema: { lado: "centro", etiqueta: "Sistema" },
};

const ENVIO: Record<EstadoEnvio, string> = {
  pendiente: "En cola", enviando: "Enviando", aceptado: "Aceptado por el canal", entregado: "Entregado",
  leido: "Leído", fallido: "Falló el envío", incierto: "Envío sin confirmar"
};

export function LeadConversation({
  conversacion,
  mensajes,
  leadNombre,
  puedeTomar, puedeResponder, venceAt,
  atencionExterna = false,
}: {
  conversacion: Conversacion;
  mensajes: ConversacionMensaje[];
  leadNombre: string;
  puedeTomar: boolean;
  puedeResponder: boolean;
  venceAt?: string | null;
  atencionExterna?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [borrador, setBorrador] = useState("");
  const operacion = useRef<string | null>(null);
  const enviando = useRef(false);

  function enviar() {
    const contenido = borrador.trim();
    if (enviando.current || !contenido) return;
    enviando.current = true;
    const clave = operacion.current ??= crypto.randomUUID();
    setError(null);
    startTransition(async () => {
      try {
        const fallo = await enviarRespuesta(conversacion.id, conversacion.lead_id, contenido, clave, conversacion.asignacion_id);
        if (fallo) setError(fallo);
        else {
          operacion.current = null;
          setBorrador("");
          router.refresh();
        }
      } catch {
        setError("No pudimos confirmar el envío. Podés volver a intentar.");
      } finally {
        enviando.current = false;
      }
    });
  }

  const { estado } = conversacion;

  // El hilo abre mostrando lo último (como cualquier chat). Se reancla cuando
  // cambia la cantidad de mensajes (p. ej. tras "Refrescar").
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [mensajes.length]);

  function correr(fn: () => Promise<string | null>) {
    setError(null);
    startTransition(async () => {
      const err = await fn();
      if (err) setError(err);
      else router.refresh();
    });
  }

  const tomar = () => correr(() => takeConversacion(conversacion.id, conversacion.lead_id, conversacion.asignacion_id));
  const soltar = () => correr(() => releaseConversacion(conversacion.id, conversacion.lead_id));

  return (
    <div className="space-y-4 lg:flex lg:h-full lg:min-h-0 lg:flex-col">
      {estado === "esperando_humano" && (
        <div className="rounded-xl flex flex-wrap items-center justify-between gap-3 border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-medium text-amber-900">Requiere intervención humana</p>
              <p className="text-sm text-amber-800">
                Martina espera que el vendedor asignado tome el chat o responda.
                {venceAt && ` El plazo vence el ${formatDateTime(venceAt)}.`}
              </p>
            </div>
          </div>
          {puedeTomar && <Button size="sm" onClick={tomar} disabled={pending}>
            <UserCheck /> Tomar el chat
          </Button>}
        </div>
      )}

      {estado === "humano" && (
        <div className="rounded-xl flex flex-wrap items-center justify-between gap-3 border bg-muted/40 p-4">
          <div className="flex items-start gap-2">
            <UserCheck className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium">
                {atencionExterna ? "Atendida desde WhatsApp Business" : (puedeResponder ? "La estás atendiendo vos" : "En atención humana")}
              </p>
              <p className="text-sm text-muted-foreground">
                {atencionExterna
                  ? "El bot quedó pausado al detectar una respuesta enviada desde el teléfono."
                  : "Martina está pausada mientras el equipo atiende el chat."}
              </p>
            </div>
          </div>
          {!conversacion.canal_conectado && <Button variant="outline" size="sm" onClick={soltar} disabled={pending}>
            <Undo2 /> Devolver al bot
          </Button>}
        </div>
      )}

      {estado === "bot" && (
        <div className="rounded-xl flex flex-wrap items-center justify-between gap-3 border bg-muted/40 p-4">
          <div className="flex items-start gap-2">
            <Bot className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <p className="text-sm font-medium">Atiende el bot automáticamente</p>
              {puedeTomar && <p className="text-sm text-muted-foreground">Podés tomar el chat para responder vos.</p>}
            </div>
          </div>
          {puedeTomar && <Button size="sm" onClick={tomar} disabled={pending}>
            <UserCheck /> Tomar el chat
          </Button>}
        </div>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Card className="lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 border-b bg-muted/40 py-3 lg:shrink-0">
          <div className="flex items-center gap-2">
            <MessageSquare className="size-5 text-primary" />
            <CardTitle className="text-base">Conversación</CardTitle>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => router.refresh()}
            disabled={pending}
          >
            <RefreshCw className={cn(pending && "animate-spin")} /> Refrescar
          </Button>
        </CardHeader>
        <CardContent className="p-0 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
          <div ref={scrollRef} className="h-[60vh] overflow-y-auto p-4 lg:h-auto lg:min-h-0 lg:flex-1">
            {mensajes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Todavía no hay mensajes en esta conversación.
              </p>
            ) : (
              <ul className="space-y-3">
              {mensajes.map((m) => {
                const rol = ROL[m.rol];
                const etiqueta = m.rol === "lead" ? leadNombre : rol.etiqueta;

                if (rol.lado === "centro") {
                  return (
                    <li key={m.id} className="text-center">
                      <span className="text-xs text-muted-foreground">{m.contenido}</span>
                    </li>
                  );
                }

                const derecha = rol.lado === "der";
                const esVendedor = m.rol === "vendedor";

                return (
                  <li key={m.id} className={cn("flex flex-col", derecha ? "items-end" : "items-start")}>
                    <div
                      className={cn(
                        "max-w-[85%] px-3 py-2 text-sm",
                        esVendedor
                          ? "bg-primary text-primary-foreground"
                          : derecha
                            ? "bg-primary/10 text-foreground"
                            : "bg-muted text-foreground"
                      )}
                    >
                      {m.contenido && <p className="whitespace-pre-wrap">{m.contenido}</p>}
                      {m.media_url && (
                        <a
                          href={m.media_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs underline"
                        >
                          <Paperclip className="size-3" /> Ver adjunto ({m.tipo})
                        </a>
                      )}
                    </div>
                    <span className="mt-1 text-xs text-muted-foreground">
                      {etiqueta} · {formatDateTime(m.creado_at)}{m.estado_envio && ` · ${ENVIO[m.estado_envio]}`}
                    </span>
                  </li>
                );
              })}
              </ul>
            )}
          </div>
          {puedeResponder && (estado === "esperando_humano" || estado === "humano") && (
            <form className="flex shrink-0 items-end gap-2 border-t p-3" onSubmit={event => { event.preventDefault(); enviar(); }}>
              <Textarea aria-label="Respuesta al lead" placeholder="Escribí tu respuesta" value={borrador} maxLength={4096}
                disabled={pending} onChange={event => { operacion.current = null; setBorrador(event.target.value); }} />
              <Button type="submit" disabled={pending || !borrador.trim()}>Enviar</Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

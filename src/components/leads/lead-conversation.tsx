"use client";

import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Bot, ChevronDown, ContactRound, History, LockKeyhole, MessagesSquare, RefreshCw, Send, Undo2, UserCheck } from "lucide-react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { enviarRespuesta, releaseConversacion, takeConversacion } from "@/actions/conversations";
import { cn, formatDateTime, waLink } from "@/lib/utils";
import { EnviarPlantilla } from "@/components/whatsapp/send-template";
import { CanalBadge } from "./estado-badge";
import type { CanalLead, HiloConsulta } from "@/lib/types";
import { LeadNotes } from "./lead-notes";
import { ActividadConsulta, type OrigenConsulta } from "./actividad-consulta";

export function ResumenConsulta({ children }: { children: ReactNode }) {
  const [abierto, abrir] = useState(false);
  return <aside aria-label="Datos del lead" data-abierto={abierto}
    className="peer flex min-h-0 min-w-0 flex-col gap-3 overflow-hidden @max-[55rem]:data-[abierto=true]:row-span-2 @min-[55rem]:order-last">
    <Button variant="outline" className="w-full shrink-0 justify-start bg-background @min-[55rem]:hidden"
      aria-expanded={abierto} aria-controls="resumen-consulta" onClick={() => abrir(!abierto)}>
      <ContactRound />Ficha y gestión<ChevronDown className={cn("ml-auto", abierto && "rotate-180")} />
    </Button>
    <div id="resumen-consulta" className={cn("min-h-0 space-y-3 overflow-y-auto overscroll-contain px-px pb-1 @min-[55rem]:pr-1", !abierto && "hidden @min-[55rem]:block")}>{children}</div>
  </aside>;
}

export function LeadConversation({ hilo, leadId, nombre, puedeTomar, responsable, externa, abierta, venceAt, origen, identidad }: {
  identidad?: { iniciales:string; canal:CanalLead; telefono:string|null; asignado:string|null };
  hilo: HiloConsulta; leadId: string; nombre: string; puedeTomar: boolean; responsable: boolean;
  externa: boolean; abierta: boolean; venceAt?: string | null; origen?: OrigenConsulta;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [borrador, escribir] = useState("");
  const [nota, mostrarNota] = useState(false);
  const operacion = useRef<string | null>(null);
  const enviando = useRef(false);
  const pie = useRef<HTMLDivElement>(null);
  const chat = hilo.conversacion;
  const espera = chat?.estado === "esperando_humano";
  const bot = chat?.estado === "bot";
  const humano = chat?.estado === "humano";
  const responder = abierta && responsable && chat?.salida_activa && (espera || humano);
  const cerrada = !abierta || chat?.estado === "cerrada";
  const titulo = cerrada ? "Consulta cerrada" : !chat ? (identidad ? "Mensaje original" : "Actividad") : espera ? "Pendiente de atención"
    : bot ? (chat.bot_activo ? "Atiende Martina" : "Martina en pausa")
    : externa ? "Atendida desde WhatsApp Business" : responsable ? "La estás atendiendo vos" : "Atención del equipo";
  const Icono = !chat || cerrada ? History : bot ? Bot : MessagesSquare;

  // El teclado virtual puede reducir sólo el viewport visual y conservar 100dvh.
  useEffect(() => {
    const viewport = window.visualViewport;
    function enfocar() {
      const el = pie.current;
      if (!el || !el.contains(document.activeElement)) return;
      const teclado = viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      el.style.scrollMarginBottom = Math.max(teclado, window.innerWidth < 768 ? 80 : 0) + "px";
      el.scrollIntoView({ block: "nearest" });
    }
    const el = pie.current;
    el?.addEventListener("focusin", enfocar);
    viewport?.addEventListener("resize", enfocar);
    return () => {
      el?.removeEventListener("focusin", enfocar);
      viewport?.removeEventListener("resize", enfocar);
    };
  }, []);

  function enviar() {
    const contenido = borrador.trim();
    if (!chat || !responder || enviando.current || !contenido) return;
    enviando.current = true;
    const clave = operacion.current ??= crypto.randomUUID();
    setError(null);
    start(async () => {
      try {
        const fallo = await enviarRespuesta(chat.id, leadId, contenido, clave, chat.asignacion_id);
        if (fallo) setError(fallo);
        else {
          operacion.current = null;
          escribir("");
        }
      } catch {
        setError("No pudimos confirmar el envío. Reintentá sin modificar el mensaje.");
      } finally {
        enviando.current = false;
      }
    });
  }
  function atender(tomar: boolean) {
    if (!chat || cerrada) return;
    setError(null);
    start(async () => {
      try {
        const fallo = tomar ? await takeConversacion(chat.id, leadId, chat.asignacion_id)
          : await releaseConversacion(chat.id, leadId);
        if (fallo) { setError(fallo); router.refresh(); }
      } catch { setError("No se pudo actualizar la atención."); }
    });
  }

  return <Card className="flex min-h-0 min-w-0 flex-col overflow-hidden @max-[55rem]:peer-data-[abierto=true]:hidden">
    <div className={cn("flex shrink-0 flex-wrap items-center gap-2 border-b p-3", espera && !cerrada && "bg-amber-400/10")}>
      {identidad ? <>
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{identidad.iniciales}</span>
        <div className="mr-auto min-w-0 flex-1 basis-36 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="font-semibold tracking-tight [overflow-wrap:anywhere]">{nombre}</h1>
            <CanalBadge canal={identidad.canal} />
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
            {identidad.telefono && <span>{identidad.telefono}</span>}
            <span className={cn("inline-flex items-center gap-1 font-medium",
              espera && !cerrada ? "text-amber-700 dark:text-amber-300" : "text-teal-700 dark:text-teal-300")}>
              <Icono className="size-3.5" />{titulo}
            </span>
            {identidad.asignado && <span className="hidden @min-[55rem]:inline">· {identidad.asignado}</span>}
            {espera && !cerrada && venceAt && <span>Vence el {formatDateTime(venceAt)}</span>}
          </div>
        </div>
      </> : <>
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Icono className="size-4" /></span>
      <div className="mr-auto min-w-0 text-sm">
        <h2 className="font-semibold">{titulo}</h2>
        {espera && !cerrada && venceAt && <p className="text-xs">Vence el {formatDateTime(venceAt)}</p>}
        {chat?.canal_conectado && !chat.salida_activa && !cerrada && <p className="text-xs">Canal sin conexión</p>}
      </div>
      </>}
      {puedeTomar && (bot || espera || (humano && chat?.canal_conectado && !responsable)) && <Button size="sm" disabled={pending} onClick={() => atender(true)}>
        <UserCheck />Tomar el chat
      </Button>}
      {chat?.martina_habilitada && !cerrada && humano && !chat.canal_conectado && puedeTomar &&
        <Button variant="outline" size="sm" disabled={pending} onClick={() => atender(false)}>
          <Undo2 />Devolver a Martina
        </Button>}
      {identidad?.canal === "whatsapp" && identidad.telefono && !chat?.canal_conectado &&
        <Button variant="ghost" size="icon-sm" asChild>
          <a href={waLink(identidad.telefono)} target="_blank" rel="noopener noreferrer" aria-label="Abrir conversación en WhatsApp">
            <WhatsappIcon className="size-5 text-emerald-600" />
          </a>
        </Button>}
      <Button type="button" variant="ghost" size="icon-sm" aria-label="Actualizar actividad"
        onClick={() => start(() => router.refresh())} disabled={pending}>
        <RefreshCw className={cn(pending && "animate-spin")} />
      </Button>
    </div>
    <ActividadConsulta key={hilo.ambito} inicial={hilo} nombre={nombre} leadId={leadId} origen={origen} modo={identidad ? "chat" : "todo"} />
    <div ref={pie} className="flex shrink-0 flex-col gap-2 border-t bg-background p-3">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        {responder && <Button variant={!nota ? "secondary" : "ghost"} size="sm" aria-pressed={!nota}
          disabled={pending} onClick={() => mostrarNota(false)}><MessagesSquare />Responder</Button>}
        <Button variant={nota ? "secondary" : "ghost"} size="sm" disabled={pending}
          aria-expanded={nota} onClick={() => mostrarNota(!nota)}>
          <LockKeyhole /><span className="max-[380px]:sr-only">{nota && !responder ? "Ocultar nota" : "Nota interna"}</span>
        </Button>
        {!responder && !nota && (identidad ? <>
          <Input disabled aria-label="Mensajería no disponible"
            className="min-h-10 min-w-24 flex-1 bg-muted/40 px-2 text-sm disabled:opacity-80"
            placeholder={cerrada ? "Consulta cerrada" : !chat?.salida_activa ? "Canal sin conectar" : puedeTomar ? "Tomá el chat para responder" : "Solo el responsable puede responder"} />
          <Button size="icon" disabled aria-label="Envío no disponible"><Send /></Button>
        </> : <span className="text-xs text-muted-foreground">Solo para el equipo</span>)}
      </div>
      <div hidden={!nota}><LeadNotes leadId={leadId} onSaved={() => mostrarNota(false)} /></div>
      {responder && !nota && !chat.ventana_abierta && <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3 text-sm">
        <p className="min-w-0 flex-1 basis-60">Pasaron más de 24 horas de su último mensaje. WhatsApp solo permite enviarle una plantilla.</p>
        <EnviarPlantilla chatId={chat.id} leadId={leadId} asignacion={chat.asignacion_id} />
      </div>}
      {responder && !nota && chat.ventana_abierta && <form className="flex items-end gap-2" onSubmit={e => { e.preventDefault(); enviar(); }}>
        <Textarea aria-label="Respuesta al lead" placeholder="Escribí tu respuesta" value={borrador} maxLength={4096}
          className="max-h-32 min-h-11 flex-1 resize-y sm:text-sm" rows={1} disabled={pending} onChange={e => {
            operacion.current = null;
            setError(null);
            escribir(e.target.value);
          }} />
        <Button type="submit" disabled={pending || !borrador.trim()}><Send />{error ? "Reintentar" : "Enviar"}</Button>
      </form>}
    </div>
  </Card>;
}

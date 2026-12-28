"use client";

import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Bot, CalendarCheck, GitPullRequest, LockKeyhole, Megaphone, Paperclip, StickyNote, UserCheck, UserRoundCog } from "lucide-react";
import { actividadAnterior } from "@/actions/conversations";
import { RequestAttachment } from "@/components/rentals/request-attachment";
import { Button } from "@/components/ui/button";
import { ETAPAS, MOTIVOS_DERIVACION, type EstadoEnvio, type EventoConsulta, type HiloConsulta } from "@/lib/types";
import { cn, formatDateTime } from "@/lib/utils";

const ENVIO: Record<EstadoEnvio, string> = {
  pendiente: "En cola", enviando: "Enviando", aceptado: "Aceptado por el canal", entregado: "Entregado",
  leido: "Leído", fallido: "Falló el envío", incierto: "Envío sin confirmar",
};
const AVANCE = { contacto: "Contacto", visita_agendada: "Visita agendada", visita_realizada: "Visita realizada", reserva: "Reserva" };
const ROLES = { vendedor: "Vendedor", agente_ia: "Martina", sistema: "Sistema" };

function Evento({ evento, nombre }: { evento: EventoConsulta; nombre: string }) {
  const { datos: d, autor, fecha } = evento;
  const hora = formatDateTime(fecha);
  if (d.tipo === "mensaje" && d.rol !== "sistema") {
    const propio = d.rol !== "lead";
    const remitente = d.rol === "lead" ? nombre : autor ?? ROLES[d.rol];
    return <div className={cn("flex flex-col items-start gap-1", propio && "items-end")}>
      <div className={cn("max-w-[88%] rounded-2xl border px-3.5 py-2.5 text-sm shadow-xs [overflow-wrap:anywhere]",
        !propio ? "rounded-bl-sm bg-background" : "rounded-br-sm",
        d.rol === "vendedor" && "border-primary/15 bg-primary/10",
        d.rol === "agente_ia" && "border-violet-500/15 bg-violet-500/10")}>
        <p className="mb-1 flex items-center gap-1 text-xs font-semibold">
          {d.rol === "agente_ia" && <Bot className="size-3.5" />}{remitente}
        </p>
        {d.anuncio && <p className="mb-1 flex items-start gap-1 text-xs opacity-75"><Megaphone className="mt-0.5 size-3.5 shrink-0" />Llegó por el aviso: {d.anuncio}</p>}
        {d.archivos?.map((archivo) => <div key={archivo.id} className="mb-1.5"><RequestAttachment file={archivo} chat /></div>)}
        {d.contenido && <p className="whitespace-pre-wrap">{d.contenido}</p>}
        {!d.archivos && d.media_url && /^https?:\/\//i.test(d.media_url) &&
          <a href={d.media_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
            <Paperclip className="size-3.5" />Ver adjunto ({d.formato})
          </a>}
      </div>
      <span className={cn("text-xs text-muted-foreground", (d.estado_envio === "fallido" || d.estado_envio === "incierto") && "text-destructive")}>
        {hora}{d.estado_envio && " · " + ENVIO[d.estado_envio]}
      </span>
    </div>;
  }
  if (d.tipo === "nota") {
    return <div className="rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm [overflow-wrap:anywhere]">
      <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200">
        <LockKeyhole className="size-3.5" /> Nota interna · {d.origen === "agente" ? "Martina" : autor ?? "Equipo"}
        <time className="ml-auto font-normal" dateTime={fecha}>{hora}</time>
      </div>
      <p className="whitespace-pre-wrap">{d.contenido}</p>
    </div>;
  }
  function interno() {
    switch (d.tipo) {
      case "etapa": return [GitPullRequest, d.anterior === d.etapa ? "Corrección de cierre · " + ETAPAS[d.etapa]
        : d.anterior ? ETAPAS[d.anterior] + " → " + ETAPAS[d.etapa] : "Etapa inicial · " + ETAPAS[d.etapa], d.contenido] as const;
      case "avance": return [CalendarCheck, AVANCE[d.avance], d.contenido] as const;
      case "toma": return [UserCheck, d.origen === "whatsapp_business_app" ? "Atendida desde WhatsApp Business" : "Consulta tomada"] as const;
      case "pase": return [UserRoundCog, (d.resultado === "timeout_reasignado" ? "Derivación vencida" : "Derivación") +
        " · " + (MOTIVOS_DERIVACION[d.motivo] ?? "Atención humana")] as const;
      case "asignacion": return [UserRoundCog, "Responsable · " + (d.anterior ? d.anterior + " → " : "") +
        (d.asignada ? d.responsable ?? "Equipo" : "Sin asignar")] as const;
      default: return [StickyNote, "Sistema", d.contenido] as const;
    }
  }
  const [Icono, titulo, texto] = interno();
  return <div className="mx-auto max-w-fit rounded-lg bg-muted/75 px-3 py-2 text-center text-xs text-foreground/75 [overflow-wrap:anywhere]">
    <p className="font-medium"><Icono className="mr-1 inline size-3.5" />{titulo}</p>
    {texto && <p className="mt-1 whitespace-pre-wrap">{texto}</p>}
    <p className="mt-0.5 text-[11px]">Interno · {autor && autor + " · "}{hora}</p>
  </div>;
}

function unir(anteriores: EventoConsulta[], nuevos: EventoConsulta[]) {
  const unicos = new Map([...anteriores, ...nuevos].map(e => [e.id, e]));
  return Array.from(unicos.values()).sort((a, b) => {
    const x = a.fecha + a.id, y = b.fecha + b.id;
    return x < y ? -1 : x > y ? 1 : 0;
  });
}

export type OrigenConsulta = { texto: string; vista: ReactNode };

export function ActividadConsulta({ inicial, leadId, nombre, origen }: {
  inicial: HiloConsulta; leadId: string; nombre: string; origen?: OrigenConsulta;
}) {
  const router = useRouter();
  const [lista, guardar] = useState({ inicial, data: inicial.data, cursor: inicial.siguiente });
  const [error, fallo] = useState(false);
  const [cargando, iniciar] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  const ancla = useRef<{ nodo: Element; top: number } | null>(null);
  const alFinal = useRef(true);

  // El servidor envía la ventana más reciente. Conservar la historia leída
  // únicamente si se solapan las páginas y sigue siendo el mismo hilo.
  if (inicial !== lista.inicial) {
    const ids = new Set(inicial.data.map(e => e.id));
    const conservar = inicial.siguiente && lista.data.some(e => ids.has(e.id));
    guardar({ inicial, data: conservar ? unir(lista.data, inicial.data) : inicial.data,
      cursor: conservar ? lista.cursor : inicial.siguiente });
  }

  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    if (ancla.current) {
      const { nodo, top } = ancla.current;
      if (el.contains(nodo)) el.scrollTop += nodo.getBoundingClientRect().top - top;
      ancla.current = null;
    } else if (alFinal.current) el.scrollTop = el.scrollHeight;
  }, [lista.data]);

  // La apertura del resumen o del teclado cambia el alto sin agregar eventos.
  // Mantener el final visible solo si la persona ya estaba allí.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      if (alFinal.current && !ancla.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  function anteriores() {
    const cursor = lista.cursor;
    if (!cursor || cargando) return;
    fallo(false);
    iniciar(async () => {
      try {
        const pagina = await actividadAnterior(leadId, cursor);
        if (!pagina) { router.refresh(); return; }
        const nodo = panel.current?.querySelector("[data-evento]");
        if (nodo) ancla.current = { nodo, top: nodo.getBoundingClientRect().top };
        guardar(prev => prev.cursor !== cursor ? prev :
          { ...prev, data: unir(pagina.data, prev.data), cursor: pagina.siguiente });
      } catch { fallo(true); }
    });
  }

  // Comparar recién al alcanzar el inicio real del hilo, sin confundir
  // el primer mensaje de una página intermedia con el de la consulta.
  const primero = origen && !lista.cursor
    ? lista.data.find(e => e.datos.tipo === "mensaje" && e.datos.rol === "lead")?.datos
    : undefined;
  const repetido = primero?.tipo === "mensaje" && primero.contenido.trim() === origen?.texto.trim();

  return <div ref={panel} role="region" aria-label="Actividad de la consulta"
    className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-muted/20 p-3 [overflow-anchor:none] sm:p-5"
    onScroll={e => { const el = e.currentTarget; alFinal.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}>
    {lista.cursor && <div className="text-center">
      <Button size="sm" variant="outline" onClick={anteriores} disabled={cargando}>
        <ArrowUp />{cargando ? "Cargando…" : error ? "Reintentar carga" : "Ver actividad anterior"}
      </Button>
    </div>}
    {!lista.cursor && !repetido && origen?.vista}
    {!lista.data.length && !origen && <p className="text-center text-sm text-muted-foreground">Todavía no hay actividad.</p>}
    <ol className="space-y-4">
      {lista.data.map(e => <li key={e.id} data-evento={e.id}><Evento evento={e} nombre={nombre} /></li>)}
    </ol>
  </div>;
}

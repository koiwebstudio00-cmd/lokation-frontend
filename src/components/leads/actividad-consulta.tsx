"use client";

import { useLayoutEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowUp, Bot, UserRound, CalendarCheck, GitPullRequest, LockKeyhole, Megaphone, Paperclip, StickyNote, UserCheck, UserRoundCog } from "lucide-react";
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

const zona = "America/Argentina/Tucuman";
const reloj = new Intl.DateTimeFormat("es-AR", {timeZone: zona, hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
const calendario = new Intl.DateTimeFormat("es-AR", {timeZone: zona, day: "numeric", month: "long", year: "numeric"});

function Evento({ evento, nombre, agrupado }: { evento: EventoConsulta; nombre: string; agrupado?: boolean }) {
  const { datos: d, autor, fecha } = evento;
  const hora = formatDateTime(fecha);
  if (d.tipo === "mensaje" && d.rol !== "sistema") {
    const propio = d.rol !== "lead";
    const remitente = d.rol === "lead" ? nombre : d.rol === "agente_ia" ? "Martina (IA)" : autor ?? ROLES[d.rol];
    const Icono = d.rol === "agente_ia" ? Bot : UserRound;
    return <div className={cn("flex min-w-0 flex-col items-start gap-1", propio && "items-end")}>
      {!agrupado && <p className={cn("flex items-center gap-1 px-1 text-xs font-medium",
        propio ? "text-teal-800 dark:text-teal-300" : "text-muted-foreground")}>
        <Icono className="size-3.5" />{remitente}
      </p>}
      <div data-burbuja className={cn("max-w-[88%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-xs ring-1 ring-black/5 [overflow-wrap:anywhere] sm:max-w-[78%] lg:max-w-[min(76%,38rem)] dark:ring-white/10",
        !propio ? "rounded-tl-sm bg-card" : "rounded-tr-sm bg-[#daf1e9] text-[#193c35] dark:bg-[#16443c] dark:text-teal-50",
        d.rol === "vendedor" && "bg-[#ffeadc] text-orange-950 dark:bg-[#593425] dark:text-orange-50")}>
        {agrupado && <span className="sr-only">{remitente}</span>}
        {d.anuncio && <p className="mb-1 flex items-start gap-1 text-xs opacity-75"><Megaphone className="mt-0.5 size-3.5 shrink-0" />Llegó por el aviso: {d.anuncio}</p>}
        {d.archivos?.map((archivo) => <div key={archivo.id} className="mb-1.5"><RequestAttachment file={archivo} chat /></div>)}
        {d.contenido && <p className="whitespace-pre-wrap">{d.contenido}</p>}
        {!d.archivos && d.media_url && /^https?:\/\//i.test(d.media_url) &&
          <a href={d.media_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
            <Paperclip className="size-3.5" />Ver adjunto ({d.formato})
          </a>}
        <div className={cn("mt-0.5 text-right text-[11px] leading-tight tabular-nums opacity-75",
          (d.estado_envio === "fallido" || d.estado_envio === "incierto") && "font-medium text-destructive opacity-100")}>
          <time dateTime={fecha} title={hora}>{reloj.format(new Date(fecha))}</time>
          {d.estado_envio && <span> · {ENVIO[d.estado_envio]}</span>}
        </div>
      </div>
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

export function ActividadConsulta({ inicial, leadId, nombre, origen, modo = "todo" }: {
  modo?: "todo" | "chat" | "historial";
  inicial: HiloConsulta; leadId: string; nombre: string; origen?: OrigenConsulta;
}) {
  const router = useRouter();
  const [lista, guardar] = useState({ inicial, data: inicial.data, cursor: inicial.siguiente });
  const [error, fallo] = useState(false);
  const [cargando, iniciar] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  const ancla = useRef<{ nodo: Element; top: number } | null>(null);
  const historial = modo === "historial";
  const alFinal = useRef(!historial);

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
        // Al anteponer otra página puede desaparecer la fecha o el autor
        // del primer grupo. Anclar la burbuja que el vendedor estaba leyendo.
        const fila = panel.current?.querySelector("[data-evento]");
        const nodo = fila?.querySelector("[data-burbuja]") ?? fila;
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

  const eventos = lista.data.filter(({datos}) => {
    if (modo === "todo") return true;
    const mensaje = datos.tipo === "mensaje" && datos.rol !== "sistema";
    return historial ? !mensaje : mensaje;
  });
  return <div ref={panel} role="region" aria-label={historial ? "Historial de acciones" : "Actividad de la consulta"}
    className={cn("relative min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 [overflow-anchor:none]",
      historial ? "max-h-80" : "sm:p-5", modo === "chat" && "bg-[#f6f4ef] bg-[url('/fondo-chat.svg')] dark:bg-[#222623]",
      modo === "todo" && "bg-muted/20")}
    onScroll={e => { const el = e.currentTarget; alFinal.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}>
    {lista.cursor && <div className="text-center">
      <Button size="sm" variant="outline" onClick={anteriores} disabled={cargando}>
        <ArrowUp />{cargando ? "Cargando…" : error ? "Reintentar carga" : modo === "chat" ? "Ver mensajes anteriores" : "Ver actividad anterior"}
      </Button>
    </div>}
    {!lista.cursor && !repetido && origen?.vista}
    {!eventos.length && !origen && !lista.cursor && <p className="text-center text-sm text-muted-foreground">
      {historial ? "Sin acciones registradas." : "Todavía no hay actividad."}</p>}
    <ol>
      {eventos.map((e,i) => {
        const anterior = eventos[i-1];
        const dia = calendario.format(new Date(e.fecha));
        const nuevoDia = !anterior || dia !== calendario.format(new Date(anterior.fecha));
        const agrupado = !nuevoDia && anterior.datos.tipo === "mensaje" && e.datos.tipo === "mensaje" &&
          anterior.datos.rol === e.datos.rol && anterior.autor === e.autor &&
          Date.parse(e.fecha)-Date.parse(anterior.fecha) < 300000;
        return <li key={e.id} data-evento={e.id} className={cn("first:mt-0", agrupado ? "mt-1" : "mt-3")}>
          {nuevoDia && !historial && <div className="mb-4 text-center">
            <time dateTime={e.fecha} className="inline-block rounded-full border bg-card/95 px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs">{dia}</time>
          </div>}
          <Evento evento={e} nombre={nombre} agrupado={agrupado} />
        </li>;
      })}
    </ol>
  </div>;
}

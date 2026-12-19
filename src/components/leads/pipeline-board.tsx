"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, ChevronDown, LockKeyhole, PanelLeftClose, PanelLeftOpen, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { moverConsulta, paginaPipeline, type ControlCRM } from "@/actions/leads";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { LeadFilters } from "@/lib/queries";
import { ETAPAS, type Etapa, type Pipeline, type ColumnaCRM, type TarjetaCRM } from "@/lib/types";
import { estilo } from "./etapa";
import { CierreConsulta } from "./lead-estado-select";
import { destinos, TarjetaPipeline } from "./tarjeta-pipeline";

type Props = {
  data: Pipeline; filtros: LeadFilters; editable: boolean; retorno: string; instante: number;
};
type Movimiento = { t: TarjetaCRM; etapa: Etapa; control: ControlCRM };

// Cada actualización del servidor invalida los cursores. Volver a recorrer sólo
// las páginas abiertas, conservando la columna y sus nodos identificados por ID.
function usePaginas(inicial: ColumnaCRM, filtros: LeadFilters) {
  const [actual, setActual] = useState({ inicial, columna: inicial, paginas: 1 });
  const [ocupado, start] = useTransition();
  const generacion = useRef(0);
  const router = useRouter();
  const columna = actual.paginas === 1 ? inicial : actual.columna;
  const paginas = actual.paginas;
  useEffect(() => {
    const id = ++generacion.current;
    if (paginas <= 1 || inicial === actual.inicial) return;
    let cancelado = false;
    async function actualizar() {
      let resultado = inicial;
      for (let i = 1; i < paginas && resultado.siguiente; i++) {
        const page = await paginaPipeline(filtros, inicial.etapa, resultado.siguiente);
        if (cancelado || id !== generacion.current) return;
        resultado = combinar(resultado, page);
      }
      if (!cancelado && id === generacion.current) setActual({ inicial, columna: resultado, paginas });
    }
    void actualizar().catch(() => {
      if (cancelado || id !== generacion.current) return;
      setActual({ inicial, columna: inicial, paginas: 1 });
      toast.error("No se pudieron actualizar las páginas adicionales.");
    });
    return () => { cancelado = true; };
  }, [inicial, filtros, paginas, actual.inicial]);
  function verMas() {
    const cursor = columna.siguiente;
    if (!cursor) return;
    const id = generacion.current;
    start(async () => {
      try {
        const page = await paginaPipeline(filtros, columna.etapa, cursor);
        if (id === generacion.current) setActual({ inicial, columna: combinar(columna, page), paginas: paginas + 1 });
        else router.refresh();
      } catch {
        toast.error("No pudimos cargar más consultas.");
        router.refresh();
      }
    });
  }
  return { columna, verMas, ocupado: ocupado || (paginas > 1 && inicial !== actual.inicial) };
}

function combinar(base: ColumnaCRM, pagina: ColumnaCRM) {
  const filas = new Map(base.tarjetas.map(t => [t.id, t]));
  for (const t of pagina.tarjetas) {
    if ((filas.get(t.id)?.etapaVersion ?? 0) <= t.etapaVersion) filas.set(t.id, t);
  }
  return { ...pagina, tarjetas: Array.from(filas.values()) };
}

type Acciones = {
  mover: (t: TarjetaCRM, e: Etapa) => void; arrastrar: (t: TarjetaCRM | null) => void;
  origen: TarjetaCRM | null; destino: Etapa | null; marcar: (e: Etapa | null) => void;
  activa: Etapa; ahora: number; procesando: string | null;
};

function Columna({ inicial, filtros, editable, retorno, acciones, unica }: Pick<Props, "filtros" | "editable" | "retorno"> & {
  inicial: ColumnaCRM; acciones: Acciones; unica: boolean;
}) {
  const [plegada, plegar] = useState(false);
  const { columna, verMas, ocupado } = usePaginas(inicial, filtros);
  const { etapa, tarjetas, siguiente } = columna;
  const [Icon, color] = estilo[etapa];
  const { origen, destino, marcar, mover, arrastrar, ahora, activa, procesando } = acciones;
  const admite = origen && destinos(origen.etapa).includes(etapa);
  return <section data-etapa={etapa} aria-label={ETAPAS[etapa]}
    className={cn("min-w-0 flex-col rounded-xl border border-border/80 bg-muted/45 p-2 transition-colors",
      activa === etapa ? "flex" : "hidden", "@min-[52rem]:flex @min-[52rem]:h-full @min-[52rem]:shrink-0",
      unica ? "w-full" : plegada ? "@min-[52rem]:w-14" : "@min-[52rem]:w-[calc((100%-1.5rem)/3)] @min-[69rem]:w-[calc((100%-2.25rem)/4)] @min-[92rem]:w-[calc((100%-3rem)/5)]",
      destino === etapa && admite && "border-primary bg-primary/10", origen && !admite && origen.etapa !== etapa && "opacity-60")}
    onDragOver={event => {
      if (!admite) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      marcar(etapa);
    }}
    onDragLeave={event => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) marcar(null); }}
    onDrop={event => {
      event.preventDefault();
      if (admite && origen && event.dataTransfer.getData("text/plain") === origen.id) mover(origen, etapa);
      arrastrar(null);
    }}>
    <div className={cn("hidden items-center gap-2 px-1 py-1.5 @min-[52rem]:flex", plegada && "flex-col")}>
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", color)}><Icon className="size-4" /></span>
      <h2 className={cn("min-w-0 text-sm font-semibold", plegada && "order-last [writing-mode:vertical-rl]")}>{ETAPAS[etapa]}</h2>
      <span className="rounded-full bg-background px-2 text-xs font-semibold leading-5 tabular-nums">{inicial.total}</span>
      {!unica && <Button size="icon-xs" variant="ghost" className={cn(!plegada && "ml-auto", "text-foreground/60")}
        aria-label={(plegada ? "Expandir " : "Plegar ") + ETAPAS[etapa]} onClick={() => plegar(!plegada)}>
        {plegada ? <PanelLeftOpen /> : <PanelLeftClose />}
      </Button>}
    </div>
    <div className={cn("min-h-0 flex-1 space-y-2.5 @min-[52rem]:mt-2 @min-[52rem]:overflow-y-auto @min-[52rem]:overscroll-contain [scrollbar-width:thin]",
      plegada && "@min-[52rem]:hidden")}>
      {tarjetas.map(t => <TarjetaPipeline key={t.id} t={t} editable={editable} retorno={retorno}
        mover={mover} arrastrar={arrastrar} ahora={ahora} ocupada={procesando === t.id} />)}
      {!tarjetas.length && <div className="rounded-lg border border-dashed border-foreground/15 p-6 text-center text-xs text-foreground/65">
        {admite ? "Soltá la consulta acá" : "Sin consultas"}
      </div>}
      {siguiente && <Button className="w-full" variant="ghost" disabled={ocupado} onClick={verMas}>
        {ocupado ? <LoaderCircle className="animate-spin" /> : <ChevronDown />}Ver más
      </Button>}
    </div>
  </section>;
}

export function PipelineBoard({ data, filtros, retorno, editable, instante }: Props) {
  const { columnas } = data;
  const router = useRouter();
  const [activa, elegir] = useState<Etapa>(() => columnas.find(c => c.etapa === "para_contactar" && c.total)?.etapa
    ?? columnas.find(c => c.total)?.etapa ?? columnas[0].etapa);
  const [origen, setOrigen] = useState<TarjetaCRM | null>(null);
  const [destino, marcar] = useState<Etapa | null>(null);
  const [dialogo, setDialogo] = useState<Movimiento | null>(null);
  const [pendiente, procesar] = useTransition();
  const [ocupada, ocupar] = useState<string | null>(null);
  const [ahora, actualizarHora] = useState(instante);
  const carril = useRef<HTMLDivElement>(null);
  const selector = useRef<HTMLSelectElement>(null);
  const salto = useRef<HTMLSelectElement>(null);
  const opciones = columnas.map(c => <option key={c.etapa} value={c.etapa}>{ETAPAS[c.etapa]} ({c.total})</option>);

  useEffect(() => {
    const reloj = setInterval(() => actualizarHora(Date.now()), 60000);
    return () => clearInterval(reloj);
  }, []);

  function arrastrar(t: TarjetaCRM | null) {
    marcar(null);
    setOrigen(t);
  }
  function mostrar(etapa: Etapa) {
    elegir(etapa);
    const el = carril.current;
    const col = el?.querySelector<HTMLElement>('[data-etapa="' + etapa + '"]');
    if (el && col && el.scrollWidth > el.clientWidth)
      el.scrollTo({ left: col.offsetLeft, behavior: "smooth" });
  }

  function confirmar({ t, etapa, control }: Movimiento, motivo?: string) {
    ocupar(t.id);
    procesar(async () => {
      try {
        const error = await moverConsulta(t.id, etapa, control, motivo);
        if (error) toast.error(error);
        else {
          toast.success(t.nombre + " · " + ETAPAS[etapa]);
          if (columnas.some(c => c.etapa === etapa)) mostrar(etapa);
        }
      } catch {
        toast.error("No pudimos confirmar el movimiento. Actualizamos el tablero.");
        router.refresh();
      } finally {
        setDialogo(null);
        ocupar(null);
        (selector.current?.offsetWidth ? selector : salto).current?.focus({ preventScroll: true });
      }
    });
  }
  function mover(t: TarjetaCRM, etapa: Etapa) {
    if (pendiente || !editable || !t.puedeMover || !destinos(t.etapa).includes(etapa)) return;
    const m = { t, etapa, control: { version: t.etapaVersion, operacion_id: crypto.randomUUID() } };
    if (["ganada", "perdida", "recontacto", "para_contactar"].includes(etapa)) setDialogo(m);
    else confirmar(m);
  }

  return <div className="space-y-2 pb-20 md:pb-0">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <div className="min-w-0 flex-1 @min-[52rem]:hidden">
          <Select ref={selector} className="h-9 py-0 text-sm" aria-label="Etapa visible" value={activa}
            onChange={e => mostrar(e.target.value as Etapa)}>{opciones}</Select>
        </div>
        <div className="hidden @min-[52rem]:block">
          <Select ref={salto} className="h-9 py-0 text-sm" aria-label="Ir a etapa" value=""
            onChange={e => mostrar(e.target.value as Etapa)}>
            <option value="" disabled>Ir a etapa…</option>
            {opciones}
          </Select>
        </div>
        {!editable && <span className="flex items-center gap-1 text-xs text-muted-foreground"><LockKeyhole className="size-3.5" />Solo lectura</span>}
      </div>
      {columnas.length > 1 && <div className="hidden gap-1 @min-[52rem]:flex">
        {([-1, 1] as const).map(signo => <Button key={signo} variant="outline" size="icon-sm"
          aria-label={signo === 1 ? "Etapas siguientes" : "Etapas anteriores"}
          onClick={() => carril.current?.scrollBy({ left: signo * (carril.current?.clientWidth ?? 0) * 0.85, behavior: "smooth" })}>
          {signo === 1 ? <ChevronRight /> : <ChevronLeft />}
        </Button>)}
      </div>}
    </div>

    <div ref={carril} className="relative min-w-0 gap-3 @min-[52rem]:flex @min-[52rem]:h-[max(24rem,calc(100dvh-17.5rem))] @min-[52rem]:overflow-x-auto @min-[52rem]:pb-1 [scrollbar-width:thin]"
      onDragOver={e => {
        const el = e.currentTarget;
        const { left, right } = el.getBoundingClientRect();
        if (e.clientX < left + 44) el.scrollBy(-40, 0);
        if (e.clientX > right - 44) el.scrollBy(40, 0);
      }}>
      {columnas.map(c => <Columna key={c.etapa} inicial={c} filtros={filtros} retorno={retorno}
        editable={editable} unica={columnas.length === 1}
        acciones={{ origen, destino, marcar, activa, ahora, mover, arrastrar, procesando: ocupada }} />)}
    </div>

    {dialogo && (dialogo.etapa === "ganada" || dialogo.etapa === "perdida" ?
      <CierreConsulta leadId={dialogo.t.id} resultado={dialogo.etapa} control={dialogo.control} onClose={() => setDialogo(null)} />
      : <Dialog open onOpenChange={open => { if (!open && !pendiente) setDialogo(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{ETAPAS[dialogo.etapa]} · {dialogo.t.nombre}</DialogTitle>
            <DialogDescription>{dialogo.etapa === "recontacto" ? "Registrá el contacto que realizaste." : "Explicá por qué vuelve a la cola de contacto."}</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={e => {
            e.preventDefault();
            const motivo = String(new FormData(e.currentTarget).get("motivo") ?? "").trim();
            if (!motivo) return toast.error("Completá el motivo.");
            confirmar(dialogo, motivo);
          }}>
            <Textarea required name="motivo" aria-label="Motivo" maxLength={500} />
            <DialogFooter>
              <Button type="button" variant="outline" disabled={pendiente} onClick={() => setDialogo(null)}>Cancelar</Button>
              <Button type="submit" disabled={pendiente}>Confirmar movimiento</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>)}
  </div>;
}

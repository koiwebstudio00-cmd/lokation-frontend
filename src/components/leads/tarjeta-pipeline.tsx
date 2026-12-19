"use client";

import Link from "next/link";
import { AlarmClock, ArrowRight, Building2, Clock3, Ellipsis, Flame, GripVertical, Search, Snowflake, Sun, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { ETAPAS, TEMPERATURAS, type Etapa, type TarjetaCRM } from "@/lib/types";
import { CanalBadge } from "./estado-badge";
import { etapas, estilo } from "./etapa";

export function destinos(origen: Etapa) {
  if (["ganada", "perdida", "con_agente"].includes(origen)) return [];
  return etapas.filter(e => e !== origen && e !== "con_agente" &&
    (e !== "dormida" || origen === "en_seguimiento") && (e !== "recontacto" || origen === "dormida"));
}

const temperaturas = {
  caliente: [Flame, "text-orange-700 dark:text-orange-300"],
  tibia: [Sun, "text-amber-700 dark:text-yellow-300"],
  fria: [Snowflake, "text-blue-700 dark:text-blue-300"],
} as const;

function busqueda(t: TarjetaCRM) {
  const precio = (n: number) => n.toLocaleString("es-AR");
  const { presupuestoMin: min, presupuestoMax: max } = t;
  const rango = min != null && max != null ? precio(min) + " – " + precio(max)
    : min != null ? "Desde " + precio(min) : max != null ? "Hasta " + precio(max) : "";
  const zona = t.zonas.length ? t.zonas.join(", ") : t.ciudad;
  const que = [t.operacion, t.tipos.map(tipo => tipo.replaceAll("_", " ")).join(", "), zona].filter(Boolean).join(" · ");
  return { que, monto: rango ? [rango, t.moneda].filter(Boolean).join(" ") : "" };
}

function antiguedad(fecha: string, ahora: number) {
  const minutos = Math.max(0, Math.floor((ahora - Date.parse(fecha)) / 60000));
  if (minutos < 60) return minutos + " min";
  if (minutos < 1440) return Math.floor(minutos / 60) + " h";
  const dias = Math.floor(minutos / 1440);
  return dias === 1 ? "1 día" : dias + " días";
}

export function TarjetaPipeline({ t, editable, retorno, mover, arrastrar, ahora, ocupada }: {
  t: TarjetaCRM; editable: boolean; retorno: string; ocupada: boolean; ahora: number;
  mover: (t: TarjetaCRM, etapa: Etapa) => void;
  arrastrar: (t: TarjetaCRM | null) => void;
}) {
  const opciones = editable && t.puedeMover ? destinos(t.etapa) : [];
  const movible = opciones.length > 0 && !ocupada;
  const { que, monto } = busqueda(t);
  const [Termometro, tono] = temperaturas[t.temperatura ?? "fria"];
  const iniciales = t.nombre.trim().split(/\s+/).slice(0,2).map(s => s[0]).join("").toUpperCase();
  const vencida = t.venceAt && Date.parse(t.venceAt) <= ahora;
  const horario = t.venceAt && new Date(t.venceAt).toLocaleString("es-AR",
    { timeZone: "America/Argentina/Tucuman", day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit" });
  const alerta = t.etapa === "recontacto" && horario ? (vencida ? "Recontacto vencido" : "Recontacto hasta")
    : vencida ? "Plazo vencido" : t.atencion ? "Necesita atención"
    : !t.tomadoAt && t.etapa === "para_contactar" ? "Sin tomar" : "";
  const href = "/consultas/" + t.id + retorno;
  return <article data-consulta={t.id} aria-label={t.nombre} draggable={movible}
    onDragStart={e => {
      if (!movible) { e.preventDefault(); return; }
      e.dataTransfer.setData("text/plain", t.id);
      e.dataTransfer.effectAllowed = "move";
      arrastrar(t);
    }}
    onDragEnd={() => arrastrar(null)}
    className={cn("rounded-xl border bg-background p-3.5 text-sm shadow-xs transition-colors hover:border-primary/40",
      (vencida || t.atencion) && "border-l-[3px] border-l-destructive",
      movible && "cursor-grab active:cursor-grabbing", ocupada && "opacity-60")}>
    <div className="flex items-center gap-2">
      <Link href={href} prefetch={false} draggable={false}
        className="flex min-w-0 flex-1 items-center gap-2 font-semibold hover:text-primary">
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold", estilo[t.etapa][1])}>{iniciales}</span>
        <span className="min-w-0 [overflow-wrap:anywhere]">{t.nombre}</span>
      </Link>
      {movible && <GripVertical aria-hidden className="hidden size-4 shrink-0 text-muted-foreground/65 @min-[52rem]:block" />}
      {opciones.length > 0 && <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" className="-mr-1" disabled={ocupada} aria-label={"Mover a otra etapa · " + t.nombre}>
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel>Mover a</DropdownMenuLabel>
          {opciones.map(e => {
            const [Icono, color] = estilo[e];
            return <DropdownMenuItem key={e} onSelect={() => mover(t, e)}>
              <span className={cn("rounded-md p-1", color)}><Icono className="size-4 text-inherit" /></span>{ETAPAS[e]}
            </DropdownMenuItem>;
          })}
        </DropdownMenuContent>
      </DropdownMenu>}
    </div>
    <div className="my-3 flex flex-wrap items-center gap-2">
      <CanalBadge canal={t.canal} />
      {t.temperatura && <span className={cn("inline-flex items-center gap-1 text-xs font-medium", tono)}>
        <Termometro className="size-3.5" />{TEMPERATURAS[t.temperatura]}
      </span>}
      {(alerta || horario) && <span className={cn("inline-flex items-center gap-1 text-xs font-medium",
        vencida || t.atencion ? "text-destructive" : "text-amber-800 dark:text-amber-200")}>
        <AlarmClock className="size-3.5 shrink-0" />{[alerta, horario].filter(Boolean).join(" · ")}
      </span>}
    </div>
    <div className="space-y-2 text-[13px] leading-snug [overflow-wrap:anywhere]">
      {t.property && <Link draggable={false} href={href} prefetch={false} className="flex gap-2 hover:text-primary">
        <Building2 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />{t.property.titulo}
      </Link>}
      {(que || monto) && <div className="flex gap-2">
        <Search className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        <div><p className="first-letter:uppercase">{que}</p><p className="font-semibold">{monto}</p></div>
      </div>}
      {t.otrasBusquedas>0 && <p className="text-xs text-muted-foreground">+{t.otrasBusquedas} {t.otrasBusquedas===1?"búsqueda adicional":"búsquedas adicionales"}</p>}
      {!t.property && !que && !monto && <p className="text-muted-foreground">Sin búsqueda registrada</p>}
      {(t.siguientePaso || t.fechaPaso) && <div className="flex gap-2 rounded-md bg-muted/60 p-2">
        <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <span>{t.pasoSugerido && "Sugerencia · "}{[t.siguientePaso, t.fechaPaso?.split("-").reverse().join("/")].filter(Boolean).join(" · ")}</span>
      </div>}
    </div>
    <footer className="mt-3 flex items-center justify-between gap-2 border-t pt-2.5 text-xs text-foreground/70">
      <span className="flex min-w-0 items-center gap-1.5"><UserRound className="size-3.5 shrink-0" />
        <span className="truncate">{t.assignee?.nombre ?? "Sin asignar"}</span></span>
      <span title={(t.etapaEstimada ? "Inicio estimado" : "En esta etapa") + " · " + t.etapaDesde.slice(0,10)}
        className="flex shrink-0 items-center gap-1 tabular-nums"><Clock3 className="size-3.5" />
        {t.etapaEstimada ? "≈ " : ""}{antiguedad(t.etapaDesde, ahora)}</span>
    </footer>
  </article>;
}

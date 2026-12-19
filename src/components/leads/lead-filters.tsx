"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Columns3, LayoutGrid, Search, SlidersHorizontal, Table2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { CANALES, CLASIFICACIONES, ESTADOS_LEAD, ETAPAS, TEMPERATURAS, type VistaConsultas } from "@/lib/types";

const vistas = [
  ["tabla", "Tabla", Table2], ["cards", "Tarjetas", LayoutGrid], ["pipeline", "Pipeline", Columns3],
] as const;

export function VistaConsultasToggle({ vista, tablero }: { vista: VistaConsultas; tablero: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  return <div role="group" aria-label="Vista de consultas" className="flex max-w-full rounded-lg bg-muted p-1">
    {vistas.map(([key, titulo, Icon]) => (key !== "pipeline" || tablero) && (
      <button key={key} type="button" disabled={pending} aria-pressed={vista === key}
        className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium outline-offset-2",
          vista === key ? "bg-background text-foreground shadow-sm" : "text-foreground/65 hover:text-foreground")}
        onClick={() => start(() => {
          document.cookie = "vista_consultas=" + key + "; Path=/; Max-Age=31536000; SameSite=Lax";
          const next = new URLSearchParams(params);
          next.set("vista", key);
          router.replace("/consultas?" + next, { scroll: false });
        })}><Icon className="size-4" />{titulo}</button>
    ))}
  </div>;
}

type Opcion = { value: string; label: string };

export function LeadFilters({ vendedores, propiedades, pipeline, diasCierres, mostrarEtapa }: {
  mostrarEtapa: boolean;
  diasCierres: number;
  vendedores: { id: string; nombre: string }[];
  propiedades: { id: string; titulo: string }[];
  pipeline: boolean;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const [abierto, abrir] = useState(false);
  const [q, setQ] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function cambiar(key: string, value: string) {
    clearTimeout(timer.current);
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("pagina");
    if (key !== "q" && q.trim()) next.set("q", q.trim());
    router.replace("/consultas?" + next, { scroll: false });
  }

  const filtros: [string, string, Opcion[]][] = [
    ["etapa", "Etapa", Object.entries(ETAPAS).map(([value, label]) => ({ value, label }))],
    ["canal", "Canal", CANALES],
    ["estado", "Estado", ESTADOS_LEAD],
    ["temperatura", "Temperatura", Object.entries({ ...TEMPERATURAS, sin_evaluar: "Sin evaluar" }).map(([value, label]) => ({ value, label }))],
    ["clasificacion", "Clasificación", CLASIFICACIONES],
    ["propiedad", "Propiedad", propiedades.map(p => ({ value: p.id, label: p.titulo }))],
    ["atencion", "Atención", [{ value: "true", label: "Necesita atención" }]],
    ["sin_tomar", "Toma", [{ value: "true", label: "Sin tomar" }, { value: "false", label: "Tomadas" }]],
  ];
  if (vendedores.length) filtros.splice(2, 0, ["asignado", "Responsable", vendedores.map(v => ({ value: v.id, label: v.nombre }))]);
  if (!mostrarEtapa) filtros.splice(filtros.findIndex(([k]) => k === "etapa"), 1);
  const activos = filtros.filter(([k]) => params.get(k));

  return <div className="space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-0 flex-1 basis-44">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" className="h-9 pl-9 text-sm" placeholder="Buscar por nombre, email o teléfono…"
          aria-label="Buscar consultas" value={q} onChange={e => {
            const valor = e.target.value;
            setQ(valor);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => cambiar("q", valor.trim()), 350);
          }} />
      </div>
      <Button variant={abierto ? "secondary" : "outline"} aria-expanded={abierto}
        onClick={() => abrir(!abierto)}><SlidersHorizontal />Filtros{activos.length ? " (" + activos.length + ")" : ""}</Button>
      {pipeline && <div className="w-full @min-[36rem]:w-auto"><Select aria-label="Período de cierres" className="h-9 py-0 text-sm"
        value={params.get("cierres") === "todos" ? "todos" : ""}
        onChange={e => cambiar("cierres", e.target.value)}>
        <option value="">{diasCierres === 1 ? "Cierres de las últimas 24 horas" : `Cierres de los últimos ${diasCierres} días`}</option>
        <option value="todos">Todos los cierres</option>
      </Select></div>}
    </div>
    {abierto && <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2 rounded-xl border bg-muted/30 p-3">
      {filtros.map(([key, label, opciones]) => (
        <Select key={key} aria-label={label} value={params.get(key) ?? ""} className="h-9 min-w-0 truncate py-0 text-sm"
          onChange={e => cambiar(key, e.target.value)}>
          <option value="">{label}</option>
          {opciones.map(o => <option value={o.value} key={o.value}>{o.label}</option>)}
        </Select>
      ))}
    </div>}
    {!!activos.length && <div className="flex flex-wrap gap-1.5">
      {activos.map(([k, label, opciones]) => <Button key={k} variant="secondary" size="xs" className="max-w-full"
        onClick={() => cambiar(k, "")}>
        <span className="truncate">{label} · {opciones.find(o => o.value === params.get(k))?.label ?? "Sin datos"}</span><X />
      </Button>)}
      <Button variant="ghost" size="xs" onClick={() => {
        clearTimeout(timer.current);
        const next = new URLSearchParams(params);
        for (const key of [...filtros.map(([k]) => k), "q", "pagina"]) next.delete(key);
        setQ("");
        router.replace("/consultas?" + next, { scroll: false });
      }}>Limpiar filtros</Button>
    </div>}
  </div>;
}

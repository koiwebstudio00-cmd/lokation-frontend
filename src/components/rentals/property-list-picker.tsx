"use client";

/**
 * Lista de propiedades para elegir en el asistente de nuevo alquiler: foto de
 * portada, título, dirección y tipo, con búsqueda. Al elegir una queda sola,
 * con «Cambiar» para volver a la lista.
 */

import Image from "next/image";
import { useEffect, useState } from "react";
import { Building2, Check, ChevronLeft, ChevronRight, MapPin, RefreshCw, Search } from "lucide-react";
import { wizardProperties, type WizardProperty, type WizardPropertyPage } from "@/actions/nuevo-alquiler";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { imageUrl } from "@/lib/utils";

type Picked = { id: string; label: string };

function Thumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-status-info-bg text-status-info-fg sm:size-16">
      {src ? <Image src={imageUrl(src)} alt={alt} fill sizes="64px" className="object-cover" /> : <Building2 className="size-5" aria-hidden />}
    </span>
  );
}

function PropertyRow({ p, typeLabel, onClick }: {
  p: WizardProperty; typeLabel: (tipo: string) => string; onClick?: () => void;
}) {
  const place = [p.direccion, p.zona, p.ciudad].filter(Boolean).join(" · ");
  const body = (
    <>
      <Thumb src={p.portada} alt={p.titulo} />
      <span className="min-w-0 flex-1 space-y-1">
        <span className="line-clamp-2 break-words font-medium">{p.titulo}</span>
        {place && (
          <span className="flex items-start gap-1 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span className="line-clamp-1 break-words">{place}</span>
          </span>
        )}
        <span className="flex flex-wrap gap-1">
          <Badge variant="secondary" className="font-normal">{typeLabel(p.tipo)}</Badge>
          {p.administrationOnly && <Badge variant="outline" className="font-normal">Solo administración</Badge>}
        </span>
      </span>
    </>
  );
  if (!onClick) return (
    <div className="flex min-w-0 items-center gap-3 rounded-lg border bg-status-success-bg/40 p-3">
      {body}<Check className="size-4 shrink-0 text-status-success-fg" aria-label="Elegida" />
    </div>
  );
  return (
    <Button type="button" variant="outline" aria-label={`Elegir ${p.titulo}`} onClick={onClick}
      className="h-full min-h-20 w-full min-w-0 justify-start gap-3 p-2.5 text-left whitespace-normal shadow-none hover:border-primary/50 focus-visible:ring-inset">
      {body}
    </Button>
  );
}

type Lookup = { query: string; page: number };

export function PropertyListPicker({ value, onPick, invalid, typeLabel }: {
  value: Picked | null;
  onPick: (p: Picked | null) => void;
  invalid?: boolean;
  typeLabel: (tipo: string) => string;
}) {
  const [lookup, setLookup] = useState<Lookup>({ query: "", page: 1 });
  const [response, setResponse] = useState<{ lookup: Lookup; result: WizardPropertyPage | { error: string } } | null>(null);
  const [picked, setPicked] = useState<WizardProperty | null>(null);
  const result = response?.lookup === lookup ? response.result : null;
  const loading = result === null;
  const error = result && "error" in result ? result.error : null;
  const items = result && "items" in result ? result.items : [];
  const meta = response?.lookup.query === lookup.query && "meta" in response.result ? response.result.meta : null;

  useEffect(() => {
    if (value) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const result = await wizardProperties(lookup.query, lookup.page);
        if (!active) return;
        // Una baja concurrente puede vaciar la última página mientras se consulta.
        if ("meta" in result && lookup.page > 1 && !result.items.length) {
          const lastPage = Math.max(1, Math.ceil(result.meta.total / result.meta.limit));
          if (lastPage < lookup.page) {
            setLookup({ ...lookup, page: lastPage });
            return;
          }
        }
        setResponse({ lookup, result });
      } catch {
        if (active) setResponse({ lookup, result: { error: "No pudimos cargar las propiedades." } });
      }
    }, lookup.query && lookup.page === 1 ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [lookup, value]);

  if (value) {
    const shown = picked?.id === value.id ? picked : items.find((p) => p.id === value.id);
    return (
      <div className="space-y-2">
        {shown ? <PropertyRow p={shown} typeLabel={typeLabel} />
          : <div className="rounded-lg border bg-card p-3 font-medium">{value.label}</div>}
        <Button type="button" variant="outline" className="h-11 w-fit md:h-9" onClick={() => onPick(null)}>
          <RefreshCw /> Cambiar propiedad
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <InputGroup className="h-11 md:h-9" data-invalid={invalid || undefined}>
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput id="wizard-propiedad" type="search" placeholder="Buscá por título o dirección" maxLength={160} value={lookup.query}
          onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
          onChange={(e) => setLookup({ query: e.target.value, page: 1 })} aria-invalid={invalid} autoComplete="off" />
        {loading && <InputGroupAddon align="inline-end"><Spinner /></InputGroupAddon>}
      </InputGroup>
      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
          {error}<Button type="button" variant="outline" size="sm" onClick={() => setLookup({ ...lookup })}>Reintentar</Button>
        </div>
      )}
      <div key={lookup.page + ":" + lookup.query} role="group" aria-label="Propiedades disponibles" aria-busy={loading}
        className="grid max-h-[clamp(12rem,38dvh,25rem)] min-w-0 grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-2 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]">
        {loading && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 rounded-lg" />)}
        {items.map((p) => (
          <PropertyRow key={p.id} p={p} typeLabel={typeLabel} onClick={() => { setPicked(p); onPick({ id: p.id, label: p.titulo }); }} />
        ))}
      </div>
      {!loading && !error && items.length === 0 && (
        <Empty className="border py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Search /></EmptyMedia>
            <EmptyTitle>{lookup.query ? "No hay coincidencias" : "No hay propiedades para alquilar"}</EmptyTitle>
            <EmptyDescription>Podés cargar una propiedad nueva desde la opción de arriba.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {meta && meta.total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
          <span role="status" className="text-xs text-muted-foreground tabular-nums">
            {(meta.page - 1) * meta.limit + 1}–{Math.min(meta.page * meta.limit, meta.total)} de {meta.total} {meta.total === 1 ? "propiedad" : "propiedades"}
          </span>
          {meta.total > meta.limit && (
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="icon" aria-label="Página anterior de propiedades"
                disabled={loading || lookup.page === 1} onClick={() => setLookup({ ...lookup, page: lookup.page - 1 })}><ChevronLeft /></Button>
              <Button type="button" variant="outline" size="icon" aria-label="Página siguiente de propiedades"
                disabled={loading || lookup.page * meta.limit >= meta.total} onClick={() => setLookup({ ...lookup, page: lookup.page + 1 })}><ChevronRight /></Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

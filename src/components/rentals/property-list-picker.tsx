"use client";

/**
 * Lista de propiedades para elegir en el asistente de nuevo alquiler: foto de
 * portada, título, dirección y tipo, con búsqueda. Al elegir una queda sola,
 * con «Cambiar» para volver a la lista.
 */

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ImageOff, MapPin, RefreshCw, Search } from "lucide-react";
import { wizardProperties, type WizardProperty } from "@/actions/nuevo-alquiler";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn, imageUrl } from "@/lib/utils";

type Picked = { id: string; label: string };

function Thumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <span className="relative flex aspect-[4/3] w-24 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground sm:w-28">
      {src ? <Image src={imageUrl(src)} alt={alt} fill sizes="112px" className="object-cover" /> : <ImageOff className="size-5" aria-hidden />}
    </span>
  );
}

function PropertyRow({ p, typeLabel, selected, onClick }: {
  p: WizardProperty; typeLabel: (tipo: string) => string; selected?: boolean; onClick?: () => void;
}) {
  const place = [p.direccion, p.zona, p.ciudad].filter(Boolean).join(" · ");
  const body = (
    <>
      <Thumb src={p.portada} alt={p.titulo} />
      <span className="min-w-0 flex-1 space-y-1">
        <span className="line-clamp-2 pr-5 font-medium">{p.titulo}</span>
        {place && (
          <span className="flex items-start gap-1 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span className="line-clamp-2">{place}</span>
          </span>
        )}
        <span className="flex flex-wrap gap-1.5">
          <Badge variant="secondary" className="font-normal">{typeLabel(p.tipo)}</Badge>
          {p.administrationOnly && <Badge variant="outline" className="font-normal">Solo administración</Badge>}
        </span>
      </span>
    </>
  );
  if (!onClick) return <div className="flex items-center gap-3 rounded-lg border bg-card p-2.5">{body}</div>;
  return (
    <button type="button" role="radio" aria-checked={Boolean(selected)} onClick={onClick}
      className={cn("relative flex w-full items-center gap-3 rounded-lg border bg-card p-2.5 text-left transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        selected && "border-primary ring-1 ring-primary")}>
      {body}
      {selected && <Check className="absolute top-2.5 right-2.5 size-4 text-primary" aria-hidden />}
    </button>
  );
}

export function PropertyListPicker({ value, onPick, invalid, typeLabel }: {
  value: Picked | null;
  onPick: (p: Picked | null) => void;
  invalid?: boolean;
  typeLabel: (tipo: string) => string;
}) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<WizardProperty[]>([]);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<WizardProperty | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const request = useRef(0);

  const load = useCallback((query: string, nextPage: number) => {
    const current = ++request.current;
    setLoading(true);
    wizardProperties(query, nextPage).then((result) => {
      if (current !== request.current) return;
      setError(result.error ?? null);
      setItems((prev) => (nextPage === 1 ? result.items : [...prev, ...result.items]));
      setMore(result.more);
      setPage(nextPage);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => load(q, 1), q ? 300 : 0);
    return () => clearTimeout(timer.current);
  }, [q, load]);

  // Elegida: solo esa, con acceso a cambiarla.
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
        <InputGroupInput id="wizard-propiedad" type="search" placeholder="Buscá por título, dirección o barrio" value={q}
          onChange={(e) => setQ(e.target.value)} aria-invalid={invalid} autoComplete="off" />
        {loading && <InputGroupAddon align="inline-end"><Spinner /></InputGroupAddon>}
      </InputGroup>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div role="radiogroup" aria-label="Propiedades" className="grid max-h-[28rem] gap-2 overflow-y-auto pr-1 md:grid-cols-2">
        {loading && items.length === 0 && Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
        {items.map((p) => (
          <PropertyRow key={p.id} p={p} typeLabel={typeLabel} onClick={() => { setPicked(p); onPick({ id: p.id, label: p.titulo }); }} />
        ))}
      </div>
      {!loading && !error && items.length === 0 && (
        <Empty className="border py-8">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Search /></EmptyMedia>
            <EmptyTitle>{q ? "No hay coincidencias" : "No hay propiedades para alquilar"}</EmptyTitle>
            <EmptyDescription>Podés cargar una propiedad nueva desde la opción de arriba.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {more && (
        <Button type="button" variant="ghost" className="h-11 w-full md:h-9" disabled={loading} onClick={() => load(q, page + 1)}>
          Ver más propiedades
        </Button>
      )}
    </div>
  );
}

"use client";

/** Avisos de «ya está cargado» para personas y propiedades nuevas. */

import { useEffect, useState } from "react";
import { UserRoundSearch, HousePlug } from "lucide-react";
import { findMatches, type PersonMatch, type PropertyMatch, type WizardProperty } from "@/actions/nuevo-alquiler";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const REASONS = { documento: "mismo documento", telefono: "mismo teléfono", nombre: "nombre parecido" } as const;

export function PersonMatches({ person, onUse }: {
  person: { nombre: string; dni: string; cuit: string; telefono: string }; onUse: (person: { id: string; label: string }) => void;
}) {
  const [found, setFound] = useState<{ for: string; matches: PersonMatch[] }>({ for: "", matches: [] });
  const query = JSON.stringify([person.nombre.trim(), person.dni.trim(), person.cuit.trim(), person.telefono.trim()]);
  useEffect(() => {
    let active = true;
    const [nombre, dni, cuit, telefono] = JSON.parse(query) as string[];
    if (!nombre && !dni && !cuit && !telefono) return;
    const timer = setTimeout(async () => {
      const { personas } = await findMatches({ personas: [{ nombre, dni, cuit, telefono }] });
      if (active) setFound({ for: query, matches: personas[0] ?? [] });
    }, 500);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);
  if (found.for !== query || !found.matches.length) return null;
  const same = found.matches.filter((m) => m.reason === "documento");
  const list = same.length ? same : found.matches.slice(0, 3);
  return (
    <Alert className="border-status-warning-solid/40">
      <UserRoundSearch />
      <AlertTitle className="line-clamp-none">{same.length ? "Esta persona ya está cargada" : "Puede que ya esté cargada"}</AlertTitle>
      <AlertDescription className="w-full gap-2">
        {list.map((m) => (
          <div key={m.id} className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 break-words"><span className="font-medium text-foreground">{m.nombre}</span> · {REASONS[m.reason]}</span>
            <Button type="button" variant="outline" size="sm" className="h-11 text-foreground md:h-8" onClick={() => onUse({ id: m.id, label: m.nombre })}>Usar esta ficha</Button>
          </div>
        ))}
      </AlertDescription>
    </Alert>
  );
}

export function PropertyMatches({ direccion, ciudad, onUse }: { direccion: string; ciudad: string; onUse: (property: WizardProperty) => void }) {
  const [found, setFound] = useState<{ for: string; matches: PropertyMatch[] }>({ for: "", matches: [] });
  const query = JSON.stringify([direccion.trim(), ciudad.trim()]);
  useEffect(() => {
    let active = true;
    const [address, city] = JSON.parse(query) as string[];
    if (!/\p{L}.*\d/u.test(address!)) return;
    const timer = setTimeout(async () => {
      const { propiedades } = await findMatches({ direccion: address, ciudad: city });
      if (active) setFound({ for: query, matches: propiedades });
    }, 500);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);
  if (found.for !== query || !found.matches.length) return null;
  const exact = found.matches.filter((m) => m.exact);
  return (
    <Alert className="border-status-warning-solid/40">
      <HousePlug />
      <AlertTitle className="line-clamp-none">{exact.length ? "Esta propiedad ya está cargada" : "Hay propiedades en la misma dirección"}</AlertTitle>
      <AlertDescription className="w-full gap-2">
        {(exact.length ? exact : found.matches.slice(0, 3)).map((m) => (
          <div key={m.id} className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="min-w-0 break-words"><span className="font-medium text-foreground">{m.titulo}</span> · {m.direccion}
              {m.ocupada ? " · ya tiene un alquiler vigente" : !m.elegible ? " · está en venta, no en alquiler" : ""}</span>
            {!m.ocupada && m.elegible && <Button type="button" variant="outline" size="sm" className="h-11 text-foreground md:h-8" onClick={() => onUse(m)}>Usar esta propiedad</Button>}
          </div>
        ))}
        {!exact.length && <span>Si es otra unidad, seguí con la carga.</span>}
      </AlertDescription>
    </Alert>
  );
}

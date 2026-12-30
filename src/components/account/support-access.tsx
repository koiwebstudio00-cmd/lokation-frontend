"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cortarSoporte, darSoporte } from "@/actions/cuenta";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const HORAS = [["1", "1 hora"], ["4", "4 horas"], ["24", "24 horas"]];
export function SupportAccess({ abierto }: { abierto: boolean }) {
  const [horas, setHoras] = useState("4"), [pendiente, iniciar] = useTransition();
  const hacer = (accion: () => Promise<{ error?: string }>, listo: string) => iniciar(async () => { const { error } = await accion(); if (error) toast.error(error); else toast.success(listo); });
  if (abierto) return <Button variant="outline" className="h-11 md:h-9" disabled={pendiente} onClick={() => hacer(cortarSoporte, "Soporte ya no puede ver tu panel.")}>Cortar acceso</Button>;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ToggleGroup type="single" variant="outline" value={horas} onValueChange={(v) => v && setHoras(v)} aria-label="Por cuánto tiempo">
        {HORAS.map(([valor, texto]) => <ToggleGroupItem key={valor} value={valor} className="h-11 px-4 md:h-9">{texto}</ToggleGroupItem>)}
      </ToggleGroup>
      <Button className="h-11 md:h-9" disabled={pendiente} onClick={() => hacer(() => darSoporte(Number(horas)), "Listo. Le avisamos a soporte.")}>Dar acceso</Button>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Megaphone, TriangleAlert, Wrench, X, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { cerrarAvisoFijo } from "@/actions/avisos";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { AvisoFijo } from "@/lib/types";

const ICONOS: Record<AvisoFijo["clase"], LucideIcon> = { novedad: Megaphone, mantenimiento: Wrench, importante: TriangleAlert };

/** Avisos de Cubiko arriba de todo, hasta que la persona los cierra o vencen. */
export function AvisosFijos({ avisos }: { avisos: AvisoFijo[] }) {
  const [cerrados, setCerrados] = useState<string[]>([]);
  const visibles = avisos.filter((a) => !cerrados.includes(a.id));
  if (!visibles.length) return null;
  async function cerrar(id: string) {
    setCerrados((c) => [...c, id]);
    if (await cerrarAvisoFijo(id)) return;
    setCerrados((c) => c.filter((x) => x !== id));
    toast.error("No pudimos cerrar el aviso. Probá de nuevo.");
  }
  return (
    <div className="mb-4 space-y-3 sm:mb-6 print:hidden">
      {visibles.map((a) => {
        const Icono = ICONOS[a.clase];
        return (
          <Alert key={a.id} role="status" className="pr-12">
            <Icono />
            <AlertTitle className="line-clamp-none">{a.titulo}</AlertTitle>
            <AlertDescription className="block break-words whitespace-pre-line">{a.texto}</AlertDescription>
            <Button type="button" variant="ghost" size="icon-sm" className="absolute top-2 right-2" aria-label={`Cerrar el aviso ${a.titulo}`} onClick={() => void cerrar(a.id)}>
              <X className="text-muted-foreground" />
            </Button>
          </Alert>
        );
      })}
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { borrarAdjunto } from "@/actions/feedback";
import { Button } from "@/components/ui/button";
import type { FeedbackAdjunto } from "@/lib/types";

/**
 * Galería de imágenes de un reporte. Cada thumbnail abre la imagen completa en
 * otra pestaña. Si `puedeEliminar`, muestra un botón para borrar cada una.
 */
export function AdjuntosGallery({
  feedbackId,
  adjuntos,
  puedeEliminar,
}: {
  feedbackId: string;
  adjuntos: FeedbackAdjunto[];
  puedeEliminar: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (adjuntos.length === 0) {
    return <p className="text-sm text-muted-foreground">Sin imágenes.</p>;
  }

  function eliminar(id: string) {
    setError(null);
    startTransition(async () => {
      const err = await borrarAdjunto(id, feedbackId);
      if (err) setError(err);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {adjuntos.map((a) => (
          <li key={a.id} className="group relative">
            <a href={a.url} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={a.url}
                alt="Captura del reporte"
                className="rounded-xl aspect-video w-full border object-cover"
              />
            </a>
            {puedeEliminar && (
              <Button
                type="button"
                variant="secondary"
                size="icon-xs"
                onClick={() => eliminar(a.id)}
                disabled={pending}
                aria-label="Eliminar imagen"
                className="absolute right-1 top-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <X />
              </Button>
            )}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { republicarPropiedad } from "@/actions/rental-contracts";
import { Button } from "@/components/ui/button";

/** Después de finalizar o rescindir: volver a publicar la propiedad como disponible. */
export function RepublicarPropiedad({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() => start(async () => {
        // Si sale bien, la acción redirige a la ficha y no devuelve nada.
        const result = await republicarPropiedad(id);
        if (result?.error) toast.error(result.error);
        else toast.success("Propiedad publicada como disponible");
      })}
    >
      {pending ? "Publicando…" : "Publicar como disponible"}
    </Button>
  );
}

"use client";

import { useState } from "react";
import { Check, Share2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { EstadoPropiedad } from "@/lib/types";

/**
 * Copia la dirección de la ficha en la web de la inmobiliaria. La arma la API
 * (`link_publico`): si un visitante no la puede abrir viene en null y el botón
 * explica por qué, en lugar de copiar un enlace que no funciona.
 */
export function SharePropertyButton({
  url,
  estado,
  size = "sm",
  compact = false,
}: {
  url: string | null;
  estado: EstadoPropiedad;
  size?: "sm" | "icon-sm";
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    if (!url) {
      toast.info(
        estado === "disponible"
          ? "Todavía no hay una página web publicada para compartir esta propiedad."
          : "Solo se pueden compartir las propiedades disponibles."
      );
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copiado");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No pudimos copiar el link.");
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size={compact ? "icon-sm" : size}
      onClick={copyLink}
      aria-label={copied ? "Link copiado" : url ? "Copiar link para compartir" : "Esta propiedad no se puede compartir"}
      className={url ? undefined : "text-muted-foreground"}
    >
      {copied ? <Check /> : <Share2Icon />}
      {!compact && <span>{copied ? "Copiado" : "Compartir link"}</span>}
    </Button>
  );
}

import { Clock, Mail, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Contacto } from "@/lib/cuenta";
import { waLink } from "@/lib/utils";

/** Cómo hablar con soporte de Cubiko. Lo carga la plataforma. */
export function SupportContact({ whatsapp, correo, horario }: Contacto) {
  if (!whatsapp && !correo) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {whatsapp && <Button asChild variant="outline" className="h-11 md:h-9"><a href={waLink(whatsapp)} target="_blank" rel="noreferrer"><MessageCircle />WhatsApp</a></Button>}
      {correo && <Button asChild variant="outline" className="h-11 min-w-0 md:h-9"><a href={`mailto:${correo}`}><Mail /><span className="truncate">{correo}</span></a></Button>}
      {horario && <p className="flex items-center gap-1.5 text-muted-foreground"><Clock aria-hidden className="size-4 shrink-0" />{horario}</p>}
    </div>
  );
}

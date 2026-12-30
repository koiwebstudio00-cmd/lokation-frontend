import { Reply } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { estadoDe } from "@/lib/plantillas";

export function EstadoPlantilla({ estado }: { estado: string }) {
  const { label, tono } = estadoDe(estado);
  return <Badge variant={tono} className="shrink-0">{label}</Badge>;
}

/** Cómo lo ve la persona en su teléfono. */
export function VistaPrevia({ texto, encabezado, pie, botones }: { texto: string; encabezado?: string | null; pie?: string | null; botones: string[] }) {
  return (
    <div className="grid min-w-0 gap-1 rounded-xl bg-muted p-4 text-sm" aria-label="Vista previa del mensaje">
      <div className="w-fit max-w-full min-w-0 space-y-1 rounded-xl rounded-tl-none bg-card px-3 py-2 shadow-xs">
        {encabezado && <p className="font-semibold break-words">{encabezado}</p>}
        <p className="break-words whitespace-pre-wrap">{texto || <span className="text-muted-foreground">Acá vas a ver el mensaje.</span>}</p>
        {pie && <p className="text-xs break-words text-muted-foreground">{pie}</p>}
      </div>
      {botones.filter(Boolean).map((boton, i) => (
        <span key={i} className="flex w-fit max-w-full min-w-48 items-center justify-center gap-2 rounded-lg bg-card px-3 py-2 font-medium text-status-info-fg shadow-xs"><Reply className="size-4 shrink-0" aria-hidden />{boton}</span>
      ))}
    </div>
  );
}

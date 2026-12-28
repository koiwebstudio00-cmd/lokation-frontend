"use client";

/**
 * Archivo de una solicitud (plan 2 §3.4) o de un chat (`chat`): imagen en miniatura que se abre en un
 * visor, video y audio con su reproductor y documentos como enlace de descarga.
 * La dirección se pide al abrir (ticket de un solo uso).
 */

import { useEffect, useState } from "react";
import { FileText, Play } from "lucide-react";
import { toast } from "sonner";
import { descargarAdjunto } from "@/actions/solicitudes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ArchivoSolicitud } from "@/lib/rental-requests";

const size = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.ceil(bytes / 1024)} KB`);

function useUrl(id: string, slug: string | undefined, chat: boolean, enabled: boolean) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    descargarAdjunto({ slug, chat }, id).then((r) => active && setUrl(r.url)).catch(() => undefined);
    return () => { active = false; };
  }, [id, slug, chat, enabled]);
  return url;
}

export function RequestAttachment({ file, slug, compact = false, chat = false }: { file: ArchivoSolicitud; slug?: string; compact?: boolean; chat?: boolean }) {
  const kind = file.mime.startsWith("image/") ? "imagen" : file.mime.startsWith("video/") ? "video"
    : file.mime.startsWith("audio/") ? "audio" : "documento";
  const url = useUrl(file.id, slug, chat, kind !== "documento");

  if (kind === "audio") {
    return url ? <audio controls preload="metadata" src={url} className="h-10 w-full min-w-56 max-w-72" aria-label={file.nombre} />
      : <Skeleton className="h-10 w-56" />;
  }
  if (kind === "imagen" || kind === "video") {
    const thumb = compact ? "size-20" : "h-40 w-56 max-w-full";
    return (
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className={cn("relative overflow-hidden rounded-lg border bg-muted", thumb)} aria-label={`Abrir ${file.nombre}`}>
            {!url ? <Skeleton className="size-full" /> : kind === "imagen" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={url} alt={file.nombre} className="size-full object-cover" />
            ) : (
              <>
                <video src={url} preload="metadata" muted className="size-full object-cover" aria-hidden="true" />
                <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white"><Play className="size-8" /></span>
              </>
            )}
          </button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate">{file.nombre}</DialogTitle>
          </DialogHeader>
          {url && (kind === "imagen"
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={url} alt={file.nombre} className="max-h-[70dvh] w-full rounded-md object-contain" />
            : <video src={url} controls autoPlay className="max-h-[70dvh] w-full rounded-md" />)}
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Button variant="outline" className="h-auto max-w-full justify-start gap-2 py-2 text-left" onClick={async () => {
      try {
        const r = await descargarAdjunto({ slug, chat }, file.id);
        window.open(r.url, "_blank", "noopener");
      } catch {
        toast.error("No se pudo abrir el archivo.");
      }
    }}>
      <FileText className="text-status-info-solid" />
      <span className="min-w-0">
        <span className="block truncate text-sm">{file.nombre}</span>
        <span className="block text-xs text-muted-foreground">{size(file.size)}</span>
      </span>
    </Button>
  );
}

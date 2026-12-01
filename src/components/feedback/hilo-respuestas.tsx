"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { AutorAvatar } from "@/components/feedback/autor-avatar";
import { agregarComentario, borrarComentario } from "@/actions/feedback";
import { cn, formatDateTime } from "@/lib/utils";
import type { FeedbackComentario } from "@/lib/types";

/**
 * Respuestas del hilo, como mensajes de un chat, y la caja para responder.
 * Ctrl/Cmd + Enter envía; Enter solo hace salto de línea (en el celular no hay
 * Ctrl, así que el botón es el camino normal). Cada uno borra lo suyo.
 */
export function HiloRespuestas({
  feedbackId,
  comentarios,
  meId,
  meNombre,
}: {
  feedbackId: string;
  comentarios: FeedbackComentario[];
  meId: string;
  meNombre: string;
}) {
  const router = useRouter();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [pending, startTransition] = useTransition();
  const [borrando, setBorrando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function enviar() {
    const cuerpo = ref.current?.value.trim() ?? "";
    if (!cuerpo || pending) return;
    setError(null);
    startTransition(async () => {
      const err = await agregarComentario(feedbackId, cuerpo);
      if (err) {
        setError(err);
        return;
      }
      if (ref.current) ref.current.value = "";
      router.refresh();
    });
  }

  function borrar(id: string) {
    setError(null);
    setBorrando(id);
    startTransition(async () => {
      const err = await borrarComentario(id, feedbackId);
      setBorrando(null);
      if (err) setError(err);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="whitespace-nowrap font-medium">
          {comentarios.length === 0
            ? "Sin respuestas todavía"
            : comentarios.length === 1
              ? "1 respuesta"
              : `${comentarios.length} respuestas`}
        </span>
        <Separator className="flex-1" />
      </div>

      {comentarios.length > 0 && (
        <ul className="space-y-4">
          {comentarios.map((c) => {
            const mio = c.autor.id === meId;
            return (
              <li key={c.id} className="flex gap-3">
                <AutorAvatar id={c.autor.id} nombre={c.autor.nombre} soporte={c.soporte} className="size-8" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold">{mio ? `${c.autor.nombre} (vos)` : c.autor.nombre}</span>
                    {c.soporte && <Badge variant="info">Equipo de soporte</Badge>}
                    <time className="text-xs text-muted-foreground" dateTime={c.created_at}>
                      {formatDateTime(c.created_at)}
                    </time>
                    {mio && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => borrar(c.id)}
                        disabled={pending}
                        className="ml-auto text-muted-foreground hover:text-destructive"
                        aria-label="Borrar respuesta"
                        title="Borrar respuesta"
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                  <p className={cn("whitespace-pre-wrap break-words text-sm", borrando === c.id && "opacity-50")}>
                    {c.cuerpo}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex gap-3 border-t pt-4">
        <AutorAvatar id={meId} nombre={meNombre} className="size-8" />
        <div className="flex-1 space-y-2">
          <Textarea
            ref={ref}
            rows={3}
            maxLength={5000}
            placeholder="Escribí una respuesta…"
            aria-label="Respuesta"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                enviar();
              }
            }}
          />
          {error && <FieldError>{error}</FieldError>}
          <div className="flex items-center justify-between gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">Ctrl + Enter para enviar</span>
            <Button size="sm" onClick={enviar} disabled={pending} className="ml-auto">
              <SendHorizontal /> {pending && !borrando ? "Enviando..." : "Responder"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

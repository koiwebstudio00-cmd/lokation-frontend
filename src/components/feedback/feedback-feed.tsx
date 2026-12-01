import Link from "next/link";
import { MessageSquare, Paperclip } from "lucide-react";
import { AutorAvatar } from "@/components/feedback/autor-avatar";
import { FeedbackEstadoBadge, FeedbackTipoBadge } from "@/components/feedback/estado-badge";
import { formatRelative } from "@/lib/utils";
import type { FeedbackItem } from "@/lib/types";

function respuestas(n: number) {
  return n === 1 ? "1 respuesta" : `${n} respuestas`;
}

/** Publicaciones de la inmobiliaria, la más nueva arriba. Cada una abre su hilo. */
export function FeedbackFeed({ items, now }: { items: FeedbackItem[]; now: Date }) {
  return (
    <ul className="divide-y overflow-hidden rounded-xl border bg-card">
      {items.map((f) => (
        <li key={f.id}>
          <Link
            href={`/sugerencias-y-reportes/${f.id}`}
            prefetch={false}
            aria-label={`Abrir publicación: ${f.titulo}`}
            className="flex gap-3 p-4 transition-colors hover:bg-muted/40 focus-visible:outline-ring"
          >
            <AutorAvatar id={f.autor?.id ?? ""} nombre={f.autor?.nombre ?? "?"} />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-semibold">{f.autor?.nombre ?? "—"}</span>
                <time className="text-xs text-muted-foreground" dateTime={f.created_at}>
                  {formatRelative(f.created_at, now)}
                </time>
                <FeedbackTipoBadge tipo={f.tipo} />
                {f.estado !== "nuevo" && <FeedbackEstadoBadge estado={f.estado} />}
              </div>
              <p className="break-words font-medium">{f.titulo}</p>
              <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted-foreground">{f.descripcion}</p>
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                {f.comentarios_count > 0 ? (
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    <MessageSquare className="size-3.5" />
                    {respuestas(f.comentarios_count)}
                    {f.ultima_respuesta_at && (
                      <span className="font-normal text-muted-foreground">
                        · última {formatRelative(f.ultima_respuesta_at, now)}
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <MessageSquare className="size-3.5" /> Responder
                  </span>
                )}
                {f.adjuntos_count > 0 && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Paperclip className="size-3.5" />
                    {f.adjuntos_count}
                  </span>
                )}
              </div>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

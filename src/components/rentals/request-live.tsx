"use client";

/** Piezas de cliente de la bandeja de Solicitudes (plan 2 §3.4). */

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { marcarLeida } from "@/actions/solicitudes";
import { cn } from "@/lib/utils";

/** Hilo con scroll propio que abre mostrando lo último y se reancla al llegar mensajes. */
export function ChatScroll({ count, className, children }: { count: number; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);
  return <div ref={ref} className={cn("overflow-y-auto", className)}>{children}</div>;
}

/** Marca la solicitud como leída al abrirla y cuando llegan mensajes nuevos. */
export function MarkRead({ id, count }: { id: string; count: number }) {
  const router = useRouter();
  useEffect(() => {
    // Después de marcarla, se actualiza la bandeja para quitar el punto de «sin leer».
    void marcarLeida(id).then(() => router.refresh());
  }, [id, count, router]);
  return null;
}

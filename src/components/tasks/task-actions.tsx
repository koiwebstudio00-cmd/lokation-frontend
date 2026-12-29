"use client";

import { useTransition } from "react";
import { Check, Play, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { abierta, type EstadoTarea } from "@/lib/tareas";
import { cambiarEstado } from "./task-list";

/** Pasos posibles según el estado. */
export function TaskActions({ id, status }: { id: string; status: EstadoTarea }) {
  const [cambiando, start] = useTransition();
  const boton = (nuevo: EstadoTarea, label: string, Icono: typeof Check, variant: "default" | "outline" | "ghost") => (
    <Button variant={variant} className="h-11 md:h-9" disabled={cambiando} onClick={() => start(() => cambiarEstado({ id, status }, nuevo))}><Icono />{label}</Button>
  );
  if (!abierta(status)) return boton("pendiente", "Reabrir", RotateCcw, "outline");
  return (
    <>
      {boton("completada", "Completar", Check, "default")}
      {status === "pendiente" && boton("en_curso", "Empezar", Play, "outline")}
      {boton("cancelada", "Cancelar tarea", X, "ghost")}
    </>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogHeader, ResponsiveDialogTitle, ResponsiveDialogTrigger } from "@/components/rentals/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Miembro, PropiedadTarea, Tarea } from "@/lib/tareas";
import { TaskForm } from "./task-form";

type Props = { task?: Tarea; members: Miembro[]; leadId?: string; property?: PropiedadTarea; me?: string };

/** Alta o edición sin salir de la pantalla. */
export function TaskEditor({ leadId, ...props }: Props) {
  const [abierto, abrir] = useState(false);
  const { task } = props;
  return (
    <ResponsiveDialog open={abierto} onOpenChange={abrir}>
      <ResponsiveDialogTrigger asChild>
        <Button size="sm" variant="outline" className={task ? "h-11 md:h-9" : "h-11 md:h-8"}>{task ? <Pencil /> : <Plus />}{task ? "Editar" : "Nueva tarea"}</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{task ? "Editar tarea" : "Nueva tarea"}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription className="sr-only">Completá qué hay que hacer, su prioridad y para cuándo.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody><TaskForm {...props} leadId={leadId ?? task?.consulta?.leadId} onDone={() => abrir(false)} /></ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Alta en su propia pantalla, a la que llegan el menú, Inicio y el botón + del celular. */
export function NewTask({ volver, ...props }: Props & { volver: string }) {
  const router = useRouter();
  return <Card><CardContent className="pt-6"><TaskForm {...props} onDone={() => router.push(volver)} /></CardContent></Card>;
}

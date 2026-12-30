"use client";

import { useState, useTransition } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { eliminarPlantilla } from "@/actions/plantillas";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { Plantilla } from "@/lib/plantillas";
import { FormPlantilla } from "./template-form";

export function AccionesPlantilla({ plantilla, inmobiliaria, children }: { plantilla: Plantilla; inmobiliaria: string; children: React.ReactNode }) {
  const [editando, editar] = useState(false);
  const [eliminando, start] = useTransition();
  if (editando) return <FormPlantilla plantilla={plantilla} inmobiliaria={inmobiliaria} onListo={() => editar(false)} />;
  return (
    <div className="space-y-5">
      {children}
      <div className="flex flex-wrap items-center gap-2">
        {plantilla.editable && <Button variant="outline" className="h-11 md:h-9" onClick={() => editar(true)}><Pencil />Editar el mensaje</Button>}
        <AlertDialog>
          <AlertDialogTrigger asChild><Button variant="ghost" className="h-11 text-destructive md:h-9" disabled={eliminando}><Trash2 />Eliminar</Button></AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar esta plantilla?</AlertDialogTitle>
              <AlertDialogDescription>También se elimina de Meta. No se puede deshacer, y el nombre no se puede volver a usar por 30 días.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={() => start(async () => { const r = await eliminarPlantilla(plantilla.id); if (r?.error) toast.error(r.error); })}>Eliminar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {plantilla.editable && plantilla.estado === "APPROVED" && <p className="text-sm text-muted-foreground">Si la editás, Meta la revisa de nuevo y no se envía hasta que la apruebe. Se puede editar una vez por día.</p>}
    </div>
  );
}

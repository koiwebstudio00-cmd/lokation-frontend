"use client";

import { useTransition } from "react";
import { Eye } from "lucide-react";
import { toast } from "sonner";
import { signOut } from "@/actions/auth";
import { cortarSoporte } from "@/actions/cuenta";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/** Mientras soporte puede ver el panel. Lo ve el equipo, y también quien está mirando. */
export function SupportBanner({ hasta, inmobiliaria, mirando, admin }: { hasta: string; inmobiliaria: string; mirando: boolean; admin: boolean }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <Alert role="status" className="mb-4 border-primary/40 bg-primary/5 sm:mb-6 print:hidden">
      <Eye />
      <AlertTitle className="line-clamp-none">{mirando ? `Estás viendo el panel de ${inmobiliaria}` : "Soporte de Cubiko puede ver este panel"}</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span>{mirando ? "Podés recorrer todo, pero no se guarda ni se manda nada." : "No puede guardar cambios."} Hasta el {hasta}</span>
        {mirando ? <Button size="sm" variant="outline" className="h-11 text-foreground md:h-8" disabled={pendiente} onClick={() => iniciar(() => signOut())}>Salir</Button>
          : admin && <Button size="sm" variant="outline" className="h-11 text-foreground md:h-8" disabled={pendiente} onClick={() => iniciar(async () => { const { error } = await cortarSoporte(); if (error) toast.error(error); else toast.success("Soporte ya no puede ver tu panel."); })}>Cortar acceso</Button>}
      </AlertDescription>
    </Alert>
  );
}

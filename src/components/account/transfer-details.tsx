"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Transferencia } from "@/lib/cuenta";

/** A dónde se le transfiere a Cubiko. */
export function TransferDetails({ alias, titular, indicaciones }: Transferencia) {
  return (
    <div className="space-y-2 rounded-xl bg-muted/60 p-4 text-sm">
      <p className="font-medium">Para transferir</p>
      {alias && <div className="flex items-center justify-between gap-3"><p className="min-w-0 break-words"><span className="text-muted-foreground">Alias</span> <span className="font-medium">{alias}</span></p>
        <Button type="button" variant="outline" size="sm" className="h-11 shrink-0 md:h-8" onClick={() => navigator.clipboard.writeText(alias).then(() => toast.success("Alias copiado."), () => toast.error("No se pudo copiar. Seleccionalo a mano."))}><Copy />Copiar</Button></div>}
      {titular && <p><span className="text-muted-foreground">Titular</span> {titular}</p>}
      {indicaciones && <p className="whitespace-pre-line text-muted-foreground">{indicaciones}</p>}
    </div>
  );
}

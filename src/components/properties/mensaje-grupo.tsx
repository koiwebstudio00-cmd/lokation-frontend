"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy, MessageSquareText } from "lucide-react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

/**
 * "Mensaje para el grupo" de WhatsApp del equipo, armado desde la propiedad
 * guardada (src/lib/mensaje-grupo.ts). Copiar o abrir WhatsApp para elegir el
 * grupo. Se puede usar en cualquier momento, incluso en borrador. Lleva datos
 * internos (llaves, visitas, notas): solo lo ven admin y vendedores.
 */
export function MensajeGrupo({ mensaje }: { mensaje: string }) {
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState("");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje);
      setCopiado(true);
      setError("");
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setError("No pudimos copiar. Abrí el texto y copialo a mano.");
    }
  }

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex-row items-center gap-2 space-y-0 border-b bg-muted/40 py-3">
        <MessageSquareText className="size-5 text-primary" />
        <CardTitle className="flex-1 text-base">Mensaje para el grupo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 py-4">
        <p className="text-xs text-muted-foreground">
          Para el equipo: incluye llaves, visitas y notas internas. No lo compartas con clientes.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={copiar}>
            {copiado ? <Check /> : <Copy />}
            {copiado ? "Copiado" : "Copiar mensaje"}
          </Button>
          <Button asChild size="sm" variant="secondary">
            <a href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`} target="_blank" rel="noopener noreferrer">
              <WhatsappIcon /> Abrir WhatsApp
            </a>
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Collapsible className="group text-sm">
          <CollapsibleTrigger className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
            Ver el texto
            <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-muted p-3 font-sans text-sm">
              {mensaje}
            </pre>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  );
}

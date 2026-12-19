"use client";

import { useState, useTransition } from "react";
import { LockKeyhole, StickyNote } from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { addLeadNote } from "@/actions/leads";

// Este formulario nunca comparte estado, acción ni contenido con la respuesta.
export function LeadNotes({ leadId, onSaved }: { leadId: string; onSaved: () => void }) {
  const [texto, escribir] = useState("");
  const [pending, start] = useTransition();
  return <form className="space-y-2" onSubmit={e => {
    e.preventDefault();
    if (pending || !texto.trim()) return;
    const datos = new FormData(e.currentTarget);
    start(async () => {
      try {
        const res = await addLeadNote(leadId, {}, datos);
        if (res.error) return void toast.error(res.error);
        escribir("");
        onSaved();
        toast.success("Nota interna guardada");
      } catch { toast.error("No pudimos guardar la nota. Revisá la conexión."); }
    });
  }}>
    <Textarea name="nota" aria-label="Nueva nota interna" placeholder="Anotá qué se habló o el próximo paso…"
      className="max-h-32 min-h-16 border-amber-500/50 bg-amber-400/5 text-sm" maxLength={5000} required
      value={texto} disabled={pending} onChange={e => escribir(e.target.value)} />
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground"><LockKeyhole className="inline size-3.5" /> Solo para el equipo</span>
      <Button type="submit" size="sm" disabled={pending || !texto.trim()}>
        <StickyNote />{pending ? "Guardando…" : "Agregar nota"}
      </Button>
    </div>
  </form>;
}

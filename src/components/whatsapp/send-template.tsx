"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { MessageSquareText, Send } from "lucide-react";
import { toast } from "sonner";
import { enviarPlantilla, plantillasDelChat } from "@/actions/plantillas";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { completar, etiqueta, titulo, type PlantillaChat } from "@/lib/plantillas";
import { VistaPrevia } from "./template-preview";

/** Para retomar un chat cuando WhatsApp ya no deja escribir libremente. */
export function EnviarPlantilla({ chatId, leadId, asignacion }: { chatId: string; leadId: string; asignacion: string | null }) {
  const [abierto, abrir] = useState(false);
  const [plantillas, setPlantillas] = useState<PlantillaChat[]>();
  const [elegida, setElegida] = useState<PlantillaChat>();
  const [valores, setValores] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [cargando, cargar] = useTransition();
  const [enviando, enviar] = useTransition();
  const operacion = useRef("");
  const elegir = (p?: PlantillaChat) => { operacion.current = crypto.randomUUID(); setError(""); setElegida(p); setValores(Object.fromEntries((p?.valores ?? []).map((v) => [v.nombre, v.valor]))); };

  function cambiar(v: boolean) {
    abrir(v);
    if (!v) return;
    cargar(async () => {
      const r = await plantillasDelChat(chatId);
      if (r.error) setError(r.error);
      else { setPlantillas(r.data); elegir(r.data![0]); }
    });
  }
  return (
    <Dialog open={abierto} onOpenChange={cambiar}>
      <DialogTrigger asChild><Button className="h-11 md:h-9"><MessageSquareText />Enviar una plantilla</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Enviar una plantilla</DialogTitle>
          <DialogDescription>Cuando la persona responda, vas a poder escribirle libremente de nuevo.</DialogDescription>
        </DialogHeader>
        {cargando || (!plantillas && !error) ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Spinner />Buscando las plantillas…</p>
          : plantillas?.length === 0 ? <p className="text-sm">Todavía no hay plantillas aprobadas. <Link href="/whatsapp/plantillas/nueva" className="underline underline-offset-4">Crear una</Link></p>
          : (
            <form className="grid min-w-0 gap-4" onSubmit={(e) => {
              e.preventDefault();
              enviar(async () => {
                const fallo = await enviarPlantilla(chatId, leadId, { plantilla_id: elegida!.id, valores, operacion_id: operacion.current, asignacion_id: asignacion });
                if (fallo) setError(fallo); else { abrir(false); toast.success("Plantilla enviada"); }
              });
            }}>
              {elegida && (
                <>
                  <FieldGroup className="gap-4">
                    <Field>
                      <FieldLabel htmlFor="chat-plantilla">Plantilla</FieldLabel>
                      <NativeSelect id="chat-plantilla" className="h-11 md:h-9" value={elegida.id} onChange={(e) => elegir(plantillas!.find((p) => p.id === e.target.value))}>
                        {plantillas!.map((p) => <NativeSelectOption key={p.id} value={p.id}>{titulo(p.nombre)}</NativeSelectOption>)}
                      </NativeSelect>
                    </Field>
                    {elegida.valores.map(({ nombre }) => (
                      <Field key={nombre}>
                        <FieldLabel htmlFor={`dato-${nombre}`}>{etiqueta(nombre)}</FieldLabel>
                        <Input id={`dato-${nombre}`} className="h-11 md:h-9" required maxLength={300} value={valores[nombre] ?? ""} onChange={(e) => { operacion.current = crypto.randomUUID(); setValores({ ...valores, [nombre]: e.target.value }); }} />
                      </Field>
                    ))}
                  </FieldGroup>
                  <VistaPrevia texto={completar(elegida.texto, valores)} botones={elegida.botones} />
                </>
              )}
              {error && <FieldError>{error}</FieldError>}
              <DialogFooter>
                <Button type="submit" className="h-11 md:h-9" disabled={enviando || !elegida}>{enviando ? <Spinner /> : <Send />}{enviando ? "Enviando…" : "Enviar"}</Button>
              </DialogFooter>
            </form>
          )}
      </DialogContent>
    </Dialog>
  );
}

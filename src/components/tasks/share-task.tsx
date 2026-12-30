"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { registrarEnvio } from "@/actions/tasks";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogContent, ResponsiveDialogDescription, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle, ResponsiveDialogTrigger } from "@/components/rentals/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { mensajeTarea, type Contacto, type Tarea } from "@/lib/tareas";
import { numeroWhatsapp, waLink } from "@/lib/utils";

/** Para pasarle la tarea a alguien que no usa Cubiko: arma el mensaje y deja anotado quién la tiene. */
export function ShareTask({ task, contactos }: { task: Tarea; contactos: Contacto[] }) {
  const [abierto, abrir] = useState(false);
  const [a, setA] = useState({ nombre: "", telefono: "" });
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const [, start] = useTransition();

  function enviar() {
    const telefono = a.telefono.trim() ? numeroWhatsapp(a.telefono) : null;
    if (a.telefono.trim() && (!telefono || telefono.length < 11)) return setError("Revisá el teléfono. Escribilo con la característica, por ejemplo 381 555 1234.");
    // Se abre antes de guardar: el navegador solo lo permite en respuesta al toque.
    window.open(waLink(telefono ?? "", texto), "_blank", "noopener");
    abrir(false);
    start(async () => {
      const r = await registrarEnvio(task.id, { nombre: a.nombre.trim(), telefono });
      if (r.error) toast.error(r.error); else toast.success(`Quedó anotado que se la pasaste a ${a.nombre.trim()}`);
    });
  }
  return (
    <ResponsiveDialog open={abierto} onOpenChange={(v) => { abrir(v); if (v) { setA({ nombre: task.sharedName ?? "", telefono: task.sharedPhone ?? "" }); setTexto(mensajeTarea(task)); setError(""); } }}>
      <ResponsiveDialogTrigger asChild><Button variant="outline" className="h-11 md:h-9"><WhatsappIcon />Pasar por WhatsApp</Button></ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Pasar la tarea por WhatsApp</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Se abre tu WhatsApp con el mensaje listo. No hace falta que la otra persona use Cubiko.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form className="contents" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
          <ResponsiveDialogBody>
            <FieldGroup>
              {contactos.length > 0 && (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Personas a las que ya le pasaste tareas">
                  {contactos.slice(0, 6).map((c) => <Button key={c.nombre} type="button" size="sm" variant="secondary" className="h-11 max-w-full md:h-8" onClick={() => { setError(""); setA({ nombre: c.nombre, telefono: c.telefono ?? "" }); }}><span className="truncate">{c.nombre}</span></Button>)}
                </div>
              )}
              <Field>
                <FieldLabel htmlFor="pasar-nombre">A quién</FieldLabel>
                <Input id="pasar-nombre" className="h-11 md:h-9" required minLength={2} maxLength={80} autoComplete="off" placeholder="Carlos, plomero" value={a.nombre} onChange={(e) => setA({ ...a, nombre: e.target.value })} />
              </Field>
              <Field data-invalid={Boolean(error) || undefined}>
                <FieldLabel htmlFor="pasar-telefono">Teléfono (opcional)</FieldLabel>
                <Input id="pasar-telefono" className="h-11 md:h-9" type="tel" autoComplete="off" maxLength={30} placeholder="381 555 1234" value={a.telefono} aria-invalid={Boolean(error) || undefined} onChange={(e) => { setError(""); setA({ ...a, telefono: e.target.value }); }} />
                {error ? <FieldError>{error}</FieldError> : <FieldDescription>Si lo dejás vacío, elegís el contacto o el grupo en WhatsApp.</FieldDescription>}
              </Field>
              <Field>
                <FieldLabel htmlFor="pasar-mensaje">Mensaje</FieldLabel>
                <Textarea id="pasar-mensaje" required rows={8} maxLength={3000} value={texto} onChange={(e) => setTexto(e.target.value)} />
                <FieldDescription>Revisalo antes de mandarlo: puede incluir datos de contacto.</FieldDescription>
              </Field>
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter><Button type="submit"><WhatsappIcon />Abrir WhatsApp</Button></ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

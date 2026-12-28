"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Send, X } from "lucide-react";
import { toast } from "sonner";
import { crearPlantilla, editarPlantilla } from "@/actions/plantillas";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { completar, etiqueta, IDIOMAS, MODELOS, propias, VARIABLES, type Borrador, type Plantilla } from "@/lib/plantillas";
import { VistaPrevia } from "./template-preview";

const VACIA: Borrador = { nombre: "", categoria: "MARKETING", texto: "", botones: [], ejemplos: {} };
const CAMPO = "h-11 md:h-9";

/** Alta de una plantilla o cambio de su mensaje. Meta no deja cambiar el nombre, la categoría ni el idioma. */
export function FormPlantilla({ plantilla, inmobiliaria, onListo }: { plantilla?: Plantilla; inmobiliaria: string; onListo?: () => void }) {
  const router = useRouter();
  const [d, setD] = useState<Borrador>(plantilla ?? VACIA);
  const [idioma, setIdioma] = useState("es_AR");
  const [error, setError] = useState("");
  const [enviando, start] = useTransition();
  const mensaje = useRef<HTMLTextAreaElement>(null);
  const set = (cambio: Partial<Borrador>) => { setError(""); setD((v) => ({ ...v, ...cambio })); };
  const manuales = propias(d.texto);
  const muestra = { ...Object.fromEntries(VARIABLES.map((v) => [v.nombre, v.ejemplo])), inmobiliaria, ...d.ejemplos };

  function insertar(variable: string) {
    const el = mensaje.current, inicio = el?.selectionStart ?? d.texto.length, fin = el?.selectionEnd ?? inicio;
    set({ texto: d.texto.slice(0, inicio) + `{${variable}}` + d.texto.slice(fin) });
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(inicio + variable.length + 2, inicio + variable.length + 2); });
  }
  function enviar() {
    const contenido = { texto: d.texto, botones: d.botones, ejemplos: Object.fromEntries(manuales.map((n) => [n, d.ejemplos[n] ?? ""])) };
    start(async () => {
      if (!plantilla) { const r = await crearPlantilla({ ...contenido, nombre: d.nombre, categoria: d.categoria, idioma }); if (r?.error) setError(r.error); return; }
      const r = await editarPlantilla(plantilla.id, contenido);
      if (r.error) return setError(r.error);
      toast.success("Enviada a Meta para su revisión");
      onListo?.();
      router.refresh();
    });
  }

  return (
    <form className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
      <Card>
        <CardContent className="pt-6">
          <FieldGroup>
            {!plantilla && (
              <>
                <FieldSet>
                  <FieldLegend variant="label">Empezar con un modelo</FieldLegend>
                  <div className="flex flex-wrap gap-2">
                    {MODELOS.map(({ label, borrador }) => <Button key={label} type="button" variant="outline" size="sm" className="h-11 md:h-8" onClick={() => set(borrador)}>{label}</Button>)}
                  </div>
                </FieldSet>
                <Field>
                  <FieldLabel htmlFor="plantilla-nombre">Nombre</FieldLabel>
                  <Input id="plantilla-nombre" className={CAMPO} required maxLength={100} placeholder="Retomar consulta" value={d.nombre} onChange={(e) => set({ nombre: e.target.value })} />
                  <FieldDescription>Solo lo ve tu equipo.</FieldDescription>
                </Field>
                <FieldGroup className="grid gap-5 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="plantilla-categoria">Para qué es</FieldLabel>
                    <NativeSelect id="plantilla-categoria" className={CAMPO} value={d.categoria} onChange={(e) => set({ categoria: e.target.value })}>
                      <NativeSelectOption value="MARKETING">Promoción o retomar contacto</NativeSelectOption>
                      <NativeSelectOption value="UTILITY">Aviso sobre algo que pidió</NativeSelectOption>
                    </NativeSelect>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="plantilla-idioma">Idioma</FieldLabel>
                    <NativeSelect id="plantilla-idioma" className={CAMPO} value={idioma} onChange={(e) => setIdioma(e.target.value)}>
                      {Object.entries(IDIOMAS).map(([id, nombre]) => <NativeSelectOption key={id} value={id}>{nombre}</NativeSelectOption>)}
                    </NativeSelect>
                  </Field>
                  <FieldDescription className="sm:col-span-2">Meta cobra distinto cada categoría y la puede cambiar al revisarla.</FieldDescription>
                </FieldGroup>
              </>
            )}
            <Field>
              <FieldLabel htmlFor="plantilla-texto">Mensaje</FieldLabel>
              <Textarea ref={mensaje} id="plantilla-texto" required rows={6} maxLength={1200} value={d.texto} onChange={(e) => set({ texto: e.target.value })}
                placeholder="Hola {cliente}, te escribimos de {inmobiliaria}…" aria-describedby="plantilla-ayuda" />
              <div className="flex flex-wrap gap-2" role="group" aria-label="Insertar una variable">
                {VARIABLES.map((v) => <Button key={v.nombre} type="button" variant="secondary" size="sm" className="h-11 md:h-8" onClick={() => insertar(v.nombre)}><Plus />{v.label}</Button>)}
                <Button type="button" variant="secondary" size="sm" className="h-11 md:h-8" onClick={() => insertar("otro dato")}><Plus />Otro dato</Button>
              </div>
              <FieldDescription id="plantilla-ayuda">Lo que va entre llaves se reemplaza al enviar. Podés escribir otros datos, como {"{fecha de la visita}"}: se completan a mano cada vez.</FieldDescription>
            </Field>
            {manuales.length > 0 && (
              <FieldSet>
                <FieldLegend variant="label">Un ejemplo de cada dato</FieldLegend>
                <FieldDescription>Meta los usa para revisar el mensaje.</FieldDescription>
                <FieldGroup className="grid gap-4 sm:grid-cols-2">
                  {manuales.map((n) => (
                    <Field key={n}>
                      <FieldLabel htmlFor={`ejemplo-${n}`}>{etiqueta(n)}</FieldLabel>
                      <Input id={`ejemplo-${n}`} className={CAMPO} required maxLength={150} value={d.ejemplos[n] ?? ""} onChange={(e) => set({ ejemplos: { ...d.ejemplos, [n]: e.target.value } })} />
                    </Field>
                  ))}
                </FieldGroup>
              </FieldSet>
            )}
            <FieldSet>
              <FieldLegend variant="label">Botones de respuesta (opcional)</FieldLegend>
              <FieldDescription>La persona responde tocando uno. Hasta tres, de 25 caracteres.</FieldDescription>
              {d.botones.map((boton, i) => (
                <div key={i} className="flex gap-2">
                  <Input className={CAMPO} aria-label={`Botón ${i + 1}`} required maxLength={25} value={boton} onChange={(e) => set({ botones: d.botones.map((b, j) => j === i ? e.target.value : b) })} />
                  <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-9" aria-label={`Quitar el botón ${i + 1}`} onClick={() => set({ botones: d.botones.filter((_, j) => j !== i) })}><X /></Button>
                </div>
              ))}
              {d.botones.length < 3 && <Button type="button" variant="outline" size="sm" className="h-11 w-fit md:h-8" onClick={() => set({ botones: [...d.botones, ""] })}><Plus />Agregar botón</Button>}
            </FieldSet>
            {error && <FieldError>{error}</FieldError>}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" className="h-11 max-sm:w-full md:h-9" disabled={enviando}>{enviando ? <Spinner /> : <Send />}{enviando ? "Enviando a Meta…" : "Enviar a revisión de Meta"}</Button>
              {onListo && <Button type="button" variant="ghost" className="h-11 max-sm:w-full md:h-9" disabled={enviando} onClick={onListo}>Cancelar</Button>}
            </div>
          </FieldGroup>
        </CardContent>
      </Card>
      <section className="grid min-w-0 gap-2 lg:sticky lg:top-20" aria-label="Vista previa">
        <h2 className="text-sm font-medium">Así lo ve la persona</h2>
        <VistaPrevia texto={completar(d.texto, muestra)} botones={d.botones} />
        <p className="text-sm text-muted-foreground">La revisión de Meta puede tardar hasta un día. Te avisamos cuando responda.</p>
      </section>
    </form>
  );
}

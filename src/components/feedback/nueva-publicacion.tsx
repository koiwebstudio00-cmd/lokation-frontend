"use client";

import { useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Paperclip, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { crearFeedback } from "@/actions/feedback";
import { uploadAttachments } from "@/lib/upload-attachments";
import { TIPOS_CON_ADJUNTOS, TIPOS_FEEDBACK, type FeedbackTipo } from "@/lib/types";

const MAX = 6;

/**
 * Botón "Nueva publicación" que abre el formulario en un modal, para no cargar
 * la lista. Al publicar, el modal se cierra y la publicación aparece arriba.
 * `inicial` lo abre de entrada con ese tipo (accesos directos del menú,
 * `?publicar=sugerencia`).
 */
export function NuevaPublicacion({ inicial }: { inicial?: FeedbackTipo }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [abierta, setAbierta] = useState(Boolean(inicial));
  const [tipo, setTipo] = useState<FeedbackTipo>(inicial ?? "error");
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const aceptaImagenes = TIPOS_CON_ADJUNTOS.includes(tipo);

  function cerrar() {
    formRef.current?.reset();
    setFiles([]);
    setError(null);
    setTipo("error");
    setAbierta(false);
    // Saca `?publicar=` de la URL para que recargar no vuelva a abrir el modal.
    if (searchParams.has("publicar")) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("publicar");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    }
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const imgs = Array.from(list).filter((f) => f.type.startsWith("image/"));
    setFiles((prev) => [...prev, ...imgs].slice(0, MAX));
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const data = new FormData(e.currentTarget);
    const titulo = String(data.get("titulo") ?? "").trim();
    const descripcion = String(data.get("descripcion") ?? "").trim();
    const urlContexto = String(data.get("url_contexto") ?? "").trim();
    if (titulo.length < 3 || descripcion.length < 5) {
      setError("Poné un título y contá un poco más qué pasa.");
      return;
    }
    const userAgent =
      aceptaImagenes && typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 500) : undefined;

    startTransition(async () => {
      const res = await crearFeedback({
        tipo,
        titulo,
        descripcion,
        url_contexto: aceptaImagenes ? urlContexto || undefined : undefined,
        user_agent: userAgent,
      });
      if (res.error || !res.id) {
        setError(res.error ?? "No pudimos publicar. Probá de nuevo.");
        return;
      }
      // La publicación ya existe aunque fallen las capturas: se cierra igual
      // (reintentar duplicaría la publicación) y se avisa qué no se subió.
      let fallaron = 0;
      if (aceptaImagenes && files.length > 0) {
        const up = await uploadAttachments(res.id, files);
        fallaron = up.error ? files.length - up.ok : up.failed;
      }
      cerrar();
      if (fallaron > 0) {
        toast.warning(
          fallaron === 1
            ? "Se publicó, pero una captura no se pudo subir. Podés describir lo que mostraba en una respuesta."
            : `Se publicó, pero ${fallaron} capturas no se pudieron subir. Podés describir lo que mostraban en una respuesta.`,
          { duration: 10_000 }
        );
      } else {
        toast.success("Publicado. El equipo de soporte te va a responder en el hilo.");
      }
      router.refresh();
    });
  }

  return (
    <Dialog
      open={abierta}
      onOpenChange={(open) => {
        if (open) setAbierta(true);
        else if (!pending) cerrar();
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus /> Nueva publicación
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nueva publicación</DialogTitle>
          <DialogDescription>
            Lo ve tu inmobiliaria y el equipo de soporte, que te responde en el hilo.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} onSubmit={onSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel>¿Qué querés publicar?</FieldLabel>
              <ToggleGroup
                type="single"
                variant="outline"
                value={tipo}
                onValueChange={(v) => v && setTipo(v as FeedbackTipo)}
                aria-label="Tipo"
                className="grid w-full grid-cols-3"
              >
                {TIPOS_FEEDBACK.map((t) => (
                  <ToggleGroupItem key={t.value} value={t.value} className="w-full">
                    {t.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <FieldDescription>{TIPOS_FEEDBACK.find((t) => t.value === tipo)?.ayuda}</FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="titulo">Título</FieldLabel>
              <Input id="titulo" name="titulo" autoComplete="off" required maxLength={200} autoFocus placeholder="En pocas palabras" />
            </Field>
            <Field>
              <FieldLabel htmlFor="descripcion">Detalle</FieldLabel>
              <Textarea
                id="descripcion"
                name="descripcion"
                required
                rows={4}
                maxLength={5000}
                placeholder={
                  tipo === "sugerencia"
                    ? "¿Qué te gustaría que haga el sistema y para qué te serviría?"
                    : "¿Qué estabas haciendo y qué pasó?"
                }
              />
            </Field>

            {aceptaImagenes && (
              <>
                <Field>
                  <FieldLabel htmlFor="url_contexto">¿En qué pantalla? (opcional)</FieldLabel>
                  <Input id="url_contexto" name="url_contexto" autoComplete="off" maxLength={500} placeholder="Ej: Propiedades → Nueva" />
                </Field>
                <Field>
                  <FieldLabel>Capturas (opcional, hasta {MAX})</FieldLabel>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={(e) => {
                      addFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-start border-dashed text-muted-foreground"
                    disabled={files.length >= MAX}
                    onClick={() => fileRef.current?.click()}
                  >
                    <Paperclip /> Agregar capturas
                  </Button>
                  {files.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {files.map((f, i) => (
                        <li key={i}>
                          <Badge variant="outline" className="gap-1 py-1">
                            <span className="max-w-[160px] truncate">{f.name}</span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                              aria-label={`Quitar ${f.name}`}
                            >
                              <X />
                            </Button>
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </Field>
              </>
            )}

            {error && <FieldError>{error}</FieldError>}
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Button type="button" variant="outline" onClick={cerrar} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Publicando..." : "Publicar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

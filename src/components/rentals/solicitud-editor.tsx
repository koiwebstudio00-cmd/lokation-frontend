"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogHeader,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { searchRentalOptions } from "@/actions/rental-options";
import { Combobox, type ComboboxOption } from "./combobox";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "./responsive-dialog";
import { Plus } from "lucide-react";
import {
  guardarSolicitud,
  ticketSolicitud,
  descargarAdjunto,
} from "@/actions/solicitudes";
import {
  estados,
  prioridades,
  tipos,
  type ArchivoSolicitud,
  type Solicitud,
} from "@/lib/rental-requests";

export function Opciones({ values }: { values: Record<string, string> }) {
  return Object.entries(values).map(([key, label]) => (
    <NativeSelectOption key={key} value={key}>
      {label}
    </NativeSelectOption>
  ));
}
export function ActualizarHilo() {
  const router = useRouter();
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(tick, 30000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [router]);
  return null;
}
function Miniatura({
  src,
  mime,
  nombre,
  large = false,
}: {
  src: string;
  mime: string;
  nombre: string;
  large?: boolean;
}) {
  const style = large
    ? "max-h-[70dvh] w-full object-contain"
    : "h-14 w-20 rounded-md object-cover";
  return mime.startsWith("image/") ? (
    <Image
      src={src}
      alt={nombre}
      width={large ? 800 : 80}
      height={large ? 600 : 56}
      unoptimized
      className={style}
    />
  ) : (
    <video
      src={src}
      preload="metadata"
      controls={large}
      aria-label={nombre}
      className={style}
    />
  );
}
function ArchivoLocal({
  file,
  onRemove,
}: {
  file: File;
  onRemove: () => void;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = () => setUrl(String(reader.result));
    reader.readAsDataURL(file);
    return () => {
      reader.onload = null;
      if (reader.readyState === 1) reader.abort();
    };
  }, [file]);
  return (
    <Field orientation="horizontal">
      {url && /^(image|video)\//.test(file.type) && (
        <Miniatura src={url} mime={file.type} nombre={file.name} />
      )}
      <Button type="button" variant="outline" onClick={onRemove}>
        Quitar {file.name}
      </Button>
    </Field>
  );
}
export function Adjunto({
  file,
  slug,
}: {
  file: ArchivoSolicitud;
  slug?: string;
}) {
  const media = /^(image|video)\//.test(file.mime),
    [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    if (media)
      descargarAdjunto({ slug }, file.id)
        .then((r) => {
          if (active) setUrl(r.url);
        })
        .catch(() => {});
    return () => {
      active = false;
    };
  }, [slug, file.id, media]);
  const label = file.nombre + " · " + Math.ceil(file.size / 1024) + " KB";
  if (media)
    return (
      <Dialog
        onOpenChange={(open) => {
          if (open)
            descargarAdjunto({ slug }, file.id)
              .then((r) => setUrl(r.url))
              .catch(() => toast.error("No se pudo abrir el archivo."));
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline" className="h-auto">
            {url && (
              <Miniatura src={url} mime={file.mime} nombre={file.nombre} />
            )}{" "}
            {label}
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{file.nombre}</DialogTitle>
          </DialogHeader>
          {url && (
            <Miniatura large src={url} mime={file.mime} nombre={file.nombre} />
          )}
        </DialogContent>
      </Dialog>
    );
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        try {
          const r = await descargarAdjunto({ slug }, file.id);
          window.location.assign(r.url);
        } catch {
          toast.error("No se pudo descargar el archivo.");
        }
      }}
    >
      {label}
    </Button>
  );
}
/** Buscador en el servidor con Combobox (plan §3.3, reemplaza RentalOptionPicker). */
function SearchPicker({ id, name, title, kind, onSelect }: {
  id: string; name: string; title: string; kind: "managed" | "contrato" | "client"; onSelect?: (id: string) => void;
}) {
  const [options, setOptions] = useState<ComboboxOption[]>([]);
  const [loading, setLoading] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const load = async (q: string) => {
    const result = await searchRentalOptions(kind, q, 1);
    return result.options.map((o) => {
      const [label, ...rest] = o.label.split(" · ");
      return { value: o.id, label, description: rest.join(" · ") || undefined };
    });
  };
  useEffect(() => {
    let active = true;
    load("").then((next) => { if (active) { setOptions(next); setLoading(false); } });
    return () => { active = false; clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);
  const search = (q: string) => {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(async () => {
      setOptions(await load(q));
      setLoading(false);
    }, 300);
  };
  return (
    <Field>
      <FieldLabel htmlFor={id}>{title}</FieldLabel>
      <Combobox id={id} name={name} title={title} options={options} loading={loading}
        placeholder="Buscá y elegí" searchPlaceholder="Escribí para buscar…" emptyMessage="No hay coincidencias."
        onSearchChange={search} onValueChange={(v) => onSelect?.(v)} />
    </Field>
  );
}
type Props = {
  slug?: string;
  contractId?: string;
  propertyId?: string;
  id?: string;
};
function Editor({
  slug,
  contractId,
  propertyId,
  id,
  done,
}: { done?: () => void } & Props) {
  const router = useRouter(),
    form = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<File[]>([]),
    [text, setText] = useState(""),
    [subject, setSubject] = useState(""),
    [internal, setInternal] = useState(false);
  const [property, setProperty] = useState(propertyId ?? ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(data: FormData) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const attachments: string[] = [];
      for (const file of files) {
        const grant = await ticketSolicitud(
          { slug },
          { nombre: file.name, size: file.size },
        );
        const response = await fetch(grant.url, {
          method: "POST",
          headers: {
            Authorization: "Bearer " + grant.token,
            "Content-Type": "application/octet-stream",
          },
          body: file,
        });
        if (!response.ok) throw Error("No se pudo subir " + file.name);
        attachments.push((await response.json()).id);
      }
      const body = {
        body: text.trim(),
        internal,
        attachments,
        ...(!id
          ? {
              title: subject,
              type: data.get("type"),
              priority: data.get("priority"),
              requested_by_person_id: data.get("solicitante") || undefined,
              property_id: property || undefined,
              contract_id: contractId || data.get("contract_id") || undefined,
            }
          : {}),
      };
      const result = await guardarSolicitud(
        { slug },
        id ?? null,
        "mensaje",
        body,
      );
      if (result.error) throw Error(result.error);
      setFiles([]);
      setText("");
      setInternal(false);
      toast.success(id ? "Mensaje enviado" : "Solicitud creada");
      done?.();
      if (!id)
        router.push(
          (slug ? "/portal/" + slug : "/alquileres") +
            "/solicitudes/" +
            result.id,
        );
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      ref={form}
      action={submit}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          form.current?.requestSubmit();
        }
      }}
    >
      <FieldGroup>
        {!id && (
          <>
            {!contractId && !propertyId && (
              <SearchPicker id="solicitud-propiedad" name="property_id" title="Propiedad" kind="managed" onSelect={setProperty} />
            )}
            {!slug && !contractId && (
              <SearchPicker id="solicitud-contrato" name="contract_id" title="Contrato (opcional)" kind="contrato" />
            )}
            {!slug && (
              <SearchPicker id="solicitud-solicitante" name="solicitante" title="Pedido por (opcional)" kind="client" />
            )}
            <Field>
              <FieldLabel htmlFor="asunto">Asunto</FieldLabel>
              <Input
                id="asunto"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                minLength={3}
                maxLength={160}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="tipo">Tipo</FieldLabel>
              <NativeSelect id="tipo" name="type">
                <Opciones values={tipos} />
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="prioridad">Prioridad</FieldLabel>
              <NativeSelect
                id="prioridad"
                name="priority"
                defaultValue="normal"
              >
                <Opciones values={prioridades} />
              </NativeSelect>
            </Field>
          </>
        )}
        <Field>
          <FieldLabel htmlFor="mensaje">Mensaje</FieldLabel>
          <Textarea
            id="mensaje"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={5000}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="archivos">Adjuntar archivos</FieldLabel>
          <Input
            type="file"
            id="archivos"
            multiple
            accept="image/jpeg,image/png,image/webp,application/pdf,video/mp4"
            onChange={(e) => {
              const incoming = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (
                incoming.some((f) => f.size > 10485760) ||
                files.length + incoming.length > 10
              ) {
                setError("Adjuntá hasta 10 archivos de hasta 10 MB cada uno.");
                return;
              }
              setError("");
              setFiles([...files, ...incoming]);
            }}
          />
        </Field>
        {files.map((file, index) => (
          <ArchivoLocal
            key={index}
            file={file}
            onRemove={() => setFiles(files.filter((_, i) => i !== index))}
          />
        ))}
        {!slug && id && (
          <Field orientation="horizontal">
            <Switch
              id="nota-interna"
              checked={internal}
              onCheckedChange={setInternal}
            />
            <FieldLabel htmlFor="nota-interna">Nota interna</FieldLabel>
          </Field>
        )}
        {error && <FieldError>{error}</FieldError>}
        <Button
          disabled={
            busy ||
            (!text.trim() && !files.length) ||
            (!id && (!subject.trim() || (!property && !contractId)))
          }
        >
          {busy ? "Guardando…" : id ? "Enviar" : "Crear solicitud"}
        </Button>
      </FieldGroup>
    </form>
  );
}
export function EditorSolicitud(props: Props & { className?: string }) {
  const [open, setOpen] = useState(false);
  if (props.id) return <Editor {...props} />;
  // Formulario largo: sheet en escritorio y drawer en celular (plan §4.2).
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen} desktop="sheet">
      <ResponsiveDialogTrigger asChild>
        <Button className={props.className}><Plus /> Nueva solicitud</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Nueva solicitud</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Consulta, mantenimiento o reclamo de un alquiler.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Editor {...props} done={() => setOpen(false)} />
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
export function DatosSolicitud({
  item,
  users,
}: {
  item: Solicitud;
  users: { id: string; nombre: string }[];
}) {
  const router = useRouter(),
    [busy, setBusy] = useState(false);
  async function save(data: Record<string, unknown>) {
    setBusy(true);
    try {
      const r = await guardarSolicitud({}, item.id, "datos", data);
      if (r.error) throw Error(r.error);
      toast.success("Datos actualizados");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="estado">Estado</FieldLabel>
        <NativeSelect
          key={item.status}
          disabled={busy}
          id="estado"
          defaultValue={item.status}
          onChange={(e) => save({ status: e.target.value })}
        >
          <Opciones values={estados} />
        </NativeSelect>
      </Field>
      <Field>
        <FieldLabel htmlFor="prioridad-actual">Prioridad</FieldLabel>
        <NativeSelect
          disabled={busy}
          id="prioridad-actual"
          defaultValue={item.priority}
          onChange={(e) => save({ priority: e.target.value })}
        >
          <Opciones values={prioridades} />
        </NativeSelect>
      </Field>
      {users.length > 0 && (
        <Field>
          <FieldLabel htmlFor="responsable">Responsable</FieldLabel>
          <NativeSelect
            id="responsable"
            disabled={busy}
            defaultValue={item.assignee_user_id ?? ""}
            onChange={(e) => save({ assignee_user_id: e.target.value || null })}
          >
            <NativeSelectOption value="">Sin asignar</NativeSelectOption>
            {users.map((u) => (
              <NativeSelectOption key={u.id} value={u.id}>
                {u.nombre}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      )}
      <form
        action={(d) =>
          save({
            provider_name: d.get("nombre"),
            provider_phone: d.get("telefono"),
            cost: d.get("costo") || null,
            cost_currency: d.get("moneda"),
            cost_payer: d.get("paga") || null,
          })
        }
      >
        <FieldGroup>
          {(
            [
              ["nombre", "Proveedor", item.provider_name],
              ["telefono", "Teléfono", item.provider_phone],
              ["costo", "Costo", item.cost],
            ] as const
          ).map(([name, label, value]) => (
            <Field key={name}>
              <FieldLabel htmlFor={name}>{label}</FieldLabel>
              <Input name={name} id={name} defaultValue={value ?? ""} />
            </Field>
          ))}
          <NativeSelect
            name="moneda"
            aria-label="Moneda"
            defaultValue={item.cost_currency ?? "ARS"}
          >
            <Opciones values={{ ARS: "ARS", USD: "USD" }} />
          </NativeSelect>
          <NativeSelect
            name="paga"
            aria-label="Quién paga"
            defaultValue={item.cost_payer ?? ""}
          >
            <Opciones
              values={{
                "": "Quién paga",
                inquilino: "Inquilino",
                propietario: "Propietario",
                inmobiliaria: "Inmobiliaria",
              }}
            />
          </NativeSelect>
          <Button disabled={busy} variant="outline">
            Guardar datos
          </Button>
        </FieldGroup>
      </form>
      {item.status !== "resuelta" && (
        <Button disabled={busy} onClick={() => save({ status: "resuelta" })}>
          Marcar como resuelta
        </Button>
      )}
    </FieldGroup>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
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
import { SearchPicker } from "./search-picker";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "./responsive-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { todayAR } from "@/lib/rental-labels";
import { Plus } from "lucide-react";
import { guardarSolicitud, participantesSolicitud, ticketSolicitud } from "@/actions/solicitudes";
import {
  estados,
  prioridades,
  tipos,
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
    const timer = setInterval(tick, 10000); // plan 2 §3.4: cada 10 s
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
type Section = "avance" | "nota" | "elemento" | "presupuesto" | "gasto" | "seleccion";
const labels: Record<Section,string> = {
  avance: "Registrar avance", nota: "Agregar nota", elemento: "Agregar ítem",
  presupuesto: "Cargar presupuesto", gasto: "Registrar gasto", seleccion: "Seleccionar presupuesto",
};
type Props = {
  section?: Section;
  workId?: string;
  quoteId?: string;
  defaults?: { amount?: string; provider?: string; payer?: string; currency?: string };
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
  done, section, workId, quoteId, defaults,
}: { done?: () => void } & Props) {
  const router = useRouter(),
    form = useRef<HTMLFormElement>(null);
  const [files, setFiles] = useState<File[]>([]),
    [text, setText] = useState(""),
    [subject, setSubject] = useState(""),
    [shared, setShared] = useState(false);
  const [property, setProperty] = useState(propertyId ?? ""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [contract, setContract] = useState(contractId ?? "");
  const operation = useRef("");
  const [participants, setParticipants] = useState<{id:string; nombre:string}[]>([]);
  const [requester, setRequester] = useState("");
  useEffect(() => {
    if (!contract || id || slug) return;
    let active = true;
    participantesSolicitud(contract).then(people => { if (active) setParticipants(people); })
      .catch(() => { if (active) setParticipants([]); });
    return () => { active = false; };
  }, [contract, id, slug]);
  const [kind, setKind] = useState<"presupuesto" | "gasto">("presupuesto");
  const entrySection = section === "elemento" ? kind : section;
  const financial = entrySection === "presupuesto" || entrySection === "gasto";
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
      operation.current ||= crypto.randomUUID();
      const body = {
        operation_id: operation.current,
        body: text.trim(),
        section: entrySection, work_id: workId, quote_id: quoteId, shared,
        ...(section === "avance" ? { status: data.get("status") || undefined,
          next_step:data.get("next_step") || undefined, follow_up:data.get("follow_up") || undefined } : {}),
        ...(financial ? { amount: String(data.get("amount")).replace(",", "."), currency: data.get("currency"),
          date: data.get("date"), provider: data.get("provider"), payer: data.get("payer") } : {}),
        attachments,
        ...(!id
          ? {
              title: subject,
              type: data.get("type"),
              priority: data.get("priority"),
              requested_by_person_id: (requester === "otra" || !participants.length ? data.get("solicitante") : requester) || undefined,
              property_id: property || undefined,
              contract_id: contract || undefined,
            }
          : {}),
      };
      const result = await guardarSolicitud(
        { slug },
        id ?? null,
        id ? "entrada" : "mensaje",
        body,
      );
      if (result.error) throw Error(result.error);
      operation.current = "";
      setFiles([]);
      setText("");
      setShared(false);
      toast.success(id ? "Registro guardado" : "Solicitud creada");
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
      onSubmit={e => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}
      onKeyDown={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
          e.preventDefault();
          form.current?.requestSubmit();
        }
      }}
    >
      <FieldGroup>
        {section === "elemento" && <Field>
          <FieldLabel htmlFor="item-kind">Tipo de ítem</FieldLabel>
          <NativeSelect id="item-kind" value={kind} onChange={e => setKind(e.target.value === "gasto" ? "gasto" : "presupuesto")}>
            <NativeSelectOption value="presupuesto">Presupuesto</NativeSelectOption>
            <NativeSelectOption value="gasto">Gasto directo</NativeSelectOption>
          </NativeSelect>
        </Field>}
        {!id && (
          <>
            {!contractId && !propertyId && (
              <SearchPicker id="solicitud-propiedad" name="property_id" title="Propiedad" kind="managed" optional onSelect={setProperty} />
            )}
            {!slug && !contractId && (
              <SearchPicker id="solicitud-contrato" name="contract_id" title="Contrato (opcional)" kind="contrato" optional onSelect={value => { setContract(value); setParticipants([]); setRequester(""); }} />
            )}
            {!!participants.length && <Field><FieldLabel htmlFor="participante">Quién solicita</FieldLabel><NativeSelect id="participante" value={requester} onChange={e => setRequester(e.target.value)}>
              <NativeSelectOption value="">Sin identificar</NativeSelectOption>
              {participants.map((p,i) => <NativeSelectOption key={i} value={p.id}>{p.nombre} · {i ? "Propietario" : "Inquilino"}</NativeSelectOption>)}
              <NativeSelectOption value="otra">Otra persona</NativeSelectOption>
            </NativeSelect></Field>}
            {!slug && (!participants.length || requester === "otra") && (
              <SearchPicker id="solicitud-solicitante" name="solicitante" title="Pedido por (opcional)" kind="client" optional />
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
          <FieldLabel htmlFor="mensaje">{!id ? "Qué solicita el cliente" : section === "seleccion" ? "Motivo de la elección" : section === "avance" ? "Qué se hizo" : "Detalle"}</FieldLabel>
          <Textarea
            required id="mensaje"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={5000}
          />
        </Field>
        {section === "avance" && <>
          <Field><FieldLabel htmlFor="advance-status">Cambiar estado</FieldLabel><NativeSelect name="status" id="advance-status"><NativeSelectOption value="">Conservar estado</NativeSelectOption><Opciones values={estados}/></NativeSelect></Field>
        </>}
        {financial && <div className="grid gap-4 sm:grid-cols-2">
          <Field><FieldLabel htmlFor="date">Fecha del {entrySection}</FieldLabel><Input type="date" id="date" name="date" required defaultValue={todayAR()} /></Field>
          <Field><FieldLabel htmlFor="amount">Monto</FieldLabel><Input id="amount" name="amount" inputMode="decimal" required pattern="[0-9]{1,12}([.,][0-9]{1,2})?" defaultValue={defaults?.amount} /></Field>
          <Field><FieldLabel htmlFor="currency">Moneda</FieldLabel><NativeSelect id="currency" name="currency" defaultValue={defaults?.currency ?? "ARS"}><Opciones values={{ARS:"ARS", USD:"USD"}} /></NativeSelect></Field>
          <Field><FieldLabel htmlFor="provider">Proveedor</FieldLabel><Input id="provider" name="provider" required maxLength={160} defaultValue={defaults?.provider} /></Field>
          <Field><FieldLabel htmlFor="payer">Quién asume el gasto</FieldLabel><NativeSelect id="payer" name="payer" defaultValue={defaults?.payer ?? "por_definir"}><Opciones values={{por_definir:"Por definir",inquilino:"Inquilino",propietario:"Propietario",inmobiliaria:"Inmobiliaria"}} /></NativeSelect></Field>
        </div>}
        <Field>
          <FieldLabel htmlFor="archivos">{entrySection === "presupuesto" ? "Adjuntar presupuesto" : entrySection === "gasto" ? "Adjuntar comprobante" : id ? "Archivos de respaldo" : "Pruebas aportadas por el cliente"}</FieldLabel>
          <Input
            type="file"
            id="archivos"
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,application/pdf,video/mp4,video/quicktime,video/webm,audio/*"
            onChange={(e) => {
              const incoming = Array.from(e.target.files ?? []);
              e.target.value = "";
              // Plan 2 §3.4: imágenes y PDF 10 MB, audio 16 MB, video 50 MB.
              const limit = (f: File) => (f.type.startsWith("video/") ? 50 : f.type.startsWith("audio/") ? 16 : 10) * 1024 * 1024;
              if (
                incoming.some((f) => f.size > limit(f)) ||
                files.length + incoming.length > 10
              ) {
                setError("Hasta 10 archivos: imágenes y PDF de 10 MB, audios de 16 MB y videos de 50 MB.");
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
        {section === "avance" && (
          <Field orientation="horizontal">
            <Switch
              id="nota-interna"
              checked={shared}
              onCheckedChange={setShared}
            />
            <FieldLabel htmlFor="nota-interna">Compartir este avance y sus archivos en el portal</FieldLabel>
          </Field>
        )}
        {error && <FieldError>{error}</FieldError>}
        <Button
          disabled={
            busy ||
            (!text.trim() && !files.length) ||
            (!id && (!subject.trim() || (!property && !contract)))
          }
        >
          {busy ? "Guardando…" : id ? "Guardar" : "Crear solicitud"}
        </Button>
      </FieldGroup>
    </form>
  );
}
export function EditorSolicitud(props: Props & { className?: string }) {
  const [open, setOpen] = useState(false);
  const label = props.section ? labels[props.section] : "Nueva solicitud";
  if (props.section) return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><Button variant="outline"><Plus />{label}</Button></DialogTrigger>
    <DialogContent aria-describedby={undefined} className="max-w-xl rounded-xl">
      <DialogHeader><DialogTitle>{label}</DialogTitle></DialogHeader>
      <Editor {...props} done={() => setOpen(false)} />
    </DialogContent>
  </Dialog>;
  // Formulario largo: sheet en escritorio y drawer en celular (plan §4.2).
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen} desktop="sheet">
      <ResponsiveDialogTrigger asChild>
        <Button variant={props.section ? "outline" : "default"} className={props.className}><Plus /> {label}</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{label}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{props.id ? "El registro guarda el autor, la fecha y sus adjuntos." : "Registrá el pedido y las pruebas recibidas."}</ResponsiveDialogDescription>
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
  const [open, setOpen] = useState(false);
  async function save(data: Record<string, unknown>) {
    setBusy(true);
    try {
      const r = await guardarSolicitud({}, item.id, "datos", data);
      if (r.error) throw Error(r.error);
      setOpen(false);
      toast.success("Datos actualizados");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo guardar.");
    } finally {
      setBusy(false);
    }
  }
  const [status,setStatus] = useState(item.status);
  return (
    <Dialog open={open} onOpenChange={value => {setStatus(item.status); setOpen(value);}}>
      <DialogTrigger asChild><Button variant="outline">Editar estado y tarea</Button></DialogTrigger>
      <DialogContent aria-describedby={undefined} className="rounded-xl"><DialogHeader><DialogTitle>Estado y tarea pendiente</DialogTitle></DialogHeader>
    <form onSubmit={e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      void save({status, priority:data.get("priority"), next_step:data.get("next_step") || null,
        follow_up:data.get("follow_up") || null, reason:data.get("reason") || undefined,
        ...(users.length ? {assignee_user_id:data.get("assignee") || null} : {})});
    }}>
      <FieldGroup>
        <Field><FieldLabel htmlFor="status">Estado</FieldLabel><NativeSelect id="status" value={status} onChange={e => setStatus(e.target.value as Solicitud["status"])}><Opciones values={estados}/></NativeSelect></Field>
        {status !== item.status && ["resuelta","esperando_cliente"].includes(status) && <Field><FieldLabel htmlFor="reason">{status === "resuelta" ? "Resultado" : "Qué se está esperando"}</FieldLabel><Textarea name="reason" id="reason" required maxLength={2000}/></Field>}
        <Field><FieldLabel htmlFor="priority">Prioridad</FieldLabel><NativeSelect id="priority" name="priority" defaultValue={item.priority}><Opciones values={prioridades}/></NativeSelect></Field>
        {users.length > 0 && <Field><FieldLabel htmlFor="assignee">Responsable de gestión</FieldLabel><NativeSelect id="assignee" name="assignee" defaultValue={item.assignee_user_id ?? ""}><NativeSelectOption value="">Sin asignar</NativeSelectOption>{users.map(u => <NativeSelectOption key={u.id} value={u.id}>{u.nombre}</NativeSelectOption>)}</NativeSelect></Field>}
        <Field><FieldLabel htmlFor="next_step">Tarea pendiente (opcional)</FieldLabel><Input id="next_step" placeholder="Ej. Confirmar la visita del plomero" name="next_step" maxLength={500} defaultValue={item.next_step ?? ""}/></Field>
        <Field><FieldLabel htmlFor="follow_up">Fecha para retomar la solicitud</FieldLabel><Input type="date" id="follow_up" name="follow_up" defaultValue={item.follow_up ?? ""}/></Field>
        <Button disabled={busy}>Guardar cambios</Button>
      </FieldGroup>
    </form></DialogContent></Dialog>
  );
}

"use client";

/**
 * Entrada de mensajes de una solicitud (plan 2 §3.4), para el equipo y para el
 * portal del inquilino:
 * - Texto (Enter envía en escritorio; Mayús + Enter, nueva línea).
 * - Clip: menú con «Fotos y videos», «Documento» y «Audio».
 * - Micrófono cuando el campo está vacío: graba en el navegador, muestra el
 *   tiempo y deja cancelar o enviar.
 * - Equipo: «Respuesta» o «Nota interna» (el inquilino no ve las notas).
 * Límites: imágenes y PDF 10 MB, audio 16 MB, video 50 MB, hasta 10 archivos.
 */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Headphones, Images, Lock, Mic, Paperclip, Send, Square, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { guardarSolicitud, ticketSolicitud } from "@/actions/solicitudes";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const MB = 1024 * 1024;
const limitOf = (file: File) =>
  file.type.startsWith("video/") ? 50 * MB : file.type.startsWith("audio/") ? 16 * MB : 10 * MB;
const ACCEPT = {
  media: "image/jpeg,image/png,image/webp,image/heic,image/heif,video/mp4,video/quicktime,video/webm",
  documento: "application/pdf",
  audio: "audio/webm,audio/ogg,audio/mp4,audio/x-m4a,audio/mpeg",
} as const;

function pickRecorderType() {
  if (typeof MediaRecorder === "undefined") return null;
  for (const type of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

export function RequestComposer({ id, slug, staff = false }: { id: string; slug?: string; staff?: boolean }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [mode, setMode] = useState<"respuesta" | "nota">("respuesta");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);
  const inputs = { media: useRef<HTMLInputElement>(null), documento: useRef<HTMLInputElement>(null), audio: useRef<HTMLInputElement>(null) };
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const discard = useRef(false);
  const internal = staff && mode === "nota";

  useEffect(() => {
    if (seconds === null) return;
    const timer = setTimeout(() => setSeconds((s) => (s === null ? null : s + 1)), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  useEffect(() => () => recorder.current?.stream.getTracks().forEach((t) => t.stop()), []);

  async function upload(file: File, tipo?: "audio") {
    const grant = await ticketSolicitud({ slug }, { nombre: file.name, size: file.size, ...(tipo ? { tipo } : {}) });
    const response = await fetch(grant.url, {
      method: "POST",
      headers: { Authorization: "Bearer " + grant.token, "Content-Type": "application/octet-stream" },
      body: file,
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      throw Error(detail?.error?.message ?? `No se pudo subir ${file.name}.`);
    }
    return (await response.json()).id as string;
  }

  async function send(extra: { file: File; tipo: "audio" } | null = null) {
    if (busy) return;
    const body = text.trim();
    if (!body && !files.length && !extra) return;
    setBusy(true);
    try {
      const attachments: string[] = [];
      for (const file of files) attachments.push(await upload(file));
      if (extra) attachments.push(await upload(extra.file, extra.tipo));
      const result = await guardarSolicitud({ slug }, id, "mensaje", { body, internal, attachments });
      if (result.error) throw Error(result.error);
      setText("");
      setFiles([]);
      if (internal) toast.success("Nota interna guardada");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No se pudo enviar.");
    } finally {
      setBusy(false);
    }
  }

  function add(list: FileList | null) {
    const incoming = Array.from(list ?? []);
    const tooBig = incoming.find((f) => f.size > limitOf(f));
    if (tooBig) {
      toast.error(`«${tooBig.name}» supera el límite de ${limitOf(tooBig) / MB} MB.`);
      return;
    }
    if (files.length + incoming.length > 10) {
      toast.error("Podés adjuntar hasta 10 archivos por mensaje.");
      return;
    }
    setFiles((current) => [...current, ...incoming]);
  }

  async function startRecording() {
    const type = pickRecorderType();
    if (type === null || !navigator.mediaDevices?.getUserMedia) {
      toast.error("Este navegador no permite grabar audio. Adjuntá un archivo de audio.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunks.current = [];
      discard.current = false;
      rec.ondataavailable = (event) => event.data.size && chunks.current.push(event.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setSeconds(null);
        recorder.current = null;
        if (discard.current || !chunks.current.length) return;
        const mime = rec.mimeType || type || "audio/webm";
        const extension = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
        const blob = new Blob(chunks.current, { type: mime });
        if (blob.size > 16 * MB) { toast.error("El audio supera los 16 MB."); return; }
        const stamp = new Date().toLocaleString("es-AR", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }).replace(/[/:, ]+/g, "-");
        void send({ file: new File([blob], `audio-${stamp}.${extension}`, { type: mime }), tipo: "audio" });
      };
      recorder.current = rec;
      rec.start();
      setSeconds(0);
    } catch {
      toast.error("No pudimos usar el micrófono. Revisá el permiso del navegador.");
    }
  }
  function stopRecording(cancel: boolean) {
    discard.current = cancel;
    recorder.current?.stop();
  }

  const option = (key: keyof typeof inputs, label: string, Icon: typeof Images, tone: string) => (
    <button type="button" className="flex flex-col items-center gap-2 rounded-lg p-3 text-sm hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
      onClick={() => { setMenu(false); inputs[key].current?.click(); }}>
      <span className={cn("flex size-11 items-center justify-center rounded-full", tone)}><Icon className="size-5" /></span>
      {label}
    </button>
  );
  const empty = !text.trim() && !files.length;

  return (
    <div className={cn("space-y-2 border-t bg-background p-3", internal && "bg-status-warning-bg/40")}>
      {staff && (
        <ToggleGroup type="single" variant="outline" size="sm" value={mode} onValueChange={(v) => v && setMode(v as typeof mode)} aria-label="Tipo de mensaje">
          <ToggleGroupItem value="respuesta" className="px-3">Respuesta</ToggleGroupItem>
          <ToggleGroupItem value="nota" className="px-3"><Lock />Nota interna</ToggleGroupItem>
        </ToggleGroup>
      )}
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {files.map((file, index) => (
            <span key={`${file.name}-${index}`} className="inline-flex max-w-full items-center gap-1 rounded-md border bg-muted px-2 py-1 text-xs">
              <span className="truncate">{file.name}</span>
              <button type="button" aria-label={`Quitar ${file.name}`} className="rounded p-0.5 hover:bg-accent"
                onClick={() => setFiles(files.filter((_, i) => i !== index))}><X className="size-3.5" /></button>
            </span>
          ))}
        </div>
      )}
      {seconds !== null ? (
        <div className="flex items-center gap-2" role="status" aria-live="polite">
          <Button type="button" variant="ghost" size="icon" className="size-11 text-destructive" aria-label="Cancelar la grabación" onClick={() => stopRecording(true)}>
            <Trash2 />
          </Button>
          <span className="flex flex-1 items-center gap-2 rounded-full border px-4 py-2.5 text-sm">
            <span className="size-2.5 animate-pulse rounded-full bg-status-danger-solid" aria-hidden="true" />
            Grabando · <span className="tabular-nums">{clock(seconds)}</span>
          </span>
          <Button type="button" size="icon" className="size-11 rounded-full" aria-label="Enviar el audio" onClick={() => stopRecording(false)}>
            <Square className="fill-current" />
          </Button>
        </div>
      ) : (
        <div className="flex items-end gap-2">
          <Popover open={menu} onOpenChange={setMenu}>
            <PopoverTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Adjuntar" disabled={busy}><Paperclip /></Button>
            </PopoverTrigger>
            <PopoverContent align="start" side="top" className="grid w-auto grid-cols-3 gap-1 p-2">
              {option("media", "Fotos y videos", Images, "bg-status-info-bg text-status-info-solid")}
              {option("documento", "Documento", FileText, "bg-status-success-bg text-status-success-solid")}
              {option("audio", "Audio", Headphones, "bg-status-warning-bg text-primary")}
            </PopoverContent>
          </Popover>
          {(Object.keys(ACCEPT) as (keyof typeof ACCEPT)[]).map((key) => (
            <input key={key} ref={inputs[key]} type="file" multiple={key !== "audio"} accept={ACCEPT[key]} className="hidden" tabIndex={-1} aria-hidden
              onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
          ))}
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={5000}
            rows={1}
            placeholder={internal ? "Nota para el equipo…" : "Escribí un mensaje"}
            aria-label={internal ? "Nota interna" : "Mensaje"}
            className="max-h-40 min-h-11 flex-1 resize-none rounded-2xl py-2.5"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) {
                e.preventDefault();
                void send();
              }
            }}
          />
          {empty && !busy ? (
            <Button type="button" size="icon" className="size-11 shrink-0 rounded-full" aria-label="Grabar un audio" onClick={startRecording}>
              <Mic />
            </Button>
          ) : (
            <Button type="button" size="icon" className="size-11 shrink-0 rounded-full" aria-label={internal ? "Guardar la nota" : "Enviar"} disabled={busy} onClick={() => send()}>
              {busy ? <Spinner /> : <Send />}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

/**
 * Cargar un contrato en PDF: se elige el archivo, la IA lo lee y una persona revisa
 * los datos con el original al lado y confirma. La lectura queda guardada: si se sale
 * antes de confirmar, se retoma desde esta misma pantalla.
 */

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, CircleCheck, FileText, LoaderCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { discardImport, prepareImport, retryImport } from "@/actions/importar-contratos";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ImportDetail } from "@/lib/importar-contrato";
import { formatDayTime } from "@/lib/rental-labels";
import { ImportReview } from "./import-review";
import { ImportStep } from "./import-step";
import { ImportSummary } from "./import-summary";

export type PendingImport = { id: string; name: string; status: string; createdAt: string; address: string | null; tenant: string | null };
export type ImportUsage = { limit: number | null; left: number | null };
const PATH = "/alquileres/contratos/importar";

async function send(file: File): Promise<{ id?: string; error?: string }> {
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return { error: "Tiene que ser un PDF. Si está en Word, guardalo como PDF." };
  if (file.size > 10 * 1024 * 1024) return { error: "El archivo supera los 10 MB." };
  try {
    const ticket = await prepareImport({ name: file.name.slice(0, 255), size: file.size });
    if (!ticket.url) return { error: ticket.error ?? "No pudimos autorizar la carga." };
    const response = await fetch(ticket.url, { method: "POST", credentials: "omit", body: file, headers: { Authorization: `Bearer ${ticket.token}`, "Content-Type": "application/pdf" } });
    const body = await response.json().catch(() => ({})) as { import?: { id: string }; error?: { message?: string } };
    return response.ok && body.import ? { id: body.import.id } : { error: body.error?.message ?? "No pudimos subir el archivo." };
  } catch { return { error: "No pudimos subir el archivo. Revisá tu conexión." }; }
}

export function ContractImporter({ detail, pending, usage }: { detail: ImportDetail | null; pending: PendingImport[]; usage: ImportUsage }) {
  const router = useRouter();
  const [uploading, setUploading] = useState("");
  const [error, setError] = useState("");
  const [asking, setAsking] = useState<"cambiar" | "salir" | null>(null);
  const [working, start] = useTransition();
  const item = detail?.import;
  const reading = Boolean(item) && (item!.status === "pendiente" || item!.status === "leyendo");
  const reviewing = Boolean(item) && !reading;
  const pdf = item ? `/api/contratos-importar/${item.id}` : "";

  // Mientras se lee, la pantalla se actualiza sola.
  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 3000);
    return () => clearInterval(timer);
  }, [reading, router]);
  useEffect(() => {
    if (!reviewing) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [reviewing]);

  async function choose(file?: File) {
    if (!file) return;
    setError("");
    setUploading(`Subiendo ${file.name}…`);
    const result = await send(file);
    if (result.id) start(() => router.replace(`${PATH}?lectura=${result.id}`));
    else setError(result.error!);
    setUploading("");
  }
  const discard = (id: string) => start(async () => {
    const result = await discardImport(id);
    if (result.error) toast.error(result.error);
    else router.replace(PATH);
  });
  const retry = () => start(async () => { const result = await retryImport(item!.id); if (result.error) toast.error(result.error); });
  const busy = uploading || (working && !item ? "Abriendo el contrato…" : reading ? `Analizando ${item!.name}` : "");

  return (
    <section className="@container/importar min-w-0 space-y-4">
      <div className="space-y-1">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/alquileres/contratos" onClick={(event) => { if (reviewing) { event.preventDefault(); setAsking("salir"); } }}><ArrowLeft /> Volver a contratos</Link>
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">Cargar contrato existente</h1>
        <p className="text-sm text-muted-foreground">Elegí el PDF, revisá los datos que leyó la IA y confirmá para registrarlo.</p>
      </div>

      <ImportStep icon={FileText} tone="bg-blue-500/10 text-blue-600 dark:text-blue-400" title="1. Leer contrato firmado">
        {!item && !busy && (
          <>
            <div className="grid gap-1 rounded-xl border bg-muted/60 p-4 text-sm">
              <strong className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-primary" aria-hidden /> Lectura con OpenAI</strong>
              <p className="text-muted-foreground">Al elegir el PDF se envía a OpenAI el contrato, incluidos los datos personales.
                {usage.limit !== null && usage.left !== null && ` Te ${usage.left === 1 ? "queda 1 lectura" : `quedan ${usage.left} lecturas`} de ${usage.limit} este mes.`}</p>
            </div>
            <Input type="file" accept="application/pdf,.pdf" aria-label="Contrato firmado en PDF" className="h-12 cursor-pointer p-1.5 file:mr-3 file:h-full file:cursor-pointer file:rounded-md file:bg-primary file:px-3 file:text-primary-foreground"
              onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void choose(file); }} />
            <p className="text-sm text-muted-foreground">PDF digital o escaneado, de hasta 10 MB.</p>
          </>
        )}
        {busy && (
          <div role="status" className="flex min-w-0 flex-wrap items-center gap-4 rounded-lg bg-muted p-4">
            <div className="relative grid size-14 shrink-0 place-items-center rounded-full bg-card text-primary">
              <LoaderCircle className="absolute size-14 motion-safe:animate-spin" strokeWidth={1.5} aria-hidden />
              <FileText className="size-6" aria-hidden />
            </div>
            <div className="min-w-0 flex-1 basis-60 text-sm">
              <p className="text-base font-semibold break-words">{busy}</p>
              {item && <p className="mt-1 text-muted-foreground">Buscamos fechas, importes y participantes. Los contratos escaneados pueden tardar unos minutos. Si salís, la lectura sigue.</p>}
            </div>
            {item && <Button type="button" variant="ghost" className="h-11 max-sm:w-full md:h-9" disabled={working} onClick={() => discard(item.id)}>Cancelar</Button>}
          </div>
        )}
        {reviewing && (
          <>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <CircleCheck className="size-5 shrink-0 text-status-success-fg" aria-hidden />
              <a className="min-w-0 flex-1 break-words underline underline-offset-4" href={pdf} target="_blank" rel="noopener noreferrer">Abrir original · {item!.name}</a>
              <Button type="button" variant="outline" className="h-11 md:h-9" disabled={working} onClick={() => setAsking("cambiar")}>Cambiar PDF</Button>
            </div>
            {!detail!.reading && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-status-warning-bg p-3 text-sm text-status-warning-fg">
                <p className="min-w-0 flex-1 basis-60">{item!.problem} Completá los datos con el contrato a la vista.</p>
                <Button type="button" variant="outline" size="sm" className="h-11 text-foreground md:h-8" disabled={working} onClick={retry}>Volver a leer</Button>
              </div>
            )}
          </>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </ImportStep>

      {!item && !busy && pending.length > 0 && (
        <section aria-label="Sin confirmar" className="grid min-w-0 gap-3 rounded-xl border bg-card p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Sin confirmar</h2>
          <ul className="divide-y">
            {pending.map((p) => (
              <li key={p.id}>
                <Link href={`${PATH}?lectura=${p.id}`} className="flex min-w-0 items-center gap-3 py-3 text-sm hover:underline">
                  <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1 break-words"><span className="font-medium">{[p.address, p.tenant].filter(Boolean).join(" · ") || p.name}</span>
                    <span className="block text-muted-foreground">Subido el {formatDayTime(p.createdAt)}</span></span>
                  <span className="shrink-0">Continuar</span><ChevronRight className="size-4 shrink-0" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {reviewing && (
        <div className="grid min-w-0 gap-5 @min-[56rem]/importar:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <iframe title="Contrato original" src={pdf} className="sticky top-20 hidden h-[calc(100dvh-7rem)] w-full rounded-lg border bg-muted @min-[56rem]/importar:block" />
          <div className="min-w-0 space-y-4">
            <ImportSummary detail={detail!} />
            <ImportReview key={detail!.reading ? "leido" : "a-mano"} detail={detail!} />
          </div>
        </div>
      )}

      <AlertDialog open={asking !== null} onOpenChange={(open) => !open && setAsking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{asking === "cambiar" ? "¿Descartar esta lectura y elegir otro PDF?" : "¿Salir sin guardar?"}</AlertDialogTitle>
            <AlertDialogDescription>{asking === "cambiar" ? "Se borran el archivo y los datos leídos." : "Se pierden los cambios que hiciste. La lectura queda en «Sin confirmar» para seguir después."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (asking === "cambiar") discard(item!.id); else router.push("/alquileres/contratos"); }}>{asking === "cambiar" ? "Descartar" : "Salir"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

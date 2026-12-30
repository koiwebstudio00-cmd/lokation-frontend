"use client";

/**
 * Pagos → Recibidos (plan 2 §3.3).
 * - `ReceivedFeed`: lista unificada de cobros y cargos con saldo.
 * - `PaymentDetail`: detalle del cobro en un modal centrado (drawer en
 *   celular) con importe, fecha, medio, moneda, quién pagó y quién lo
 *   registró, desglose, recibo en PDF, comprobante visible, datos del alquiler y las acciones
 *   Ver contrato, Editar cobro y Revertir cobro.
 * - `CollectionDialog`: el mismo detalle a partir del id. Es UN solo diálogo
 *   desde el clic hasta el cierre: se abre al instante con lo que trae la fila
 *   y carga el resto adentro (antes se montaba un diálogo de carga y otro con
 *   el detalle, y la animación de entrada arrancaba dos veces).
 * - `ReceivedList`: lista de cobros (ficha de la persona).
 */

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Download, Eye, FileText, Paperclip, Pencil, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { editCollection, loadCollection, removeAttachment, voidCollection } from "@/actions/pagos";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { CollectDialog } from "./collect-dialog";
import { DatePicker } from "./date-picker";
import { SettlementActions } from "./financials";
import { SearchPicker } from "./search-picker";
import {
  PAYMENT_METHODS,
  formatDay,
  formatDayTime,
  formatMoney,
  methodLabel,
  periodo,
  receiptUrl,
  uploadReceipt,
  type BadgeVariant,
} from "@/lib/rental-labels";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog";

export type Received = {
  id: string; paidAt: string; amount: string; currency: string; method: string; reference: string | null; note: string | null;
  voidedAt: string | null; voidReason: string | null; createdAt: string; contractId: string; property: string; tenant: string | null;
  owner?: string | null; payer: string | null; payerPersonId?: string | null; createdBy: string | null; voidedBy: string | null;
  periods: { charge_id: string; period: string; concept: string; amount: string }[];
  attachment: { id: string; name: string; mime: string; size: number } | null;
  /** Número del recibo. Sin número, se emite al pedirlo. */
  receipt?: number | null;
};

/** Fila de Pagos → Recibidos: un cobro o un cargo con saldo. */
export type ReceivedRow = {
  kind: "cobro" | "cargo"; id: string; contractId: string; date: string; amount: string; total: string | null; currency: string;
  method: string | null; status: "cobrado" | "parcial" | "pendiente" | "vencido" | "revertido"; property: string;
  tenant: string | null; owner: string | null; payer: string | null;
  periods: { charge_id: string; period: string; concept: string; amount: string }[]; attachment: boolean;
};

export const RECEIVED_STATE: Record<ReceivedRow["status"], [string, BadgeVariant]> = {
  cobrado: ["Cobrado", "success"],
  parcial: ["Parcial", "warning"],
  pendiente: ["Pendiente", "warning"],
  vencido: ["Vencido", "destructive"],
  revertido: ["Revertido", "neutral"],
};

const periodList = (periods: { period: string }[]) => [...new Set(periods.map((p) => periodo(p.period)))].join(", ");
const concept = (value: string) => (value === "alquiler" ? "Alquiler" : value);

/** Adjuntar o reemplazar un comprobante (cobro) o comprobante/factura (pago al propietario). */
export function ReceiptUpload({ batchId, settlementId, kind, label, onDone }: {
  batchId?: string; settlementId?: string; kind?: "comprobante" | "factura"; label: string; onDone?: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <>
      <Input ref={input} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" tabIndex={-1} aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          start(async () => {
            const error = await uploadReceipt({ batchId, settlementId, kind }, file);
            if (error) toast.error(error);
            else {
              toast.success(kind === "factura" ? "Factura adjunta" : "Comprobante adjunto");
              onDone?.();
              router.refresh();
            }
          });
        }} />
      <Button type="button" variant="outline" className="h-11 md:h-9" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? <Spinner /> : <Paperclip />}
        {label}
      </Button>
    </>
  );
}

function VoidCollection({ batch, onDone }: { batch: Received; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <>
      <Button type="button" variant="outline" className="h-11 text-destructive md:h-9" onClick={() => setOpen(true)}>Revertir cobro</Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Revertir el cobro?</AlertDialogTitle>
            <AlertDialogDescription>
              Se revierte el cobro completo de {formatMoney(batch.currency, batch.amount)}: {batch.periods.length > 1 ? "los períodos vuelven" : "el período vuelve"} a tener saldo ({periodList(batch.periods)}). El recibo queda anulado y la operación, en la actividad.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Field data-invalid={Boolean(error) || undefined}>
            <FieldLabel htmlFor="revertir-motivo">Motivo</FieldLabel>
            <Textarea id="revertir-motivo" rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
            {error && <FieldError>{error}</FieldError>}
          </Field>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={() => start(async () => {
              const result = await voidCollection(batch.id, reason);
              if (result.error) { setError(result.error); return; }
              toast.success("Cobro revertido");
              setOpen(false);
              onDone();
              router.refresh();
            })}>
              {pending && <Spinner />}
              Revertir
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Editar fecha, medio, referencia, nota y quién pagó. El importe y los períodos se corrigen revirtiendo. */
function EditCollection({ batch, onDone }: { batch: Received; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [paidAt, setPaidAt] = useState<Date | undefined>(new Date(`${batch.paidAt.slice(0, 10)}T12:00:00`));
  const [method, setMethod] = useState(batch.method);
  const [reference, setReference] = useState(batch.reference ?? "");
  const [note, setNote] = useState(batch.note ?? "");
  const [payer, setPayer] = useState<string | null>(batch.payerPersonId ?? null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => setOpen(true)}>
        <Pencil />
        Editar cobro
      </Button>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Editar cobro</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            El importe ({formatMoney(batch.currency, batch.amount)}) y los períodos no cambian: para corregirlos, revertí el cobro y registralo de nuevo. El recibo se corrige con el mismo número y los cambios quedan en la actividad.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form className="contents" onSubmit={(event) => {
          event.preventDefault();
          if (!paidAt) { setError("Elegí la fecha del cobro."); return; }
          start(async () => {
            const result = await editCollection(batch.id, { paidAt: iso(paidAt), method, reference, note, payerPersonId: payer });
            if (result.error) { setError(result.error); return; }
            toast.success("Cobro actualizado");
            setOpen(false);
            onDone();
            router.refresh();
          });
        }}>
          <ResponsiveDialogBody>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="editar-cobro-fecha">Fecha</FieldLabel>
                  <DatePicker id="editar-cobro-fecha" value={paidAt} onValueChange={setPaidAt} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="editar-cobro-medio">Medio de pago</FieldLabel>
                  <NativeSelect id="editar-cobro-medio" value={method} onChange={(e) => setMethod(e.target.value)} className="w-full">
                    {PAYMENT_METHODS.map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                  </NativeSelect>
                </Field>
              </div>
              <SearchPicker id="editar-cobro-pagador" name="payer" title="Quién pagó" kind="client" optional
                initial={batch.payerPersonId && batch.payer ? { id: batch.payerPersonId, label: batch.payer } : undefined}
                description={`Vacío: pagó ${batch.tenant ?? "el inquilino"}.`} onSelect={(id) => setPayer(id || null)} />
              <Field>
                <FieldLabel htmlFor="editar-cobro-referencia">Referencia</FieldLabel>
                <Input id="editar-cobro-referencia" maxLength={160} value={reference} onChange={(e) => setReference(e.target.value)} />
                <FieldDescription>Número de operación. Sale en el recibo.</FieldDescription>
              </Field>
              <Field data-invalid={Boolean(error) || undefined}>
                <FieldLabel htmlFor="editar-cobro-nota">Nota</FieldLabel>
                <Textarea id="editar-cobro-nota" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
                {error && <FieldError>{error}</FieldError>}
              </Field>
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function Datum({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  );
}

function Receipt({ batch, onChanged }: { batch: Received; onChanged: () => void }) {
  const router = useRouter();
  const [removing, start] = useTransition();
  const file = batch.attachment;
  const preview = file ? `/api/comprobantes/${file.id}?preview=1` : null;
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">Comprobante</h3>
      {file && preview ? (
        file.mime.startsWith("image/") ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={`Comprobante ${file.name}`} className="max-h-72 w-full rounded-md border bg-muted object-contain" />
        ) : (
          <object data={preview} type="application/pdf" className="h-72 w-full rounded-md border bg-muted" aria-label={`Comprobante ${file.name}`}>
            <Button asChild variant="outline" className="m-2">
              <a href={preview} target="_blank" rel="noopener noreferrer"><FileText /> {file.name}</a>
            </Button>
          </object>
        )
      ) : (
        <div className="flex h-24 items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">Sin comprobante</div>
      )}
      {!batch.voidedAt && (
        <div className="flex flex-wrap gap-2">
          <ReceiptUpload batchId={batch.id} label={file ? "Reemplazar" : "Adjuntar comprobante"} onDone={onChanged} />
          {file && preview && (
            <Button asChild variant="ghost" className="h-11 md:h-9">
              <a href={preview} download={file.name}><Download /> Descargar</a>
            </Button>
          )}
          {file && (
            <Button type="button" variant="ghost" className="h-11 text-destructive md:h-9" disabled={removing} onClick={() => start(async () => {
              const result = await removeAttachment(file.id);
              if (result.error) toast.error(result.error);
              else { toast.success("Comprobante quitado"); onChanged(); router.refresh(); }
            })}>Quitar</Button>
          )}
        </div>
      )}
    </section>
  );
}

/** Recibo en PDF que emite Cubiko (el comprobante es el archivo que manda quien paga). */
function IssuedReceipt({ batch }: { batch: Received }) {
  // Un cobro revertido antes de tener recibo no lo emite.
  if (batch.voidedAt && !batch.receipt) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-medium">Recibo{batch.receipt ? ` N.º ${String(batch.receipt).padStart(6, "0")}` : ""}{batch.voidedAt ? " · anulado" : ""}</h3>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="h-11 md:h-9">
          <a href={receiptUrl(batch.id)} target="_blank" rel="noopener"><ReceiptText /> Ver recibo</a>
        </Button>
        <Button asChild variant="ghost" className="h-11 md:h-9">
          <a href={`${receiptUrl(batch.id)}?descargar=1`} download><Download /> Descargar</a>
        </Button>
      </div>
    </section>
  );
}

/** Encabezado, cuerpo y pie del detalle de un cobro (van dentro de un ResponsiveDialogContent). */
function PaymentDetailSections({ batch, onClose, refresh }: { batch: Received; onClose: () => void; refresh: () => void }) {
  return (
    <>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="flex flex-wrap items-center gap-2">
            <span className="text-xl tabular-nums">{formatMoney(batch.currency, batch.amount)}</span>
            {batch.voidedAt ? <Badge variant="neutral">Revertido</Badge> : <Badge variant="success">Cobrado</Badge>}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Cobro del {formatDay(batch.paidAt)} · {batch.tenant ?? "Sin inquilino"} · {batch.property}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-5">
          {batch.voidedAt && (
            <p className="rounded-md bg-status-danger-bg p-3 text-sm text-status-danger-fg">
              Revertido el {formatDayTime(batch.voidedAt)}{batch.voidedBy ? ` por ${batch.voidedBy}` : ""}. Motivo: {batch.voidReason}
            </p>
          )}
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Datos del cobro</h3>
                <dl className="grid grid-cols-2 gap-3">
                  <Datum label="Fecha"><span className="tabular-nums">{formatDay(batch.paidAt)}</span></Datum>
                  <Datum label="Medio de pago">{methodLabel(batch.method)}</Datum>
                  <Datum label="Moneda">{batch.currency}</Datum>
                  <Datum label="Pagó">{batch.payer ?? batch.tenant ?? "El inquilino"}</Datum>
                  {batch.reference && <Datum label="Referencia">{batch.reference}</Datum>}
                  <Datum label="Registró" wide>{batch.createdBy ?? "—"} · {formatDayTime(batch.createdAt)}</Datum>
                  {batch.note && <Datum label="Nota" wide>{batch.note}</Datum>}
                </dl>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Qué se cobró</h3>
                <ItemGroup className="rounded-lg border">
                  {batch.periods.map((p, i) => (
                    <div key={p.charge_id}>
                      {i > 0 && <ItemSeparator />}
                      <Item size="sm">
                        <ItemContent><ItemTitle>{concept(p.concept)} {periodo(p.period)}</ItemTitle></ItemContent>
                        <ItemActions className="text-sm tabular-nums">{formatMoney(batch.currency, p.amount)}</ItemActions>
                      </Item>
                    </div>
                  ))}
                </ItemGroup>
              </section>
            </div>
            <div className="space-y-5">
              <IssuedReceipt batch={batch} />
              <Receipt batch={batch} onChanged={refresh} />
              <Separator />
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Alquiler</h3>
                <dl className="grid grid-cols-2 gap-3">
                  <Datum label="Propiedad" wide>{batch.property}</Datum>
                  <Datum label="Inquilino">{batch.tenant ?? "—"}</Datum>
                  {batch.owner && <Datum label="Propietario">{batch.owner}</Datum>}
                </dl>
              </section>
            </div>
          </div>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter className="sm:justify-between">
          <Button asChild variant="ghost" className="h-11 md:h-9">
            <Link href={`/alquileres/contratos/${batch.contractId}?tab=pagos`}>Ver contrato <ChevronRight /></Link>
          </Button>
          {!batch.voidedAt && (
            <div className="flex h-auto! flex-col-reverse gap-2 sm:flex-row">
              <VoidCollection batch={batch} onDone={onClose} />
              <EditCollection key={[batch.paidAt, batch.method, batch.reference, batch.note, batch.payerPersonId].join("|")} batch={batch} onDone={refresh} />
            </div>
          )}
        </ResponsiveDialogFooter>
    </>
  );
}

export function PaymentDetail({ batch, onClose, onChanged }: { batch: Received; onClose: () => void; onChanged?: () => void }) {
  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent className="sm:max-w-3xl">
        <PaymentDetailSections batch={batch} onClose={onClose} refresh={onChanged ?? (() => undefined)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Lo que se sabe del cobro antes de cargarlo: los datos de la fila de la lista. */
export type CollectionPreview = {
  amount: string; currency: string; date: string; tenant: string | null; property: string; voided: boolean;
};

/**
 * Detalle de un cobro a partir de su id. Un solo diálogo: el padre lo deja
 * montado y maneja `open`, así también anima al cerrarse. Mientras carga
 * muestra el encabezado con los datos de la fila; vuelve a pedir el detalle
 * cada vez que se abre y después de editar.
 */
export function CollectionDialog({ id, preview, open, onOpenChange }: {
  id: string; preview?: CollectionPreview; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const [loaded, setLoaded] = useState<{ id: string; batch: Received } | null>(null);
  const [version, setVersion] = useState(0);
  const closeRef = useRef(onOpenChange);
  useEffect(() => {
    closeRef.current = onOpenChange;
  });
  useEffect(() => {
    if (!open) return;
    let active = true;
    loadCollection(id).then((result) => {
      if (!active) return;
      if (result.batch) setLoaded({ id, batch: result.batch });
      else { toast.error(result.error ?? "No pudimos leer el cobro."); closeRef.current(false); }
    });
    return () => { active = false; };
  }, [id, version, open]);
  const batch = loaded?.id === id ? loaded.batch : null;
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-3xl">
        {batch ? (
          <PaymentDetailSections batch={batch} onClose={() => onOpenChange(false)} refresh={() => setVersion((v) => v + 1)} />
        ) : (
          <>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle className="flex flex-wrap items-center gap-2">
                {preview ? (
                  <>
                    <span className="text-xl tabular-nums">{formatMoney(preview.currency, preview.amount)}</span>
                    {preview.voided ? <Badge variant="neutral">Revertido</Badge> : <Badge variant="success">Cobrado</Badge>}
                  </>
                ) : "Cobro"}
              </ResponsiveDialogTitle>
              <ResponsiveDialogDescription>
                {preview
                  ? `Cobro del ${formatDay(preview.date)} · ${preview.tenant ?? "Sin inquilino"} · ${preview.property}`
                  : "Cargando el detalle…"}
              </ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <ResponsiveDialogBody className="space-y-5" aria-busy="true">
              <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <div className="space-y-3">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-28 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-40 w-full" />
                </div>
              </div>
            </ResponsiveDialogBody>
          </>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/**
 * Qué detalle está abierto. Al cerrar se conserva la selección (el diálogo
 * sigue montado con `open=false`) para que anime la salida.
 */
export function useDetailDialog<T>(initial?: T | null) {
  const [selected, setSelected] = useState<T | null>(initial ?? null);
  const [open, setOpen] = useState(Boolean(initial));
  return { selected, open, setOpen, show: (value: T) => { setSelected(value); setOpen(true); } };
}

/** Botón con ojo para abrir el detalle (celular). */
export function ViewDetailButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="ghost" size="icon" className="-ml-2 size-11 shrink-0" aria-label={label} title={label}
      onClick={(event) => { event.stopPropagation(); onClick(); }}>
      <Eye />
    </Button>
  );
}

function StateBadge({ status }: { status: ReceivedRow["status"] }) {
  const [label, variant] = RECEIVED_STATE[status];
  return <Badge variant={variant}>{label}</Badge>;
}

/** Pagos → Recibidos: cobros (abren el detalle) y cargos con saldo (botón Cobrar). */
export function ReceivedFeed({ rows, initialOpen }: { rows: ReceivedRow[]; initialOpen?: string }) {
  const previewOf = (r: ReceivedRow): CollectionPreview => ({
    amount: r.amount, currency: r.currency, date: r.date, tenant: r.tenant, property: r.property, voided: r.status === "revertido",
  });
  const initialRow = initialOpen ? rows.find((r) => r.kind === "cobro" && r.id === initialOpen) : undefined;
  const detail = useDetailDialog<{ id: string; preview?: CollectionPreview }>(
    initialOpen ? { id: initialOpen, preview: initialRow ? previewOf(initialRow) : undefined } : null,
  );
  const show = (r: ReceivedRow) => detail.show({ id: r.id, preview: previewOf(r) });
  const who = (r: ReceivedRow) => r.tenant ?? "Sin inquilino";
  return (
    <>
      <ItemGroup className="rounded-lg border bg-card lg:hidden">
        {rows.map((r, i) => (
          <div key={`${r.kind}-${r.id}`}>
            {i > 0 && <ItemSeparator />}
            {r.kind === "cobro" ? (
              <Item size="sm" className="cursor-pointer gap-2" onClick={() => show(r)}>
                <ItemMedia>
                  <ViewDetailButton label={`Ver el cobro de ${who(r)}`} onClick={() => show(r)} />
                </ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle className="w-full truncate">{who(r)}</ItemTitle>
                  <ItemDescription className="truncate tabular-nums">{formatDay(r.date)} · {r.property} · {periodList(r.periods)}</ItemDescription>
                </ItemContent>
                <ItemActions className="flex-col items-end gap-1">
                  <span className="flex items-center gap-1 text-sm font-medium whitespace-nowrap tabular-nums">
                    {r.attachment && <Paperclip className="size-3.5 text-muted-foreground" aria-label="Con comprobante" />}
                    {formatMoney(r.currency, r.amount)}
                  </span>
                  <StateBadge status={r.status} />
                </ItemActions>
              </Item>
            ) : (
              <Item size="sm" className="gap-2">
                {/* Sin detalle: mismo margen que el ojo de los cobros. */}
                <ItemMedia aria-hidden="true"><span className="-ml-2 size-11" /></ItemMedia>
                <ItemContent className="min-w-0">
                  <ItemTitle className="w-full truncate">{who(r)}</ItemTitle>
                  <ItemDescription className="truncate tabular-nums">Vence {formatDay(r.date)} · {r.property} · {periodList(r.periods)}</ItemDescription>
                </ItemContent>
                <ItemActions className="flex-col items-end gap-1">
                  <span className="text-sm font-medium whitespace-nowrap tabular-nums">{formatMoney(r.currency, r.amount)}</span>
                  <StateBadge status={r.status} />
                </ItemActions>
                <div className="basis-full"><CollectDialog contractId={r.contractId} chargeId={r.id} label="Cobrar" variant="outline" className="h-11 w-full" /></div>
              </Item>
            )}
          </div>
        ))}
      </ItemGroup>
      <Card className="hidden py-0 lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="h-11 w-28 pl-4">Fecha</TableHead>
              <TableHead>Inquilino</TableHead>
              <TableHead>Propiedad</TableHead>
              <TableHead className="hidden xl:table-cell">Medio</TableHead>
              <TableHead className="w-36 pr-6 text-right">Importe</TableHead>
              <TableHead className="w-28">Comprobante</TableHead>
              <TableHead className="w-24">Estado</TableHead>
              <TableHead className="w-20"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={`${r.kind}-${r.id}`} className={r.kind === "cobro" ? "cursor-pointer" : undefined}
                onClick={r.kind === "cobro" ? () => show(r) : undefined}>
                <TableCell className="py-3 pl-4 tabular-nums">
                  {formatDay(r.date)}
                  {r.kind === "cargo" && <span className="block text-xs text-muted-foreground">Vencimiento</span>}
                </TableCell>
                <TableCell className="max-w-40">
                  {r.kind === "cobro" ? (
                    <button type="button" className="block max-w-full truncate text-left font-medium hover:underline"
                      onClick={(e) => { e.stopPropagation(); show(r); }}>
                      {who(r)}
                    </button>
                  ) : (
                    <span className="block truncate font-medium">{who(r)}</span>
                  )}
                  {r.payer && <span className="block truncate text-xs text-muted-foreground">Pagó: {r.payer}</span>}
                </TableCell>
                <TableCell className="max-w-48">
                  <Link href={`/alquileres/contratos/${r.contractId}?tab=pagos`} className="block truncate hover:underline" onClick={(e) => e.stopPropagation()}>
                    {r.property}
                  </Link>
                  <span className="block truncate text-xs text-muted-foreground">{periodList(r.periods)}{r.owner ? ` · ${r.owner}` : ""}</span>
                </TableCell>
                <TableCell className="hidden xl:table-cell">{r.method ? methodLabel(r.method) : <span className="text-muted-foreground">—</span>}</TableCell>
                <TableCell className="pr-6 text-right font-medium whitespace-nowrap tabular-nums">
                  {formatMoney(r.currency, r.amount)}
                  {r.kind === "cargo" && r.total && r.total !== r.amount && (
                    <span className="block text-xs font-normal text-muted-foreground">de {formatMoney(r.currency, r.total)}</span>
                  )}
                </TableCell>
                <TableCell>
                  {r.kind === "cobro" ? (
                    r.attachment
                      ? <span className="inline-flex items-center gap-1 text-sm"><Paperclip className="size-4" /> Adjunto</span>
                      : <span className="text-sm text-muted-foreground">Sin adjunto</span>
                  ) : <span className="text-muted-foreground">—</span>}
                </TableCell>
                <TableCell><StateBadge status={r.status} /></TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  {r.kind === "cargo" && <CollectDialog contractId={r.contractId} chargeId={r.id} label="Cobrar" variant="outline" size="sm" />}
                  {r.kind === "cobro" && r.status !== "revertido" && (
                    <Button asChild variant="ghost" size="icon">
                      <a href={receiptUrl(r.id)} target="_blank" rel="noopener" aria-label={`Ver el recibo de ${who(r)}`} title="Ver recibo"><ReceiptText /></a>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {detail.selected && (
        <CollectionDialog id={detail.selected.id} preview={detail.selected.preview} open={detail.open} onOpenChange={detail.setOpen} />
      )}
    </>
  );
}

/** Lista de cobros (ficha de la persona). */
export function ReceivedList({ rows, initialOpen }: { rows: Received[]; initialOpen?: string }) {
  const previewOf = (r: Received): CollectionPreview => ({
    amount: r.amount, currency: r.currency, date: r.paidAt, tenant: r.tenant, property: r.property, voided: Boolean(r.voidedAt),
  });
  const initialRow = initialOpen ? rows.find((r) => r.id === initialOpen) : undefined;
  const detail = useDetailDialog<{ id: string; preview: CollectionPreview }>(
    initialRow ? { id: initialRow.id, preview: previewOf(initialRow) } : null,
  );
  const show = (r: Received) => detail.show({ id: r.id, preview: previewOf(r) });
  return (
    <>
      <ItemGroup className="rounded-lg border bg-card">
        {rows.map((r, i) => (
          <div key={r.id}>
            {i > 0 && <ItemSeparator />}
            <Item size="sm" className="cursor-pointer gap-2" onClick={() => show(r)}>
              <ItemMedia>
                <ViewDetailButton label={`Ver el cobro del ${formatDay(r.paidAt)}`} onClick={() => show(r)} />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full truncate tabular-nums">{formatDay(r.paidAt)} · {r.tenant ?? "Sin inquilino"}</ItemTitle>
                <ItemDescription className="truncate">{r.property} · {periodList(r.periods)} · {methodLabel(r.method)}</ItemDescription>
              </ItemContent>
              <ItemActions className="flex-col items-end gap-1">
                <span className="flex items-center gap-1 text-sm font-medium whitespace-nowrap tabular-nums">
                  {r.attachment && <Paperclip className="size-3.5 text-muted-foreground" aria-label="Con comprobante" />}
                  {formatMoney(r.currency, r.amount)}
                </span>
                <StateBadge status={r.voidedAt ? "revertido" : "cobrado"} />
              </ItemActions>
            </Item>
          </div>
        ))}
      </ItemGroup>
      {detail.selected && (
        <CollectionDialog id={detail.selected.id} preview={detail.selected.preview} open={detail.open} onOpenChange={detail.setOpen} />
      )}
    </>
  );
}

/** Pagos → Realizados: registrar el pago al propietario o cancelarlo, con el formulario existente. */
export function SettlementPay({ contractId, id, label }: { contractId: string; id: string; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <Button type="button" className="h-11 md:h-9" onClick={() => setOpen(true)}>Registrar pago</Button>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Pago al propietario</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{label}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <SettlementActions contractId={contractId} id={id} onDone={() => setOpen(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

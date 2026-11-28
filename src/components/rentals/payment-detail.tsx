"use client";

/**
 * Pagos → Recibidos (plan de Alquileres §6.6): lista o tabla de cobros y su
 * detalle en sheet (drawer en celular) con la vista previa del comprobante,
 * el desglose por período, quién lo registró o revirtió, y las acciones
 * adjuntar o reemplazar comprobante y revertir cobro.
 */

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, FileText, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { removeAttachment, voidCollection } from "@/actions/pagos";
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
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { SettlementActions } from "./financials";
import { formatDay, formatDayTime, formatMoney, methodLabel, periodo, uploadReceipt } from "@/lib/rental-labels";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog";

export type Received = {
  id: string; paidAt: string; amount: string; currency: string; method: string; reference: string | null; note: string | null;
  voidedAt: string | null; voidReason: string | null; createdAt: string; contractId: string; property: string; tenant: string | null;
  payer: string | null; createdBy: string | null; voidedBy: string | null;
  periods: { charge_id: string; period: string; concept: string; amount: string }[];
  attachment: { id: string; name: string; mime: string; size: number } | null;
};

const periodList = (r: Received) => [...new Set(r.periods.map((p) => periodo(p.period)))].join(", ");

/** Adjuntar o reemplazar un comprobante (cobro) o comprobante/factura (pago al propietario). */
export function ReceiptUpload({ batchId, settlementId, kind, label }: {
  batchId?: string; settlementId?: string; kind?: "comprobante" | "factura"; label: string;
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
      <Button type="button" variant="destructive" className="h-11 md:h-9" onClick={() => setOpen(true)}>Revertir cobro</Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Revertir el cobro?</AlertDialogTitle>
            <AlertDialogDescription>
              Se revierte el cobro completo de {formatMoney(batch.currency, batch.amount)}: {batch.periods.length > 1 ? "los períodos vuelven" : "el período vuelve"} a tener saldo ({periodList(batch)}).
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

export function PaymentDetail({ batch, onClose }: { batch: Received; onClose: () => void }) {
  const router = useRouter();
  const [removing, start] = useTransition();
  const preview = batch.attachment ? `/api/comprobantes/${batch.attachment.id}?preview=1` : null;
  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()} desktop="sheet">
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Cobro de {formatMoney(batch.currency, batch.amount)}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{batch.tenant ?? "Sin inquilino"} · {batch.property}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-5">
          {batch.voidedAt && (
            <p className="rounded-md bg-status-danger-bg p-3 text-sm text-status-danger-fg">
              Revertido el {formatDayTime(batch.voidedAt)}{batch.voidedBy ? ` por ${batch.voidedBy}` : ""}. Motivo: {batch.voidReason}
            </p>
          )}
          <section className="space-y-2">
            <h3 className="text-sm font-medium">Comprobante</h3>
            {batch.attachment && preview ? (
              batch.attachment.mime.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt={`Comprobante ${batch.attachment.name}`} className="max-h-80 w-full rounded-md border object-contain" />
              ) : (
                <Button asChild variant="outline" className="h-11 w-full justify-start md:h-9">
                  <a href={preview} target="_blank" rel="noopener noreferrer"><FileText /> {batch.attachment.name}</a>
                </Button>
              )
            ) : (
              <p className="text-sm text-muted-foreground">Sin comprobante.</p>
            )}
            {!batch.voidedAt && (
              <div className="flex flex-wrap gap-2">
                <ReceiptUpload batchId={batch.id} label={batch.attachment ? "Reemplazar comprobante" : "Adjuntar comprobante"} />
                {batch.attachment && (
                  <Button type="button" variant="ghost" className="h-11 md:h-9" disabled={removing} onClick={() => start(async () => {
                    const result = await removeAttachment(batch.attachment!.id);
                    if (result.error) toast.error(result.error);
                    else { toast.success("Comprobante quitado"); router.refresh(); }
                  })}>Quitar</Button>
                )}
              </div>
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-medium">Desglose por período</h3>
            <ItemGroup className="rounded-lg border">
              {batch.periods.map((p, i) => (
                <div key={p.charge_id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm">
                    <ItemContent><ItemTitle>{p.concept === "alquiler" ? "Alquiler" : p.concept} {periodo(p.period)}</ItemTitle></ItemContent>
                    <ItemActions className="text-sm tabular-nums">{formatMoney(batch.currency, p.amount)}</ItemActions>
                  </Item>
                </div>
              ))}
            </ItemGroup>
          </section>
          <section className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-muted-foreground">Fecha</p><p className="tabular-nums">{formatDay(batch.paidAt)}</p></div>
            <div><p className="text-muted-foreground">Medio</p><p>{methodLabel(batch.method)}</p></div>
            {batch.payer && <div><p className="text-muted-foreground">Pagó</p><p>{batch.payer}</p></div>}
            {batch.reference && <div><p className="text-muted-foreground">Referencia</p><p className="break-words">{batch.reference}</p></div>}
            {batch.note && <div className="col-span-2"><p className="text-muted-foreground">Nota</p><p className="break-words">{batch.note}</p></div>}
            <div className="col-span-2"><p className="text-muted-foreground">Registró</p>
              <p>{batch.createdBy ?? "—"} · {formatDayTime(batch.createdAt)}</p></div>
          </section>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button asChild variant="outline"><Link href={`/alquileres/contratos/${batch.contractId}?tab=pagos`}>Ver contrato</Link></Button>
          {!batch.voidedAt && <VoidCollection batch={batch} onDone={onClose} />}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function StateBadge({ batch }: { batch: Received }) {
  return batch.voidedAt ? <Badge variant="destructive">Revertido</Badge> : <Badge variant="success">Registrado</Badge>;
}

export function ReceivedList({ rows, initialOpen }: { rows: Received[]; initialOpen?: string }) {
  const [openId, setOpenId] = useState<string | null>(initialOpen && rows.some((r) => r.id === initialOpen) ? initialOpen : null);
  const open = rows.find((r) => r.id === openId) ?? null;
  return (
    <>
      <ItemGroup className="rounded-lg border bg-card lg:hidden">
        {rows.map((r, i) => (
          <div key={r.id}>
            {i > 0 && <ItemSeparator />}
            <Item asChild size="sm">
              <button type="button" className="min-h-11 w-full text-left" onClick={() => setOpenId(r.id)}>
                <ItemContent className="min-w-0">
                  <ItemTitle className="w-full truncate tabular-nums">{formatDay(r.paidAt)} · {r.tenant ?? "Sin inquilino"}</ItemTitle>
                  <ItemDescription className="truncate">{r.property} · {periodList(r)}</ItemDescription>
                </ItemContent>
                <ItemActions className="flex-col items-end gap-1">
                  <span className="flex items-center gap-1 text-sm font-medium tabular-nums">
                    {r.attachment && <Paperclip className="size-3.5 text-muted-foreground" aria-label="Con comprobante" />}
                    {formatMoney(r.currency, r.amount)}
                  </span>
                  {r.voidedAt && <Badge variant="destructive">Revertido</Badge>}
                </ItemActions>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            </Item>
          </div>
        ))}
      </ItemGroup>
      <Card className="hidden py-0 lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Inquilino</TableHead>
              <TableHead>Propiedad</TableHead>
              <TableHead className="hidden xl:table-cell">Períodos</TableHead>
              <TableHead className="hidden xl:table-cell">Medio</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead>Comprobante</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id} className="relative cursor-pointer" onClick={() => setOpenId(r.id)}>
                <TableCell className="tabular-nums">{formatDay(r.paidAt)}</TableCell>
                <TableCell className="max-w-40">
                  <button type="button" className="block max-w-full truncate text-left font-medium hover:underline" onClick={() => setOpenId(r.id)}>
                    {r.tenant ?? "Sin inquilino"}
                  </button>
                  {r.payer && <span className="block truncate text-xs text-muted-foreground">Pagó: {r.payer}</span>}
                </TableCell>
                <TableCell className="max-w-44 truncate">{r.property}</TableCell>
                <TableCell className="hidden max-w-36 truncate xl:table-cell">{periodList(r)}</TableCell>
                <TableCell className="hidden xl:table-cell">{methodLabel(r.method)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatMoney(r.currency, r.amount)}</TableCell>
                <TableCell>
                  {r.attachment ? <Paperclip className="size-4" aria-label="Con comprobante" /> : <span className="text-sm text-muted-foreground">Adjuntar</span>}
                </TableCell>
                <TableCell><StateBadge batch={r} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {open && <PaymentDetail key={open.id} batch={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

/** Pagos → A propietarios: registrar el pago o cancelarlo, con el formulario existente. */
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
        <ResponsiveDialogBody className="pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <SettlementActions contractId={contractId} id={id} />
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

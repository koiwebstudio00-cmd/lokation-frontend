"use client";

import Link from "next/link";
import { ChevronRight, FileText, Paperclip } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDay, formatDayTime, formatMoney, methodLabel, periodo, type BadgeVariant } from "@/lib/rental-labels";
import { ReceiptUpload, SettlementPay, ViewDetailButton, useDetailDialog } from "./payment-detail";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog";

export type Settlement = {
  id: string; contract_id: string; period: string; property: string; owner: string | null; gross: string; commission: string;
  expenses: string; net: string; currency: string; status: string; paid_at: string | null;
  payment_method?: string | null; payment_reference?: string | null; cancel_reason?: string | null; cancelled_at?: string | null;
  note?: string | null; created_at?: string; created_by?: string | null; paid_by?: string | null; cancelled_by?: string | null;
  attachments: { id: string; name: string; mime: string; kind: string }[];
};
export const SETTLEMENT_STATE: Record<string, [string, BadgeVariant]> = {
  preparada: ["Por pagar", "warning"], pagada: ["Pagado", "success"], cancelada: ["Cancelado", "secondary"],
};

const ownerOf = (s: Settlement) => s.owner ?? "Propietario";
const stateOf = (s: Settlement) => SETTLEMENT_STATE[s.status] ?? [s.status, "secondary" as const];
const fileOf = (s: Settlement, kind: "comprobante" | "factura") => s.attachments.find((a) => a.kind === kind);

function StateBadge({ s }: { s: Settlement }) {
  const [label, variant] = stateOf(s);
  return <Badge variant={variant}>{label}</Badge>;
}

function Datum({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  );
}

/** Comprobante o factura del pago: ver y adjuntar o reemplazar. */
function AttachmentBlock({ s, kind }: { s: Settlement; kind: "comprobante" | "factura" }) {
  const file = fileOf(s, kind);
  const title = kind === "factura" ? "Factura" : "Comprobante";
  return (
    <div className="space-y-2">
      <h4 className="text-xs text-muted-foreground">{title}</h4>
      {file ? (
        <Button asChild variant="outline" className="h-11 w-full justify-start md:h-9">
          <a href={`/api/comprobantes/${file.id}?preview=1`} target="_blank" rel="noopener noreferrer">
            <FileText /> <span className="truncate">{file.name}</span>
          </a>
        </Button>
      ) : (
        <p className="flex h-11 items-center rounded-md border border-dashed px-3 text-sm text-muted-foreground md:h-9">Sin {title.toLowerCase()}</p>
      )}
      {s.status !== "cancelada" && (
        <ReceiptUpload settlementId={s.id} kind={kind} label={file ? `Reemplazar ${title.toLowerCase()}` : `Adjuntar ${title.toLowerCase()}`} />
      )}
    </div>
  );
}

/**
 * Detalle del pago al propietario. Se abre al instante con los datos de la
 * fila (la lista ya trae todo). Mismo diseño que el detalle de un cobro.
 */
function SettlementDetail({ s, open, onOpenChange }: { s: Settlement; open: boolean; onOpenChange: (open: boolean) => void }) {
  const label = `${ownerOf(s)} · ${periodo(s.period)} · neto ${formatMoney(s.currency, s.net)}`;
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-3xl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="flex flex-wrap items-center gap-2">
            <span className="text-xl tabular-nums">{formatMoney(s.currency, s.net)}</span>
            <StateBadge s={s} />
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Pago a {ownerOf(s)} · {periodo(s.period)} · {s.property}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-5">
          {s.status === "cancelada" && (
            <p className="rounded-md bg-status-danger-bg p-3 text-sm text-status-danger-fg">
              Cancelado{s.cancelled_at ? ` el ${formatDayTime(s.cancelled_at)}` : ""}{s.cancelled_by ? ` por ${s.cancelled_by}` : ""}.
              {s.cancel_reason ? ` Motivo: ${s.cancel_reason}` : ""}
            </p>
          )}
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Liquidación</h3>
                <ItemGroup className="rounded-lg border">
                  {([
                    ["Cobrado al inquilino", s.gross],
                    ["Comisión", s.commission],
                    ["Gastos", s.expenses],
                  ] as const).map(([k, v], i) => (
                    <div key={k}>
                      {i > 0 && <ItemSeparator />}
                      <Item size="sm">
                        <ItemContent><ItemTitle className="font-normal">{k}</ItemTitle></ItemContent>
                        <ItemActions className="text-sm tabular-nums">{i > 0 ? "− " : ""}{formatMoney(s.currency, v)}</ItemActions>
                      </Item>
                    </div>
                  ))}
                  <ItemSeparator />
                  <Item size="sm">
                    <ItemContent><ItemTitle>Neto al propietario</ItemTitle></ItemContent>
                    <ItemActions className="text-sm font-medium tabular-nums">{formatMoney(s.currency, s.net)}</ItemActions>
                  </Item>
                </ItemGroup>
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Datos del pago</h3>
                <dl className="grid grid-cols-2 gap-3">
                  <Datum label="Fecha de pago">{s.paid_at ? <span className="tabular-nums">{formatDay(s.paid_at)}</span> : "Pendiente"}</Datum>
                  <Datum label="Medio de pago">{s.payment_method ? methodLabel(s.payment_method) : "—"}</Datum>
                  {s.payment_reference && <Datum label="Referencia">{s.payment_reference}</Datum>}
                  {s.paid_by && <Datum label="Pagó">{s.paid_by}</Datum>}
                  {s.created_at && (
                    <Datum label="Preparó" wide>{s.created_by ?? "—"} · {formatDayTime(s.created_at)}</Datum>
                  )}
                  {s.note && <Datum label="Nota" wide>{s.note}</Datum>}
                </dl>
              </section>
            </div>
            <div className="space-y-5">
              <section className="space-y-3">
                <h3 className="text-sm font-medium">Comprobantes</h3>
                <AttachmentBlock s={s} kind="comprobante" />
                <AttachmentBlock s={s} kind="factura" />
              </section>
              <Separator />
              <section className="space-y-2">
                <h3 className="text-sm font-medium">Alquiler</h3>
                <dl className="grid grid-cols-2 gap-3">
                  <Datum label="Propiedad" wide>{s.property}</Datum>
                  <Datum label="Propietario">{ownerOf(s)}</Datum>
                  <Datum label="Período">{periodo(s.period)}</Datum>
                </dl>
              </section>
            </div>
          </div>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter className="sm:justify-between">
          <Button asChild variant="ghost" className="h-11 md:h-9">
            <Link href={`/alquileres/contratos/${s.contract_id}?tab=pagos`}>Ver contrato <ChevronRight /></Link>
          </Button>
          {s.status === "preparada" && <SettlementPay contractId={s.contract_id} id={s.id} label={label} />}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/**
 * Pagos a propietarios: misma interfaz que Pagos → Recibidos. Tabla en
 * escritorio, lista con ojo en el celular y detalle en un diálogo con registrar
 * pago y comprobante o factura. Se usa en Pagos → Realizados y en la ficha de
 * la persona.
 */
export function SettlementList({ rows }: { rows: Settlement[] }) {
  const detail = useDetailDialog<string>();
  // Tomado de las filas: después de adjuntar o pagar, el detalle se actualiza solo.
  const current = detail.selected ? rows.find((r) => r.id === detail.selected) : undefined;
  const date = (s: Settlement) => s.paid_at ?? s.created_at ?? null;
  return (
    <>
      <ItemGroup className="rounded-lg border bg-card lg:hidden">
        {rows.map((s, i) => (
          <div key={s.id}>
            {i > 0 && <ItemSeparator />}
            <Item size="sm" className="cursor-pointer gap-2" onClick={() => detail.show(s.id)}>
              <ItemMedia>
                <ViewDetailButton label={`Ver el pago a ${ownerOf(s)} de ${periodo(s.period)}`} onClick={() => detail.show(s.id)} />
              </ItemMedia>
              <ItemContent className="min-w-0">
                <ItemTitle className="w-full truncate">{ownerOf(s)}</ItemTitle>
                <ItemDescription className="truncate tabular-nums">
                  {date(s) ? `${formatDay(date(s)!)} · ` : ""}{s.property} · {periodo(s.period)}
                </ItemDescription>
              </ItemContent>
              <ItemActions className="flex-col items-end gap-1">
                <span className="flex items-center gap-1 text-sm font-medium whitespace-nowrap tabular-nums">
                  {fileOf(s, "comprobante") && <Paperclip className="size-3.5 text-muted-foreground" aria-label="Con comprobante" />}
                  {formatMoney(s.currency, s.net)}
                </span>
                <StateBadge s={s} />
              </ItemActions>
            </Item>
          </div>
        ))}
      </ItemGroup>
      <Card className="hidden py-0 lg:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="h-11 w-28 pl-4">Fecha</TableHead>
              <TableHead>Propietario</TableHead>
              <TableHead>Propiedad</TableHead>
              <TableHead className="hidden xl:table-cell">Medio</TableHead>
              <TableHead className="w-36 pr-6 text-right">Neto</TableHead>
              <TableHead className="w-28">Comprobante</TableHead>
              <TableHead className="w-24">Estado</TableHead>
              <TableHead className="w-36"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((s) => (
              <TableRow key={s.id} className="cursor-pointer" onClick={() => detail.show(s.id)}>
                <TableCell className="py-3 pl-4 tabular-nums">
                  {date(s) ? formatDay(date(s)!) : "—"}
                  {!s.paid_at && s.status !== "cancelada" && <span className="block text-xs text-muted-foreground">Preparado</span>}
                </TableCell>
                <TableCell className="max-w-40">
                  <button type="button" className="block max-w-full truncate text-left font-medium hover:underline"
                    onClick={(e) => { e.stopPropagation(); detail.show(s.id); }}>
                    {ownerOf(s)}
                  </button>
                  {s.paid_by && <span className="block truncate text-xs text-muted-foreground">Pagó: {s.paid_by}</span>}
                </TableCell>
                <TableCell className="max-w-48">
                  <Link href={`/alquileres/contratos/${s.contract_id}?tab=pagos`} className="block truncate hover:underline" onClick={(e) => e.stopPropagation()}>
                    {s.property}
                  </Link>
                  <span className="block truncate text-xs text-muted-foreground">
                    {periodo(s.period)} · cobrado {formatMoney(s.currency, s.gross)}
                  </span>
                </TableCell>
                <TableCell className="hidden xl:table-cell">
                  {s.payment_method ? methodLabel(s.payment_method) : <span className="text-muted-foreground">—</span>}
                </TableCell>
                <TableCell className="pr-6 text-right font-medium whitespace-nowrap tabular-nums">{formatMoney(s.currency, s.net)}</TableCell>
                <TableCell>
                  {fileOf(s, "comprobante")
                    ? <span className="inline-flex items-center gap-1 text-sm"><Paperclip className="size-4" /> Adjunto</span>
                    : <span className="text-sm text-muted-foreground">Sin adjunto</span>}
                </TableCell>
                <TableCell><StateBadge s={s} /></TableCell>
                <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                  {s.status === "preparada" && (
                    <SettlementPay contractId={s.contract_id} id={s.id}
                      label={`${ownerOf(s)} · ${periodo(s.period)} · neto ${formatMoney(s.currency, s.net)}`} />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {current && <SettlementDetail s={current} open={detail.open} onOpenChange={detail.setOpen} />}
    </>
  );
}

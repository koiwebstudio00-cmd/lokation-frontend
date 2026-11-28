"use client";

import { useActionState, useState } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { cancelSettlement, createAdjustment, createSettlement, markSettlementPaid, type FinancialState } from "@/actions/rental-financials";
import type { RentalCharge } from "@/lib/rental-contracts";
import { PAYMENT_METHODS, formatDay, formatMoney, methodLabel, parseAmount, periodo, type BadgeVariant } from "@/lib/rental-labels";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { TermsOverview } from "./contract-terms";
import { DatePicker } from "./date-picker";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "./responsive-dialog";

export type RentalAdjustment = { id: string; effectivePeriod: string; amount: string; reason: string };
export type RentalSettlement = { id: string; chargeId: string; gross: string; commission: string;
  expenses: string; net: string; currency: string; status: string; note: string | null;
  paidAt: string | null; paymentMethod: string | null; paymentReference: string | null;
  commissionDetails?: { mode: string; proposal: { rate: string; basis: string; base: string } | null; applied: string } | null;
  cancelReason: string | null; charge: { period: string } };

const SETTLEMENT: Record<string, [string, BadgeVariant]> = {
  preparada: ["Por pagar", "warning"], pagada: ["Pagado", "success"], cancelada: ["Cancelado", "secondary"],
};

/** Envuelve una Server Action: toast al guardar y error en el formulario. */
function useToastAction(
  run: (state: FinancialState, form: FormData) => Promise<FinancialState>,
  onDone?: () => void,
) {
  return useActionState(async (prev: FinancialState, form: FormData) => {
    const result = await run(prev, form);
    if (result.success) {
      toast.success(result.success);
      onDone?.();
      return {};
    }
    return { error: result.error };
  }, {});
}

/** Normaliza un importe escrito como «450.000,00» antes de enviarlo. */
function withAmounts(form: FormData, names: string[]) {
  for (const name of names) {
    if (!form.has(name)) continue;
    const value = parseAmount(String(form.get(name)));
    if (value === "invalid" || value === "") return `Revisá el importe: usá números, por ejemplo 450.000,00.`;
    form.set(name, value);
  }
  return null;
}

export function AdjustmentForm({ contractId, terms, onDone }: { contractId: string; terms: TermsOverview; onDone?: () => void }) {
  const [state, action, pending] = useToastAction(async (prev, form) => {
    const invalid = withAmounts(form, ["amount"]);
    return invalid ? { error: invalid } : createAdjustment(contractId, prev, form);
  }, onDone);
  return (
    <form action={action} className="contents">
      <ResponsiveDialogBody>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="ajuste-periodo">Desde el mes</FieldLabel>
            <Input id="ajuste-periodo" name="effective_period" type="month" required defaultValue={terms.nextAdjustmentPeriod?.slice(0, 7)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ajuste-importe">Nuevo alquiler mensual</FieldLabel>
            <Input id="ajuste-importe" name="amount" inputMode="decimal" required className="tabular-nums"
              defaultValue={terms.suggestedAmount ? Number(terms.suggestedAmount).toLocaleString("es-AR", { minimumFractionDigits: 2 }) : ""} />
            {terms.suggestedAmount && <FieldDescription>Sugerido según las condiciones vigentes.</FieldDescription>}
          </Field>
          <Field data-invalid={Boolean(state.error) || undefined}>
            <FieldLabel htmlFor="ajuste-motivo">Motivo</FieldLabel>
            <Textarea id="ajuste-motivo" name="reason" required minLength={5} maxLength={500} />
            {state.error && <FieldError>{state.error}</FieldError>}
          </Field>
        </FieldGroup>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose asChild><Button type="button" variant="outline">Cancelar</Button></ResponsiveDialogClose>
        <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Registrar ajuste"}</Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

/** Botón «Aplicar ajuste» con su diálogo. */
export function AdjustmentDialog({ contractId, terms, defaultOpen = false }: { contractId: string; terms: TermsOverview; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild><Button variant="outline">Aplicar ajuste</Button></ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Aplicar ajuste</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Confirmá el período y el nuevo alquiler.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <AdjustmentForm contractId={contractId} terms={terms} onDone={() => setOpen(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function SettlementForm({ contractId, charge, onDone }: { contractId: string; charge: RentalCharge; onDone: () => void }) {
  const proposal = charge.commissionProposal;
  const [mode, setMode] = useState(proposal ? "acordada" : "manual");
  const [state, action, pending] = useToastAction(async (prev, form) => {
    const invalid = withAmounts(form, mode === "acordada" ? ["expenses"] : ["commission", "expenses"]);
    return invalid ? { error: invalid } : createSettlement(contractId, charge.id, prev, form);
  }, onDone);
  const manualReason = Boolean(proposal && mode === "manual");
  const decimal = (v?: string) => Number(v ?? 0).toLocaleString("es-AR", { minimumFractionDigits: 2 });
  return (
    <form action={action} className="contents">
      <ResponsiveDialogBody>
        <FieldGroup>
          <input type="hidden" name="expected_terms_id" value={proposal?.termsId ?? ""} />
          <Field>
            <FieldLabel htmlFor="liq-modo">Comisión</FieldLabel>
            <NativeSelect id="liq-modo" name="mode" value={mode} onChange={(e) => setMode(e.target.value)} className="w-full">
              <NativeSelectOption value="manual">Importe manual</NativeSelectOption>
              {proposal && <NativeSelectOption value="acordada">Porcentaje pactado</NativeSelectOption>}
            </NativeSelect>
            {mode === "acordada" && proposal && (
              <FieldDescription>
                {Number(proposal.rate).toLocaleString("es-AR")} % sobre {formatMoney(charge.currency, proposal.base)} = {formatMoney(charge.currency, proposal.amount)}
              </FieldDescription>
            )}
          </Field>
          {mode === "manual" && (
            <Field>
              <FieldLabel htmlFor="liq-comision">Importe de comisión</FieldLabel>
              <Input id="liq-comision" name="commission" inputMode="decimal" required className="tabular-nums" defaultValue={decimal(proposal?.amount)} />
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="liq-gastos">Gastos acordados</FieldLabel>
            <Input id="liq-gastos" name="expenses" inputMode="decimal" required className="tabular-nums" defaultValue="0,00" />
          </Field>
          <Field data-invalid={Boolean(state.error) || undefined}>
            <FieldLabel htmlFor="liq-nota">{manualReason ? "Motivo de la comisión manual" : "Nota (opcional)"}</FieldLabel>
            <Textarea id="liq-nota" name="note" required={manualReason} minLength={manualReason ? 5 : undefined} maxLength={1000} />
            {state.error && <FieldError>{state.error}</FieldError>}
          </Field>
        </FieldGroup>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose asChild><Button type="button" variant="outline">Cancelar</Button></ResponsiveDialogClose>
        <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Preparar pago"}</Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

function PrepareSettlement({ contractId, charge }: { contractId: string; charge: RentalCharge }) {
  const [open, setOpen] = useState(false);
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild><Button variant="outline" size="sm" className="h-11 md:h-8">Preparar pago</Button></ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Preparar pago al propietario</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {periodo(charge.period)} · cobrado {formatMoney(charge.currency, charge.amount)}. Revisá la comisión y los gastos.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <SettlementForm key={charge.commissionProposal?.termsId ?? "manual"} contractId={contractId} charge={charge} onDone={() => setOpen(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function CancelSettlement({ contractId, id, onDone }: { contractId: string; id: string; onDone?: () => void }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useToastAction(cancelSettlement.bind(null, contractId, id), () => {
    setOpen(false);
    onDone?.();
  });
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild><Button type="button" variant="ghost" className="text-destructive">Cancelar pago preparado</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <form action={action} className="grid gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cancelar el pago preparado?</AlertDialogTitle>
            <AlertDialogDescription>El cargo vuelve a quedar disponible para preparar otro pago. Indicá el motivo.</AlertDialogDescription>
          </AlertDialogHeader>
          <Field data-invalid={Boolean(state.error) || undefined}>
            <FieldLabel htmlFor={`cancelar-${id}`}>Motivo</FieldLabel>
            <Textarea id={`cancelar-${id}`} name="reason" required minLength={5} maxLength={1000} />
            {state.error && <FieldError>{state.error}</FieldError>}
          </Field>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={pending}>Volver</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={pending}>{pending ? "Cancelando…" : "Cancelar pago"}</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * Registrar el pago al propietario (o cancelarlo). Va dentro de un
 * `ResponsiveDialogContent`: aporta su cuerpo y su pie.
 */
export function SettlementActions({ contractId, id, onDone }: { contractId: string; id: string; onDone?: () => void }) {
  const [paidAt, setPaidAt] = useState<Date | undefined>(() => new Date());
  const [state, action, pending] = useToastAction(async (prev, form) => {
    if (!paidAt) return { error: "Elegí la fecha del pago." };
    form.set("paid_at", format(paidAt, "yyyy-MM-dd"));
    return markSettlementPaid(contractId, id, prev, form);
  }, onDone);
  const formId = `pago-${id}`;
  // El cuerpo queda fuera del <form> para que «Cancelar pago preparado» tenga su propio formulario.
  return (
    <>
      <ResponsiveDialogBody>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`pago-fecha-${id}`}>Fecha del pago</FieldLabel>
            <DatePicker id={`pago-fecha-${id}`} value={paidAt} onValueChange={setPaidAt} />
          </Field>
          <Field>
            <FieldLabel htmlFor={`pago-medio-${id}`}>Medio</FieldLabel>
            <NativeSelect id={`pago-medio-${id}`} form={formId} name="payment_method" defaultValue="transferencia" className="w-full">
              {PAYMENT_METHODS.map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <Field data-invalid={Boolean(state.error) || undefined}>
            <FieldLabel htmlFor={`pago-ref-${id}`}>Referencia (opcional)</FieldLabel>
            <Input id={`pago-ref-${id}`} form={formId} name="payment_reference" maxLength={160} placeholder="Número de operación" />
            {state.error && <FieldError>{state.error}</FieldError>}
          </Field>
          <CancelSettlement contractId={contractId} id={id} onDone={onDone} />
        </FieldGroup>
      </ResponsiveDialogBody>
      <form id={formId} action={action} className="contents">
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild><Button type="button" variant="outline">Volver</Button></ResponsiveDialogClose>
          <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Registrar pago"}</Button>
        </ResponsiveDialogFooter>
      </form>
    </>
  );
}

function PaySettlement({ contractId, item }: { contractId: string; item: RentalSettlement }) {
  const [open, setOpen] = useState(false);
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild><Button size="sm" className="h-11 md:h-8">Registrar pago</Button></ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Pago al propietario</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{periodo(item.charge.period)} · neto {formatMoney(item.currency, item.net)}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <SettlementActions contractId={contractId} id={item.id} onDone={() => setOpen(false)} />
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Pestaña Pagos del contrato → pagos al propietario. */
export function RentalFinancials({ contractId, charges, settlements }: {
  contractId: string; charges: RentalCharge[]; settlements: RentalSettlement[];
}) {
  const active = new Set(settlements.filter((s) => s.status !== "cancelada").map((s) => s.chargeId));
  const ready = charges.filter((c) => Number(c.balance) <= 0 && !active.has(c.id));
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Pagos al propietario</CardTitle>
        <CardDescription>Se preparan sobre períodos cobrados por completo. Registrar el pago no transfiere dinero.</CardDescription>
      </CardHeader>
      <CardContent>
        {ready.length === 0 && settlements.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay pagos al propietario.</p>
        ) : (
          <ItemGroup>
            {ready.map((charge, i) => (
              <div key={charge.id}>
                {i > 0 && <ItemSeparator />}
                <Item size="sm" className="px-0 md:px-0">
                  <ItemContent className="min-w-0">
                    <ItemTitle>{periodo(charge.period)}</ItemTitle>
                    <ItemDescription className="tabular-nums">Cobrado {formatMoney(charge.currency, charge.amount)}</ItemDescription>
                  </ItemContent>
                  <ItemActions className="flex-col items-end gap-1 md:flex-row md:items-center">
                    <Badge variant="info">Para preparar</Badge>
                    <PrepareSettlement contractId={contractId} charge={charge} />
                  </ItemActions>
                </Item>
              </div>
            ))}
            {settlements.map((item, i) => {
              const [label, variant] = SETTLEMENT[item.status] ?? [item.status, "secondary" as const];
              return (
                <div key={item.id}>
                  {(i > 0 || ready.length > 0) && <ItemSeparator />}
                  <Item size="sm" className="px-0 md:px-0">
                    <ItemContent className="min-w-0">
                      <ItemTitle>{periodo(item.charge.period)} · neto {formatMoney(item.currency, item.net)}</ItemTitle>
                      <ItemDescription className="line-clamp-none tabular-nums">
                        Cobrado {formatMoney(item.currency, item.gross)} · comisión {formatMoney(item.currency, item.commission)} · gastos {formatMoney(item.currency, item.expenses)}
                      </ItemDescription>
                      {item.status === "pagada" && item.paidAt && (
                        <ItemDescription>Pagado el {formatDay(item.paidAt)}{item.paymentMethod ? ` · ${methodLabel(item.paymentMethod)}` : ""}{item.paymentReference ? ` · ${item.paymentReference}` : ""}</ItemDescription>
                      )}
                      {item.status === "cancelada" && item.cancelReason && <ItemDescription>Motivo: {item.cancelReason}</ItemDescription>}
                      {item.note && item.status !== "cancelada" && <ItemDescription>{item.note}</ItemDescription>}
                    </ItemContent>
                    <ItemActions className="flex-col items-end gap-1 md:flex-row md:items-center">
                      <Badge variant={variant}>{label}</Badge>
                      {item.status === "preparada" && <PaySettlement contractId={contractId} item={item} />}
                    </ItemActions>
                  </Item>
                </div>
              );
            })}
          </ItemGroup>
        )}
      </CardContent>
    </Card>
  );
}

"use client";

import {DialogoOperacion} from "./dialogo-operacion";
import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { TermsOverview } from "./contract-terms";
import { useActionState, useState } from "react";
import { createAdjustment, createSettlement, markSettlementPaid, cancelSettlement } from "@/actions/rental-financials";
import { Button } from "@/components/ui/button";
import { contractAmount, contractDate } from "@/lib/rental-contracts";
import type { RentalCharge } from "@/components/rentals/charges";

export type RentalAdjustment = { id: string; effectivePeriod: string; amount: string; reason: string };
export type RentalSettlement = { id: string; chargeId: string; gross: string; commission: string;
  expenses: string; net: string; currency: string; status: string; note: string | null;
  paidAt: string | null; paymentMethod: string | null; paymentReference: string | null;
  commissionDetails?: { mode: string; proposal: { rate: string; basis: string; base: string } | null; applied: string } | null;
  cancelReason: string | null; charge: { period: string } };

export function AdjustmentForm({ contractId, terms }: { contractId: string; terms: TermsOverview }) {
  const [state, action, pending] = useActionState(createAdjustment.bind(null, contractId), {});
  return <Form action={action} className="grid gap-2 border-t pt-4 sm:grid-cols-2">
    <Label className="text-sm">Desde el mes<Input name="effective_period" type="month" required defaultValue={terms.nextAdjustmentPeriod?.slice(0,7)} className="mt-1" /></Label>
    <Label className="text-sm">Nuevo importe mensual<Input name="amount" inputMode="decimal" required defaultValue={terms.suggestedAmount ?? ""} placeholder="450000.00" className="mt-1" /></Label>
    <Label className="text-sm sm:col-span-2">Motivo<Input name="reason" required minLength={5} maxLength={500} className="mt-1" /></Label>
    <Button disabled={pending} className="sm:col-span-2">{pending ? "Guardando…" : "Registrar ajuste"}</Button>
    {state.error && <FieldError role="alert" className="text-sm text-destructive sm:col-span-2">{state.error}</FieldError>}
    {state.success && <p role="status" className="text-sm sm:col-span-2">{state.success}</p>}
  </Form>;
}

export function SettlementForm({ contractId, charge }: { contractId: string; charge: RentalCharge }) {
  const proposal = charge.commissionProposal;
  const [mode, setMode] = useState(proposal ? "acordada" : "manual");
  const [state, action, pending] = useActionState(createSettlement.bind(null, contractId, charge.id), {});
  return <Form action={action} className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2">
    <Input type="hidden" name="expected_terms_id" value={proposal?.termsId ?? ""} />
    <Label className="text-sm">Comisión<NativeSelect name="mode" value={mode} onChange={e => setMode(e.target.value)}><NativeSelectOption value="manual">Importe manual</NativeSelectOption>{proposal && <NativeSelectOption value="acordada">Aplicar porcentaje pactado</NativeSelectOption>}</NativeSelect></Label>
    {mode === "acordada" && proposal ? <p className="self-end text-sm">{proposal.rate}% sobre {contractAmount(proposal.base)} = <strong>{contractAmount(proposal.amount)}</strong></p> : <Label className="text-sm">Importe de comisión<Input name="commission" defaultValue={proposal?.amount ?? "0.00"} required inputMode="decimal" /></Label>}
    <Label className="text-sm">Gastos acordados<Input name="expenses" defaultValue="0.00" required inputMode="decimal" /></Label>
    <Label className="text-sm sm:col-span-2">{proposal && mode === "manual" ? "Motivo de la comisión manual" : "Nota"}<Input name="note" required={Boolean(proposal && mode === "manual")} minLength={proposal && mode === "manual" ? 5 : undefined} maxLength={1000} /></Label>
    <Button disabled={pending} className="sm:col-span-2">{pending ? "Guardando…" : "Preparar liquidación"}</Button>
    {state.error && <FieldError role="alert" className="text-sm text-destructive sm:col-span-2">{state.error}</FieldError>}
    {state.success && <p role="status" className="text-sm sm:col-span-2">{state.success}</p>}
  </Form>;
}

export function SettlementActions({ contractId, id }: { contractId: string; id: string }) {
  const [paid, paidAction, paidPending] = useActionState(markSettlementPaid.bind(null, contractId, id), {});
  const [cancel, cancelAction, cancelPending] = useActionState(cancelSettlement.bind(null, contractId, id), {});
  return <div className="mt-3 grid gap-3 border-t pt-3">
    <Form action={paidAction} className="grid gap-2 sm:grid-cols-3">
      <Label className="text-xs">Fecha de pago<Input name="paid_at" type="date" required className="mt-1" /></Label>
      <Label className="text-xs">Medio<Input name="payment_method" required placeholder="Transferencia" className="mt-1" /></Label>
      <Label className="text-xs">Referencia<Input name="payment_reference" maxLength={160} className="mt-1" /></Label>
      <Button disabled={paidPending} className="sm:col-span-3">Registrar pago al propietario</Button>
      {paid.error && <FieldError role="alert" className="text-sm text-destructive sm:col-span-3">{paid.error}</FieldError>}
      {paid.success && <p role="status" className="text-sm sm:col-span-3">{paid.success}</p>}
    </Form>
    <DialogoOperacion titulo="Cancelar liquidación" descripcion="Se cancelará el pago preparado al propietario. Indicá el motivo." confirmar><Form action={cancelAction} className="flex flex-wrap items-end gap-2">
      <Label className="grow text-xs">Motivo de cancelación<Input name="reason" required minLength={5} maxLength={1000} className="mt-1" /></Label>
      <Button type="submit" variant="destructive" disabled={cancelPending}>Cancelar liquidación</Button>
      {cancel.error && <FieldError role="alert" className="w-full text-sm text-destructive">{cancel.error}</FieldError>}
      {cancel.success && <p role="status" className="w-full text-sm">{cancel.success}</p>}
    </Form></DialogoOperacion>
  </div>;
}

export function RentalFinancials({ contractId, charges, settlements }: {
  contractId: string; status: string; adjustments: RentalAdjustment[];
  charges: RentalCharge[]; settlements: RentalSettlement[]; terms: TermsOverview
}) {
  const activeChargeIds = new Set(settlements.filter((item) => item.status !== "cancelada").map((item) => item.chargeId));
  return <div className="space-y-5">
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold">Liquidaciones al propietario</h2>
      <p className="text-sm text-muted-foreground">Se preparan sobre cargos cobrados por completo. La comisión puede aplicar las condiciones del período o ingresarse manualmente con motivo; registrar un pago no transfiere dinero.</p>
      {charges.filter((charge) => charge.balance === "0.00" && !activeChargeIds.has(charge.id)).map((charge) => <Card key={charge.id} className="p-4 text-sm">
        <strong>Cargo de {contractDate(charge.period)} · {charge.currency} {contractAmount(charge.amount)}</strong>
        <DialogoOperacion titulo="Preparar pago al propietario" descripcion="Revisá la comisión, los gastos y el neto."><SettlementForm key={charge.commissionProposal?.termsId ?? "manual"} contractId={contractId} charge={charge} /></DialogoOperacion>
      </Card>)}
      {!settlements.length && <p className="text-sm text-muted-foreground">Todavía no hay liquidaciones.</p>}
      {settlements.map((item) => <Card key={item.id} className="p-4 text-sm">
        <div className="flex flex-wrap justify-between gap-2"><strong>Período {contractDate(item.charge.period)}</strong><span className="capitalize">{item.status}</span></div>
        <p className="mt-1">Cobrado {item.currency} {contractAmount(item.gross)} · comisión {contractAmount(item.commission)} · gastos {contractAmount(item.expenses)} · neto {contractAmount(item.net)}</p>
        {item.commissionDetails?.proposal && <p className="text-xs text-muted-foreground">Comisión {item.commissionDetails.mode}: referencia {item.commissionDetails.proposal.rate}% sobre {contractAmount(item.commissionDetails.proposal.base)}. Condiciones conservadas al preparar.</p>}
        {item.note && <p className="text-muted-foreground">{item.note}</p>}
        {item.status === "pagada" && <p>Pago informado: {contractDate(item.paidAt!)} · {item.paymentMethod}{item.paymentReference ? ` · ${item.paymentReference}` : ""}</p>}
        {item.status === "cancelada" && <p>Cancelada: {item.cancelReason}</p>}
        {item.status === "preparada" && <DialogoOperacion titulo="Gestionar pago al propietario" descripcion="Registrá el pago o cancelá la liquidación."><SettlementActions contractId={contractId} id={item.id} /></DialogoOperacion>}
      </Card>)}
    </Card>
  </div>;
}

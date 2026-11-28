"use client";

import {Listado} from "./listado";
import { DialogoOperacion } from "./dialogo-operacion";
import { RentalOptionPicker } from "./option-picker";
import { Estado } from "./estado";
import { periodo } from "@/lib/rental-labels";
import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useActionState, useState } from "react";
import {toast} from "sonner";
import { createRentalCharge, recordRentalPayment, voidRentalPayment } from "@/actions/rental-charges";
import { Button } from "@/components/ui/button";
import { contractAmount, contractDate } from "@/lib/rental-contracts";

export type RentalCharge = {
  id: string; period: string; dueDate: string; amount: string; currency: "ARS" | "USD";
  paid: string; balance: string; concept?:string;
  commissionProposal?: { termsId: string; rate: string; basis: string; base: string; amount: string } | null;
  payments: { id: string; amount: string; paidAt: string; method: string; reference: string | null;
    voidedAt: string | null; voidReason: string | null; batchId?: string }[];
};

export function PaymentForm({ contractId, chargeId, idempotencyKey,onSaved }: { contractId: string; chargeId: string; idempotencyKey: string;onSaved?:()=>void }) {
  const [state, action, pending] = useActionState(async(prev:{error?:string;success?:string},data:FormData)=>{
    const result=await recordRentalPayment(contractId,chargeId,prev,data);if(result.success){toast.success(result.success);onSaved?.();}return result;
  }, {});
  return <Form action={action} className="mt-3 grid gap-2 border-t pt-3 sm:grid-cols-2">
    <Input type="hidden" name="idempotency_key" value={idempotencyKey} />
    <RentalOptionPicker kind="client" optional name="payer_person_id" title="Cambiar quién pagó este cobro" />
    <Label className="text-sm">Importe cobrado<Input name="amount" inputMode="decimal" required placeholder="150000.00" className="mt-1" /></Label>
    <Label className="text-sm">Fecha del cobro<Input name="paid_at" type="date" required className="mt-1" /></Label>
    <Label className="text-sm">Medio<Input name="method" required placeholder="Transferencia" className="mt-1" /></Label>
    <Label className="text-sm">Referencia<Input name="reference" maxLength={160} placeholder="Número de operación" className="mt-1" /></Label>
    <Label className="text-sm sm:col-span-2">Nota<Input name="note" maxLength={1000} className="mt-1" /></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive sm:col-span-2">{state.error}</FieldError>}
    <Button type="submit" disabled={pending} className="sm:col-span-2">{pending ? "Guardando…" : "Registrar cobro"}</Button>
  </Form>;
}

function VoidPayment({ contractId, id }: { contractId: string; id: string }) {
  const [state, action, pending] = useActionState(voidRentalPayment.bind(null, contractId, id), {});
  return <Form action={action} className="mt-1 flex flex-wrap items-end gap-2">
    <Label className="text-xs">Motivo del reverso<Input name="reason" required minLength={5} maxLength={1000}
      className="mt-1" /></Label>
    <Button type="submit" size="sm" variant="outline" disabled={pending}>Revertir cobro</Button>
    {state.error && <FieldError role="alert" className="text-xs text-destructive">{state.error}</FieldError>}
  </Form>;
}

export function RentalCharges({ contractId, status, charges, paymentKeys, settledChargeIds = [] }: {
  contractId: string; status: string; charges: RentalCharge[]; paymentKeys: Record<string, string>;
  settledChargeIds?: string[]
}) {
  const [today] = useState(() => new Date(Date.now()-10800000).toISOString().slice(0,10));
  const [state, action, pending] = useActionState(createRentalCharge.bind(null, contractId), {});
  return <Card className="space-y-4 p-5">
    <div><h2 className="font-semibold">Cargos y cobros</h2>
      <p className="text-sm text-muted-foreground">Registro manual de importes. No inicia un cobro bancario ni emite un recibo fiscal.</p></div>
    {status === "vigente" && <DialogoOperacion titulo="Agregar concepto extra" descripcion="Registrá un gasto adicional en el período."><Form action={action} className="flex flex-wrap items-end gap-2">
      <Label>Concepto<Input name="concept" required maxLength={80}/></Label><Label>Importe<Input name="amount" required inputMode="decimal"/></Label>
      <Label className="text-sm">Período<Input name="period" type="month" required className="mt-1" /></Label>
      <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar concepto"}</Button>
      {state.error && <FieldError role="alert" className="w-full text-sm text-destructive">{state.error}</FieldError>}
      {state.success && <p role="status" className="w-full text-sm">{state.success}</p>}
    </Form></DialogoOperacion>}
    <Listado columns={["Período","Concepto","Vencimiento","Importe","Cobrado","Saldo","Estado","Acciones"]} empty="Todavía no hay cargos." rows={charges.map(charge=>{
      const money=(n:string)=>charge.currency+" "+contractAmount(n);
      const status=Number(charge.balance)===0?"pagado":charge.dueDate.slice(0,10)<today?"vencido":Number(charge.paid)>0?"parcial":"pendiente";
      return {id:charge.id,cells:[periodo(charge.period),charge.concept??"Alquiler",contractDate(charge.dueDate),money(charge.amount),money(charge.paid),money(charge.balance),<Estado key="estado" value={status}/>,
        <section key="acciones" className="flex flex-wrap gap-2">{Number(charge.balance)>0&&<DialogoOperacion titulo="Registrar cobro" descripcion="Se propone el pagador habitual o el inquilino."><PaymentForm contractId={contractId} chargeId={charge.id} idempotencyKey={paymentKeys[charge.id]}/></DialogoOperacion>}
        {charge.payments.length>0&&<DialogoOperacion titulo="Ver cobros" descripcion={periodo(charge.period)}>{charge.payments.map(payment=><Card key={payment.id} className="p-3"><p>{contractDate(payment.paidAt)} · {payment.method} · {money(payment.amount)}</p>{payment.reference&&<p>{payment.reference}</p>}{payment.voidedAt?<p>Revertido · {payment.voidReason}</p>:!settledChargeIds.includes(charge.id)&&<DialogoOperacion confirmar titulo="Revertir cobro" descripcion="El saldo volverá a quedar pendiente. Indicá el motivo."><VoidPayment contractId={contractId} id={payment.id}/></DialogoOperacion>}</Card>)}</DialogoOperacion>}</section>]};})}/>
  </Card>;
}

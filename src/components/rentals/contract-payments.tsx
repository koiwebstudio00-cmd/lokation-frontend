"use client";

/**
 * Ficha del alquiler → Pagos (plan §6.3): períodos con concepto, vencimiento,
 * importe, cobrado, saldo y estado. Cada período se despliega con sus cobros
 * (fecha, medio, importe y comprobante) y, por cobro, ver o adjuntar el
 * comprobante y revertir (el lote completo).
 */

import { useActionState, useState } from "react";
import { ChevronDown, FileText, Plus } from "lucide-react";
import { toast } from "sonner";
import { createRentalCharge } from "@/actions/rental-charges";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { formatDay, formatMoney, methodLabel, parseAmount, periodo, saldoBadge, todayAR } from "@/lib/rental-labels";
import type { RentalCharge } from "@/lib/rental-contracts";
import { CollectDialog } from "./collect-dialog";
import { PaymentDetail, type Received } from "./payment-detail";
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

type Charge = RentalCharge;

function ExtraCharge({ contractId, currency }: { contractId: string; currency: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (previous: { error?: string; success?: string }, data: FormData) => {
    const amount = parseAmount(String(data.get("amount") ?? ""));
    if (!amount || amount === "invalid") return { error: "Ingresá un importe válido, por ejemplo 15.000,00." };
    data.set("amount", amount);
    const result = await createRentalCharge(contractId, previous, data);
    if (result.success) {
      toast.success(result.success);
      setOpen(false);
    }
    return result;
  }, {});
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button variant="outline" className="h-11 md:h-9"><Plus /> Agregar concepto extra</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Agregar concepto extra</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Un gasto puntual, como una reparación a cargo del inquilino.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form action={action} className="contents">
          <ResponsiveDialogBody>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="extra-concepto">Concepto</FieldLabel>
                <Input id="extra-concepto" name="concept" required maxLength={80} className="h-11 md:h-9" />
              </Field>
              <div className="grid gap-4 md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="extra-periodo">Período</FieldLabel>
                  <Input id="extra-periodo" name="period" type="month" required defaultValue={todayAR().slice(0, 7)} className="h-11 md:h-9" />
                </Field>
                <Field>
                  <FieldLabel htmlFor="extra-importe">Importe</FieldLabel>
                  <InputGroup className="h-11 md:h-9">
                    <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
                    <InputGroupInput id="extra-importe" name="amount" inputMode="decimal" placeholder="0,00" className="text-right tabular-nums" />
                  </InputGroup>
                </Field>
              </div>
              {state.error && <FieldError>{state.error}</FieldError>}
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancelar</Button></ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending && <Spinner />}Guardar concepto</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function Period({ charge, batches, onOpenBatch }: { charge: Charge; batches: Map<string, Received>; onOpenBatch: (id: string) => void }) {
  const today = todayAR();
  const status = Number(charge.balance) <= 0 ? "pagado" : charge.dueDate.slice(0, 10) < today ? "vencido" : Number(charge.paid) > 0 ? "parcial" : "pendiente";
  const [label, variant] = saldoBadge[status] ?? [status, "secondary" as const];
  const payments = charge.payments;
  return (
    <Collapsible>
      <Item size="sm" className="flex-nowrap">
        <ItemContent className="min-w-0">
          <ItemTitle className="w-full">{charge.concept && charge.concept !== "alquiler" ? charge.concept : "Alquiler"} {periodo(charge.period)}</ItemTitle>
          <ItemDescription className="tabular-nums">
            Vence {formatDay(charge.dueDate)} · {formatMoney(charge.currency, charge.amount)}
            <span className="hidden md:inline"> · cobrado {formatMoney(charge.currency, charge.paid)}</span>
          </ItemDescription>
          <div className="flex flex-wrap items-center gap-2 md:hidden">
            <span className="text-sm font-medium tabular-nums">{Number(charge.balance) > 0 ? `Saldo ${formatMoney(charge.currency, charge.balance)}` : "Sin saldo"}</span>
            <Badge variant={variant}>{label}</Badge>
          </div>
        </ItemContent>
        <ItemActions className="flex-col items-end gap-1 max-md:hidden">
          <span className="text-sm font-medium tabular-nums">{Number(charge.balance) > 0 ? `Saldo ${formatMoney(charge.currency, charge.balance)}` : "Sin saldo"}</span>
          <Badge variant={variant}>{label}</Badge>
        </ItemActions>
        {payments.length > 0 && (
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="icon" className="group size-11 shrink-0 md:size-9" aria-label={`Ver cobros de ${periodo(charge.period)}`}>
              <ChevronDown className="transition-transform group-data-[state=open]:rotate-180" />
            </Button>
          </CollapsibleTrigger>
        )}
      </Item>
      <CollapsibleContent className="px-4 pb-3">
        <ItemGroup className="rounded-md bg-muted/50">
          {payments.map((p, i) => {
            const batch = p.batchId ? batches.get(p.batchId) : undefined;
            return (
              <div key={p.id}>
                {i > 0 && <ItemSeparator />}
                <Item size="sm">
                  <ItemContent className="min-w-0">
                    <ItemTitle className="font-normal tabular-nums">{formatDay(p.paidAt)} · {methodLabel(p.method)}</ItemTitle>
                    <ItemDescription>
                      {p.voidedAt ? `Revertido: ${p.voidReason}` : batch && batch.periods.length > 1 ? `Parte de un cobro de ${formatMoney(batch.currency, batch.amount)}` : "Cobro"}
                      {batch?.attachment ? " · con comprobante" : ""}
                    </ItemDescription>
                  </ItemContent>
                  <ItemActions className="gap-2">
                    <span className={p.voidedAt ? "text-sm tabular-nums line-through text-muted-foreground" : "text-sm tabular-nums"}>{formatMoney(charge.currency, p.amount)}</span>
                    {batch && (
                      <Button variant="ghost" size="sm" className="h-11 md:h-8" onClick={() => onOpenBatch(batch.id)}>
                        <FileText /> Ver
                      </Button>
                    )}
                  </ItemActions>
                </Item>
              </div>
            );
          })}
        </ItemGroup>
      </CollapsibleContent>
    </Collapsible>
  );
}

export function ContractPayments({ contractId, status, currency, charges, batches, expensesAction }: {
  contractId: string; status: string; currency: string; charges: Charge[]; batches: Received[]; expensesAction?: React.ReactNode;
}) {
  const byId = new Map(batches.map((b) => [b.id, b]));
  const [openBatch, setOpenBatch] = useState<string | null>(null);
  const selected = openBatch ? byId.get(openBatch) ?? null : null;
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-1.5">
          <CardTitle>Períodos y cobros</CardTitle>
          <CardDescription>Desplegá un período para ver sus cobros. No se emiten recibos: el respaldo es el comprobante.</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          {expensesAction}
          {status === "vigente" && <ExtraCharge contractId={contractId} currency={currency} />}
          {status !== "borrador" && <CollectDialog contractId={contractId} variant="outline" className="h-9 max-md:hidden" />}
        </div>
      </CardHeader>
      <CardContent>
        {charges.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyTitle>Todavía no hay cargos</EmptyTitle>
              <EmptyDescription>Los cargos mensuales se generan automáticamente con el contrato vigente.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ItemGroup className="rounded-lg border">
            {charges.map((c, i) => (
              <div key={c.id}>
                {i > 0 && <ItemSeparator />}
                <Period charge={c} batches={byId} onOpenBatch={setOpenBatch} />
              </div>
            ))}
          </ItemGroup>
        )}
        {selected && <PaymentDetail key={selected.id} batch={selected} onClose={() => setOpenBatch(null)} />}
      </CardContent>
    </Card>
  );
}

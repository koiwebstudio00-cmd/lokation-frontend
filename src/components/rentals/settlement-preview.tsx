"use client";

import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { contractAmount, contractDate } from "@/lib/rental-contracts";

type Period = { id: string; period: string; paid: string; currency: string };

function toCents(value: string): bigint | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, cents = ""] = normalized.split(".");
  return BigInt(whole) * BigInt(100) + BigInt(cents.padEnd(2, "0"));
}

function display(cents: bigint) {
  return contractAmount(`${cents / BigInt(100)}.${String(cents % BigInt(100)).padStart(2, "0")}`);
}

export function SettlementPreview({ periods }: { periods: Period[] }) {
  const [selectedId, setSelectedId] = useState(periods[0]?.id ?? "");
  const [commission, setCommission] = useState("0");
  const [expenses, setExpenses] = useState("0");
  const selected = periods.find((period) => period.id === selectedId);
  const gross = toCents(selected?.paid ?? "0") ?? BigInt(0);
  const commissionCents = toCents(commission);
  const expensesCents = toCents(expenses);
  const net = commissionCents === null || expensesCents === null ? null : gross - commissionCents - expensesCents;

  return <Card className="space-y-4 p-5">
    <div><h2 className="font-semibold">Simulación de liquidación</h2>
      <p className="text-sm text-muted-foreground">Importes manuales para revisar cómo se vería la liquidación. Este cálculo no se guarda ni registra un pago al propietario.</p></div>
    {periods.length ? <>
      <Label className="block text-sm">Período
        <NativeSelect value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
          {periods.map((period) => <NativeSelectOption key={period.id} value={period.id}>{contractDate(period.period)} · cobrado {period.currency} {contractAmount(period.paid)}</NativeSelectOption>)}
        </NativeSelect>
      </Label>
      <div className="grid gap-3 sm:grid-cols-2">
        <Label className="text-sm">Comisión (importe)
          <Input value={commission} onChange={(event) => setCommission(event.target.value)} inputMode="decimal" aria-invalid={commissionCents === null}
            />
        </Label>
        <Label className="text-sm">Gastos (importe)
          <Input value={expenses} onChange={(event) => setExpenses(event.target.value)} inputMode="decimal" aria-invalid={expensesCents === null}
            />
        </Label>
      </div>
      {net === null ? <FieldError role="alert" className="text-sm text-destructive">Ingresá importes válidos con hasta dos decimales.</FieldError>
        : net < BigInt(0) ? <FieldError role="alert" className="text-sm text-destructive">La comisión y los gastos superan el importe cobrado.</FieldError>
          : <dl className="grid gap-3 border-t pt-4 text-sm sm:grid-cols-3">
            <div><dt className="text-muted-foreground">Cobrado</dt><dd className="font-medium">{selected?.currency} {display(gross)}</dd></div>
            <div><dt className="text-muted-foreground">Descuentos ingresados</dt><dd className="font-medium">{selected?.currency} {display(commissionCents! + expensesCents!)}</dd></div>
            <div><dt className="text-muted-foreground">Neto estimado</dt><dd className="text-lg font-semibold">{selected?.currency} {display(net)}</dd></div>
          </dl>}
    </> : <p className="text-sm text-muted-foreground">Todavía no hay cargos para simular una liquidación.</p>}
  </Card>;
}

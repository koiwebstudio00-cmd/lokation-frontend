"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { confirmAdjustments } from "@/actions/ajustes-alquiler";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { adjustmentLabels, formatMoney, parseAmount } from "@/lib/rental-labels";
import { formatMonth } from "./month-picker";
import { PrimaryActionBar } from "./primary-action-bar";

export type AdjustmentProposal = { id: string; amount: string; percent: string; label: string; detail: string; provisional: boolean };
export type PendingAdjustment = {
  contractId: string; property: string; address: string | null; tenant: string | null; currency: string; period: string;
  method: string; frequency: number; rent: string; since: string; blocking: boolean;
  proposals: AdjustmentProposal[]; waiting: string | null;
};

const written = (amount?: string) => amount ? Number(amount).toLocaleString("es-AR", { minimumFractionDigits: 2, useGrouping: true }) : "";
const variation = (rent: string, amount: string) => {
  const value = (Number(amount) / Number(rent) - 1) * 100;
  return `${value > 0 ? "+" : ""}${value.toLocaleString("es-AR", { maximumFractionDigits: 2 })} %`;
};

/** Ajustes por confirmar: el importe viene calculado y se puede cambiar antes de aceptarlo. */
export function AdjustmentsList({ items }: { items: PendingAdjustment[] }) {
  const router = useRouter();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [criteria, setCriteria] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string[]>([]);
  const [pending, start] = useTransition();

  const typed = (item: PendingAdjustment) => amounts[item.contractId] ?? written(item.proposals[0]?.amount);
  const valid = (item: PendingAdjustment) => {
    const value = parseAmount(typed(item));
    return value && value !== "invalid" && Number(value) > 0 ? value : null;
  };
  const ready = items.filter((item) => valid(item));
  const chosen = ready.filter((item) => selected.includes(item.contractId));

  function confirm(list: PendingAdjustment[]) {
    setSaving(list.map((item) => item.contractId));
    start(async () => {
      const { results, error } = await confirmAdjustments(list.map((item) => ({
        contract_id: item.contractId, period: item.period.slice(0, 7), amount: valid(item)! })));
      setSaving([]);
      if (!results) { toast.error(error ?? "No pudimos confirmar los ajustes."); return; }
      const ok = results.filter((r) => r.ok);
      setErrors(Object.fromEntries(results.filter((r) => !r.ok).map((r) => [r.contract_id, r.error ?? "No se pudo guardar."])));
      setSelected((current) => current.filter((id) => !ok.some((r) => r.contract_id === id)));
      if (ok.length) toast.success(ok.length === 1 ? "Ajuste confirmado" : `${ok.length} ajustes confirmados`);
      if (ok.length < results.length) toast.error("Algunos ajustes no se guardaron. Revisá el detalle en cada uno.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {ready.length > 1 && (
        <Field orientation="horizontal" className="w-fit">
          <Checkbox id="ajustes-todos" className="size-5" checked={chosen.length === ready.length ? true : chosen.length ? "indeterminate" : false}
            onCheckedChange={(checked) => setSelected(checked === true ? ready.map((item) => item.contractId) : [])} />
          <FieldLabel htmlFor="ajustes-todos" className="font-normal">Elegir los {ready.length} que tienen importe</FieldLabel>
        </Field>
      )}
      <ul className="space-y-3">
        {items.map((item) => {
          const id = item.contractId, amount = valid(item), text = typed(item);
          const proposal = item.proposals.find((p) => p.id === criteria[id]) ?? item.proposals[0];
          const calculated = proposal && amount !== null && Number(amount) === Number(proposal.amount);
          const busy = pending && saving.includes(id);
          return (
            <li key={`${id}-${item.period}`}>
              <Card className="py-4">
                <CardContent className="grid gap-4 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)_auto] lg:items-start">
                  <div className="flex min-w-0 gap-3">
                    <Checkbox className="mt-0.5 size-5" aria-label={`Elegir ${item.property}`} disabled={!amount}
                      checked={Boolean(amount) && selected.includes(id)}
                      onCheckedChange={(checked) => setSelected((s) => checked === true ? [...s, id] : s.filter((x) => x !== id))} />
                    <div className="min-w-0 space-y-1">
                      <p className="font-medium break-words"><Link href={`/alquileres/contratos/${id}`} className="underline-offset-4 hover:underline">{item.property}</Link></p>
                      {item.tenant && <p className="text-sm text-muted-foreground break-words">{item.tenant}</p>}
                      <p className="text-sm">{adjustmentLabels[item.method] ?? item.method} cada {item.frequency} {item.frequency === 1 ? "mes" : "meses"} · desde {formatMonth(item.period.slice(0, 7))}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">Hoy paga {formatMoney(item.currency, item.rent)}</p>
                      {item.blocking && <Badge variant="warning" className="whitespace-normal">El cobro de {formatMonth(item.period.slice(0, 7))} espera este ajuste</Badge>}
                    </div>
                  </div>
                  <Field data-invalid={Boolean(errors[id]) || undefined}>
                    <FieldLabel htmlFor={`ajuste-${id}`}>Alquiler nuevo</FieldLabel>
                    <InputGroup className="h-11 md:h-9">
                      <InputGroupAddon><InputGroupText>{item.currency}</InputGroupText></InputGroupAddon>
                      <InputGroupInput id={`ajuste-${id}`} inputMode="decimal" autoComplete="off" placeholder="0,00" className="text-right font-medium tabular-nums"
                        value={text} aria-describedby={`ajuste-${id}-detalle`} onChange={(e) => setAmounts({ ...amounts, [id]: e.target.value })} />
                      {amount && <InputGroupAddon align="inline-end"><InputGroupText className="tabular-nums">{variation(item.rent, amount)}</InputGroupText></InputGroupAddon>}
                    </InputGroup>
                    {item.proposals.length > 1 && (
                      <NativeSelect aria-label="Qué índice usar" className="h-11 md:h-9" value={proposal!.id} onChange={(e) => {
                        setCriteria({ ...criteria, [id]: e.target.value });
                        setAmounts({ ...amounts, [id]: written(item.proposals.find((p) => p.id === e.target.value)?.amount) });
                      }}>
                        {item.proposals.map((p) => <NativeSelectOption key={p.id} value={p.id}>{p.label}</NativeSelectOption>)}
                      </NativeSelect>
                    )}
                    <FieldDescription id={`ajuste-${id}-detalle`} className="tabular-nums">
                      {item.waiting ? `${item.waiting} Si ya acordaron un importe, podés cargarlo.`
                        : !proposal ? "Ingresá el importe que acordaron las partes."
                        : calculated ? <>{proposal.detail}.{proposal.provisional && " Cálculo con la variación mensual publicada; el índice exacto puede variar unos centavos."}</>
                        : `Importe cambiado a mano. Por ${adjustmentLabels[item.method] ?? "el índice"} son ${formatMoney(item.currency, proposal.amount)}.`}
                    </FieldDescription>
                    {errors[id] && <FieldError>{errors[id]}</FieldError>}
                  </Field>
                  <Button type="button" variant="outline" className="h-11 md:h-9 lg:mt-7" disabled={!amount || pending} onClick={() => confirm([item])}>
                    {busy && <Spinner />}Confirmar
                  </Button>
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
      {chosen.length > 0 && (
        <div className="flex justify-end">
          <PrimaryActionBar>
            <Button type="button" disabled={pending} onClick={() => confirm(chosen)}>
              {pending && saving.length > 0 && <Spinner />}Confirmar {chosen.length === 1 ? "el elegido" : `los ${chosen.length} elegidos`}
            </Button>
          </PrimaryActionBar>
        </div>
      )}
    </div>
  );
}

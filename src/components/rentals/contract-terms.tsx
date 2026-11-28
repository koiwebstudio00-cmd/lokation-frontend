"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";
import { saveContractTerms, type FinancialState } from "@/actions/rental-financials";
import { adjustmentLabels, commissionLabels, formatDayTime, formatMoney, periodo } from "@/lib/rental-labels";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { AdjustmentDialog } from "./financials";

export type ContractTerms = { id: string; effectivePeriod: string; commissionRate: string; commissionBasis: string;
  adjustmentMethod: string; frequencyMonths: number | null; firstAdjustmentPeriod: string | null;
  fixedPercent: string | null; note: string; createdAt: string };
export type TermsOverview = { versions: ContractTerms[]; applicable: ContractTerms | null; nextAdjustmentPeriod: string | null;
  suggestedAmount: string | null; currentPeriod: string; overdue: boolean; status: string };

const percent = (value: string) => `${Number(value).toLocaleString("es-AR")} %`;
const describe = (t: ContractTerms) =>
  `${adjustmentLabels[t.adjustmentMethod] ?? t.adjustmentMethod}${t.frequencyMonths ? ` cada ${t.frequencyMonths} meses` : ""}${t.fixedPercent !== null ? ` · ${percent(t.fixedPercent)}` : ""}`;

function TermsForm({ contractId, overview }: { contractId: string; overview: TermsOverview }) {
  const initial = overview.applicable;
  const [method, setMethod] = useState(initial?.adjustmentMethod ?? "sin_actualizacion");
  const [version, setVersion] = useState(0);
  const [state, action, pending] = useActionState(async (prev: FinancialState, form: FormData) => {
    const rate = String(form.get("commission_rate") ?? "").replace(",", ".");
    form.set("commission_rate", rate);
    if (form.has("fixed_percent")) form.set("fixed_percent", String(form.get("fixed_percent")).replace(",", "."));
    const result = await saveContractTerms(contractId, prev, form);
    if (result.success) {
      toast.success(result.success);
      setVersion((v) => v + 1);
      return {};
    }
    return { error: result.error };
  }, {});
  return (
    <form key={version} action={action}>
      <FieldSet>
        <FieldLegend>Nueva versión de condiciones</FieldLegend>
        <FieldDescription>Cada guardado crea una versión. No se recalculan pagos al propietario ya preparados.</FieldDescription>
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="terms-effective">Desde el período</FieldLabel>
              <Input id="terms-effective" type="month" name="effective_period" required defaultValue={overview.currentPeriod.slice(0, 7)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="terms-rate">Comisión (%)</FieldLabel>
              <Input id="terms-rate" name="commission_rate" required inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?"
                defaultValue={initial ? Number(initial.commissionRate).toLocaleString("es-AR") : ""} placeholder="8" />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="terms-basis">Base de la comisión</FieldLabel>
            <NativeSelect id="terms-basis" name="commission_basis" defaultValue={initial?.commissionBasis ?? "alquiler_cobrado"} className="w-full">
              {Object.entries(commissionLabels).map(([key, label]) => <NativeSelectOption value={key} key={key}>{label}</NativeSelectOption>)}
            </NativeSelect>
            <FieldDescription>Solo el alquiler: no incluye servicios, expensas ni otros conceptos.</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="terms-method">Actualización</FieldLabel>
            <NativeSelect id="terms-method" name="adjustment_method" value={method} onChange={(e) => setMethod(e.target.value)} className="w-full">
              {Object.entries(adjustmentLabels).map(([key, label]) => <NativeSelectOption key={key} value={key}>{label}</NativeSelectOption>)}
            </NativeSelect>
            {["ICL", "IPC", "otro"].includes(method) && (
              <FieldDescription>Se agenda la revisión. El importe se calcula y se confirma al aplicar el ajuste; no se consultan índices externos.</FieldDescription>
            )}
          </Field>
          {method !== "sin_actualizacion" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="terms-frequency">Cada cuántos meses</FieldLabel>
                <Input id="terms-frequency" name="frequency_months" type="number" min={1} max={36} required defaultValue={initial?.frequencyMonths ?? 3} />
              </Field>
              <Field>
                <FieldLabel htmlFor="terms-first">Primera actualización</FieldLabel>
                <Input id="terms-first" name="first_adjustment_period" type="month" required defaultValue={initial?.firstAdjustmentPeriod?.slice(0, 7)} />
              </Field>
            </div>
          )}
          {method === "fijo" && (
            <Field>
              <FieldLabel htmlFor="terms-fixed">Aumento por actualización (%)</FieldLabel>
              <Input id="terms-fixed" name="fixed_percent" required inputMode="decimal"
                defaultValue={initial?.fixedPercent ? Number(initial.fixedPercent).toLocaleString("es-AR") : ""} />
            </Field>
          )}
          <Field data-invalid={Boolean(state.error) || undefined}>
            <FieldLabel htmlFor="terms-note">Acuerdo o motivo del cambio</FieldLabel>
            <Textarea id="terms-note" name="note" required minLength={5} maxLength={1000} />
            {state.error && <FieldError>{state.error}</FieldError>}
          </Field>
          <Button type="submit" disabled={pending} className="h-11 md:h-9">{pending ? "Guardando…" : "Guardar condiciones"}</Button>
        </FieldGroup>
      </FieldSet>
    </form>
  );
}

/** Contenido de «Editar» en la tarjeta Contrato: condiciones vigentes, ajuste y nueva versión. */
export function ContractTermsPanel({ contractId, overview, currency, openAdjustment = false }: {
  contractId: string; overview: TermsOverview; currency: string; openAdjustment?: boolean;
}) {
  const current = overview.applicable;
  const closed = overview.status === "finalizado" || overview.status === "rescindido";
  return (
    <div className="space-y-6">
      <ItemGroup>
        <Item size="sm" className="px-0 md:px-0">
          <ItemContent>
            <ItemDescription>Comisión vigente</ItemDescription>
            <ItemTitle className="font-normal">
              {current ? `${percent(current.commissionRate)} sobre ${(commissionLabels[current.commissionBasis] ?? current.commissionBasis).toLowerCase()}` : "Sin condiciones para este período"}
            </ItemTitle>
          </ItemContent>
        </Item>
        <ItemSeparator />
        <Item size="sm" className="px-0 md:px-0">
          <ItemContent>
            <ItemDescription>Actualización</ItemDescription>
            <ItemTitle className="font-normal">{current ? describe(current) : "—"}</ItemTitle>
          </ItemContent>
        </Item>
        <ItemSeparator />
        <Item size="sm" className="px-0 md:px-0">
          <ItemContent>
            <ItemDescription>Próxima revisión</ItemDescription>
            <ItemTitle className="flex-wrap font-normal">
              {overview.nextAdjustmentPeriod ? periodo(overview.nextAdjustmentPeriod) : "Sin revisión pendiente"}
              {overview.overdue && <Badge variant="warning">Revisar actualización</Badge>}
            </ItemTitle>
            {overview.suggestedAmount && <ItemDescription>Importe sugerido: {formatMoney(currency, overview.suggestedAmount)}</ItemDescription>}
          </ItemContent>
        </Item>
      </ItemGroup>

      {overview.status === "vigente" && <AdjustmentDialog contractId={contractId} terms={overview} defaultOpen={openAdjustment} />}

      {!closed && <TermsForm contractId={contractId} overview={overview} />}

      {overview.versions.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="outline" className="h-11 w-full md:h-9 md:w-auto">Ver versiones anteriores ({overview.versions.length})</Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-3">
            <ItemGroup>
              {overview.versions.map((v, i) => (
                <div key={v.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm" className="px-0 md:px-0">
                    <ItemContent className="min-w-0">
                      <ItemTitle>Desde {periodo(v.effectivePeriod)} · {percent(v.commissionRate)}</ItemTitle>
                      <ItemDescription className="line-clamp-none">
                        {describe(v)}{v.firstAdjustmentPeriod ? ` · primera ${periodo(v.firstAdjustmentPeriod)}` : ""}
                      </ItemDescription>
                      <ItemDescription className="line-clamp-none break-words">{v.note}</ItemDescription>
                      <ItemDescription>Registrada el {formatDayTime(v.createdAt)}</ItemDescription>
                    </ItemContent>
                  </Item>
                </div>
              ))}
            </ItemGroup>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}

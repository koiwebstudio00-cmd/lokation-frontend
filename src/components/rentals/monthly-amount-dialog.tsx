"use client";

import { useActionState, useId, useState } from "react";
import { Banknote, Building2 } from "lucide-react";
import { toast } from "sonner";
import { createAdjustment, saveBuildingExpenses, type FinancialState } from "@/actions/rental-financials";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { formatMoney } from "@/lib/rental-labels";
import { formatMonth, MonthPicker } from "./month-picker";
import { ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogClose, ResponsiveDialogContent,
  ResponsiveDialogDescription, ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle, ResponsiveDialogTrigger } from "./responsive-dialog";

export type BuildingExpense = { period: string; amount: string; locked: boolean };
type Props = {
  contractId: string; currency: string; minMonth: string; maxMonth: string;
  defaultOpen?: boolean;
} & (
  | { kind: "rent"; current: string; suggestedMonth?: string; suggestedAmount?: string | null; detail?: string | null }
  | { kind: "expenses"; entries: BuildingExpense[] }
);

function MonthlyAmountForm({ settings, onDone }: { settings: Props; onDone: () => void }) {
  const { contractId, currency, minMonth, maxMonth } = settings;
  const id = useId();
  const suggested = settings.kind === "rent" ? settings.suggestedMonth : undefined;
  const [month, setMonth] = useState(suggested && suggested >= minMonth && suggested <= maxMonth ? suggested : minMonth);
  const entryFor = (period: string) => settings.kind === "expenses"
    ? settings.entries.find((entry) => entry.period.slice(0, 7) === period) : undefined;
  function initialAmount(period: string) {
    const value = (settings.kind === "rent" && period === suggested ? settings.suggestedAmount : entryFor(period)?.amount) ?? "";
    return value.replace(".", ",");
  }
  const [amount, setAmount] = useState(() => initialAmount(month));
  const [invalidInput, setInvalidInput] = useState(false);
  const entry = entryFor(month);
  const normalized = amount.replace(",", ".");
  const valid = /^\d{1,12}([.]\d{1,2})?$/.test(normalized) && Number(normalized) > 0;
  const [state, action, pending] = useActionState(async (prev: FinancialState, form: FormData) => {
    if (!valid || invalidInput || entry?.locked || month < minMonth || month > maxMonth) return { error: "Revisá el mes y el importe." };
    form.set("amount", normalized);
    let result: FinancialState;
    if (settings.kind === "rent") {
      form.set("effective_period", month);
      if (!String(form.get("reason") ?? "").trim()) form.set("reason", month === suggested && settings.suggestedAmount && Number(settings.suggestedAmount) === Number(normalized) && settings.detail
        ? settings.detail : "Actualización del alquiler mensual");
      result = await createAdjustment(contractId, prev, form);
    } else {
      form.set("period", month);
      form.set("expected_amount", entry?.amount ?? "");
      result = await saveBuildingExpenses(contractId, prev, form);
    }
    if (result.success) { toast.success(result.success); onDone(); }
    return result;
  }, {});
  function changeAmount(raw: string) {
    // Acepta también pegar un importe completo con separadores argentinos.
    const value = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(raw) ? raw.replaceAll(".", "") : raw;
    const allowed = /^\d{0,12}(,\d{0,2})?$/.test(value);
    setInvalidInput(!allowed);
    if (allowed) setAmount(value);
  }
  const invalid = invalidInput || (!!amount && !valid);
  return (
    <form action={action} className="contents">
      <ResponsiveDialogBody>
        <FieldGroup>
          {settings.kind === "rent" && <Item variant="muted" size="sm">
            <ItemMedia variant="icon" className="bg-background text-primary"><Banknote /></ItemMedia>
            <ItemContent>
              <ItemDescription>Alquiler vigente</ItemDescription>
              <ItemTitle className="text-lg tabular-nums">{formatMoney(currency, settings.current)}</ItemTitle>
            </ItemContent>
          </Item>}
          <Field>
            <FieldLabel htmlFor={id + "-month"}>{settings.kind === "rent" ? "Aplicar desde" : "Mes de las expensas"}</FieldLabel>
            <MonthPicker id={id + "-month"} value={month} minMonth={minMonth} maxMonth={maxMonth}
              onValueChange={(value) => { setMonth(value); setAmount(initialAmount(value)); setInvalidInput(false); }} />
          </Field>
          <Field data-invalid={invalid || undefined}>
            <FieldLabel htmlFor={id + "-amount"}>{settings.kind === "rent" ? "Nuevo alquiler mensual" : "Importe del edificio"}</FieldLabel>
            <InputGroup>
              <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
              <InputGroupInput id={id + "-amount"} inputMode="decimal" autoComplete="off" placeholder="0,00"
                className="text-lg font-medium tabular-nums" value={amount} disabled={entry?.locked}
                aria-invalid={invalid} aria-describedby={id + "-help"} onChange={(event) => changeAmount(event.target.value)} />
            </InputGroup>
            {invalid ? <FieldError id={id + "-help"}>Ingresá un importe mayor que cero con hasta dos decimales. Usá coma para los centavos.</FieldError>
              : <FieldDescription id={id + "-help"}>{settings.kind === "rent"
                ? (month === suggested && settings.detail ? `${settings.suggestedAmount ? "Importe calculado: " : ""}${settings.detail}`
                  : "Ingresá el total mensual. Para los centavos, usá coma.")
                : entry?.locked ? "Este período tiene movimientos o varios cargos históricos. Podés consultarlos en Pagos."
                : entry ? `Importe registrado · ${formatMoney(currency, entry.amount)}` : "Ingresá el total que informó el edificio para este mes."}</FieldDescription>}
          </Field>
          {settings.kind === "rent" && <Field>
            <FieldLabel htmlFor={id + "-reason"}>Nota (opcional)</FieldLabel>
            <Input id={id + "-reason"} name="reason" minLength={5} maxLength={500} placeholder="Ej. Revisión trimestral por IPC" />
          </Field>}
          {valid && !invalidInput && !entry?.locked && <FieldDescription aria-live="polite" className="rounded-md bg-muted px-3 py-2">
            {settings.kind === "rent" ? "Alquiler desde " : "Expensas de "}{formatMonth(month)} · <strong>{formatMoney(currency, normalized)}</strong>
          </FieldDescription>}
          {state.error && <FieldError role="alert">{state.error}</FieldError>}
        </FieldGroup>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose asChild><Button type="button" variant="outline">Cancelar</Button></ResponsiveDialogClose>
        <Button type="submit" disabled={pending || !valid || invalidInput || !!entry?.locked}>
          {pending ? "Guardando…" : settings.kind === "rent" ? "Guardar alquiler" : "Guardar expensas"}
        </Button>
      </ResponsiveDialogFooter>
    </form>
  );
}

export function MonthlyAmountDialog(props: Props) {
  const available = props.minMonth <= props.maxMonth;
  const [open, setOpen] = useState(available && !!props.defaultOpen);
  const rent = props.kind === "rent";
  const title = rent ? "Actualizar alquiler" : "Expensas del edificio";
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" disabled={!available}>
          {rent ? <Banknote className="text-primary" /> : <Building2 className="text-primary" />}{title}
        </Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{rent ? "Elegí desde qué mes se cobrará el nuevo importe."
            : "Registrá la liquidación mensual del edificio. Se cobra por separado del alquiler."}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        {open && <MonthlyAmountForm settings={props} onDone={() => setOpen(false)} />}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

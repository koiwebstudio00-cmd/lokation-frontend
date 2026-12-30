"use client";

import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { parseAmount, todayAR } from "@/lib/rental-labels";
import { formatMonth } from "./month-picker";

/** Situación de un contrato que ya empezó. `paidUntil`: "" sin elegir, "ninguno" o aaaa-mm. */
export type Opening = { paidUntil: string; pending: Record<string, string>; credit: string };
export const emptyOpening = (): Opening => ({ paidUntil: "", pending: {}, credit: "" });

const shift = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
function range(from: string, to: string) {
  const months: string[] = [];
  for (let m = from; m <= to && months.length < 121; m = shift(m, 1)) months.push(m);
  return months;
}
/** Meses vencidos sin pagar: desde el siguiente al último pago hasta el mes pasado. */
export function owedMonths(opening: Opening, startMonth: string) {
  if (!opening.paidUntil) return [];
  return range(opening.paidUntil === "ninguno" ? startMonth : shift(opening.paidUntil, 1), shift(todayAR().slice(0, 7), -1));
}
const amountOf = (opening: Opening, month: string, rent: string) => parseAmount(opening.pending[month] ?? rent);

export function openingErrors(opening: Opening, startMonth: string, rent: string): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!opening.paidUntil) errors["opening.paidUntil"] = "Elegí el último mes pagado.";
  for (const month of owedMonths(opening, startMonth)) {
    const amount = amountOf(opening, month, rent);
    if (!amount || amount === "invalid") errors[`opening.${month}`] = "Ingresá cuánto debe. Si ese mes ya está pago, poné 0.";
  }
  if (parseAmount(opening.credit) === "invalid") errors["opening.credit"] = "Revisá el importe.";
  return errors;
}
export function openingPayload(opening: Opening, startMonth: string, rent: string) {
  const credit = parseAmount(opening.credit);
  return {
    pagado_hasta: opening.paidUntil === "ninguno" ? null : opening.paidUntil,
    pendientes: owedMonths(opening, startMonth).map((month) => ({ period: month, amount: amountOf(opening, month, rent) })),
    ...(credit && Number(credit) > 0 ? { saldo_a_favor: credit } : {}),
  };
}

/** Meses que se pueden marcar como pagados, del más nuevo al más viejo: hasta seis por adelantado. */
export const payableMonths = (startMonth: string, endMonth: string) =>
  range(startMonth, [shift(todayAR().slice(0, 7), 6), endMonth].sort()[0]!).reverse();
/** Primer mes que cobra Cubiko según lo que ya está pago. */
export const firstBilledMonth = (opening: Opening, startMonth: string) => {
  const current = todayAR().slice(0, 7);
  if (startMonth >= current) return startMonth;
  return opening.paidUntil !== "ninguno" && opening.paidUntil >= current ? shift(opening.paidUntil, 1) : current;
};

type OpeningProps = {
  value: Opening; onChange: (value: Opening) => void; startMonth: string; endMonth: string; currency: string; rent: string; errors: Record<string, string>;
};
export function OpeningFields(props: OpeningProps) {
  const { value, onChange, startMonth, endMonth, errors } = props;
  return (
    <FieldGroup className="gap-4">
      <Field data-invalid={Boolean(errors["opening.paidUntil"]) || undefined} className="md:max-w-sm">
        <FieldLabel htmlFor="situacion-pagado">Último mes que pagó el inquilino</FieldLabel>
        <NativeSelect id="situacion-pagado" className="h-11 md:h-9" value={value.paidUntil} aria-invalid={Boolean(errors["opening.paidUntil"])}
          onChange={(e) => onChange({ ...value, paidUntil: e.target.value })}>
          <NativeSelectOption value="" disabled>Elegí un mes</NativeSelectOption>
          {payableMonths(startMonth, endMonth).map((month) => <NativeSelectOption key={month} value={month}>{formatMonth(month)}</NativeSelectOption>)}
          <NativeSelectOption value="ninguno">Todavía no pagó ninguno</NativeSelectOption>
        </NativeSelect>
        {errors["opening.paidUntil"] ? <FieldError>{errors["opening.paidUntil"]}</FieldError>
          : value.paidUntil && <FieldDescription>Cubiko cobra desde {formatMonth(firstBilledMonth(value, startMonth))}.</FieldDescription>}
      </Field>
      <OpeningBalance {...props} />
    </FieldGroup>
  );
}

/** Lo que quedó debiendo de cada mes y su saldo a favor. `rent`: lo que se propone para cada mes adeudado, como está escrito. */
export function OpeningBalance({ value, onChange, startMonth, currency, rent, errors }: Omit<OpeningProps, "endMonth">) {
  const owed = owedMonths(value, startMonth);
  return (
    <>
      {owed.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Cuánto debe de cada mes</legend>
          <p className="text-sm text-muted-foreground">Si pagó una parte, dejá solo lo que falta. Si ese mes está pago, poné 0.</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {owed.map((month) => (
              <Field key={month} data-invalid={Boolean(errors[`opening.${month}`]) || undefined}>
                <FieldLabel htmlFor={`situacion-${month}`} className="font-normal first-letter:uppercase">{formatMonth(month)}</FieldLabel>
                <InputGroup className="h-11 md:h-9">
                  <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
                  <InputGroupInput id={`situacion-${month}`} inputMode="decimal" className="text-right tabular-nums" placeholder="0,00" value={value.pending[month] ?? rent}
                    onChange={(e) => onChange({ ...value, pending: { ...value.pending, [month]: e.target.value } })} />
                </InputGroup>
                {errors[`opening.${month}`] && <FieldError>{errors[`opening.${month}`]}</FieldError>}
              </Field>
            ))}
          </div>
        </fieldset>
      )}
      <Field data-invalid={Boolean(errors["opening.credit"]) || undefined} className="md:max-w-sm">
        <FieldLabel htmlFor="situacion-saldo">Saldo a favor del inquilino (opcional)</FieldLabel>
        <InputGroup className="h-11 md:h-9">
          <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
          <InputGroupInput id="situacion-saldo" inputMode="decimal" className="text-right tabular-nums" placeholder="0,00" value={value.credit}
            onChange={(e) => onChange({ ...value, credit: e.target.value })} />
        </InputGroup>
        {errors["opening.credit"] ? <FieldError>{errors["opening.credit"]}</FieldError> : <FieldDescription>Se descuenta de los próximos meses.</FieldDescription>}
      </Field>
    </>
  );
}

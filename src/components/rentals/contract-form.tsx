"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { updateRentalContract, type ContractFormState } from "@/actions/rental-contracts";
import type { RentalContract } from "@/lib/rental-contracts";
import { parseAmount } from "@/lib/rental-labels";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { DatePicker } from "./date-picker";
import { PrimaryActionBar } from "./primary-action-bar";
import { SearchPicker } from "./search-picker";

const toDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`);

/** Edición de un borrador de contrato. */
export function ContractForm({ contract }: { contract: RentalContract }) {
  const [start, setStart] = useState<Date | undefined>(toDate(contract.startDate));
  const [end, setEnd] = useState<Date | undefined>(toDate(contract.endDate));
  const [state, action, pending] = useActionState(async (prev: ContractFormState, form: FormData) => {
    const rent = parseAmount(String(form.get("monthly_rent") ?? ""));
    if (rent === "" || rent === "invalid") return { error: "Ingresá un importe válido, por ejemplo 420.000,00." };
    form.set("monthly_rent", rent);
    return updateRentalContract(contract.id, prev, form);
  }, {});
  return (
    <Card>
      <CardContent>
        <form id="contrato-borrador" action={action}>
          <FieldGroup>
            <div className="grid gap-4 md:grid-cols-3">
              <SearchPicker name="property_id" title="Propiedad" kind="property" initial={{ id: contract.property.id, label: contract.property.titulo }} />
              <SearchPicker name="owner_person_id" title="Propietario" kind="propietario" initial={{ id: contract.owner.id, label: contract.owner.nombre }} />
              <SearchPicker name="tenant_person_id" title="Inquilino" kind="inquilino" initial={{ id: contract.tenantPerson.id, label: contract.tenantPerson.nombre }} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="borrador-importe">Alquiler mensual inicial</FieldLabel>
                <Input id="borrador-importe" name="monthly_rent" required inputMode="decimal" className="tabular-nums"
                  defaultValue={Number(contract.monthlyRent).toLocaleString("es-AR", { minimumFractionDigits: 2 })} />
              </Field>
              <Field>
                <FieldLabel htmlFor="borrador-moneda">Moneda</FieldLabel>
                <NativeSelect id="borrador-moneda" name="currency" defaultValue={contract.currency} className="w-full">
                  <NativeSelectOption value="ARS">ARS</NativeSelectOption>
                  <NativeSelectOption value="USD">USD</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor="borrador-dia">Día de vencimiento</FieldLabel>
                <Input id="borrador-dia" name="due_day" type="number" min={1} max={30} required defaultValue={contract.dueDay} />
                <FieldDescription>Entre 1 y 28.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="borrador-inicio">Inicio</FieldLabel>
                <DatePicker id="borrador-inicio" name="start_date" value={start} onValueChange={setStart} />
              </Field>
              <Field>
                <FieldLabel htmlFor="borrador-fin">Fin</FieldLabel>
                <DatePicker id="borrador-fin" name="end_date" value={end} onValueChange={setEnd} />
              </Field>
            </div>
            <FieldDescription>Los cambios quedan en el historial. Guardar no genera cargos ni activa el contrato.</FieldDescription>
            {state.error && <FieldError>{state.error}</FieldError>}
            <div className="flex justify-end gap-2 max-md:hidden">
              <Button asChild variant="outline"><Link href={`/alquileres/contratos/${contract.id}`}>Cancelar</Link></Button>
              <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar cambios"}</Button>
            </div>
          </FieldGroup>
        </form>
        <PrimaryActionBar>
          <Button type="submit" form="contrato-borrador" disabled={pending} className="md:hidden">
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
        </PrimaryActionBar>
      </CardContent>
    </Card>
  );
}

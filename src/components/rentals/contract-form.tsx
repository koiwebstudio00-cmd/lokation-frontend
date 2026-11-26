"use client";

import { Card } from "@/components/ui/card";
import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { RentalOptionPicker } from "./option-picker";
import { Input } from "@/components/ui/input";
import { useActionState } from "react";
import { createRentalContract, updateRentalContract } from "@/actions/rental-contracts";
import { Button } from "@/components/ui/button";
import type { RentalContract } from "@/lib/rental-contracts";

export function ContractForm({ contract, propiedad }: { contract?: RentalContract; propiedad?: { id: string; label: string } }) {
  const [state, action, pending] = useActionState(
    contract ? updateRentalContract.bind(null, contract.id) : createRentalContract, {}
  );
  return <Card><Form action={action} className="space-y-5 p-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <RentalOptionPicker name="property_id" title="Propiedad" kind="property" initial={contract ? { id: contract.property.id, label: contract.property.titulo } : propiedad} />
      <RentalOptionPicker name="owner_person_id" title="Propietario" kind="propietario" initial={contract ? { id: contract.owner.id, label: contract.owner.nombre } : undefined} />
      <RentalOptionPicker name="tenant_person_id" title="Inquilino" kind="inquilino" initial={contract ? { id: contract.tenantPerson.id, label: contract.tenantPerson.nombre } : undefined} />
      <Label className="space-y-1 text-sm">Importe mensual inicial
        <Input name="monthly_rent" required inputMode="decimal" pattern="[0-9]+(\.[0-9]{1,2})?" placeholder="420000.00" defaultValue={contract?.monthlyRent} />
      </Label>
      <Label className="space-y-1 text-sm">Moneda
        <NativeSelect name="currency" defaultValue={contract?.currency ?? "ARS"}>
          <NativeSelectOption value="ARS">ARS</NativeSelectOption><NativeSelectOption value="USD">USD</NativeSelectOption>
        </NativeSelect>
      </Label>
      <Label className="space-y-1 text-sm">Día de vencimiento (1 a 28)
        <Input name="due_day" type="number" min={1} max={28} required defaultValue={contract?.dueDay ?? 10} />
      </Label>
      <Label className="space-y-1 text-sm">Inicio
        <Input name="start_date" type="date" required defaultValue={contract?.startDate.slice(0, 10)} />
      </Label>
      <Label className="space-y-1 text-sm">Fin
        <Input name="end_date" type="date" required defaultValue={contract?.endDate.slice(0, 10)} />
      </Label>
    </div>
    <p className="text-xs text-muted-foreground">Los cambios del borrador quedan auditados. No genera pagos, cargos ni una firma.</p>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    <Button type="submit" disabled={pending}>
      {pending ? "Guardando…" : contract ? "Guardar cambios" : "Crear borrador"}
    </Button>
  </Form></Card>;
}

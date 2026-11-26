"use client";

import {DialogoOperacion} from "./dialogo-operacion";
import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { Card } from "@/components/ui/card";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useActionState } from "react";
import { createRentalService, deactivateRentalService } from "@/actions/rental-services";
import { Button } from "@/components/ui/button";

export type RentalServiceAccount = {
  id: string; type: string; provider: string; accountNumber: string | null;
  meterNumber: string | null; holderName: string | null; visibility: string;
  active: boolean;
};

function DeactivateService({ propertyId, contractId, id }: { propertyId: string; contractId: string; id: string }) {
  const [state, action, pending] = useActionState(
    deactivateRentalService.bind(null, propertyId, contractId, id), {}
  );
  return <Form action={action} className="mt-2"><Button type="submit" size="sm" variant="outline" disabled={pending}>
    {pending ? "Guardando…" : "Desactivar"}</Button>{state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
  </Form>;
}

export function ServiceAccounts({ propertyId, contractId, accounts }: {
  propertyId: string; contractId: string; accounts: RentalServiceAccount[]
}) {

  return <Card className="space-y-4 p-5">
    <div><h2 className="font-semibold">Servicios de la propiedad</h2>
      <p className="text-sm text-muted-foreground">Números de cuenta y medidor para la administración del alquiler. Elegí quién puede consultar cada servicio en su portal.</p></div>
    {accounts.length ? <ul className="divide-y text-sm">{accounts.map((account) => <li key={account.id} className="py-3">
      <div className="flex flex-wrap justify-between gap-2"><strong className="capitalize">{account.type} · {account.provider}</strong>
        <span>{account.active ? "Activo" : "Inactivo"} · visible: {account.visibility}</span></div>
      <p>Cuenta: {account.accountNumber || "—"} · Medidor: {account.meterNumber || "—"}</p>
      {account.holderName && <p>Titular: {account.holderName}</p>}
      {account.active && <Servicio propertyId={propertyId} contractId={contractId} account={account}/>}
      {account.active && <DialogoOperacion confirmar titulo="Desactivar servicio" descripcion="El servicio dejará de aparecer en el portal."><DeactivateService propertyId={propertyId} contractId={contractId} id={account.id} /></DialogoOperacion>}
    </li>)}</ul> : <p className="text-sm text-muted-foreground">Todavía no hay servicios cargados.</p>}
    <Servicio propertyId={propertyId} contractId={contractId}/></Card>;
}
function Servicio({propertyId,contractId,account}:{propertyId:string;contractId:string;account?:RentalServiceAccount}){
  const [state, action, pending] = useActionState(createRentalService.bind(null, propertyId, contractId), {});
 return <DialogoOperacion titulo={account?"Editar servicio":"Agregar servicio"} descripcion="Completá los datos del prestador y elegí quién puede verlos."><Form action={action} className="grid gap-3 border-t pt-4 sm:grid-cols-2">
      {account&&<Input type="hidden" name="servicio" value={account.id}/>}
      <Label className="text-sm">Tipo<NativeSelect name="type" defaultValue={account?.type} required className="mt-1">
        {(["luz", "gas", "agua", "internet", "otro"] as const).map((type) => <NativeSelectOption key={type} value={type}>{type}</NativeSelectOption>)}
      </NativeSelect></Label>
      <Label className="text-sm">Prestador<Input name="provider" defaultValue={account?.provider??""} required maxLength={120} className="mt-1" /></Label>
      <Label className="text-sm">Número de cuenta<Input name="account_number" defaultValue={account?.accountNumber??""} maxLength={100} className="mt-1" /></Label>
      <Label className="text-sm">Número de medidor<Input name="meter_number" defaultValue={account?.meterNumber??""} maxLength={100} className="mt-1" /></Label>
      <Label className="text-sm">Titular<Input name="holder_name" defaultValue={account?.holderName??""} maxLength={200} className="mt-1" /></Label>
      <Label className="text-sm">Visible para<NativeSelect name="visibility" defaultValue={account?.visibility} className="mt-1">
        <NativeSelectOption value="interna">Solo inmobiliaria</NativeSelectOption><NativeSelectOption value="inquilino">Inquilino</NativeSelectOption>
        <NativeSelectOption value="propietario">Propietario</NativeSelectOption><NativeSelectOption value="ambos">Ambos</NativeSelectOption>
      </NativeSelect></Label>
      {state.error && <FieldError role="alert" className="text-sm text-destructive sm:col-span-2">{state.error}</FieldError>}
      {state.success && <p role="status" className="text-sm sm:col-span-2">Servicio guardado.</p>}
      <Button type="submit" disabled={pending} className="sm:col-span-2">{pending ? "Guardando…" : "Guardar servicio"}</Button>
    </Form></DialogoOperacion>;
}

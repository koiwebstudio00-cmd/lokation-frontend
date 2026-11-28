"use client";

import { useActionState, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { createRentalService, deactivateRentalService, type ServiceState } from "@/actions/rental-services";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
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

export type RentalServiceAccount = {
  id: string; type: string; provider: string; accountNumber: string | null;
  meterNumber: string | null; holderName: string | null; visibility: string;
  active: boolean;
};

const TYPES: Record<string, string> = { luz: "Luz", gas: "Gas", agua: "Agua", internet: "Internet", otro: "Otro" };
const VISIBILITY: Record<string, string> = { interna: "Solo inmobiliaria", inquilino: "Inquilino", propietario: "Propietario", ambos: "Inquilino y propietario" };

function DeactivateService({ propertyId, contractId, account }: { propertyId: string; contractId: string; account: RentalServiceAccount }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const confirm = () => start(async () => {
    const result = await deactivateRentalService(propertyId, contractId, account.id, {});
    if (result.error) toast.error(result.error);
    else {
      toast.success("Servicio desactivado");
      setOpen(false);
    }
  });
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-11 text-destructive md:h-8">Desactivar</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Desactivar {TYPES[account.type]?.toLowerCase() ?? account.type} ({account.provider})?</AlertDialogTitle>
          <AlertDialogDescription>El servicio deja de aparecer en los portales. Queda en el historial.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
          <AlertDialogAction disabled={pending} onClick={(e) => { e.preventDefault(); confirm(); }}>
            {pending ? "Desactivando…" : "Desactivar"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function ServiceDialog({ propertyId, contractId, account }: { propertyId: string; contractId: string; account?: RentalServiceAccount }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (prev: ServiceState, form: FormData) => {
    const result = await createRentalService(propertyId, contractId, prev, form);
    if (result.success) {
      toast.success(account ? "Servicio actualizado" : "Servicio agregado");
      setOpen(false);
      return {};
    }
    return { error: result.error };
  }, {});
  const key = account?.id ?? "nuevo";
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        {account ? (
          <Button variant="ghost" size="sm" className="h-11 md:h-8">Editar</Button>
        ) : (
          <Button variant="outline" className="h-11 w-full md:h-9 md:w-auto"><Plus />Agregar servicio</Button>
        )}
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{account ? "Editar servicio" : "Agregar servicio"}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Datos del prestador y quién puede verlos en su portal.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form action={action} className="contents">
          <ResponsiveDialogBody>
            <FieldGroup>
              {account && <input type="hidden" name="servicio" value={account.id} />}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor={`srv-tipo-${key}`}>Tipo</FieldLabel>
                  <NativeSelect id={`srv-tipo-${key}`} name="type" defaultValue={account?.type ?? "luz"} required className="w-full">
                    {Object.entries(TYPES).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor={`srv-prov-${key}`}>Prestador</FieldLabel>
                  <Input id={`srv-prov-${key}`} name="provider" defaultValue={account?.provider ?? ""} required maxLength={120} />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`srv-cuenta-${key}`}>Número de cuenta</FieldLabel>
                  <Input id={`srv-cuenta-${key}`} name="account_number" defaultValue={account?.accountNumber ?? ""} maxLength={100} />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`srv-medidor-${key}`}>Número de medidor</FieldLabel>
                  <Input id={`srv-medidor-${key}`} name="meter_number" defaultValue={account?.meterNumber ?? ""} maxLength={100} />
                </Field>
              </div>
              <FieldDescription className="-mt-3">Completá al menos uno de los dos números.</FieldDescription>
              <Field>
                <FieldLabel htmlFor={`srv-titular-${key}`}>Titular (opcional)</FieldLabel>
                <Input id={`srv-titular-${key}`} name="holder_name" defaultValue={account?.holderName ?? ""} maxLength={200} />
              </Field>
              <Field data-invalid={Boolean(state.error) || undefined}>
                <FieldLabel htmlFor={`srv-vis-${key}`}>Quién lo ve</FieldLabel>
                <NativeSelect id={`srv-vis-${key}`} name="visibility" defaultValue={account?.visibility ?? "interna"} className="w-full">
                  {Object.entries(VISIBILITY).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                </NativeSelect>
                {state.error && <FieldError>{state.error}</FieldError>}
              </Field>
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild><Button type="button" variant="outline">Cancelar</Button></ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar servicio"}</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Servicios de la propiedad, dentro de «Editar» de la tarjeta Propiedad. */
export function ServiceAccounts({ propertyId, contractId, accounts }: {
  propertyId: string; contractId: string; accounts: RentalServiceAccount[];
}) {
  return (
    <FieldSet>
      <FieldLegend>Servicios</FieldLegend>
      <FieldDescription>Cuentas y medidores de la propiedad. Elegí quién puede verlos en su portal.</FieldDescription>
      {accounts.length > 0 && (
        <ItemGroup>
          {accounts.map((account, i) => (
            <div key={account.id}>
              {i > 0 && <ItemSeparator />}
              <Item size="sm" className="px-0 md:px-0">
                <ItemContent className="min-w-0">
                  <ItemTitle className="flex-wrap">
                    {TYPES[account.type] ?? account.type} · {account.provider}
                    {!account.active && <Badge variant="secondary">Inactivo</Badge>}
                  </ItemTitle>
                  <ItemDescription className="line-clamp-none break-words">
                    Cuenta {account.accountNumber || "—"} · Medidor {account.meterNumber || "—"}
                    {account.holderName ? ` · Titular ${account.holderName}` : ""}
                  </ItemDescription>
                  <ItemDescription>Lo ve: {VISIBILITY[account.visibility] ?? account.visibility}</ItemDescription>
                </ItemContent>
                {account.active && (
                  <ItemActions className="flex-col items-end gap-0 sm:flex-row">
                    <ServiceDialog propertyId={propertyId} contractId={contractId} account={account} />
                    <DeactivateService propertyId={propertyId} contractId={contractId} account={account} />
                  </ItemActions>
                )}
              </Item>
            </div>
          ))}
        </ItemGroup>
      )}
      <ServiceDialog propertyId={propertyId} contractId={contractId} />
    </FieldSet>
  );
}

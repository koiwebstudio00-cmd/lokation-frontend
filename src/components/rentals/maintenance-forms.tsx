"use client";

import { Card } from "@/components/ui/card";
import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActionState } from "react";
import { createMaintenanceRequest, transitionMaintenance } from "@/actions/maintenance";
import { Button } from "@/components/ui/button";

export function MaintenanceCreateForm({ properties, propertyId, contractId }: {
  properties: { id: string; label: string }[]; propertyId?: string; contractId?: string
}) {
  const [state, action, pending] = useActionState(createMaintenanceRequest, {});
  return <Card><Form action={action} className="grid gap-3 p-5 sm:grid-cols-2">
    <h2 className="font-semibold sm:col-span-2">Nuevo pedido</h2>
    <Label className="text-sm sm:col-span-2">Propiedad<NativeSelect name="property_id" defaultValue={propertyId || ""} required className="mt-1">
      <NativeSelectOption value="">Seleccionar propiedad</NativeSelectOption>{properties.map((p) => <NativeSelectOption key={p.id} value={p.id}>{p.label}</NativeSelectOption>)}
    </NativeSelect></Label>
    <Input type="hidden" name="contract_id" value={contractId || ""} />
    <Label className="text-sm sm:col-span-2">Título<Input name="title" required maxLength={160} className="mt-1" /></Label>
    <Label className="text-sm sm:col-span-2">Descripción<Textarea name="description" required maxLength={5000} rows={3} className="mt-1" /></Label>
    <Label className="text-sm">Prioridad<NativeSelect name="priority" defaultValue="normal" className="mt-1">
      <NativeSelectOption value="baja">Baja</NativeSelectOption><NativeSelectOption value="normal">Normal</NativeSelectOption><NativeSelectOption value="alta">Alta</NativeSelectOption><NativeSelectOption value="urgente">Urgente</NativeSelectOption>
    </NativeSelect></Label>
    <Label className="text-sm">Nota inicial<Input name="note" required minLength={5} maxLength={2000} placeholder="Origen del reporte" className="mt-1" /></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive sm:col-span-2">{state.error}</FieldError>}
    <Button type="submit" disabled={pending} className="sm:col-span-2">{pending ? "Guardando…" : "Registrar pedido"}</Button>
  </Form></Card>;
}

export function MaintenanceTransition({ id, status }: { id: string; status: "abierta" | "en_gestion" }) {
  const [state, action, pending] = useActionState(transitionMaintenance.bind(null, id), {});
  return <Card><Form action={action} className="space-y-3 p-5">
    <h2 className="font-semibold">Actualizar estado</h2>
    <Label className="block text-sm">Nuevo estado<NativeSelect name="status" required className="mt-1">
      {status === "abierta" && <NativeSelectOption value="en_gestion">En gestión</NativeSelectOption>}
      {status === "en_gestion" && <NativeSelectOption value="resuelta">Resuelta</NativeSelectOption>}
      <NativeSelectOption value="cancelada">Cancelada</NativeSelectOption>
    </NativeSelect></Label>
    <Label className="block text-sm">Nota<Textarea name="note" required minLength={5} maxLength={2000} rows={2} className="mt-1" /></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Actualizar"}</Button>
  </Form></Card>;
}

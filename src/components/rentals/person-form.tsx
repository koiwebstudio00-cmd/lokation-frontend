"use client";

import Form from "next/form";
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { useActionState,useState } from "react";
import { saveRentalPerson } from "@/actions/rental-people";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { clientRoles, clientRoleLabels, type Client } from "@/lib/clients";
export type RentalPerson = Client;

export function PersonForm({ person, onSuccess }: { person?: Client; onSuccess?: () => void }) {
  const [fields,setFields]=useState({nombre:person?.nombre??"",email:person?.email??"",telefono:person?.telefono??""});
  const [roles,setRoles]=useState(person?.roles??[]);
  const [state, action, pending] = useActionState(async (previous: Awaited<ReturnType<typeof saveRentalPerson>>, form: FormData) => {
    const result = await saveRentalPerson(person?.id ?? null, previous, form);
    if (result.success) onSuccess?.();
    return result;
  }, {});

  return (
    <Form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Label className="grid gap-2">Nombre completo
          <Input name="nombre" required maxLength={200} value={fields.nombre} onChange={e=>setFields({...fields,nombre:e.target.value})} />
        </Label>
        <Label className="grid gap-2">Email
          <Input name="email" type="email" maxLength={320} value={fields.email} onChange={e=>setFields({...fields,email:e.target.value})} />
        </Label>
        <Label className="grid gap-2">Teléfono
          <Input name="telefono" type="tel" maxLength={50} value={fields.telefono} onChange={e=>setFields({...fields,telefono:e.target.value})} />
        </Label>
      </div>
      <FieldSet className="space-y-2">
        <FieldLegend className="text-sm font-medium">Roles del cliente</FieldLegend>
        <div className="flex flex-wrap gap-4">
          {clientRoles.map((role) => (
            <Label key={role} className="flex items-center gap-2 text-sm">
              <Checkbox name="roles" value={role} checked={roles.includes(role)} onCheckedChange={checked=>setRoles(checked?[...roles,role]:roles.filter(r=>r!==role))} />{clientRoleLabels[role]}
            </Label>
          ))}
        </div>
      </FieldSet>
      <p className="text-xs text-muted-foreground">Estos roles organizan contactos. El acceso real al portal se concede por invitación y vínculo de contrato.</p>
      {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
      {state.success && <p role="status" className="text-sm text-muted-foreground">{state.success}</p>}
      <Button type="submit" disabled={pending||!roles.length||!fields.nombre.trim()}>{pending ? "Guardando…" : "Guardar cliente"}</Button>
    </Form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { saveRentalPerson } from "@/actions/rental-people";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { clientRoles, clientRoleLabels, type Client } from "@/lib/clients";

/** Alta y edición de cliente. Quien lo usa avisa con un toast en `onSuccess`. */
export function PersonForm({ person, onSuccess }: { person?: Client; onSuccess?: () => void }) {
  const [fields, setFields] = useState({ nombre: person?.nombre ?? "", email: person?.email ?? "", telefono: person?.telefono ?? "" });
  const [roles, setRoles] = useState(person?.roles ?? []);
  const [state, action, pending] = useActionState(async (previous: Awaited<ReturnType<typeof saveRentalPerson>>, form: FormData) => {
    const result = await saveRentalPerson(person?.id ?? null, previous, form);
    if (result.success) {
      onSuccess?.();
      return {};
    }
    return result;
  }, {});

  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="cliente-nombre">Nombre completo</FieldLabel>
          <Input id="cliente-nombre" name="nombre" required maxLength={200} value={fields.nombre}
            onChange={(e) => setFields({ ...fields, nombre: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="cliente-email">Correo</FieldLabel>
            <Input id="cliente-email" name="email" type="email" maxLength={320} value={fields.email}
              onChange={(e) => setFields({ ...fields, email: e.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="cliente-telefono">Teléfono</FieldLabel>
            <Input id="cliente-telefono" name="telefono" type="tel" maxLength={50} value={fields.telefono}
              onChange={(e) => setFields({ ...fields, telefono: e.target.value })} />
          </Field>
        </div>
        <FieldSet>
          <FieldLegend variant="label">Roles</FieldLegend>
          <FieldDescription>Organizan los contactos. El acceso al portal se da por invitación.</FieldDescription>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {clientRoles.map((role) => (
              <Field key={role} orientation="horizontal" className="w-auto">
                <Checkbox id={`cliente-rol-${role}`} name="roles" value={role} checked={roles.includes(role)}
                  onCheckedChange={(checked) => setRoles(checked ? [...roles, role] : roles.filter((r) => r !== role))} />
                <FieldLabel htmlFor={`cliente-rol-${role}`} className="font-normal">{clientRoleLabels[role]}</FieldLabel>
              </Field>
            ))}
          </div>
        </FieldSet>
        {state.error && <FieldError>{state.error}</FieldError>}
        <Button type="submit" disabled={pending || !roles.length || !fields.nombre.trim()} className="h-11 md:h-9">
          {pending ? "Guardando…" : "Guardar cliente"}
        </Button>
      </FieldGroup>
    </form>
  );
}

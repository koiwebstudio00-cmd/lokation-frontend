"use client";

/**
 * Personas de Alquileres (plan §6.8): «Nueva persona» con nombre, DNI,
 * CUIT/CUIL validado, teléfono, email y rol, y «Editar datos» de contacto y
 * roles. Dialog en escritorio y drawer en celular.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createPersona, saveRentalPerson, suppressPersona, type NewPersonErrors } from "@/actions/rental-people";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { clientRoleLabels, type Client, type ClientRole } from "@/lib/clients";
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

const RENTAL_ROLES = ["inquilino", "propietario", "garante"] as const;

type Draft = { nombre: string; dni: string; cuit: string; email: string; telefono: string; roles: ClientRole[] };

function PersonFields({ draft, set, errors, fiscal, extraRoles }: {
  draft: Draft; set: (d: Draft) => void; errors: NewPersonErrors; fiscal: boolean; extraRoles: ClientRole[];
}) {
  const text = (key: "nombre" | "dni" | "cuit" | "email" | "telefono") => ({
    value: draft[key], onChange: (e: React.ChangeEvent<HTMLInputElement>) => set({ ...draft, [key]: e.target.value }),
    "aria-invalid": Boolean(errors[key]) || undefined, className: "h-11 md:h-9",
  });
  const roles = [...RENTAL_ROLES, ...extraRoles.filter((r) => !(RENTAL_ROLES as readonly string[]).includes(r))];
  return (
    <FieldGroup>
      <Field data-invalid={Boolean(errors.nombre) || undefined}>
        <FieldLabel htmlFor="persona-nombre">Nombre completo</FieldLabel>
        <Input id="persona-nombre" autoComplete="off" maxLength={200} {...text("nombre")} />
        {errors.nombre && <FieldError>{errors.nombre}</FieldError>}
      </Field>
      {fiscal && (
        <div className="grid gap-4 md:grid-cols-2">
          <Field data-invalid={Boolean(errors.dni) || undefined}>
            <FieldLabel htmlFor="persona-dni">DNI (opcional)</FieldLabel>
            <Input id="persona-dni" inputMode="numeric" placeholder="30123456" maxLength={12} {...text("dni")} />
            {errors.dni && <FieldError>{errors.dni}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(errors.cuit) || undefined}>
            <FieldLabel htmlFor="persona-cuit">CUIT/CUIL (opcional)</FieldLabel>
            <Input id="persona-cuit" inputMode="numeric" placeholder="20-30123456-7" maxLength={14} {...text("cuit")} />
            {errors.cuit && <FieldError>{errors.cuit}</FieldError>}
          </Field>
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Field data-invalid={Boolean(errors.telefono) || undefined}>
          <FieldLabel htmlFor="persona-telefono">Teléfono</FieldLabel>
          <Input id="persona-telefono" type="tel" maxLength={50} {...text("telefono")} />
          {errors.telefono && <FieldError>{errors.telefono}</FieldError>}
        </Field>
        <Field data-invalid={Boolean(errors.email) || undefined}>
          <FieldLabel htmlFor="persona-email">Email</FieldLabel>
          <Input id="persona-email" type="email" maxLength={320} {...text("email")} />
          {errors.email && <FieldError>{errors.email}</FieldError>}
        </Field>
      </div>
      <FieldSet data-invalid={Boolean(errors.roles) || undefined}>
        <FieldLegend variant="label">Rol</FieldLegend>
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {roles.map((role) => (
            <Field key={role} orientation="horizontal" className="w-auto min-h-11 md:min-h-9">
              <Checkbox id={`persona-rol-${role}`} checked={draft.roles.includes(role)}
                onCheckedChange={(on) => set({ ...draft, roles: on ? [...draft.roles, role] : draft.roles.filter((r) => r !== role) })} />
              <FieldLabel htmlFor={`persona-rol-${role}`} className="font-normal">{clientRoleLabels[role]}</FieldLabel>
            </Field>
          ))}
        </div>
        {errors.roles && <FieldError>{errors.roles}</FieldError>}
      </FieldSet>
      {errors.form && <FieldError>{errors.form}</FieldError>}
    </FieldGroup>
  );
}

/** Botón principal de Personas: crea la persona y abre su ficha. */
export function NewPersonDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const empty: Draft = { nombre: "", dni: "", cuit: "", email: "", telefono: "", roles: [] };
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<NewPersonErrors>({});
  function submit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const result = await createPersona({ ...draft, roles: draft.roles.filter((r): r is typeof RENTAL_ROLES[number] => (RENTAL_ROLES as readonly string[]).includes(r)) });
      if (result.errors && !result.id) return setErrors(result.errors);
      if (result.errors?.form) toast.warning(result.errors.form);
      else toast.success("Persona creada.");
      setOpen(false);
      setDraft(empty);
      setErrors({});
      router.push(`/alquileres/personas/${result.id}`);
    });
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button><Plus /> Nueva persona</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Nueva persona</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Inquilino, propietario o garante. Los datos bancarios se completan después en su ficha.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form onSubmit={submit} className="contents" noValidate>
          <ResponsiveDialogBody>
            <PersonFields draft={draft} set={setDraft} errors={errors} fiscal extraRoles={[]} />
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancelar</Button></ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending && <Spinner />}Crear persona</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** «Editar datos» de la ficha: nombre, contacto y roles. DNI, CUIT y banco van en la pestaña Datos. */
/** Editar datos. Con `open`/`onOpenChange` se controla desde afuera (menú de la fila) y no muestra botón. */
export function EditPersonDialog({ person, open: controlledOpen, onOpenChange }: {
  person: Client; open?: boolean; onOpenChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const [pending, start] = useTransition();
  const initial: Draft = { nombre: person.nombre, dni: "", cuit: "", email: person.email ?? "", telefono: person.telefono ?? "", roles: person.roles };
  const [draft, setDraft] = useState<Draft>(initial);
  const [errors, setErrors] = useState<NewPersonErrors>({});
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.nombre.trim()) return setErrors({ nombre: "Ingresá el nombre." });
    if (!draft.roles.length) return setErrors({ roles: "Elegí al menos un rol." });
    const form = new FormData();
    form.set("nombre", draft.nombre);
    form.set("email", draft.email);
    form.set("telefono", draft.telefono);
    for (const role of draft.roles) form.append("roles", role);
    start(async () => {
      const result = await saveRentalPerson(person.id, {}, form);
      if (result.error) return setErrors({ form: result.error });
      toast.success("Datos actualizados.");
      setOpen(false);
      router.refresh();
    });
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={(next) => { setOpen(next); if (next) { setDraft(initial); setErrors({}); } }}>
      {controlledOpen === undefined && (
        <ResponsiveDialogTrigger asChild>
          <Button><Pencil /> Editar datos</Button>
        </ResponsiveDialogTrigger>
      )}
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Editar datos</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Nombre, contacto y roles. DNI, CUIT y datos bancarios se editan en la pestaña Datos.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form onSubmit={submit} className="contents" noValidate>
          <ResponsiveDialogBody>
            <PersonFields draft={draft} set={setDraft} errors={errors} fiscal={false} extraRoles={person.roles} />
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancelar</Button></ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending && <Spinner />}Guardar cambios</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/**
 * Suprimir datos (plan §8.2, solo Admin): borra ficha e historial de la
 * persona y conserva el registro enmascarado. Pide motivo y confirmación.
 */
export function SuppressPersonDialog({ id, name, defaultOpen = false }: { id: string; name: string; defaultOpen?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function confirm(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const result = await suppressPersona(id, reason);
      if (result.error) return setError(result.error);
      toast.success("Se suprimieron los datos de la persona.");
      setOpen(false);
      router.push("/alquileres/personas");
    });
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button variant="outline" className="text-destructive"><Trash2 /> Suprimir datos</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Suprimir los datos de {name}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Se borran su ficha, sus datos fiscales y bancarios y el historial de valores anteriores. No se puede deshacer.
            El registro de actividad conserva solo las entradas enmascaradas. No es posible si tiene contratos vigentes.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form onSubmit={confirm} className="contents">
          <ResponsiveDialogBody>
            <Field data-invalid={Boolean(error) || undefined}>
              <FieldLabel htmlFor="suprimir-motivo">Motivo</FieldLabel>
              <Textarea id="suprimir-motivo" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000}
                placeholder="Por ejemplo: pedido de supresión recibido por email el 28/11/2026." />
              {error && <FieldError>{error}</FieldError>}
            </Field>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild><Button type="button" variant="outline" disabled={pending}>Cancelar</Button></ResponsiveDialogClose>
            <Button type="submit" variant="destructive" disabled={pending || reason.trim().length < 5}>{pending && <Spinner />}Suprimir datos</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

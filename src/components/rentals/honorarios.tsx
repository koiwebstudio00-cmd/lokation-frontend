"use client";
import Form from "next/form";
import { useActionState } from "react";
import { toast } from "sonner";
import { DialogoOperacion } from "./dialogo-operacion";
import { guardarHonorarios } from "@/actions/ficha-alquiler";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldLabel,
  FieldGroup,
  FieldDescription,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
export function Honorarios({
  id,
  actual,
  categorias,
}: {
  id: string;
  actual?: string | null;
  categorias: { id: string; name: string; percentage: string }[];
}) {
  const [state, action, pending] = useActionState(
    async (_: { error?: string }, data: FormData) => {
      const r = await guardarHonorarios(id, data);
      if (r.success) toast.success("Honorarios guardados");
      return { error: r.error };
    },
    { error: undefined },
  );
  return (
    <DialogoOperacion
      titulo="Honorarios"
      descripcion="La categoría propone la comisión de los próximos contratos."
    >
      <Form action={action}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="categoria">
              Categoría de la propiedad
            </FieldLabel>
            <NativeSelect
              id="categoria"
              name="categoria"
              defaultValue={actual ?? ""}
            >
              <NativeSelectOption value="">Sin categoría</NativeSelectOption>
              {categorias.map((c) => (
                <NativeSelectOption key={c.id} value={c.id}>
                  {c.name} · {c.percentage} %
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Button disabled={pending}>Asignar categoría</Button>
        </FieldGroup>
      </Form>
      <Form action={action}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="categoria-nueva">Nueva categoría</FieldLabel>
            <Input
              id="categoria-nueva"
              name="nombre"
              required
              maxLength={120}
            />
            <FieldDescription>
              Disponible para toda la inmobiliaria.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="porcentaje">Porcentaje</FieldLabel>
            <Input
              id="porcentaje"
              name="porcentaje"
              required
              type="number"
              min="0"
              max="100"
              step=".01"
            />
          </Field>
          <Button variant="outline" disabled={pending}>
            Crear categoría
          </Button>
        </FieldGroup>
      </Form>
      {state.error && <FieldError>{state.error}</FieldError>}
    </DialogoOperacion>
  );
}

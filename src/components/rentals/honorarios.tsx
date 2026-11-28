"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { guardarHonorarios } from "@/actions/ficha-alquiler";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

type State = { error?: string };

/** Categoría de honorarios de la propiedad, dentro de «Editar» de la tarjeta Propiedad. */
export function Honorarios({ id, actual, categorias }: {
  id: string;
  actual?: string | null;
  categorias: { id: string; name: string; percentage: string }[];
}) {
  const save = (message: string) => async (_: State, data: FormData): Promise<State> => {
    const result = await guardarHonorarios(id, data);
    if (result.success) {
      toast.success(message);
      return {};
    }
    return { error: result.error ?? "No pudimos guardar los honorarios." };
  };
  const [assigned, assign, assigning] = useActionState(save("Categoría asignada"), {});
  const [created, create, creating] = useActionState(save("Categoría creada"), {});
  return (
    <FieldSet>
      <FieldLegend>Honorarios</FieldLegend>
      <FieldDescription>La categoría propone la comisión de los próximos contratos de la propiedad.</FieldDescription>
      <form action={assign}>
        <FieldGroup>
          <Field data-invalid={Boolean(assigned.error) || undefined}>
            <FieldLabel htmlFor="categoria">Categoría</FieldLabel>
            <NativeSelect id="categoria" name="categoria" defaultValue={actual ?? ""} className="w-full">
              <NativeSelectOption value="">Sin categoría</NativeSelectOption>
              {categorias.map((c) => (
                <NativeSelectOption key={c.id} value={c.id}>
                  {c.name} · {Number(c.percentage).toLocaleString("es-AR")} %
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {assigned.error && <FieldError>{assigned.error}</FieldError>}
          </Field>
          <Button type="submit" disabled={assigning} className="h-11 md:h-9 md:w-fit">
            {assigning ? "Guardando…" : "Asignar categoría"}
          </Button>
        </FieldGroup>
      </form>
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button type="button" variant="ghost" className="h-11 w-fit px-0 md:h-9">Crear una categoría nueva</Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="pt-2">
          <form action={create}>
            <FieldGroup>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="categoria-nueva">Nombre</FieldLabel>
                  <Input id="categoria-nueva" name="nombre" required maxLength={120} />
                </Field>
                <Field data-invalid={Boolean(created.error) || undefined}>
                  <FieldLabel htmlFor="porcentaje">Porcentaje</FieldLabel>
                  <Input id="porcentaje" name="porcentaje" required type="number" min="0" max="100" step=".01" />
                  {created.error && <FieldError>{created.error}</FieldError>}
                </Field>
              </div>
              <FieldDescription>Queda disponible para toda la inmobiliaria.</FieldDescription>
              <Button type="submit" variant="outline" disabled={creating} className="h-11 md:h-9 md:w-fit">
                {creating ? "Creando…" : "Crear categoría"}
              </Button>
            </FieldGroup>
          </form>
        </CollapsibleContent>
      </Collapsible>
    </FieldSet>
  );
}

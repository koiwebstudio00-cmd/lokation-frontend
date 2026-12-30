"use client";

import { useCallback, useState, useTransition } from "react";
import { toast } from "sonner";
import { wizardOptions } from "@/actions/nuevo-alquiler";
import { saveTask } from "@/actions/tasks";
import { Combobox, type ComboboxOption } from "@/components/rentals/combobox";
import { useRemoteOptions } from "@/components/rentals/use-remote-options";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PRIORIDADES, type Miembro, type Prioridad, type PropiedadTarea, type Tarea } from "@/lib/tareas";

const CAMPO = "h-11 md:h-9";
const DE_CONSULTA = ["Coordinar visita", "Realizar seguimiento", "Preparar propuesta", "Revisar documentación"];
const opcion = (p: PropiedadTarea): ComboboxOption => ({ value: p.id, label: p.titulo, description: p.direccion ?? undefined });

/** Alta y edición. Con `leadId`, los datos del cliente quedan en la consulta y la tarea lleva un título de la lista. */
export function TaskForm({ task, members, leadId, property, me, onDone }: {
  task?: Tarea; members: Miembro[]; leadId?: string; property?: PropiedadTarea | null; me?: string; onDone: () => void;
}) {
  const [vinculada, vincular] = useState(Boolean(leadId));
  const [prioridad, setPrioridad] = useState<Prioridad>(task?.priority ?? "normal");
  const [error, setError] = useState("");
  const [guardando, start] = useTransition();
  const actual = task?.property ?? property;
  const { options, loading, search } = useRemoteOptions(useCallback(async (q: string) => (await wizardOptions("all-properties", q)).options, []));
  const responsables = vinculada && task?.consulta ? members.filter((m) => m.rol === "admin" || m.id === task.consulta?.lead.assignedTo) : members;
  const elegido = task?.assignedToId ?? (responsables.find((m) => m.id === me) ?? responsables[0])?.id;

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      start(async () => {
        const r = await saveTask(task?.id ?? null, form);
        if (r.error) return setError(r.error);
        toast.success(task ? "Tarea actualizada" : "Tarea creada");
        onDone();
      });
    }}>
      {leadId && <input type="hidden" name="leadId" value={vinculada ? leadId : ""} />}
      <input type="hidden" name="priority" value={prioridad} />
      <FieldGroup>
        {vinculada ? (
          <Field>
            <FieldLabel htmlFor="tarea-titulo">Qué hay que hacer</FieldLabel>
            <NativeSelect id="tarea-titulo" name="title" className={CAMPO} defaultValue={task?.title ?? DE_CONSULTA[0]}>
              {DE_CONSULTA.map((t) => <NativeSelectOption key={t}>{t}</NativeSelectOption>)}
            </NativeSelect>
            <FieldDescription>Los datos del cliente quedan en la consulta.</FieldDescription>
            {task?.consulta && <Button type="button" size="sm" variant="outline" className="h-11 w-fit md:h-8" onClick={() => vincular(false)}>Desvincular de la consulta</Button>}
          </Field>
        ) : (
          <>
            <Field>
              <FieldLabel htmlFor="tarea-titulo">Qué hay que hacer</FieldLabel>
              <Input id="tarea-titulo" name="title" className={CAMPO} required minLength={3} maxLength={160} defaultValue={task?.title} placeholder="Arreglar la canilla de la cocina" />
            </Field>
            <Field>
              <FieldLabel htmlFor="tarea-detalle">Detalle (opcional)</FieldLabel>
              <Textarea id="tarea-detalle" name="description" rows={3} maxLength={5000} defaultValue={task?.description} />
            </Field>
          </>
        )}
        <Field>
          <FieldLabel id="tarea-prioridad">Prioridad</FieldLabel>
          <ToggleGroup type="single" variant="outline" aria-labelledby="tarea-prioridad" className="w-full" value={prioridad} onValueChange={(v) => v && setPrioridad(v as Prioridad)}>
            {(Object.keys(PRIORIDADES) as Prioridad[]).map((p) => <ToggleGroupItem key={p} value={p} className="h-11 flex-1 data-[state=on]:bg-primary/10 data-[state=on]:text-primary md:h-9">{PRIORIDADES[p].label}</ToggleGroupItem>)}
          </ToggleGroup>
        </Field>
        <Field>
          <FieldLabel htmlFor="tarea-propiedad">Propiedad (opcional)</FieldLabel>
          <Combobox id="tarea-propiedad" name="propertyId" title="Propiedad" placeholder="Sin propiedad" searchPlaceholder="Buscar por nombre o dirección…"
            options={actual ? [opcion(actual), ...options.filter((o) => o.value !== actual.id)] : options} defaultValue={actual?.id} loading={loading} onSearchChange={search} />
        </Field>
        <FieldGroup className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="tarea-vence">Para cuándo (opcional)</FieldLabel>
            <Input id="tarea-vence" name="dueDate" type="date" className={CAMPO} defaultValue={task?.dueDate?.slice(0, 10)} />
          </Field>
          {responsables.length > 1 ? (
            <Field>
              <FieldLabel htmlFor="tarea-responsable">Responsable</FieldLabel>
              <NativeSelect id="tarea-responsable" name="assignedToId" className={CAMPO} key={String(vinculada)} defaultValue={elegido}>
                {responsables.map((m) => <NativeSelectOption key={m.id} value={m.id}>{m.nombre}</NativeSelectOption>)}
              </NativeSelect>
            </Field>
          ) : <input type="hidden" name="assignedToId" value={elegido ?? ""} />}
        </FieldGroup>
        {error && <FieldError>{error}</FieldError>}
        <Button type="submit" className="h-11 max-sm:w-full sm:w-fit md:h-9" disabled={guardando || !elegido}>{guardando && <Spinner />}{guardando ? "Guardando…" : "Guardar tarea"}</Button>
      </FieldGroup>
    </form>
  );
}

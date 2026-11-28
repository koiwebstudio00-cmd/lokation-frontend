"use client";

/**
 * Buscador en el servidor (plan §3.3): `Combobox` + `searchRentalOptions`.
 * Con `name`, envía el id elegido en un `<input type="hidden">` para Server Actions.
 */

import { useEffect, useRef, useState } from "react";
import { searchRentalOptions, type RentalOption } from "@/actions/rental-options";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Combobox, type ComboboxOption } from "./combobox";

type Kind = Parameters<typeof searchRentalOptions>[0];

const toOption = (o: RentalOption): ComboboxOption => {
  const [label, ...rest] = o.label.split(" · ");
  return { value: o.id, label, description: rest.join(" · ") || undefined };
};

export function SearchPicker({ id, name, title, kind, initial, optional = false, description, onSelect }: {
  id?: string;
  name: string;
  title: string;
  kind: Kind;
  /** Opción ya elegida (al editar). */
  initial?: RentalOption;
  /** Permite quitar la selección tocando de nuevo la opción elegida. */
  optional?: boolean;
  description?: string;
  onSelect?: (id: string) => void;
}) {
  const fieldId = id ?? `${name}-picker`;
  const [value, setValue] = useState(initial?.id ?? "");
  const [options, setOptions] = useState<ComboboxOption[]>(initial ? [toOption(initial)] : []);
  const [loading, setLoading] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const first = useRef(initial ? toOption(initial) : undefined);

  const load = async (q: string) => {
    const result = await searchRentalOptions(kind, q, 1);
    const next = result.options.map(toOption);
    // La opción inicial puede no venir en la primera página: se conserva para mostrar su nombre.
    const keep = first.current;
    return keep && !next.some((o) => o.value === keep.value) ? [keep, ...next] : next;
  };

  useEffect(() => {
    let active = true;
    load("").then((next) => {
      if (active) {
        setOptions(next);
        setLoading(false);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  const search = (q: string) => {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(async () => {
      setOptions(await load(q));
      setLoading(false);
    }, 300);
  };

  return (
    <Field>
      <FieldLabel htmlFor={fieldId}>{title}</FieldLabel>
      <Combobox
        id={fieldId}
        name={name}
        title={title}
        options={options}
        loading={loading}
        value={value}
        required={!optional}
        placeholder="Buscá y elegí"
        searchPlaceholder="Escribí para buscar…"
        emptyMessage="No hay coincidencias."
        onSearchChange={search}
        onValueChange={(next) => {
          setValue(next);
          onSelect?.(next);
        }}
      />
      {(description || optional) && (
        <FieldDescription>
          {description ?? "Tocá la opción elegida para quitarla."}
        </FieldDescription>
      )}
    </Field>
  );
}

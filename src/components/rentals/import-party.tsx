"use client";

import { useCallback, useEffect, useState } from "react";
import { CircleCheck, Trash2, TriangleAlert, UserRound } from "lucide-react";
import { findMatches, wizardOptions } from "@/actions/nuevo-alquiler";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { PARTY_ROLES, type Party, type PartyRole } from "@/lib/importar-contrato";
import { onlyPercent, personId } from "@/lib/rental-labels";
import { Combobox, type ComboboxOption } from "./combobox";
import { useRemoteOptions } from "./use-remote-options";

const REASONS = { documento: "documento", telefono: "teléfono", nombre: "nombre" } as const;
const ACTIONS: ComboboxOption[] = [{ value: "nuevo", label: "Crear cliente al guardar" }, { value: "omitir", label: "Omitir esta sugerencia" }];
const loadPeople = async (q: string) => (await wizardOptions("client", q)).options;
const details = (m: { dni?: string | null; cuit?: string | null; telefono?: string | null; email?: string | null }) =>
  [personId(m) ?? "Sin DNI", m.telefono, m.email].filter(Boolean).join(" · ");

function Confirm({ id, checked, error, onChange, children }: { id: string; checked: boolean; error?: string; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <Field data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id} className="w-full items-start gap-2 rounded-lg border p-3 font-normal">
        <Checkbox id={id} className="mt-0.5" checked={checked} aria-invalid={Boolean(error)} onCheckedChange={(v) => onChange(v === true)} /> <span>{children}</span>
      </FieldLabel>
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

/** Un participante del contrato: se vincula con una ficha ya cargada, se crea o se omite. */
export function ImportParty({ value: p, onUpdate, onRemove, roles, shared, errors }: {
  value: Party; onUpdate: (key: string, change: Partial<Party>) => void; onRemove: () => void; roles: PartyRole[];
  /** Hay más de un propietario: cada uno lleva su porcentaje. */
  shared: boolean; errors: Record<string, string>;
}) {
  const id = p.key;
  const onChange = useCallback((change: Partial<Party>) => onUpdate(id, change), [id, onUpdate]);
  const people = useRemoteOptions(loadPeople);
  const selected = p.matches.find((m) => m.id === p.choice);
  const existing = p.choice !== "" && p.choice !== "nuevo" && p.choice !== "omitir";
  const deciding = p.choice === "" || p.choice === "nuevo";
  const options = [...ACTIONS, ...p.matches.map((m) => ({ value: m.id, label: m.nombre, description: details(m) })),
    ...people.options.filter((o) => !p.matches.some((m) => m.id === o.value))];

  // Al corregir los datos se vuelve a buscar la ficha.
  const query = JSON.stringify([p.nombre.trim(), p.dni.trim(), p.cuit.trim(), p.telefono.trim()]);
  const [searched, setSearched] = useState(query);
  const searching = p.choice === "nuevo" && searched !== query;
  useEffect(() => {
    if (!searching) return;
    let active = true;
    const timer = setTimeout(async () => {
      const [nombre, dni, cuit, telefono] = JSON.parse(query) as string[];
      const { personas } = await findMatches({ personas: [{ nombre, dni, cuit, telefono }] });
      if (!active) return;
      setSearched(query);
      onChange({ matches: personas[0] ?? [], confirmed: false });
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [searching, query, onChange]);

  const text = (field: "nombre" | "dni" | "cuit" | "telefono" | "email", label: string, props: React.ComponentProps<typeof Input> = {}, className?: string) => (
    <Field className={className} data-invalid={Boolean(errors[`${id}.${field}`]) || undefined}>
      <FieldLabel htmlFor={`${id}-${field}`}>{label}</FieldLabel>
      <Input id={`${id}-${field}`} className="h-11 md:h-9" autoComplete="off" value={p[field]} aria-invalid={Boolean(errors[`${id}.${field}`])}
        onChange={(e) => onChange({ [field]: e.target.value })} {...props} />
      {errors[`${id}.${field}`] && <FieldError>{errors[`${id}.${field}`]}</FieldError>}
    </Field>
  );
  const number = (v?: string | null) => (v ?? "").replace(/\D/g, "").replace(/^0+/, "");

  return (
    <div role="group" aria-label={p.nombre || "Participante"} className="grid min-w-0 gap-4 rounded-lg border bg-muted/40 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <UserRound className="size-5 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden />
        <strong className="min-w-0 flex-1 font-semibold break-words">{p.nombre || "Participante"}{p.dni && ` · ${personId({ dni: p.dni })}`}</strong>
        <Button type="button" variant="ghost" size="icon" className="size-11 md:size-9" aria-label={`Quitar a ${p.nombre || "este participante"}`} onClick={onRemove}><Trash2 /></Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={`${id}-rol`}>Rol</FieldLabel>
          <NativeSelect id={`${id}-rol`} className="h-11 md:h-9" value={p.rol} onChange={(e) => onChange({ rol: e.target.value as PartyRole })}>
            {roles.map((rol) => <NativeSelectOption key={rol} value={rol}>{PARTY_ROLES[rol]}</NativeSelectOption>)}
          </NativeSelect>
        </Field>
        <Field data-invalid={Boolean(errors[`${id}.choice`]) || undefined}>
          <FieldLabel htmlFor={`${id}-cliente`}>Cliente</FieldLabel>
          <Combobox id={`${id}-cliente`} title="Elegí el cliente" placeholder="Elegir cliente" searchPlaceholder="Buscá por nombre o email" required
            options={p.picked && !options.some((o) => o.value === p.choice) ? [...options, { value: p.choice, label: p.picked }] : options}
            loading={people.loading} onSearchChange={people.search} value={p.choice} aria-invalid={Boolean(errors[`${id}.choice`])}
            onValueChange={(choice, option) => onChange({ choice, picked: option?.label ?? "", confirmed: false })} />
          {errors[`${id}.choice`] && <FieldError>{errors[`${id}.choice`]}</FieldError>}
        </Field>
      </div>

      {deciding && !searching && p.matches.length > 0 && (
        <div className="grid min-w-0 gap-2 rounded-lg bg-status-warning-bg p-3 text-sm text-status-warning-fg">
          <strong className="flex items-center gap-2"><TriangleAlert className="size-4 shrink-0" aria-hidden />
            {p.matches.length === 1 ? "Encontramos un cliente similar" : "Encontramos varias fichas posibles"}</strong>
          <p>Verificá la identidad antes de usar una ficha o crear un cliente.</p>
          {p.matches.map((m) => (
            <div key={m.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-current/20 pt-2">
              <div className="min-w-0 break-words">
                <strong>{m.nombre}</strong>
                <p>Coincide el {REASONS[m.reason]} · {details(m)}</p>
              </div>
              <Button type="button" variant="outline" size="sm" className="h-11 text-foreground md:h-8" onClick={() => onChange({ choice: m.id, confirmed: false })}>Usar esta ficha</Button>
            </div>
          ))}
        </div>
      )}

      {existing && (
        <div className="grid min-w-0 gap-3 rounded-lg border bg-card p-3 text-sm">
          <strong className="flex items-center gap-2 text-status-success-fg"><CircleCheck className="size-4 shrink-0" aria-hidden />
            {selected ? `Coincide el ${REASONS[selected.reason]}` : "Ficha seleccionada"}</strong>
          <p className="break-words">{selected ? `${selected.nombre} · ${details(selected)}` : p.picked}</p>
          {selected?.dni && p.dni && number(selected.dni) !== number(p.dni) && (
            <p role="alert" className="font-medium text-destructive">El DNI difiere del contrato. Se conserva el de la ficha.</p>
          )}
          {selected && ((!selected.dni && !selected.cuit) || !selected.telefono) && (
            <>
              <p className="text-muted-foreground">Completá los datos que faltan si los tenés. Lo que ya tiene la ficha se conserva.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {!selected.dni && !selected.cuit && text("dni", "Completar DNI", { inputMode: "numeric" })}
                {!selected.telefono && text("telefono", "Completar teléfono", { type: "tel" })}
              </div>
            </>
          )}
          {selected?.reason !== "documento" && (
            <Confirm id={`${id}-confirma`} checked={p.confirmed} error={errors[`${id}.confirmed`]} onChange={(confirmed) => onChange({ confirmed })}>
              Confirmo que es la misma persona del contrato.
            </Confirm>
          )}
        </div>
      )}

      {p.choice === "nuevo" && (
        <div className="grid gap-4 sm:grid-cols-2">
          {text("nombre", "Nombre completo o razón social", {}, "sm:col-span-2")}
          {text("dni", "DNI", { inputMode: "numeric" })}
          {text("cuit", "CUIT/CUIL (opcional)", { inputMode: "numeric" })}
          {text("telefono", "Teléfono", { type: "tel" })}
          {text("email", "Correo", { type: "email" })}
          {searching ? <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground sm:col-span-2"><Spinner /> Buscando en la cartera…</p>
            : p.matches.length > 0 && !p.matches.some((m) => m.reason === "documento") && (
              <div className="sm:col-span-2">
                <Confirm id={`${id}-confirma`} checked={p.confirmed} error={errors[`${id}.confirmed`]} onChange={(confirmed) => onChange({ confirmed })}>
                  Revisé las coincidencias y confirmo que es otra persona.
                </Confirm>
              </div>
            )}
        </div>
      )}

      {shared && p.rol === "propietario" && p.choice !== "omitir" && (
        <Field className="w-32" data-invalid={Boolean(errors.owners) || undefined}>
          <FieldLabel htmlFor={`${id}-porcentaje`}>Porcentaje</FieldLabel>
          <InputGroup className="h-11 md:h-9">
            <InputGroupInput id={`${id}-porcentaje`} inputMode="decimal" className="text-right tabular-nums" value={p.percentage} onChange={(e) => onChange({ percentage: onlyPercent(e.target.value) })} />
            <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
          </InputGroup>
        </Field>
      )}
    </div>
  );
}

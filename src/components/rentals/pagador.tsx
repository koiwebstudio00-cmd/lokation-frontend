"use client";
import { useState } from "react";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Field,
  FieldLabel,
  FieldGroup,
  FieldError,
} from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { SearchPicker } from "@/components/rentals/search-picker";
import { cambiarFicha } from "@/actions/ficha-alquiler";
import type { Pagador } from "@/lib/fic";

export function CamposPersona({
  prefijo,
  obligatorio = false,
  onValid,
}: {
  prefijo: string;
  obligatorio?: boolean;
  onValid?: (value: boolean) => void;
}) {
  return (
    <FieldGroup
      onInput={(e) => {
        if (!onValid) return;
        const root = e.currentTarget,
          field = (name: string) =>
            root.querySelector<HTMLInputElement>(
              '[name="' + prefijo + name + '"]',
            );
        const cuit = field("cuit")?.value.replaceAll("-", "") ?? "",
          weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
        const digit =
          (11 -
            (weights.reduce((sum, w, i) => sum + w * Number(cuit[i]), 0) %
              11)) %
          11;
        onValid(
          !!field("nombre")?.value.trim() &&
            (!obligatorio ||
              (/^\d{11}$/.test(cuit) && digit === Number(cuit[10]))) &&
            !!field("email")?.validity.valid,
        );
      }}
    >
      {[
        ["nombre", "Nombre"],
        ["dni", "DNI"],
        ["cuit", "CUIT/CUIL"],
        ["email", "Correo electrónico"],
        ["telefono", "Teléfono"],
      ].map(([name, label]) => (
        <Field key={name}>
          <FieldLabel htmlFor={prefijo + name}>{label}</FieldLabel>
          <Input
            id={prefijo + name}
            name={prefijo + name}
            type={name === "email" ? "email" : "text"}
            required={name === "nombre" || (obligatorio && name === "cuit")}
          />
        </Field>
      ))}
    </FieldGroup>
  );
}
export function leerPersona(data: FormData, prefijo: string) {
  return Object.fromEntries(
    ["nombre", "dni", "cuit", "email", "telefono"].map((key) => [
      key,
      String(data.get(prefijo + key) ?? ""),
    ]),
  );
}
export function leerPagador(data: FormData) {
  const mode = data.get("pagador_tipo");
  return mode === "nuevo"
    ? { nueva: leerPersona(data, "pagador_"), relacion: data.get("relacion") }
    : mode === "persona"
      ? { person_id: data.get("pagador_id") }
      : "inquilino";
}
export function CamposPagador({ onValid }: { onValid?: (v: boolean) => void }) {
  const [mode, setMode] = useState("inquilino");
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="pagador_tipo">Quién paga el alquiler</FieldLabel>
        <NativeSelect
          name="pagador_tipo"
          id="pagador_tipo"
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            onValid?.(e.target.value === "inquilino");
          }}
        >
          <NativeSelectOption value="inquilino">
            El inquilino
          </NativeSelectOption>
          <NativeSelectOption value="persona">
            Otra persona de Clientes
          </NativeSelectOption>
          <NativeSelectOption value="nuevo">
            Cargar otra persona
          </NativeSelectOption>
        </NativeSelect>
      </Field>
      {mode === "persona" && (
        <SearchPicker
          kind="client"
          name="pagador_id"
          title="Persona que paga"
          onSelect={(id) => onValid?.(!!id)}
        />
      )}
      {mode === "nuevo" && (
        <>
          <CamposPersona prefijo="pagador_" obligatorio onValid={onValid} />
          <Field>
            <FieldLabel htmlFor="relacion">Relación</FieldLabel>
            <NativeSelect id="relacion" name="relacion">
              {["Familiar", "Empresa", "Garante", "Otra"].map((v) => (
                <NativeSelectOption key={v} value={v.toLowerCase()}>
                  {v}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
        </>
      )}
    </FieldGroup>
  );
}
export function PagadorContrato({
  id,
  rows,
  renter,
}: {
  id: string;
  rows: Pagador[];
  renter: string;
}) {
  const router = useRouter(),
    [busy, setBusy] = useState(false),
    [valid, setValid] = useState(true),
    [error, setError] = useState("");
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quién paga el alquiler</CardTitle>
        <CardDescription>
          Pagador actual · {rows.find((r) => !r.ended_at)?.nombre ?? renter}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form
          action={async (data) => {
            setBusy(true);
            try {
              const res = await cambiarFicha(id, "pagador", leerPagador(data));
              if (res.error) setError(res.error);
              else {
                setError("");
                toast.success("Pagador actualizado");
                router.refresh();
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <FieldGroup>
            <CamposPagador onValid={setValid} />
            {error && <FieldError>{error}</FieldError>}
            <Button disabled={busy || !valid}>Guardar quién paga</Button>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  );
}

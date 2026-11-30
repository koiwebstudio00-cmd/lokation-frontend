"use client";
import { useState, type ReactNode, type FormEvent } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Form from "next/form";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from "@/components/ui/field";

import { SearchPicker } from "@/components/rentals/search-picker";
import { actualizarPagadores } from "@/actions/fic";
import type { Pagador } from "@/lib/fic";

function Formulario({
  guardar,
  children,
  boton,
  titulo,
}: {
  guardar: (data: FormData) => Promise<string>;
  children: ReactNode;
  boton: string;
  titulo?: string;
}) {
  const [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [ok, setOk] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      data = new FormData(form);
    setPending(true);
    setOk(false);
    setError("");
    try {
      const message = await guardar(data);
      setError(message);
      setOk(!message);
      if (
        message.includes("CUIT/CUIL") &&
        form.elements.namedItem("cuit") instanceof HTMLInputElement
      ) {
        const input = form.elements.namedItem("cuit") as HTMLInputElement;
        input.setCustomValidity(message);
        input.reportValidity();
      }
    } catch {
      setError("No se pudo guardar. Podés volver a intentar.");
    } finally {
      setPending(false);
    }
  }
  return (
    <Card>
      {titulo && (
        <CardHeader>
          <CardTitle>{titulo}</CardTitle>
        </CardHeader>
      )}
      <CardContent className={titulo ? undefined : "pt-4"}>
        <Form action="" onSubmit={submit}>
          <FieldGroup className="gap-4">
            {children}
            {error && <FieldError>{error}</FieldError>}
            {ok && (
              <FieldDescription role="status">
                Cambios guardados.
              </FieldDescription>
            )}
            <Button disabled={pending} className="justify-self-start">
              {pending ? "Guardando…" : boton}
            </Button>
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  );
}
export function Pagadores({ id, rows }: { id: string; rows: Pagador[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pagadores habituales</CardTitle>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          {!rows.some((p) => !p.ended_at) && (
            <FieldDescription>Sin pagadores habituales.</FieldDescription>
          )}
          {rows.map((p) => (
            <FieldGroup key={p.id} className="gap-2">
              <Link className="underline" href={"/alquileres/personas/" + p.person_id}>
                {p.nombre}
              </Link>
              {p.ended_at ? (
                <FieldDescription>
                  Vínculo finalizado · {p.motivo}
                </FieldDescription>
              ) : (
                <Formulario
                  guardar={actualizarPagadores.bind(null, id)}
                  boton="Finalizar vínculo"
                >
                  <Input type="hidden" name="vinculo" value={p.id} />
                  <Field>
                    <FieldLabel htmlFor={`motivo-${p.id}`}>
                      Motivo de la corrección
                    </FieldLabel>
                    <Input
                      id={`motivo-${p.id}`}
                      name="motivo"
                      required
                      maxLength={500}
                    />
                  </Field>
                </Formulario>
              )}
            </FieldGroup>
          ))}
          <Formulario
            guardar={actualizarPagadores.bind(null, id)}
            boton="Vincular pagador"
          >
            <SearchPicker
              title="Cliente pagador"
              kind="client"
              name="persona"
            />
          </Formulario>
        </FieldGroup>
      </CardContent>
    </Card>
  );
}
export function ElegirContrato() {
  const [id, setId] = useState("");
  return (
    <FieldGroup className="gap-2">
      <SearchPicker
        title="Contrato del inmueble"
        name="contrato"
        kind="contrato"
        onSelect={setId}
      />
      {id && (
        <Link
          className="underline"
          href={"/alquileres/contratos/" + id}
        >
          Administrar pagadores
        </Link>
      )}
    </FieldGroup>
  );
}

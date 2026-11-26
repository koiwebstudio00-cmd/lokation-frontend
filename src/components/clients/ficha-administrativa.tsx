"use client";
import { useState, type ReactNode, type FormEvent } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Form from "next/form";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select-radix";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldDescription,
  FieldError,
} from "@/components/ui/field";

import { RentalOptionPicker } from "@/components/rentals/option-picker";
import { guardarFicha, actualizarPagadores } from "@/actions/fic";
import type { FichaAdministrativa, Pagador } from "@/lib/fic";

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
export function FichaDatos({
  id,
  detail,
  telefono,
}: {
  id: string;
  detail: FichaAdministrativa;
  telefono: string | null;
}) {
  const p = detail.profile;
  const [same, setSame] = useState(p?.same_phone ?? false);
  const [method, setMethod] = useState(p?.modalidad ?? "");
  return (
    <FieldGroup className="gap-4">
      <Formulario
        guardar={guardarFicha.bind(null, id, "datos")}
        boton="Guardar datos administrativos"
        titulo="Identidad, contacto y liquidación"
      >
        {!p && <FieldDescription>Pendiente de completar</FieldDescription>}
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="fic-dni">DNI</FieldLabel>
            <Input id="fic-dni" name="dni" defaultValue={p?.dni ?? ""} />
          </Field>
          <Field>
            <FieldLabel htmlFor="fic-cuit">CUIT/CUIL</FieldLabel>
            <Input
              id="fic-cuit"
              name="cuit"
              defaultValue={p?.cuit ?? ""}
              onInput={(e) => e.currentTarget.setCustomValidity("")}
            />
          </Field>
        </FieldGroup>
        <Field orientation="horizontal">
          <Checkbox
            id="fic-same-phone"
            name="same_phone"
            checked={same}
            onCheckedChange={(v) => setSame(v === true)}
          />
          <FieldLabel htmlFor="fic-same-phone">
            Usar el teléfono de contacto como WhatsApp{" "}
            {telefono && "(" + telefono + ")"}
          </FieldLabel>
        </Field>
        {!same && (
          <Field>
            <FieldLabel htmlFor="fic-whatsapp">WhatsApp</FieldLabel>
            <Input
              id="fic-whatsapp"
              type="tel"
              name="whatsapp"
              defaultValue={p?.whatsapp ?? ""}
            />
          </Field>
        )}
        <Field>
          <FieldLabel htmlFor="fic-modalidad">Forma de liquidación</FieldLabel>
          <Select
            name="modalidad"
            value={method || "pendiente"}
            onValueChange={(v) => setMethod(v === "pendiente" ? "" : v)}
          >
            <SelectTrigger id="fic-modalidad" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendiente">Pendiente</SelectItem>
              <SelectItem value="efectivo">Efectivo</SelectItem>
              <SelectItem value="transferencia">Transferencia</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        {method === "transferencia" && (
          <FieldGroup className="grid gap-4 md:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="fic-entidad">Entidad bancaria</FieldLabel>
              <Input
                id="fic-entidad"
                required
                name="entidad"
                defaultValue={p?.entidad ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fic-titular">
                Titular de la cuenta
              </FieldLabel>
              <Input
                id="fic-titular"
                required
                name="titular"
                defaultValue={p?.titular ?? ""}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="fic-cuenta">
                Identificador bancario
              </FieldLabel>
              <Input
                id="fic-cuenta"
                required
                name="cuenta"
                defaultValue={p?.cuenta ?? ""}
              />
            </Field>
          </FieldGroup>
        )}
      </Formulario>
      <Formulario
        guardar={guardarFicha.bind(null, id, "inmueble")}
        boton="Vincular inmueble"
        titulo="Relación con el inmueble"
      >
        {detail.relations.map((r) => (
          <FieldDescription key={r.id}>
            {r.titulo} · {r.caracter}
          </FieldDescription>
        ))}
        <RentalOptionPicker
          name="inmueble"
          kind="managed"
          title="Inmueble administrado"
        />
        <Field>
          <FieldLabel htmlFor="fic-caracter">Carácter</FieldLabel>
          <Select name="caracter" defaultValue="titular">
            <SelectTrigger id="fic-caracter" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["titular", "condómino", "apoderado", "heredero"].map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </Formulario>
      <Formulario
        guardar={guardarFicha.bind(null, id, "documento")}
        boton="Adjuntar documento"
        titulo="Documentación privada"
      >
        {detail.documents.map((d) => (
          <FieldDescription key={d.id}>
            <Button asChild variant="link" className="h-auto p-0">
              <Link
                prefetch={false}
                download
                className="underline"
                href={`/clientes/${id}/documentos/${d.id}`}
              >
                {d.nombre}
              </Link>
            </Button>{" "}
            · {d.tipo} ·{" "}
            {detail.relations.find((r) => r.id === d.relation_id)?.titulo ??
              "Persona"}
          </FieldDescription>
        ))}
        <Field>
          <FieldLabel htmlFor="fic-tipo">Tipo</FieldLabel>
          <Select name="tipo" defaultValue="identidad">
            <SelectTrigger id="fic-tipo" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["identidad", "legitimación", "ingresos"].map((v) => (
                <SelectItem key={v} value={v}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="fic-relacion">Respalda a</FieldLabel>
          <Select name="relacion" defaultValue="persona">
            <SelectTrigger id="fic-relacion" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="persona">Persona</SelectItem>
              {detail.relations.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.titulo} · {r.caracter}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="fic-archivo">
            Archivo privado (PDF o imagen, hasta 4 MB)
          </FieldLabel>
          <Input
            id="fic-archivo"
            required
            type="file"
            name="archivo"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
          />
        </Field>
      </Formulario>
    </FieldGroup>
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
              <Link className="underline" href={"/clientes/" + p.person_id}>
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
            <RentalOptionPicker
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
      <RentalOptionPicker
        title="Contrato del inmueble"
        name="contrato"
        kind="contrato"
        onSelect={setId}
      />
      {id && (
        <Link
          className="underline"
          href={"/alquileres/contratos/" + id + "/pagadores"}
        >
          Administrar pagadores
        </Link>
      )}
    </FieldGroup>
  );
}

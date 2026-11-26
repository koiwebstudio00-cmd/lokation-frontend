"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Form from "next/form";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import {
  Field,
  FieldLabel,
  FieldGroup,
  FieldError,
} from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";
import { RentalOptionPicker } from "./option-picker";
import {
  CamposPersona,
  CamposPagador,
  leerPersona,
  leerPagador,
} from "./pagador";
import { datosInmueble } from "@/actions/ficha-alquiler";
import {
  createRentalContract,
  type ContractFormState,
} from "@/actions/rental-contracts";

export function NuevoContrato({
  initial,
}: {
  initial?: { id: string; label: string };
}) {
  const [step, setStep] = useState(0),
    [property, setProperty] = useState(initial?.id ?? ""),
    [owner, setOwner] = useState(""),
    [ownerLabel, setOwnerLabel] = useState("");
  const [loaded, setLoaded] = useState(""),
    [withoutOwners, setWithoutOwners] = useState(false),
    [confirm, setConfirm] = useState(false),
    [loadError, setLoadError] = useState("");
  const [renter, setRenter] = useState(""),
    [newRenter, setNewRenter] = useState(false),
    [guarantors, setGuarantors] = useState<number[]>([]),
    [payerOK, setPayerOK] = useState(true);
  const [start, setStart] = useState(""),
    [frequency, setFrequency] = useState("3"),
    [method, setMethod] = useState("sin_actualizacion"),
    [fee, setFee] = useState("0");
  const form = useRef<HTMLFormElement>(null),
    nextKey = useRef(0);
  useEffect(() => {
    let current = true;
    if (property)
      datosInmueble(property)
        .then((r) => {
          if (!current) return;
          const contact = r.owners.find((o) => o.contact);
          setOwner(contact?.person_id ?? "");
          setOwnerLabel(contact?.nombre ?? "");
          setWithoutOwners(!r.owners.length);
          setFee(r.fee ?? "0");
          setConfirm(false);
          setLoaded(property);
          setLoadError("");
        })
        .catch(() => {
          if (current) setLoadError("No se pudo consultar la titularidad.");
        });
    return () => {
      current = false;
    };
  }, [property]);
  const first = start
    ? new Date(
        Date.UTC(
          Number(start.slice(0, 4)),
          Number(start.slice(5, 7)) - 1 + Number(frequency),
          1,
        ),
      )
        .toISOString()
        .slice(0, 7)
    : "";
  const [state, action, pending] = useActionState(
    async (prev: ContractFormState, data: FormData) => {
      const options = {
        payer: leerPagador(data),
        guarantor_ids: guarantors
          .map((i) => data.get("garante_" + i))
          .filter(Boolean),
        ...(newRenter
          ? { nuevo_inquilino: leerPersona(data, "inquilino_") }
          : {}),
        ...(withoutOwners
          ? {
              titularidad: {
                effective_date: start,
                shares: [
                  {
                    person_id: owner,
                    percentage: 100,
                    contact: true,
                    capacity: "titular",
                  },
                ],
              },
            }
          : {}),
        ...(data.get("deposito") ? { deposito: data.get("deposito") } : {}),
        condiciones: {
          effective_period: start.slice(0, 7),
          commission_rate: fee,
          commission_basis: "alquiler_cobrado",
          adjustment_method: method,
          frequency_months:
            method === "sin_actualizacion" ? null : Number(frequency),
          first_adjustment_period:
            method === "sin_actualizacion" ? null : data.get("primer_ajuste"),
          fixed_percent: method === "fijo" ? data.get("porcentaje_fijo") : null,
          note: "Condiciones iniciales del contrato",
        },
      };
      data.set("opciones", JSON.stringify(options));
      return createRentalContract(prev, data);
    },
    {},
  );
  function next() {
    const inputs = form.current?.querySelectorAll<HTMLInputElement>(
      `[data-step="${step}"] input:not([type=hidden])`,
    );
    if (inputs && Array.from(inputs).some((input) => !input.reportValidity()))
      return;
    setStep(step + 1);
  }
  return (
    <Card>
      <CardHeader>
        <CardDescription>Paso {step + 1} de 3</CardDescription>
        <CardTitle>{["Propiedad", "Personas", "Condiciones"][step]}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form ref={form} action={action}>
          <FieldGroup>
            <section data-step="0" hidden={step !== 0}>
              <FieldGroup>
                <RentalOptionPicker
                  name="property_id"
                  title="Propiedad"
                  kind="property"
                  initial={initial}
                  onSelect={(id) => {
                    setProperty(id);
                    setLoaded("");
                  }}
                />
                {loaded === property && property && (
                  <>
                    <RentalOptionPicker
                      key={loaded}
                      name="owner_person_id"
                      title="Propietario contractual"
                      kind="propietario"
                      initial={
                        ownerLabel
                          ? { id: owner, label: ownerLabel }
                          : undefined
                      }
                      onSelect={setOwner}
                    />
                    {withoutOwners && (
                      <Field orientation="horizontal">
                        <Checkbox
                          id="declarar"
                          checked={confirm}
                          onCheckedChange={(v) => setConfirm(v === true)}
                        />
                        <FieldLabel htmlFor="declarar">
                          Registrar al propietario elegido como titular del 100
                          % e interlocutor desde el inicio
                        </FieldLabel>
                      </Field>
                    )}
                  </>
                )}
                {loadError && <FieldError>{loadError}</FieldError>}
              </FieldGroup>
            </section>
            <section data-step="1" hidden={step !== 1}>
              <FieldGroup>
                <Field orientation="horizontal">
                  <Checkbox
                    id="persona-nueva"
                    checked={newRenter}
                    onCheckedChange={(v) => setNewRenter(v === true)}
                  />
                  <FieldLabel htmlFor="persona-nueva">
                    Cargar inquilino nuevo
                  </FieldLabel>
                </Field>
                {newRenter ? (
                  <CamposPersona prefijo="inquilino_" />
                ) : (
                  <RentalOptionPicker
                    name="tenant_person_id"
                    title="Inquilino"
                    kind="inquilino"
                    onSelect={setRenter}
                  />
                )}
                {guarantors.map((i) => (
                  <FieldGroup key={i}>
                    <RentalOptionPicker
                      name={"garante_" + i}
                      title="Garante"
                      kind="client"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        setGuarantors(guarantors.filter((g) => g !== i))
                      }
                    >
                      Quitar garante
                    </Button>
                  </FieldGroup>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setGuarantors([...guarantors, nextKey.current++])
                  }
                >
                  Agregar garante
                </Button>
                <CamposPagador onValid={setPayerOK} />
              </FieldGroup>
            </section>
            <section data-step="2" hidden={step !== 2}>
              <FieldGroup className="sm:grid sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="importe">Alquiler mensual</FieldLabel>
                  <Input
                    required={step === 2}
                    type="number"
                    min=".01"
                    step=".01"
                    name="monthly_rent"
                    id="importe"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="moneda">Moneda</FieldLabel>
                  <NativeSelect name="currency" id="moneda">
                    <NativeSelectOption>ARS</NativeSelectOption>
                    <NativeSelectOption>USD</NativeSelectOption>
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="inicio">Inicio</FieldLabel>
                  <Input
                    type="date"
                    required={step === 2}
                    id="inicio"
                    name="start_date"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="fin">Fin</FieldLabel>
                  <Input
                    type="date"
                    required={step === 2}
                    id="fin"
                    name="end_date"
                    min={start}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="dia">Día de vencimiento</FieldLabel>
                  <Input
                    type="number"
                    required
                    id="dia"
                    name="due_day"
                    min="1"
                    max="28"
                    defaultValue="10"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="comision">Comisión (%)</FieldLabel>
                  <Input
                    type="number"
                    id="comision"
                    min="0"
                    max="100"
                    step=".01"
                    required
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="deposito">Depósito</FieldLabel>
                  <Input
                    id="deposito"
                    name="deposito"
                    type="number"
                    min=".01"
                    step=".01"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="metodo">Actualización</FieldLabel>
                  <NativeSelect
                    id="metodo"
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                  >
                    {Object.entries({
                      sin_actualizacion: "Sin actualización",
                      ICL: "ICL",
                      IPC: "IPC",
                      manual: "Manual",
                      fijo: "Porcentaje fijo",
                      otro: "Otro",
                    }).map(([k, v]) => (
                      <NativeSelectOption key={k} value={k}>
                        {v}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                {method !== "sin_actualizacion" && (
                  <>
                    <Field>
                      <FieldLabel htmlFor="frecuencia">
                        Frecuencia en meses
                      </FieldLabel>
                      <Input
                        id="frecuencia"
                        type="number"
                        min="1"
                        max="36"
                        value={frequency}
                        onChange={(e) => setFrequency(e.target.value)}
                        required
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="ajuste">Primer ajuste</FieldLabel>
                      <Input
                        key={first}
                        id="ajuste"
                        name="primer_ajuste"
                        type="month"
                        required
                        defaultValue={first}
                      />
                    </Field>
                  </>
                )}
                {method === "fijo" && (
                  <Field>
                    <FieldLabel htmlFor="fijo">Porcentaje fijo</FieldLabel>
                    <Input
                      id="fijo"
                      name="porcentaje_fijo"
                      type="number"
                      min="0"
                      step=".01"
                      required
                    />
                  </Field>
                )}
              </FieldGroup>
            </section>
            {state.error && <FieldError>{state.error}</FieldError>}
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => setStep(step - 1)}
              >
                Volver
              </Button>
            )}
            {step < 2 ? (
              <Button
                type="button"
                onClick={next}
                disabled={
                  step === 0
                    ? !owner ||
                      loaded !== property ||
                      (withoutOwners && !confirm)
                    : (!newRenter && !renter) || !payerOK
                }
              >
                Continuar
              </Button>
            ) : (
              <Button disabled={pending}>
                {pending ? "Guardando…" : "Crear contrato"}
              </Button>
            )}
          </FieldGroup>
        </Form>
      </CardContent>
    </Card>
  );
}

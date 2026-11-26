"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { cuentaParaOperacion } from "@/actions/cartera-alquiler";
import { RentalOptionPicker } from "./option-picker";
import { PaymentForm } from "./charges";
import {
  AdjustmentForm,
  SettlementActions,
  SettlementForm,
} from "./financials";
import { ContractTransition } from "./contract-transition";
import { periodo } from "@/lib/rental-labels";
import { contractAmount } from "@/lib/rental-contracts";
import { EditorSolicitud } from "./solicitud-editor";
const labels: Record<string, string> = {
  cobro_vencido: "Registrar cobro",
  solicitud_urgente: "Abrir",
  solicitud_sin_responder: "Responder",
  ajuste_pendiente: "Aplicar ajuste",
  pago_propietario_pendiente: "Registrar pago",
  contrato_sin_activar: "Revisar",
};
export function Cobrar({
  initial,
  cargo,
  tipo = "cobro_vencido",
}: {
  initial?: string | null;
  cargo?: string;
  tipo?: string;
}) {
  const [open, setOpen] = useState(false),
    [id, setId] = useState(initial ?? ""),
    [selected, setSelected] = useState(cargo ?? "");
  const [data, setData] = useState<Awaited<
      ReturnType<typeof cuentaParaOperacion>
    > | null>(null),
    [error, setError] = useState(""),
    [key, setKey] = useState("");
  useEffect(() => {
    let current = true;
    if (open && id && !tipo.startsWith("solicitud"))
      cuentaParaOperacion(id)
        .then((result) => {
          if (current) {
            setData(result);
            setSelected(
              cargo ??
                result.charges.find((c) => Number(c.balance) > 0)?.id ??
                "",
            );
            setKey(crypto.randomUUID());
          }
        })
        .catch(() => {
          if (current) setError("No se pudo cargar la cuenta del contrato.");
        });
    return () => {
      current = false;
    };
  }, [id, cargo, open, tipo]);
  const charge = data?.charges.find((c) => c.id === selected),
    settlement = data?.settlements.find(
      (s) => s.chargeId === cargo && s.status !== "cancelada",
    );
  if (tipo === "solicitud_urgente")
    return (
      <Button asChild variant="outline">
        <Link href={"/alquileres/solicitudes/" + cargo}>Abrir</Link>
      </Button>
    );
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        setData(null);
        setError("");
      }}
    >
      <DialogTrigger asChild>
        <Button variant={cargo ? "outline" : "default"}>{labels[tipo]}</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{labels[tipo]}</DialogTitle>
          <DialogDescription>
            {data?.contract.property.titulo ??
              (tipo === "solicitud_sin_responder"
                ? "Respuesta al cliente"
                : "Seleccioná el contrato para consultar su cuenta.")}
          </DialogDescription>
        </DialogHeader>
        {tipo === "solicitud_sin_responder" ? (
          <EditorSolicitud id={cargo} />
        ) : (
          <>
            {!initial && (
              <RentalOptionPicker
                kind="contrato"
                title="Contrato o inquilino"
                name="contrato"
                onSelect={(v) => {
                  setData(null);
                  setId(v);
                  setError("");
                }}
              />
            )}
            {error && <FieldError>{error}</FieldError>}
            {id && !data && !error && <Skeleton className="h-24" />}
            {data && tipo === "cobro_vencido" && (
              <>
                {!cargo && (
                  <Field>
                    <FieldLabel htmlFor="cargo-cobro">
                      Período y concepto
                    </FieldLabel>
                    <NativeSelect
                      id="cargo-cobro"
                      value={selected}
                      onChange={(e) => {
                        setSelected(e.target.value);
                        setKey(crypto.randomUUID());
                      }}
                    >
                      {data.charges
                        .filter((c) => Number(c.balance) > 0)
                        .map((c) => (
                          <NativeSelectOption key={c.id} value={c.id}>
                            {periodo(c.period)} · {c.concept} · {c.currency}{" "}
                            {contractAmount(c.balance)}
                          </NativeSelectOption>
                        ))}
                    </NativeSelect>
                  </Field>
                )}
                {charge ? (
                  <PaymentForm
                    key={key}
                    contractId={id}
                    chargeId={charge.id}
                    idempotencyKey={key}
                    onSaved={() => setOpen(false)}
                  />
                ) : (
                  <p>Este contrato no tiene cargos pendientes.</p>
                )}
              </>
            )}
            {data &&
              tipo === "pago_propietario_pendiente" &&
              (settlement ? (
                <SettlementActions contractId={id} id={settlement.id} />
              ) : (
                charge && <SettlementForm contractId={id} charge={charge} />
              ))}
            {data && tipo === "contrato_sin_activar" && (
              <ContractTransition id={id} transition="activate" />
            )}
            {data && tipo === "ajuste_pendiente" && (
              <AdjustmentForm contractId={id} terms={data.terms} />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { saveReceiptSettings, type ReceiptSettingsState } from "@/actions/recibos";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export type ReceiptSettings = { razon_social: string | null; cuit: string | null };

export function ReceiptSettingsForm({ settings }: { settings: ReceiptSettings }) {
  const [state, action, pending] = useActionState<ReceiptSettingsState, FormData>(saveReceiptSettings, {});
  const badCuit = Boolean(state.error?.includes("CUIT"));
  useEffect(() => {
    if (state.saved) toast.success("Datos de los recibos guardados");
  }, [state]);
  return (
    <form onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); startTransition(() => action(form)); }}>
      <Card>
        <CardContent className="pt-6">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="recibo-razon">Razón social</FieldLabel>
              <Input id="recibo-razon" name="razon_social" maxLength={160} defaultValue={settings.razon_social ?? ""} className="h-11 md:h-9" />
              <FieldDescription>Si es igual al nombre de la inmobiliaria, dejala vacía.</FieldDescription>
            </Field>
            <Field data-invalid={badCuit || undefined}>
              <FieldLabel htmlFor="recibo-cuit">CUIT</FieldLabel>
              <Input id="recibo-cuit" name="cuit" inputMode="numeric" maxLength={13} placeholder="30-12345678-9" className="h-11 md:h-9"
                defaultValue={settings.cuit?.replace(/^(\d{2})(\d{8})(\d)$/, "$1-$2-$3") ?? ""} aria-invalid={badCuit || undefined} />
            </Field>
            {state.error && <FieldError>{state.error}</FieldError>}
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <Button type="submit" className="h-11 md:h-9" disabled={pending}>{pending && <Spinner />}{pending ? "Guardando…" : "Guardar"}</Button>
        </CardFooter>
      </Card>
    </form>
  );
}

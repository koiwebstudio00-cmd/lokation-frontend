"use client";

import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useActionState } from "react";
import { answerRentalInquiry } from "@/actions/rental-inquiries";
import { Button } from "@/components/ui/button";

export function InquiryResponse({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(answerRentalInquiry.bind(null, id), {});
  if (status === "resuelta") return null;
  return <Form action={action} className="mt-3 grid gap-2 border-t pt-3">
    <Label className="text-sm">Respuesta<Textarea name="response" required minLength={5} maxLength={5000} rows={3}
      className="mt-1" /></Label>
    <Label className="text-sm">Nuevo estado<NativeSelect name="status" defaultValue="en_gestion"
      className="mt-1">
      <NativeSelectOption value="en_gestion">En gestión</NativeSelectOption><NativeSelectOption value="resuelta">Resuelta</NativeSelectOption>
    </NativeSelect></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    {state.success && <p role="status" className="text-sm">{state.success}</p>}
    <Button disabled={pending}>{pending ? "Guardando…" : "Registrar respuesta"}</Button>
  </Form>;
}

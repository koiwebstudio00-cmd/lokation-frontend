"use client";

import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useActionState } from "react";
import { portalAccept, portalForgotPassword, portalInquiry, portalLogin, portalResetPassword } from "@/actions/rental-portal";
import { Button } from "@/components/ui/button";

export function PortalLoginForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(portalLogin.bind(null, slug), {});
  return <Form action={action} className="space-y-4">
    <Label className="block text-sm">Correo electrónico<Input name="email" type="email" autoComplete="email" required
      className="mt-1" /></Label>
    <Label className="block text-sm">Contraseña<Input name="password" type="password" autoComplete="current-password" required
      className="mt-1" /></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    <Button disabled={pending} className="w-full">{pending ? "Ingresando…" : "Ingresar"}</Button>
  </Form>;
}

export function PortalAcceptForm({ slug, token }: { slug: string; token: string }) {
  const [state, action, pending] = useActionState(portalAccept.bind(null, slug, token), {});
  return <Form action={action} className="space-y-4">
    <Label className="block text-sm">Contraseña de acceso<Input name="password" type="password"
      autoComplete="new-password" minLength={10} required className="mt-1" /></Label>
    <p className="text-xs text-muted-foreground">Si ya tenés una cuenta del portal con este correo, ingresá su contraseña actual.</p>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    <Button disabled={pending} className="w-full">{pending ? "Activando…" : "Activar acceso"}</Button>
  </Form>;
}

export function PortalInquiryForm({ slug, contractId, onSuccess }: { slug: string; contractId: string; onSuccess?: () => void }) {
  const [state, action, pending] = useActionState(async (previous: Awaited<ReturnType<typeof portalInquiry>>, form: FormData) => {
    const result = await portalInquiry(slug, contractId, previous, form);
    if (result.success) onSuccess?.();
    return result;
  }, {});
  return <Form action={action} className="grid gap-3">
    <Label className="text-sm">Tipo<NativeSelect name="category" className="mt-1">
      <NativeSelectOption value="consulta">Consulta</NativeSelectOption><NativeSelectOption value="reclamo">Queja o reclamo</NativeSelectOption>
    </NativeSelect></Label>
    <Label className="text-sm">Asunto<Input name="title" minLength={5} maxLength={160} required
      className="mt-1" /></Label>
    <Label className="text-sm">Detalle<Textarea name="description" minLength={10} maxLength={5000} required rows={4}
      className="mt-1" /></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    {state.success && <p role="status" className="text-sm">{state.success}</p>}
    <Button disabled={pending}>{pending ? "Enviando…" : "Enviar a la inmobiliaria"}</Button>
  </Form>;
}

export function PortalForgotForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(portalForgotPassword.bind(null, slug), {});
  return <Form action={action} className="space-y-4">
    <Label className="block text-sm">Correo electrónico<Input name="email" type="email" autoComplete="email" required
      className="mt-1" /></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    {state.success && <p role="status" className="text-sm">{state.success}</p>}
    {state.devUrl && <a className="text-sm underline" href={state.devUrl}>Enlace local de restablecimiento</a>}
    <Button disabled={pending} className="w-full">{pending ? "Enviando…" : "Enviar enlace"}</Button>
  </Form>;
}

export function PortalResetForm({ slug, token }: { slug: string; token: string }) {
  const [state, action, pending] = useActionState(portalResetPassword.bind(null, slug, token), {});
  return <Form action={action} className="space-y-4">
    <Label className="block text-sm">Contraseña nueva<Input name="password" type="password" autoComplete="new-password"
      minLength={10} required className="mt-1" /></Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    <Button disabled={pending} className="w-full">{pending ? "Guardando…" : "Cambiar contraseña"}</Button>
  </Form>;
}

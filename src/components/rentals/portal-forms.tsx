"use client";

import { useActionState } from "react";
import { toast } from "sonner";
import { portalAccept, portalForgotPassword, portalLogin, portalResetPassword, type PortalState } from "@/actions/rental-portal";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

function Password({ id, label, autoComplete, minLength, error, description }: {
  id: string; label: string; autoComplete: string; minLength?: number; error?: string; description?: string;
}) {
  return (
    <Field data-invalid={Boolean(error) || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} name="password" type="password" autoComplete={autoComplete} minLength={minLength} required aria-invalid={Boolean(error) || undefined} />
      {description && <FieldDescription>{description}</FieldDescription>}
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

export function PortalLoginForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(portalLogin.bind(null, slug), {});
  return (
    <form action={action}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="portal-email">Correo electrónico</FieldLabel>
          <Input id="portal-email" name="email" type="email" autoComplete="email" required />
        </Field>
        <Password id="portal-password" label="Contraseña" autoComplete="current-password" error={state.error} />
        <Button type="submit" disabled={pending} className="h-11 w-full">{pending ? "Ingresando…" : "Ingresar"}</Button>
      </FieldGroup>
    </form>
  );
}

export function PortalAcceptForm({ slug, token }: { slug: string; token: string }) {
  const [state, action, pending] = useActionState(portalAccept.bind(null, slug, token), {});
  return (
    <form action={action}>
      <FieldGroup>
        <Password id="portal-accept" label="Contraseña de acceso" autoComplete="new-password" minLength={10} error={state.error}
          description="Al menos 10 caracteres. Si ya tenés una cuenta del portal con este correo, ingresá su contraseña actual." />
        <Button type="submit" disabled={pending} className="h-11 w-full">{pending ? "Activando…" : "Activar acceso"}</Button>
      </FieldGroup>
    </form>
  );
}

export function PortalForgotForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(async (prev: PortalState, form: FormData) => {
    const result = await portalForgotPassword(slug, prev, form);
    if (result.success) toast.success(result.success);
    return result;
  }, {});
  return (
    <form action={action}>
      <FieldGroup>
        <Field data-invalid={Boolean(state.error) || undefined}>
          <FieldLabel htmlFor="portal-forgot">Correo electrónico</FieldLabel>
          <Input id="portal-forgot" name="email" type="email" autoComplete="email" required aria-invalid={Boolean(state.error) || undefined} />
          <FieldDescription>Te enviamos un enlace para elegir una contraseña nueva.</FieldDescription>
          {state.error && <FieldError>{state.error}</FieldError>}
        </Field>
        {state.devUrl && (
          <FieldDescription>
            <a href={state.devUrl}>Enlace local de restablecimiento</a>
          </FieldDescription>
        )}
        <Button type="submit" disabled={pending} className="h-11 w-full">{pending ? "Enviando…" : "Enviar enlace"}</Button>
      </FieldGroup>
    </form>
  );
}

export function PortalResetForm({ slug, token }: { slug: string; token: string }) {
  const [state, action, pending] = useActionState(portalResetPassword.bind(null, slug, token), {});
  return (
    <form action={action}>
      <FieldGroup>
        <Password id="portal-reset" label="Contraseña nueva" autoComplete="new-password" minLength={10} error={state.error}
          description="Al menos 10 caracteres." />
        <Button type="submit" disabled={pending} className="h-11 w-full">{pending ? "Guardando…" : "Cambiar contraseña"}</Button>
      </FieldGroup>
    </form>
  );
}

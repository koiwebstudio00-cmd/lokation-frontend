"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { inviteRentalPerson, revokeRentalPerson } from "@/actions/rental-portal-admin";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription } from "@/components/ui/field";

type Access = { active: boolean; account: { email: string } } | null;

function Confirm({ trigger, title, description, action, actionLabel, destructive, disabled, onConfirm }: {
  trigger: string; title: string; description: string; action: string; actionLabel: string;
  destructive?: boolean; disabled?: boolean; onConfirm: () => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant={destructive ? "outline" : "default"} disabled={disabled} className={destructive ? "h-11 text-destructive md:h-9" : "h-11 md:h-9"}>
          {trigger}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={pending}
            onClick={() => start(async () => { if (await onConfirm()) setOpen(false); })}
          >
            {pending ? `${action}…` : actionLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PortalAccess({ personId, email, access, pending }: {
  personId: string; email: string | null; pending?: boolean; access: Access;
}) {
  const [invited, setInvited] = useState(false);
  const waiting = !access?.active && (pending || invited);
  const invite = async () => {
    const result = await inviteRentalPerson(personId, {});
    if (result.error) {
      toast.error(result.error);
      return false;
    }
    setInvited(true);
    const devUrl = result.devUrl;
    toast.success(result.success ?? "Invitación enviada", devUrl
      ? { description: "Enlace de desarrollo local.", action: { label: "Abrir enlace", onClick: () => window.open(devUrl, "_blank") } }
      : { description: email ? `Se envió a ${email}.` : undefined });
    return true;
  };
  const revoke = async () => {
    const result = await revokeRentalPerson(personId, {});
    if (result.error) {
      toast.error(result.error);
      return false;
    }
    toast.success(result.success ?? "Acceso revocado");
    return true;
  };
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1.5">
          <CardTitle>Acceso al portal</CardTitle>
          <CardDescription>Requiere un contrato vigente. La persona ve solo sus contratos y lo que se comparte con ella.</CardDescription>
        </div>
        {access?.active ? <Badge variant="success">Activo</Badge> : waiting ? <Badge variant="info">Invitación pendiente</Badge> : <Badge variant="outline">Sin invitar</Badge>}
      </CardHeader>
      <CardContent>
        <Field>
          <FieldDescription className="break-words">
            {access?.active ? `Ingresa con ${access.account.email}.` : email ? `La invitación se envía a ${email}.` : "Agregá un correo a la persona antes de invitarla."}
          </FieldDescription>
        </Field>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Confirm
          trigger={access?.active || waiting ? "Reenviar invitación" : "Invitar al portal"}
          title={access?.active || waiting ? "¿Reenviar la invitación?" : "¿Invitar al portal?"}
          description={`Se enviará un enlace de acceso a ${email ?? "su correo"}.`}
          action="Enviando"
          actionLabel="Enviar invitación"
          disabled={!email}
          onConfirm={invite}
        />
        {access?.active && (
          <Confirm
            trigger="Revocar acceso"
            title="¿Revocar el acceso?"
            description="La persona deja de poder ingresar al portal de esta inmobiliaria."
            action="Revocando"
            actionLabel="Revocar acceso"
            destructive
            onConfirm={revoke}
          />
        )}
      </CardFooter>
    </Card>
  );
}

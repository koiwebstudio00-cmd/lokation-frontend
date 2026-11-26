"use client";

import { Card } from "@/components/ui/card";
import {DialogoOperacion} from "./dialogo-operacion";
import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import Link from "next/link";
import { useActionState } from "react";
import { inviteRentalPerson, revokeRentalPerson } from "@/actions/rental-portal-admin";
import { Button } from "@/components/ui/button";

export function PortalAccess({ personId, email, access,pending }: { personId: string; email: string | null;
  pending?:boolean; access: { active: boolean; account: { email: string } } | null }) {
  const [invited, invite, inviting] = useActionState(inviteRentalPerson.bind(null, personId), {});
  const [revoked, revoke, revoking] = useActionState(revokeRentalPerson.bind(null, personId), {});
  return <Card className="space-y-3 p-5">
    <h2 className="font-semibold">Acceso al portal</h2>
    <p className="text-sm text-muted-foreground">La invitación requiere un contrato vigente. La persona verá sólo sus contratos y los datos compartidos con su perfil.</p>
    <p className="text-sm">Estado: {access?.active ? `Activo · ${access.account.email}` : pending || invited.success ? "Invitación pendiente" : "Sin invitar"}</p>
    {!email && <p className="text-sm text-destructive">Agregá un correo a la ficha antes de invitarla.</p>}
    <div className="flex flex-wrap gap-2">
      <DialogoOperacion titulo={pending?"Reenviar invitación":"Invitar al portal"} descripcion="Se enviará un enlace de acceso al correo de esta persona." confirmar><Form action={invite}><Button disabled={!email || inviting} type="submit">{inviting ? "Enviando…" : access?.active ? "Reenviar invitación" : "Invitar al portal"}</Button></Form></DialogoOperacion>
      {access?.active && <DialogoOperacion titulo="Revocar acceso" descripcion="La persona perderá el acceso al portal de esta inmobiliaria." confirmar><Form action={revoke}><Button disabled={revoking} type="submit" variant="destructive">Confirmar revocación</Button></Form></DialogoOperacion>}
    </div>
    {invited.error && <FieldError role="alert" className="text-sm text-destructive">{invited.error}</FieldError>}
    {invited.success && <p role="status" className="text-sm">{invited.success}</p>}
    {invited.devUrl && <p className="text-sm">Enlace local: <Link className="underline" href={invited.devUrl}>activar acceso</Link></p>}
    {revoked.error && <FieldError role="alert" className="text-sm text-destructive">{revoked.error}</FieldError>}
    {revoked.success && <p role="status" className="text-sm">{revoked.success}</p>}
  </Card>;
}

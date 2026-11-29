"use client";

/**
 * Acciones sobre una persona (plan 2 §3.5 y §2.2): ver detalle, editar,
 * activar o desactivar el portal, eliminar (lógico), restaurar y, para el
 * Admin, borrar definitivamente. Toda acción que borra pide confirmación.
 */

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deletePersona, purgePersona, restorePersona } from "@/actions/rental-people";
import { inviteRentalPerson, revokeRentalPerson } from "@/actions/rental-portal-admin";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { Client } from "@/lib/clients";
import { EditPersonDialog } from "./person-dialog";

type Portal = "activo" | "pendiente" | "desactivado" | "sin_invitar" | null;
type Dialog = "editar" | "eliminar" | "borrar" | "desactivar" | null;

export type PersonActionsProps = {
  person: Client;
  admin: boolean;
  /** Admin o quien cargó a la persona: puede editarla y eliminarla. */
  canEdit: boolean;
  deleted: boolean;
  portal: Portal;
  trigger?: "icon" | "button";
  /** En la ficha no se muestra «Ver detalle». */
  inDetail?: boolean;
  /** Admin: enlaces que hoy están en la ficha. */
  extra?: { label: string; href: string }[];
};

function ReasonDialog({ open, onOpenChange, title, description, confirmLabel, confirmText, onConfirm }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; confirmLabel: string;
  /** Si se indica, hay que escribirlo para confirmar (borrado definitivo). */
  confirmText?: string;
  onConfirm: (reason: string) => Promise<{ error?: string }>;
}) {
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const matches = !confirmText || typed.trim().toLocaleLowerCase("es-AR") === confirmText.trim().toLocaleLowerCase("es-AR");
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) { setReason(""); setTyped(""); setError(""); } onOpenChange(next); }}>
      <AlertDialogContent>
        <form className="grid gap-4" onSubmit={(event) => {
          event.preventDefault();
          if (!matches) return;
          start(async () => {
            const result = await onConfirm(reason);
            if (result.error) setError(result.error);
            else onOpenChange(false);
          });
        }}>
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
          </AlertDialogHeader>
          <FieldGroup>
            <Field data-invalid={Boolean(error) || undefined}>
              <FieldLabel htmlFor="persona-motivo">Motivo</FieldLabel>
              <Textarea id="persona-motivo" rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
              {error && <FieldError>{error}</FieldError>}
            </Field>
            {confirmText && (
              <Field>
                <FieldLabel htmlFor="persona-confirmar">Escribí «{confirmText}» para confirmar</FieldLabel>
                <Input id="persona-confirmar" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
              </Field>
            )}
          </FieldGroup>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={pending}>Cancelar</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={pending || !matches}>
              {pending && <Spinner />}
              {confirmLabel}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PersonActions({ person, admin, canEdit, deleted, portal, trigger = "icon", inDetail = false, extra = [] }: PersonActionsProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [pending, start] = useTransition();
  const open = (name: Dialog) => () => setTimeout(() => setDialog(name), 0);
  const close = (next: boolean) => !next && setDialog(null);
  const done = (message: string, after?: () => void) => {
    toast.success(message);
    if (after) after(); else router.refresh();
  };
  const invite = () => start(async () => {
    const result = await inviteRentalPerson(person.id, {});
    if (result.error) toast.error(result.error);
    else done(result.success ?? "Invitación enviada.");
  });
  const restore = () => start(async () => {
    const result = await restorePersona(person.id);
    if (result.error) toast.error(result.error);
    else done(`${person.nombre} volvió a la lista`);
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {trigger === "icon" ? (
            <Button variant="ghost" size="icon" className="relative z-10 size-11 md:size-9" aria-label={`Acciones de ${person.nombre}`} disabled={pending}>
              {pending ? <Spinner /> : <MoreHorizontal />}
            </Button>
          ) : (
            <Button variant="outline" disabled={pending}>{pending && <Spinner />}Más acciones</Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          {!inDetail && (
            <DropdownMenuItem asChild>
              <Link href={`/alquileres/personas/${person.id}`}>Ver detalle</Link>
            </DropdownMenuItem>
          )}
          {deleted ? (
            <>
              {canEdit && <DropdownMenuItem onSelect={restore}>Restaurar</DropdownMenuItem>}
              {admin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={open("borrar")}><Trash2 />Borrar definitivamente</DropdownMenuItem>
                </>
              )}
            </>
          ) : (
            <>
              {canEdit && !inDetail && <DropdownMenuItem onSelect={open("editar")}>Editar</DropdownMenuItem>}
              {admin && (portal === "activo"
                ? <DropdownMenuItem onSelect={open("desactivar")}>Desactivar acceso al portal</DropdownMenuItem>
                : <DropdownMenuItem onSelect={invite}>{portal === "pendiente" ? "Reenviar invitación al portal" : "Activar acceso al portal"}</DropdownMenuItem>)}
              {extra.map((item) => (
                <DropdownMenuItem key={item.href} asChild><Link href={item.href}>{item.label}</Link></DropdownMenuItem>
              ))}
              {canEdit && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={open("eliminar")}><Trash2 />Eliminar</DropdownMenuItem>
                </>
              )}
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {dialog === "editar" && <EditPersonDialog person={person} open onOpenChange={close} />}
      <ReasonDialog
        open={dialog === "eliminar"} onOpenChange={close}
        title={`¿Eliminar a ${person.nombre}?`}
        description="Sale de las listas y buscadores. Los contratos anteriores la siguen mostrando y se puede restaurar desde «Eliminadas». Queda en la actividad."
        confirmLabel="Eliminar"
        onConfirm={async (reason) => {
          const result = await deletePersona(person.id, reason);
          if (!result.error) done(`${person.nombre} quedó en Eliminadas`, inDetail ? () => router.push("/alquileres/personas") : undefined);
          return result;
        }}
      />
      <ReasonDialog
        open={dialog === "borrar"} onOpenChange={close}
        title="¿Borrar definitivamente?"
        description="Se borran la persona, su ficha y sus notas. No se puede deshacer. Si tiene contratos, cobros u otro historial, no se puede: usá «Suprimir datos». La actividad conserva quién la borró y cuándo."
        confirmLabel="Borrar definitivamente"
        confirmText={person.nombre}
        onConfirm={async (reason) => {
          const result = await purgePersona(person.id, reason);
          if (!result.error) done("Persona borrada definitivamente", inDetail ? () => router.push("/alquileres/personas?rol=eliminadas") : undefined);
          return result;
        }}
      />
      <AlertDialog open={dialog === "desactivar"} onOpenChange={close}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Desactivar el acceso al portal?</AlertDialogTitle>
            <AlertDialogDescription>{person.nombre} no va a poder entrar al portal hasta que lo vuelvas a activar. Queda en la actividad.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
            <Button variant="destructive" disabled={pending} onClick={() => start(async () => {
              const result = await revokeRentalPerson(person.id, {});
              if (result.error) { toast.error(result.error); return; }
              setDialog(null);
              done("Acceso al portal desactivado");
            })}>
              {pending && <Spinner />}
              Desactivar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteRentalDraft,
  purgeRentalDraft,
  rescindRentalContract,
  restoreRentalDraft,
  type ClosureState,
} from "@/actions/rental-contracts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney, todayAR } from "@/lib/rental-labels";
import { DatePicker } from "./date-picker";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "./responsive-dialog";

const toDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`);

/**
 * Rescindir (plan §6.3 «Cierre del contrato»): fecha efectiva, quién rescinde,
 * motivo y penalidad opcional; confirmación final con alert-dialog.
 */
export function RescindContract({
  id,
  currency,
  balance,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  id: string;
  currency: string;
  balance: string;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const [confirming, setConfirming] = useState(false);
  const [date, setDate] = useState<Date | undefined>(() => toDate(todayAR()));
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<ClosureState, FormData>(rescindRentalContract.bind(null, id), {});
  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);
  const debt = Number(balance) > 0;
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      {trigger && <ResponsiveDialogTrigger asChild>{trigger}</ResponsiveDialogTrigger>}
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Rescindir contrato</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Para un contrato que termina antes de su fecha de fin. Queda en Rescindidos con su historial.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form ref={form} action={action} className="contents" noValidate>
          <ResponsiveDialogBody>
            <FieldGroup>
              <Field data-invalid={Boolean(state.fields?.effective_date) || undefined}>
                <FieldLabel htmlFor="rescision-fecha">Fecha efectiva</FieldLabel>
                <DatePicker id="rescision-fecha" name="effective_date" value={date} onValueChange={setDate} />
                {state.fields?.effective_date && <FieldError>{state.fields.effective_date}</FieldError>}
              </Field>
              <FieldSet>
                <FieldLegend variant="label">¿Quién rescinde?</FieldLegend>
                <RadioGroup name="terminated_by" defaultValue="inquilino" className="gap-3">
                  {[
                    ["inquilino", "Inquilino"],
                    ["propietario", "Propietario"],
                    ["mutuo", "De común acuerdo"],
                  ].map(([value, label]) => (
                    <Field key={value} orientation="horizontal">
                      <RadioGroupItem value={value} id={`rescinde-${value}`} />
                      <FieldLabel htmlFor={`rescinde-${value}`} className="font-normal">
                        {label}
                      </FieldLabel>
                    </Field>
                  ))}
                </RadioGroup>
              </FieldSet>
              <Field data-invalid={Boolean(state.fields?.reason) || undefined}>
                <FieldLabel htmlFor="rescision-motivo">Motivo</FieldLabel>
                <Textarea id="rescision-motivo" name="reason" rows={3} maxLength={1000} required />
                {state.fields?.reason && <FieldError>{state.fields.reason}</FieldError>}
              </Field>
              <Field data-invalid={Boolean(state.fields?.penalty_amount) || undefined}>
                <FieldLabel htmlFor="rescision-penalidad">Penalidad (opcional)</FieldLabel>
                <InputGroup className="h-11 md:h-9">
                  <InputGroupAddon>
                    <InputGroupText>{currency}</InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput id="rescision-penalidad" name="penalty_amount" inputMode="decimal" placeholder="0,00" className="text-right tabular-nums" />
                </InputGroup>
                <FieldDescription>Se agrega como concepto extra del período de la rescisión.</FieldDescription>
                {state.fields?.penalty_amount && <FieldError>{state.fields.penalty_amount}</FieldError>}
              </Field>
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancelar
              </Button>
            </ResponsiveDialogClose>
            <Button type="button" variant="destructive" disabled={pending} onClick={() => setConfirming(true)}>
              {pending && <Spinner />}
              {pending ? "Rescindiendo…" : "Rescindir"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
        <AlertDialog open={confirming} onOpenChange={setConfirming}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Rescindir el contrato?</AlertDialogTitle>
              <AlertDialogDescription>
                El contrato deja de estar vigente desde la fecha elegida.
                {debt ? (
                  <span className="mt-2 block font-medium text-destructive">
                    Saldo pendiente: {formatMoney(currency, balance)}. Sigue disponible para cobrar.
                  </span>
                ) : (
                  " No tiene saldo pendiente."
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Volver</AlertDialogCancel>
              <AlertDialogAction
                className={buttonVariants({ variant: "destructive" })}
                onClick={() => form.current?.requestSubmit()}
              >
                Sí, rescindir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Eliminar borrador: solo borradores sin cobros, con motivo. Se puede restaurar. */
export function DeleteDraft({ id, trigger, open: controlledOpen, onOpenChange }: {
  id: string; trigger?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const router = useRouter();
  const [state, setState] = useState<ClosureState>({});
  const [pending, start] = useTransition();
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    start(async () => {
      const result = await deleteRentalDraft(id, {}, data);
      setState(result);
      if (result.ok) {
        setOpen(false);
        toast.success("Borrador eliminado", { description: "Queda en Eliminados y se puede restaurar." });
        router.refresh();
      } else if (result.error && !result.fields) toast.error(result.error);
    });
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      {trigger && <ResponsiveDialogTrigger asChild>{trigger}</ResponsiveDialogTrigger>}
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Eliminar borrador</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            El borrador pasa a Eliminados y el Admin lo puede restaurar.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form onSubmit={submit} className="contents" noValidate>
          <ResponsiveDialogBody>
            <Field data-invalid={Boolean(state.fields?.reason) || undefined}>
              <FieldLabel htmlFor="eliminar-motivo">Motivo</FieldLabel>
              <Textarea id="eliminar-motivo" name="reason" rows={3} maxLength={1000} required />
              {state.fields?.reason && <FieldError>{state.fields.reason}</FieldError>}
            </Field>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>
                Cancelar
              </Button>
            </ResponsiveDialogClose>
            <Button type="submit" variant="destructive" disabled={pending}>
              {pending && <Spinner />}
              {pending ? "Eliminando…" : "Eliminar borrador"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Restaurar un borrador eliminado. */
export function RestoreDraft({ id, className }: { id: string; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      className={className}
      disabled={pending}
      onClick={() =>
        start(async () => {
          const result = await restoreRentalDraft(id);
          if (result.error) toast.error(result.error);
          else {
            toast.success("Borrador restaurado");
            router.refresh();
          }
        })
      }
    >
      {pending && <Spinner />}
      Restaurar
    </Button>
  );
}

/** «Restaurar» como opción del menú de una fila (plan §6.2). */
export function RestoreDraftMenuItem({ id }: { id: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <DropdownMenuItem
      disabled={pending}
      onSelect={() =>
        start(async () => {
          const result = await restoreRentalDraft(id);
          if (result.error) toast.error(result.error);
          else {
            toast.success("Borrador restaurado");
            router.refresh();
          }
        })
      }
    >
      Restaurar
    </DropdownMenuItem>
  );
}

/**
 * Borrado definitivo de un borrador eliminado (plan 2 §2.2). Solo Admin. Pide
 * el motivo y escribir el nombre de la propiedad para confirmar.
 */
export function PurgeDraft({ id, label, trigger, open: controlledOpen, onOpenChange, onDone }: {
  id: string; label: string; trigger?: React.ReactNode; open?: boolean; onOpenChange?: (open: boolean) => void; onDone?: () => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const router = useRouter();
  const [state, setState] = useState<ClosureState>({});
  const [confirm, setConfirm] = useState("");
  const [pending, start] = useTransition();
  const matches = confirm.trim().toLocaleLowerCase("es-AR") === label.trim().toLocaleLowerCase("es-AR");
  function change(next: boolean) {
    if (!next) { setConfirm(""); setState({}); }
    setOpen(next);
  }
  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!matches) return;
    const data = new FormData(event.currentTarget);
    start(async () => {
      const result = await purgeRentalDraft(id, {}, data);
      setState(result);
      if (result.ok) {
        change(false);
        toast.success("Borrador borrado definitivamente", { description: "Quedó anotado en la actividad." });
        if (onDone) onDone();
        else router.refresh();
      } else if (result.error && !result.fields) toast.error(result.error);
    });
  }
  return (
    <AlertDialog open={open} onOpenChange={change}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}
      <AlertDialogContent>
        <form onSubmit={submit} className="grid gap-4" noValidate>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Borrar definitivamente?</AlertDialogTitle>
            <AlertDialogDescription>
              Se borran el borrador, sus garantes, condiciones y documentos. No se puede deshacer. La actividad conserva quién lo borró y cuándo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FieldGroup>
            <Field data-invalid={Boolean(state.fields?.reason) || undefined}>
              <FieldLabel htmlFor="purgar-motivo">Motivo</FieldLabel>
              <Textarea id="purgar-motivo" name="reason" rows={2} maxLength={1000} required />
              {state.fields?.reason && <FieldError>{state.fields.reason}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="purgar-confirmar">Escribí «{label}» para confirmar</FieldLabel>
              <Input id="purgar-confirmar" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
            </Field>
          </FieldGroup>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={pending}>Cancelar</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={pending || !matches}>
              {pending && <Spinner />}
              {pending ? "Borrando…" : "Borrar definitivamente"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Menú de una fila de Eliminados: ver, restaurar y, para Admin, borrar definitivamente. */
export function DeletedContractMenu({ id, label, admin }: { id: string; label: string; admin: boolean }) {
  const [purging, setPurging] = useState(false);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="relative z-10" aria-label={`Acciones de ${label}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/alquileres/contratos/${id}`}>Ver</Link>
          </DropdownMenuItem>
          <RestoreDraftMenuItem id={id} />
          {admin && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => setPurging(true)}>
                <Trash2 />
                Borrar definitivamente
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {admin && <PurgeDraft id={id} label={label} open={purging} onOpenChange={setPurging} />}
    </>
  );
}

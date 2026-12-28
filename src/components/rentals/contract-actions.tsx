"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  renewRentalContract,
  transitionRentalContract,
  type ContractFormState,
} from "@/actions/rental-contracts";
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
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { formatMoney, todayAR } from "@/lib/rental-labels";
import { DeleteDraft, PurgeDraft, RescindContract, RestoreDraft } from "./contract-closure";
import { DatePicker } from "./date-picker";
import { emptyOpening, openingErrors, OpeningFields, openingPayload, type Opening } from "./opening-fields";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog";

type Dialog = "activar" | "renovar" | "finalizar" | "rescindir" | "eliminar" | null;

export type ContractActionsProps = {
  id: string;
  status: "borrador" | "vigente" | "finalizado" | "rescindido";
  deleted: boolean;
  endDate: string;
  terminationDate: string | null;
  currency: string;
  balance: string;
  admin: boolean;
  canRemove: boolean;
  propertyId: string;
  /** Título de la propiedad: se escribe para confirmar el borrado definitivo. */
  propertyTitle: string;
  published: boolean;
  /** Diálogo que se abre al entrar (enlaces de «Para hacer» del Resumen). */
  initialDialog?: "renovar" | "finalizar";
  /** El borrador ya empezó y todavía no se indicó hasta qué mes pagó el inquilino. */
  opening?: { startMonth: string; endMonth: string; rent: string };
  /** Botón «Registrar cobro» (diálogo de cobro existente), para contratos vigentes. */
  collect?: React.ReactNode;
};

const toDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`);
const dayAfter = (value: string) => {
  const date = toDate(value);
  date.setDate(date.getDate() + 1);
  return date;
};

/**
 * Botón principal según el estado y menú «Acciones» de la ficha del alquiler
 * (plan §6.3). Celular: el botón principal va a la barra fija inferior.
 */
export function ContractPrimaryAction(props: ContractActionsProps) {
  const [dialog, setDialog] = useState<Dialog>(props.deleted ? null : (props.initialDialog ?? null));
  if (props.deleted) return <DeletedActions {...props} />;
  return (
    <>
      {props.status === "vigente" && props.collect}
      {props.status === "borrador" && <Button onClick={() => setDialog("activar")}>Activar contrato</Button>}
      {(props.status === "finalizado" || props.status === "rescindido") && <Button onClick={() => setDialog("renovar")}>Renovar</Button>}
      <ContractDialogs {...props} dialog={dialog} setDialog={setDialog} />
    </>
  );
}

/** Borrador eliminado: restaurar y, para Admin, borrar definitivamente (plan 2 §2.2). */
function DeletedActions(props: ContractActionsProps) {
  const router = useRouter();
  return (
    <>
      {props.admin && (
        <PurgeDraft id={props.id} label={props.propertyTitle}
          onDone={() => router.push("/alquileres/contratos?status=eliminado")}
          trigger={<Button variant="outline" className="text-destructive">Borrar definitivamente</Button>} />
      )}
      {props.canRemove && <RestoreDraft id={props.id} />}
    </>
  );
}

export function ContractActionsMenu(props: ContractActionsProps & { trigger: "icon" | "button" }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const base = `/alquileres/contratos/${props.id}`;
  const open = (name: Dialog) => () => setTimeout(() => setDialog(name), 0);
  const closing = !props.deleted && (props.status === "vigente" || (props.status === "borrador" && props.canRemove));
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {props.trigger === "icon" ? (
            <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Acciones">
              <MoreHorizontal />
            </Button>
          ) : (
            <Button variant="outline">Acciones</Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          {props.status === "borrador" && !props.deleted && (
            <DropdownMenuItem asChild>
              <Link href={`${base}/editar`}>Editar</Link>
            </DropdownMenuItem>
          )}
          {props.status !== "borrador" && <DropdownMenuItem onSelect={open("renovar")}>Renovar</DropdownMenuItem>}
          {props.admin && (
            <>
              <DropdownMenuItem asChild>
                <Link href={`${base}/vistas?rol=inquilino`}>Ver como inquilino</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`${base}/vistas?rol=propietario`}>Ver como propietario</Link>
              </DropdownMenuItem>
            </>
          )}
          {props.published && (
            <DropdownMenuItem asChild>
              <Link href={`/propiedades/${props.propertyId}`}>Ver publicación</Link>
            </DropdownMenuItem>
          )}
          {props.admin && (
            <DropdownMenuItem asChild>
              <Link href={`${base}?editar=propiedad`} scroll={false}>Cambiar responsable</Link>
            </DropdownMenuItem>
          )}
          {closing && <DropdownMenuSeparator />}
          {props.status === "vigente" && !props.deleted && (
            <>
              <DropdownMenuItem variant="destructive" onSelect={open("rescindir")}>Rescindir</DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onSelect={open("finalizar")}>Finalizar</DropdownMenuItem>
            </>
          )}
          {props.status === "borrador" && !props.deleted && props.canRemove && (
            <DropdownMenuItem variant="destructive" onSelect={open("eliminar")}>Eliminar borrador</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <ContractDialogs {...props} dialog={dialog} setDialog={setDialog} />
    </>
  );
}

function ContractDialogs(props: ContractActionsProps & { dialog: Dialog; setDialog: (d: Dialog) => void }) {
  const close = (open: boolean) => !open && props.setDialog(null);
  return (
    <>
      {props.dialog === "activar" && <ActivateDialog id={props.id} currency={props.currency} opening={props.opening} onClose={() => props.setDialog(null)} />}
      {props.dialog === "renovar" && (
        <RenewDialog id={props.id} from={props.terminationDate ?? props.endDate} onClose={() => props.setDialog(null)} />
      )}
      {props.dialog === "finalizar" && (
        <FinishDialog id={props.id} currency={props.currency} balance={props.balance} onClose={() => props.setDialog(null)} />
      )}
      <RescindContract id={props.id} currency={props.currency} balance={props.balance} open={props.dialog === "rescindir"} onOpenChange={close} />
      {props.canRemove && <DeleteDraft id={props.id} open={props.dialog === "eliminar"} onOpenChange={close} />}
    </>
  );
}

function useToastOnError(state: ContractFormState) {
  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);
}

function ActivateDialog({ id, currency, opening: draft, onClose }: { id: string; currency: string; opening: ContractActionsProps["opening"]; onClose: () => void }) {
  const router = useRouter();
  const [opening, setOpening] = useState<Opening>(emptyOpening);
  const [checked, setChecked] = useState(false);
  const rent = draft ? Number(draft.rent).toLocaleString("es-AR", { minimumFractionDigits: 2 }) : "";
  const missing = draft ? openingErrors(opening, draft.startMonth, rent) : {};
  const [state, action, pending] = useActionState(async (previous: ContractFormState, data: FormData) => {
    if (draft) {
      setChecked(true);
      if (Object.keys(missing).length) return {};
      data.set("situacion", JSON.stringify(openingPayload(opening, draft.startMonth, rent)));
    }
    const result = await transitionRentalContract(id, "activate", previous, data);
    if (!result.error) {
      toast.success("Contrato activado", { description: "La propiedad quedó alquilada." });
      onClose();
      router.refresh();
    }
    return result;
  }, {});
  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Activar contrato</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Usalo cuando el contrato ya esté firmado. La propiedad queda alquilada y empiezan a generarse los cargos.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form action={action} className="contents">
          <ResponsiveDialogBody className="space-y-5">
            {draft && <OpeningFields value={opening} onChange={setOpening} startMonth={draft.startMonth} endMonth={draft.endMonth} currency={currency} rent={rent} errors={checked ? missing : {}} />}
            <Field data-invalid={Boolean(state.error) || undefined}>
              <FieldLabel htmlFor="activar-nota">Nota</FieldLabel>
              <Textarea id="activar-nota" name="note" rows={3} maxLength={1000} required defaultValue="Contrato firmado." />
              <FieldDescription>Queda en el historial del contrato.</FieldDescription>
              {state.error && <FieldError>{state.error}</FieldError>}
            </Field>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>Cancelar</Button>
            </ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner />}
              Activar contrato
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function RenewDialog({ id, from, onClose }: { id: string; from: string; onClose: () => void }) {
  const first = dayAfter(from);
  const [start, setStart] = useState<Date | undefined>(first);
  const [end, setEnd] = useState<Date | undefined>(() => {
    const date = new Date(first);
    date.setFullYear(date.getFullYear() + 2);
    date.setDate(date.getDate() - 1);
    return date;
  });
  const [state, action, pending] = useActionState(renewRentalContract.bind(null, id), {});
  useToastOnError(state);
  return (
    <ResponsiveDialog open onOpenChange={(open) => !open && onClose()}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Renovar contrato</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            Se crea un borrador con las mismas partes y condiciones, y la vigencia que elijas.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form action={action} className="contents">
          <input type="hidden" name="inicio" value={start ? format(start, "yyyy-MM-dd") : ""} />
          <input type="hidden" name="fin" value={end ? format(end, "yyyy-MM-dd") : ""} />
          <ResponsiveDialogBody>
            <FieldGroup className="md:grid md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="renovar-inicio">Inicio</FieldLabel>
                <DatePicker id="renovar-inicio" value={start} onValueChange={setStart} />
              </Field>
              <Field>
                <FieldLabel htmlFor="renovar-fin">Fin</FieldLabel>
                <DatePicker id="renovar-fin" value={end} onValueChange={setEnd} />
              </Field>
            </FieldGroup>
            {state.error && <FieldError className="mt-4">{state.error}</FieldError>}
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline" disabled={pending}>Cancelar</Button>
            </ResponsiveDialogClose>
            <Button type="submit" disabled={pending || !start || !end}>
              {pending && <Spinner />}
              Crear renovación
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

/** Finalizar (llegó a su fecha): alert-dialog con fecha efectiva y saldo pendiente destacado. */
function FinishDialog({ id, currency, balance, onClose }: { id: string; currency: string; balance: string; onClose: () => void }) {
  const [date, setDate] = useState<Date | undefined>(() => toDate(todayAR()));
  const form = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(transitionRentalContract.bind(null, id, "finish"), {});
  useToastOnError(state);
  const debt = Number(balance) > 0;
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Finalizar el contrato?</AlertDialogTitle>
          <AlertDialogDescription>
            Para un contrato que llegó a su fecha de fin. Si termina antes, usá Rescindir.
            {debt && (
              <span className="mt-2 block font-medium text-destructive">
                Saldo pendiente: {formatMoney(currency, balance)}. Sigue disponible para cobrar.
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form ref={form} action={action}>
          <input type="hidden" name="effective_date" value={date ? format(date, "yyyy-MM-dd") : ""} />
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="finalizar-fecha">Fecha efectiva</FieldLabel>
              <DatePicker id="finalizar-fecha" value={date} onValueChange={setDate} />
            </Field>
            <Field data-invalid={Boolean(state.error) || undefined}>
              <FieldLabel htmlFor="finalizar-nota">Nota</FieldLabel>
              <Textarea id="finalizar-nota" name="note" rows={2} maxLength={1000} defaultValue="Entrega de llaves registrada." />
              {state.error && <FieldError>{state.error}</FieldError>}
            </Field>
          </FieldGroup>
        </form>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
          <Button variant="destructive" disabled={pending || !date} onClick={() => form.current?.requestSubmit()}>
            {pending && <Spinner />}
            Finalizar contrato
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

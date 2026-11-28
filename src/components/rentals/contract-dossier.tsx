"use client";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";
import { linkGuarantor, unlinkGuarantor } from "@/actions/rental-documents";
import { dossierLabels } from "@/lib/rental-dossiers";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { FileVault, type VaultFile } from "./file-vault";
import {
  ResponsiveDialog, ResponsiveDialogBody, ResponsiveDialogClose, ResponsiveDialogContent, ResponsiveDialogDescription,
  ResponsiveDialogFooter, ResponsiveDialogHeader, ResponsiveDialogTitle, ResponsiveDialogTrigger,
} from "./responsive-dialog";
import { SearchPicker } from "./search-picker";
import { VaultUpload } from "./vault-upload";

type Person = { id: string; nombre: string; email: string | null; telefono: string | null };
export type DossierPeople = { tenant: Person; guarantors: Person[] };
function AddGuarantor({ contractId }: { contractId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (prev: { error?: string }, form: FormData) => {
    const result = await linkGuarantor(contractId, prev, form);
    if (result.success) {
      toast.success(result.success);
      setOpen(false);
      return {};
    }
    return { error: result.error };
  }, {});
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild><Button variant="outline">Agregar garante</Button></ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Vincular garante</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>Elegí una persona con el rol Garante.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form action={action} className="contents">
          <ResponsiveDialogBody>
            <FieldGroup>
              <SearchPicker name="personId" title="Garante" kind="garante"
                description="Si no aparece, cargala o agregale el rol desde Personas." />
              {state.error && <FieldError>{state.error}</FieldError>}
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild><Button type="button" variant="outline">Cancelar</Button></ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending ? "Vinculando…" : "Vincular garante"}</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
function RemoveGuarantor({ contractId, personId, nombre }: { contractId: string; personId: string; nombre: string }) {
  const [pending, start] = useTransition();
  const remove = () => start(async () => {
    const result = await unlinkGuarantor(contractId, personId, {});
    if (result.error) toast.error(result.error);
    else toast.success(result.success ?? "Garante desvinculado");
  });
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button size="sm" variant="ghost" className="h-11 md:h-8" disabled={pending}>Quitar vínculo</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Quitar a {nombre} como garante?</AlertDialogTitle>
          <AlertDialogDescription>Su legajo se conserva y se puede consultar con los filtros.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Volver</AlertDialogCancel>
          <AlertDialogAction onClick={remove}>Quitar vínculo</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
export function ContractDossier({ contractId, people, files, status }: { contractId: string; people: DossierPeople; files: VaultFile[]; status: string }) {
  const [personFilter, setPersonFilter] = useState("");
  const [category, setCategory] = useState("");
  const currentPeople = [people.tenant, ...people.guarantors];
  const historical = files.flatMap(f => f.person && !currentPeople.some(p => p.id === f.person!.id) ? [f.person] : []);
  const allPeople = [...new Map([...currentPeople, ...historical].map(p => [p.id, p])).values()];
  const visible = files.filter(f => (!personFilter || f.personId === personFilter) && (!category || f.dossierKind === category));
  return <Card id="legajos" className="space-y-4 p-5">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Legajos de inquilino y garantes</h2><p className="text-sm text-muted-foreground">Documentación interna del contrato, disponible también en la bóveda. No se comparte con los portales.</p></div><div className="flex flex-wrap gap-2"><VaultUpload dossier={{ contractId, people: currentPeople }} />{status !== "finalizado" && status !== "rescindido" && <AddGuarantor contractId={contractId} />}</div></header>
    <ul className="space-y-2">{currentPeople.map(person => <li key={person.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><div><Link className="font-medium underline" href={`/alquileres/personas/${person.id}`}>{person.nombre}</Link><Badge variant="secondary" className="ml-2">{person.id === people.tenant.id ? "Inquilino" : "Garante"}</Badge><p className="text-xs text-muted-foreground">{files.filter(f => f.personId === person.id).length} archivos · {[person.email, person.telefono].filter(Boolean).join(" · ") || "Sin datos de contacto"}</p></div>{person.id !== people.tenant.id && status !== "finalizado" && status !== "rescindido" && <RemoveGuarantor contractId={contractId} personId={person.id} nombre={person.nombre} />}</li>)}</ul>
    {historical.length > 0 && <p className="text-sm text-muted-foreground">Se conserva documentación de personas vinculadas anteriormente. Podés consultarla con los filtros.</p>}
    <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="dossier-person-filter">Persona</Label><NativeSelect id="dossier-person-filter" value={personFilter} onChange={e => setPersonFilter(e.target.value)}><NativeSelectOption value="">Todas</NativeSelectOption>{allPeople.map(p => <NativeSelectOption key={p.id} value={p.id}>{p.nombre}</NativeSelectOption>)}</NativeSelect></div><div className="space-y-2"><Label htmlFor="dossier-category-filter">Documentación</Label><NativeSelect id="dossier-category-filter" value={category} onChange={e => setCategory(e.target.value)}><NativeSelectOption value="">Todas las categorías</NativeSelectOption>{Object.entries(dossierLabels).map(([key,label]) => <NativeSelectOption key={key} value={key}>{label}</NativeSelectOption>)}</NativeSelect></div></div>
    {files.length ? <FileVault files={visible} compact /> : <p className="text-sm text-muted-foreground">El legajo todavía no tiene archivos. Subí documentación de identidad, ingresos o garantía.</p>}
  </Card>;
}

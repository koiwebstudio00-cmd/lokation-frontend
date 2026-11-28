"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { FileText, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { deleteRentalDocument, personasDelDocumento } from "@/actions/rental-documents";
import { uploadRentalDocument } from "@/lib/upload-private-file";
import { formatDay } from "@/lib/rental-labels";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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

export type RentalDocument = {
  subject?: string | null; personId?: string | null; dossierKind?: string | null;
  person?: { id: string; nombre: string } | null; id: string; title: string; kind: string;
  visibility: string; size: number; createdAt: string;
};

const KINDS: Record<string, string> = { contrato: "Contrato", comprobante: "Comprobante", inventario: "Inventario", otro: "Otro" };
const VISIBILITY: Record<string, string> = { interna: "Solo inmobiliaria", inquilino: "Inquilino", propietario: "Propietario", ambos: "Inquilino y propietario" };

/** Envía un documento a la papelera, con confirmación. */
export function DeleteDocument({ contractId, id, title, trigger = "button" }: {
  contractId: string | null; id: string; title?: string; trigger?: "button" | "icon";
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const confirm = () => start(async () => {
    const result = await deleteRentalDocument(contractId, id, {});
    if (result.error) toast.error(result.error);
    else {
      toast.success(result.success ?? "Documento enviado a la papelera.");
      setOpen(false);
    }
  });
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {trigger === "icon" ? (
          <Button variant="ghost" size="icon" className="size-11 md:size-9" aria-label={`Enviar ${title ?? "el documento"} a la papelera`}>
            <Trash2 />
          </Button>
        ) : (
          <Button variant="outline" size="sm">Enviar a papelera</Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Enviar a la papelera?</AlertDialogTitle>
          <AlertDialogDescription>
            {title ? `«${title}» dejará` : "El documento dejará"} de estar disponible en el contrato y en los portales.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
          <AlertDialogAction disabled={pending} onClick={(e) => { e.preventDefault(); confirm(); }}>
            {pending ? "Enviando…" : "Enviar a papelera"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RentalDocuments({ contractId, documents }: { contractId: string; documents: RentalDocument[] }) {
  const who = (d: RentalDocument) => d.subject ?? d.person?.nombre ?? "—";
  const link = (d: RentalDocument) => (
    <a href={`/api/documentos/${d.id}`} className="font-medium underline-offset-4 hover:underline">{d.title}</a>
  );
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <CardTitle>Documentos</CardTitle>
          <CardDescription>Solo PDF. Elegí quién puede verlo en su portal.</CardDescription>
        </div>
        <SubirDocumento contractId={contractId} />
      </CardHeader>
      <CardContent>
        {documents.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon"><FileText /></EmptyMedia>
              <EmptyTitle>Sin documentos</EmptyTitle>
              <EmptyDescription>Subí el contrato firmado, inventarios o comprobantes.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <ItemGroup className="md:hidden">
              {documents.map((d, i) => (
                <div key={d.id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm" className="px-0">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full break-words whitespace-normal">{link(d)}</ItemTitle>
                      <ItemDescription>
                        {KINDS[d.kind] ?? d.kind} · {formatDay(d.createdAt)}{who(d) !== "—" ? ` · ${who(d)}` : ""}
                      </ItemDescription>
                      <Badge variant="outline" className="w-fit">{VISIBILITY[d.visibility] ?? d.visibility}</Badge>
                    </ItemContent>
                    <ItemActions>
                      <DeleteDocument contractId={contractId} id={d.id} title={d.title} trigger="icon" />
                    </ItemActions>
                  </Item>
                </div>
              ))}
            </ItemGroup>
            <Table className="max-md:hidden">
              <TableHeader>
                <TableRow>
                  <TableHead>Documento</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Persona</TableHead>
                  <TableHead>Quién lo ve</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {documents.map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="max-w-64 whitespace-normal">{link(d)}</TableCell>
                    <TableCell>{KINDS[d.kind] ?? d.kind}</TableCell>
                    <TableCell>{who(d)}</TableCell>
                    <TableCell><Badge variant="outline">{VISIBILITY[d.visibility] ?? d.visibility}</Badge></TableCell>
                    <TableCell className="tabular-nums">{formatDay(d.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DeleteDocument contractId={contractId} id={d.id} title={d.title} trigger="icon" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function SubirDocumento({ contractId }: { contractId: string }) {
  const [open, setOpen] = useState(false);
  const [personas, setPersonas] = useState<{ id: string; nombre: string }[]>([]);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    if (!open) return;
    let current = true;
    personasDelDocumento(contractId)
      .then((p) => { if (current) setPersonas(p); })
      .catch(() => { if (current) setLoadError("No se pudieron cargar las personas del contrato."); });
    return () => { current = false; };
  }, [contractId, open]);
  const [state, action, pending] = useActionState(async (prev: { error?: string }, form: FormData) => {
    const result = await uploadRentalDocument(contractId, prev, form);
    if (result.success) {
      toast.success(result.success);
      setOpen(false);
      return {};
    }
    return { error: result.error };
  }, {});
  return (
    <ResponsiveDialog open={open} onOpenChange={setOpen}>
      <ResponsiveDialogTrigger asChild>
        <Button variant="outline"><Upload />Subir documento</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Subir documento</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>PDF de hasta 10 MB. Elegí quién puede verlo.</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <form action={action} className="contents">
          <ResponsiveDialogBody>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="doc-title">Título</FieldLabel>
                <Input id="doc-title" name="title" required minLength={3} maxLength={160} />
              </Field>
              <Field>
                <FieldLabel htmlFor="doc-kind">Tipo</FieldLabel>
                <NativeSelect id="doc-kind" name="kind" className="w-full">
                  {Object.entries(KINDS).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                </NativeSelect>
              </Field>
              <Field data-invalid={Boolean(loadError) || undefined}>
                <FieldLabel htmlFor="doc-person">Persona del contrato</FieldLabel>
                <NativeSelect id="doc-person" name="subjectPersonId" className="w-full">
                  <NativeSelectOption value="">Sin persona asociada</NativeSelectOption>
                  {personas.map((p) => <NativeSelectOption key={p.id} value={p.id}>{p.nombre}</NativeSelectOption>)}
                </NativeSelect>
                {loadError && <FieldError>{loadError}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="doc-visibility">Quién lo ve</FieldLabel>
                <NativeSelect id="doc-visibility" name="visibility" defaultValue="interna" className="w-full">
                  {Object.entries(VISIBILITY).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                </NativeSelect>
                <FieldDescription>Inquilino y propietario lo ven en su portal.</FieldDescription>
              </Field>
              <Field data-invalid={Boolean(state.error) || undefined}>
                <FieldLabel htmlFor="doc-file">Archivo PDF</FieldLabel>
                <Input id="doc-file" name="file" type="file" accept="application/pdf,.pdf" required />
                {state.error && <FieldError>{state.error}</FieldError>}
              </Field>
            </FieldGroup>
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <ResponsiveDialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </ResponsiveDialogClose>
            <Button type="submit" disabled={pending}>{pending ? "Subiendo…" : "Guardar documento"}</Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

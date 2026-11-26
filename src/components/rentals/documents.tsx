"use client";

import {DialogoOperacion} from "./dialogo-operacion";
import {Listado} from "./listado";
import Link from "next/link";
import Form from "next/form";
import { Card } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useActionState, useEffect, useRef,useState } from "react";
import { uploadRentalDocument } from "@/lib/upload-private-file";
import { deleteRentalDocument, personasDelDocumento } from "@/actions/rental-documents";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";

export type RentalDocument = { subject?:string|null; personId?: string | null; dossierKind?: string | null; person?: { id: string; nombre: string } | null; id: string; title: string; kind: string; visibility: string; size: number; createdAt: string };
export function DeleteDocument({ contractId, id }: { contractId: string | null; id: string }) {
  const [state, action, pending] = useActionState(deleteRentalDocument.bind(null, contractId, id), {});
  return <Form action={action} className="inline-flex items-center gap-2">
    <Button type="submit" variant="outline" size="sm" disabled={pending}>Enviar a papelera</Button>
    {state.error && <span role="alert" className="text-xs text-destructive">{state.error}</span>}
    {state.success && <span role="status" className="text-xs">{state.success}</span>}
  </Form>;
}
export function RentalDocuments({ contractId, documents }: { contractId: string; documents: RentalDocument[] }) {
  return <Card className="space-y-4 p-5">
    <div><h2 className="font-semibold">Documentos privados</h2>
      <p className="text-sm text-muted-foreground">Sólo PDF. Elegí quién puede verlo en su portal. La descarga requiere sesión y permiso del contrato.</p></div>
    <Listado columns={["Documento","Tipo","Persona","Quién lo ve","Fecha",""]} empty="Sin documentos." rows={documents.map(d=>({id:d.id,cells:[<Button key="doc" variant="link" asChild><Link href={"/api/documentos/"+d.id}>{d.title}</Link></Button>,d.kind,d.subject??d.person?.nombre??"—",d.visibility,formatDate(d.createdAt),<DialogoOperacion key="borrar" confirmar titulo="Enviar a papelera" descripcion="El documento dejará de estar disponible en el contrato y el portal."><DeleteDocument contractId={contractId} id={d.id}/></DialogoOperacion>]}))}/>
    <SubirDocumento contractId={contractId}/>
  </Card>;
}

export function SubirDocumento({contractId}:{contractId:string}){
  const [personas,setPersonas]=useState<{id:string;nombre:string}[]>([]),[loadError,setLoadError]=useState("");
  useEffect(()=>{let current=true;personasDelDocumento(contractId).then(p=>{if(current)setPersonas(p);}).catch(()=>{if(current)setLoadError("No se pudieron cargar las personas del contrato.");});return()=>{current=false;};},[contractId]);
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState(uploadRentalDocument.bind(null, contractId), {});
  useEffect(() => { if (state.success) formRef.current?.reset(); }, [state.success]);
  return <DialogoOperacion titulo="Subir documento" descripcion="Elegí el PDF y su visibilidad."><Form ref={formRef} action={action} className="grid gap-3 border-t pt-4 sm:grid-cols-2">
      <Label className="text-sm">Título<Input name="title" required minLength={3} maxLength={160}
        className="mt-1" /></Label>
      <Label className="text-sm">Tipo<NativeSelect name="kind" className="mt-1">
        <NativeSelectOption value="contrato">Contrato</NativeSelectOption><NativeSelectOption value="comprobante">Comprobante</NativeSelectOption>
        <NativeSelectOption value="inventario">Inventario</NativeSelectOption><NativeSelectOption value="otro">Otro</NativeSelectOption>
      </NativeSelect></Label>
      <Label>Persona del contrato<NativeSelect name="subjectPersonId"><NativeSelectOption value="">Sin persona asociada</NativeSelectOption>{personas.map(p=><NativeSelectOption key={p.id} value={p.id}>{p.nombre}</NativeSelectOption>)}</NativeSelect></Label>{loadError&&<FieldError>{loadError}</FieldError>}
      <Label className="text-sm">Visibilidad<NativeSelect name="visibility" defaultValue="interna" className="mt-1">
        <NativeSelectOption value="interna">Sólo inmobiliaria</NativeSelectOption><NativeSelectOption value="inquilino">Inquilino</NativeSelectOption>
        <NativeSelectOption value="propietario">Propietario</NativeSelectOption><NativeSelectOption value="ambos">Ambos</NativeSelectOption>
      </NativeSelect></Label>
      <Label className="text-sm">Archivo PDF<Input name="file" type="file" accept="application/pdf,.pdf" required
        className="mt-1" /></Label>
      {state.error && <FieldError role="alert" className="text-sm text-destructive sm:col-span-2">{state.error}</FieldError>}
      {state.success && <p role="status" className="text-sm sm:col-span-2">{state.success}</p>}
      <Button disabled={pending} className="sm:col-span-2">{pending ? "Subiendo…" : "Guardar documento"}</Button>
    </Form></DialogoOperacion>;
}

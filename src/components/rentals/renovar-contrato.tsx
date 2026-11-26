"use client";
import {useEffect} from "react";
import {toast} from "sonner";
import {usePathname,useRouter} from "next/navigation";

import { useActionState } from "react";
import Form from "next/form";
import { renewRentalContract } from "@/actions/rental-contracts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function RenovarContrato({ id, endDate }: { id: string; endDate: string }) {
  const [state, submit, pending] = useActionState(renewRentalContract.bind(null, id), {});
  const next = new Date(endDate);
  next.setUTCDate(next.getUTCDate() + 1);
  const firstDay = next.toISOString().slice(0, 10);
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline">Renovar contrato</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Renovar contrato</DialogTitle>
          <DialogDescription>Elegí la nueva vigencia. El contrato se guarda sin activar, con las mismas partes y condiciones.</DialogDescription>
        </DialogHeader>
        <Form action={submit}>
          <FieldGroup>
            <Field><FieldLabel htmlFor="renovacion-inicio">Fecha de inicio</FieldLabel>
              <Input id="renovacion-inicio" name="inicio" type="date" min={firstDay} defaultValue={firstDay} required /></Field>
            <Field><FieldLabel htmlFor="renovacion-fin">Fecha de fin</FieldLabel>
              <Input id="renovacion-fin" name="fin" type="date" min={firstDay} required /></Field>
            {state.error && <FieldError role="alert">{state.error}</FieldError>}
            <DialogFooter><Button disabled={pending}>{pending ? "Guardando…" : "Crear renovación"}</Button></DialogFooter>
          </FieldGroup>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export function AvisoContratoCreado(){
 const router=useRouter(),path=usePathname();
 useEffect(()=>{toast.success("Contrato creado",{id:"contrato-creado"});router.replace(path,{scroll:false});},[router,path]);
 return null;
}

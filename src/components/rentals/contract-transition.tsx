"use client";

import { Card } from "@/components/ui/card";
import Form from "next/form";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useActionState, useState } from "react";
import { republicarPropiedad, transitionRentalContract } from "@/actions/rental-contracts";
import { Button } from "@/components/ui/button";

export function ContractTransition({ id, transition }: { id: string; transition: "activate" | "finish" }) {
  const [state, action, pending] = useActionState(transitionRentalContract.bind(null, id, transition), {});
  const [today] = useState(() => new Date(Date.now()-10800000).toISOString().slice(0,10));
  const activate = transition === "activate";
  return <Card><Form action={action} className="space-y-3 p-5">
    <h2 className="font-semibold">{activate ? "Activar contrato" : "Finalizar contrato"}</h2>
    <p className="text-sm text-muted-foreground">{activate
      ? "Usá esta opción sólo cuando el contrato ya esté formalizado por fuera de Cubiko AI. Podés activarlo antes de su inicio."
      : "Registrá el motivo de finalización. Los datos y el historial permanecerán consultables."}</p>
    {!activate&&<Label>Fecha efectiva<Input type="date" name="effective_date" defaultValue={today} required/></Label>}
    <Label className="block space-y-1 text-sm">Nota obligatoria
      <Textarea name="note" required minLength={5} maxLength={1000} rows={2}
        />
    </Label>
    {state.error && <FieldError role="alert" className="text-sm text-destructive">{state.error}</FieldError>}
    <Button type="submit" disabled={pending} variant={activate ? "default" : "destructive"}>
      {pending ? "Guardando…" : activate ? "Marcar vigente" : "Finalizar contrato"}
    </Button>
  </Form></Card>;
}

export function RepublicarPropiedad({id}:{id:string}){
 const [state,action,busy]=useActionState(republicarPropiedad.bind(null,id),{});
 return <Form action={action}><Button disabled={busy}>Publicar como disponible</Button>{state.error&&<FieldError>{state.error}</FieldError>}</Form>;
}

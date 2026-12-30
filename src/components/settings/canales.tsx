"use client";

import { useState, useTransition } from "react";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { guardarCanales } from "@/actions/gestion";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { avisos, type Canales } from "@/lib/gestion";

function Preferencias({ inicial, permisos, usuario, cerrar }: {
  inicial: Canales; permisos?: Canales; usuario?: string; cerrar?: () => void;
}) {
  const [valor, cambiar] = useState(inicial);
  const [ocupado, iniciar] = useTransition();
  function guardar() {
    iniciar(async () => {
      const res = await guardarCanales(valor, usuario);
      if ("error" in res) return void toast.error(res.error);
      toast.success("Canales guardados");
      cerrar?.();
    });
  }
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[1fr_3.5rem_3.5rem] items-center text-sm">
        <span className="text-muted-foreground">Aviso</span>
        <span className="text-center">Push</span><span className="text-center">Email</span>
        {(Object.keys(avisos) as (keyof Canales)[]).map(tipo => (
          <div key={tipo} className="col-span-full grid grid-cols-subgrid items-center border-b py-2.5">
            <span>{avisos[tipo]}</span>
            {(["push", "email"] as const).map(medio => {
              const permitido = permisos?.[tipo][medio] ?? true;
              return <Switch key={medio} className="justify-self-center" aria-label={avisos[tipo] + " por " + medio}
                disabled={!permitido || ocupado} checked={permitido && valor[tipo][medio]}
                onCheckedChange={activo => cambiar({ ...valor, [tipo]: { ...valor[tipo], [medio]: activo } })} />;
            })}
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">La campana sigue activa. El push requiere un dispositivo habilitado.
        El email de alta se usa para formularios web y el de asignación para derivaciones de Martina.</p>
      <Button onClick={guardar} disabled={ocupado || valor === inicial}>Guardar canales</Button>
    </div>
  );
}

export function CanalesEquipo({ usuario, canales }: { usuario: { id: string; nombre: string }; canales: Canales }) {
  const [abierto, abrir] = useState(false);
  return (
    <Dialog open={abierto} onOpenChange={abrir}>
      <DialogTrigger asChild><Button variant="outline" size="sm"><Bell /> Avisos</Button></DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Avisos de {usuario.nombre}</DialogTitle>
          <DialogDescription>Habilitá los canales comerciales que esta persona podrá elegir en su perfil.</DialogDescription>
        </DialogHeader>
        <Preferencias inicial={canales} usuario={usuario.id} cerrar={() => abrir(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function CanalesPerfil({ equipo, personal }: { equipo: Canales; personal: Canales }) {
  return (
    <Card className="flex flex-col gap-3 rounded-2xl p-4">
      <CardTitle className="text-lg">Avisos de consultas</CardTitle>
      <p className="text-sm text-muted-foreground">Elegí cómo recibir cada aviso. Las opciones bloqueadas dependen del administrador.</p>
      <Preferencias key={JSON.stringify(personal)} inicial={personal} permisos={equipo} />
    </Card>
  );
}

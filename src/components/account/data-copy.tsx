"use client";

import { useTransition } from "react";
import { Check, FileSpreadsheet, Mail, PackageOpen, Send } from "lucide-react";
import { toast } from "sonner";
import { pedirDatos } from "@/actions/cuenta";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { diaDe, fechaLarga, type Cuenta } from "@/lib/cuenta";
import { cn } from "@/lib/utils";

const PLANILLAS = ["Propiedades", "Personas", "Consultas", "Mensajes", "Contratos", "Cargos", "Pagos", "Tareas"];

/** Copia de toda la información de la inmobiliaria: la pide el administrador y la envía Cubiko. */
export function DataCopy({ solicitud }: { solicitud: Cuenta["solicitud"] }) {
  const [pendiente, iniciar] = useTransition();
  const enCurso = Boolean(solicitud && !solicitud.enviadaAt);
  const pasos = [{ texto: "Pedido recibido", icon: Check, listo: true }, { texto: "Preparamos el archivo", icon: PackageOpen, listo: false }, { texto: "Llega a tu correo", icon: Mail, listo: false }];
  return (
    <Card className="grid grid-cols-1 gap-6 rounded-2xl p-5 sm:p-6 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] @4xl:items-center">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold tracking-tight">Llevate una copia de tus datos</h2>
          <p className="text-sm text-muted-foreground">Te mandamos por correo una planilla de Excel por cada tema. Los documentos se descargan desde Archivos.</p>
        </div>
        {enCurso ? (
          <div className="space-y-4">
            <ol className="space-y-3">
              {pasos.map(({ texto, icon: Icon, listo }) => (
                <li key={texto} className={cn("flex items-center gap-3 text-sm", listo ? "font-medium" : "text-muted-foreground")}>
                  <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-full", listo ? "bg-status-success-bg text-status-success-fg" : "bg-muted")}><Icon className="size-4" /></span>{texto}
                </li>
              ))}
            </ol>
            <p className="text-sm text-muted-foreground">La pidió {solicitud!.user.nombre} el {fechaLarga(diaDe(solicitud!.createdAt))}. Va a {solicitud!.user.email}.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <Button className="h-11 md:h-9" disabled={pendiente} onClick={() => iniciar(async () => {
              const { error } = await pedirDatos();
              if (error) toast.error(error); else toast.success("Pedido registrado. Te avisamos cuando salga.");
            })}><Send />Pedir una copia</Button>
            {solicitud?.enviadaAt && <p className="text-sm text-muted-foreground">La última salió el {fechaLarga(diaDe(solicitud.enviadaAt))} a {solicitud.user.email}.</p>}
          </div>
        )}
      </div>
      <ul aria-label="Planillas incluidas" className="grid grid-cols-2 gap-2.5 @md:grid-cols-4">
        {PLANILLAS.map((nombre) => (
          <li key={nombre} className="flex items-center gap-2.5 rounded-xl bg-muted/60 p-3 text-sm @md:flex-col @md:items-start @md:gap-4">
            <FileSpreadsheet aria-hidden className="size-5 text-status-success-solid @md:size-6" />{nombre}
          </li>
        ))}
      </ul>
    </Card>
  );
}

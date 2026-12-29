"use client";

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Bot, CircleHelp, ClipboardList, Flame, LockKeyhole, Pencil, Snowflake, Sun, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { corregirFicha } from "@/actions/ficha";
import type { FichaRapida, ValorFicha } from "@/lib/queries";
import { formatDateTime } from "@/lib/utils";
import { TEMPERATURAS } from "@/lib/types";

const etiquetas: Record<string,string> = {
  temperatura:"Temperatura", operacion:"Operación", tipo_propiedad:"Tipo de propiedad", ciudad:"Ciudad", zonas:"Zonas",
  presupuesto_min:"Presupuesto mínimo", presupuesto_max:"Presupuesto máximo", moneda:"Moneda",
  dormitorios_min:"Dormitorios mínimos", requisitos:"Requisitos", preferencias:"Preferencias",
  forma_de_pago:"Forma de pago", urgencia:"Urgencia", estado_conversacion:"Situación",
  proximo_paso_sugerido:"Paso sugerido", propiedades_interes:"Propiedades de interés", nombre:"Nombre informado",
};
const propios = ["operacion","tipo_propiedad","ciudad","zonas","presupuesto_min","presupuesto_max","moneda",
  "dormitorios_min","requisitos","preferencias"];
const listas = ["tipo_propiedad","zonas","requisitos","preferencias","propiedades_interes"];
const opciones: Record<string,string[]> = {
  operacion:["comprar","alquilar","vender","tasar","consulta"], moneda:["ARS","USD"],
  temperatura:["fria","tibia","caliente","sin_evaluar"],
};
const estados = {
  fria:[Snowflake,"bg-sky-500/10 text-sky-700 dark:text-sky-300"],
  tibia:[Sun,"bg-amber-500/10 text-amber-800 dark:text-amber-300"],
  caliente:[Flame,"bg-orange-500/10 text-orange-700 dark:text-orange-300"],
  sin_evaluar:[CircleHelp,"bg-muted text-muted-foreground"],
} as const;
const reacciones: Record<string,string> = {consulta:"Consultó",interes:"Mostró interés",descarte:"Descartó",
  solicitud_visita:"Pidió una visita",reconsideracion:"Volvió a considerarla"};

function formato(v:ValorFicha) {
  if (v === null) return "Criterio retirado";
  if (typeof v === "number") return v.toLocaleString("es-AR");
  return (Array.isArray(v) ? v.join(", ") : v).replaceAll("_"," ");
}

function Editor({ id, ficha }: { id:string; ficha:FichaRapida }) {
  const router = useRouter();
  const [abierto, abrir] = useState(false);
  const [campo, elegir] = useState(ficha.busqueda_id || !ficha.conversacion_id ? "operacion" : "temperatura");
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState("");
  const actual = ficha.datos[campo];
  const protegido = ficha.fuentes[campo]?.version;
  const numero = campo.startsWith("presupuesto") || campo === "dormitorios_min";
  const valor = Array.isArray(actual) ? actual.join(", ") : actual ?? (campo==="temperatura" ? "sin_evaluar" : "");
  return <Dialog open={abierto} onOpenChange={v=>{abrir(v);setError("");}}>
    <DialogTrigger asChild><Button variant="outline" size="sm"><Pencil />Editar ficha</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogHeader><DialogTitle>Editar ficha</DialogTitle>
        <DialogDescription>{ficha.busquedas.find(b=>b.id===ficha.busqueda_id)?.nombre ?? "Consulta y búsqueda principal"}.
          La corrección tiene prioridad hasta que la liberes.</DialogDescription>
      </DialogHeader>
      <form className="space-y-4 text-sm" onSubmit={e=>{
        e.preventDefault();
        const datos = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        const liberar = datos.get("accion")==="liberar";
        const texto = String(datos.get("valor") ?? "").trim();
        const motivo = String(datos.get("motivo") ?? "").trim();
        if (!motivo || (!liberar && !texto)) return setError("Completá el valor y el motivo.");
        const valor = liberar || (campo==="temperatura" && texto==="sin_evaluar") ? null :
          numero ? Number(texto) : listas.includes(campo) ? texto.split(",").map(s=>s.trim()).filter(Boolean) : texto;
        iniciar(async()=>{
          const fallo = await corregirFicha(id,{campo,valor,motivo,version:ficha.version,
            busqueda_id:ficha.busqueda_id,accion:liberar ? "liberar" : "corregir"});
          if (fallo) { setError(fallo); return; }
          abrir(false);
          toast.success(liberar ? "Corrección liberada" : "Ficha actualizada");
          router.refresh();
        });
      }}>
        <label className="grid gap-1.5">Campo
          <NativeSelect value={campo} onChange={e=>{elegir(e.target.value);setError("");}}>
            {Object.entries(etiquetas).filter(([k])=>ficha.busqueda_id ? propios.includes(k) : k!=="temperatura" || ficha.conversacion_id)
              .map(([k,v])=><NativeSelectOption key={k} value={k}>{v}</NativeSelectOption>)}
          </NativeSelect>
        </label>
        <label key={campo} className="grid gap-1.5">Valor
          {opciones[campo] ? <NativeSelect name="valor" defaultValue={valor}>
            {opciones[campo].map(op=><NativeSelectOption key={op} value={op}>
              {campo==="temperatura" ? TEMPERATURAS[op as keyof typeof TEMPERATURAS] ?? "Sin evaluar" : op}
            </NativeSelectOption>)}
          </NativeSelect> : <Input name="valor" defaultValue={valor} type={numero ? "number":"text"}
            min={numero ? 0 : undefined} step={campo==="dormitorios_min" ? 1 : "any"} />}
        </label>
        {listas.includes(campo) && <p className="text-xs text-muted-foreground">Separá los valores con comas.</p>}
        <label className="grid gap-1.5">Motivo de la edición
          <Textarea required name="motivo" maxLength={300} placeholder="¿Cómo confirmaste el dato?" />
        </label>
        {error && <p className="text-destructive" role="alert">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button disabled={pendiente} name="accion" value="corregir" type="submit">Guardar corrección</Button>
          {protegido && <Button disabled={pendiente} variant="outline" name="accion" value="liberar" type="submit">
            Liberar corrección</Button>}
        </div>
      </form>
    </DialogContent>
  </Dialog>;
}

export function LeadPerfil({ id, ficha, completa=false, compacta=false }: { id:string; ficha:FichaRapida; completa?:boolean; compacta?:boolean }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const { datos, fuentes } = ficha;
  const temp = (datos.temperatura ?? "sin_evaluar") as keyof typeof estados;
  const [Icono, tono] = estados[temp];
  const extras = ficha.busquedas.filter(b=>!b.principal);
  const [ampliar, mostrar] = useState(false);
  const campos = Object.keys(etiquetas).filter(k=>k in datos);
  const principales = ["operacion","tipo_propiedad","zonas","presupuesto_max","dormitorios_min","temperatura"];
  const breves = principales.filter(k=>k in datos && datos[k]!=null);
  const resumida = compacta && !ampliar;
  return <Card className="min-w-0 [overflow-wrap:anywhere]">
    <CardHeader className="flex-row flex-wrap items-center gap-2 space-y-0 py-3">
      {compacta ? <Bot className="size-4 text-primary" /> : <ClipboardList className="size-4 text-primary" />}
      <CardTitle className="mr-auto text-sm">{completa ? "Qué busca" : compacta ? "Ficha de Martina" : "Ficha rápida"}</CardTitle>
      {ficha.editable && <Editor id={id} ficha={ficha} key={(ficha.busqueda_id ?? id)+ficha.version} />}
    </CardHeader>
    <CardContent className="space-y-4 text-sm">
      {!resumida && <p className="text-xs text-muted-foreground">Abrí un dato para ver su origen.</p>}
      {extras.length>0 && <div className="space-y-1.5 [&_[data-slot=native-select-wrapper]]:w-full">
        <label className="text-xs text-muted-foreground" htmlFor="busqueda-ficha">Principal y {extras.length} {extras.length===1?"búsqueda adicional":"búsquedas adicionales"}</label>
        <NativeSelect id="busqueda-ficha" value={ficha.busqueda_id ?? ""} onChange={event=>{
          const q = new URLSearchParams(params.toString());
          if (event.target.value) q.set("busqueda_id",event.target.value); else q.delete("busqueda_id");
          for (const k of ["cursor","cursor_equipo","cursor_propiedades","cursor_reacciones"]) q.delete(k);
          router.replace(path+"?"+q.toString(),{scroll:false});
        }}>
          <NativeSelectOption value="">Búsqueda principal</NativeSelectOption>
          {extras.map(b=><NativeSelectOption key={b.id} value={b.id}>{b.nombre}{!b.activa && " (pausada)"}</NativeSelectOption>)}
        </NativeSelect>
      </div>}
      {(ficha.paso || ficha.fecha) && <div className="rounded-lg bg-primary/5 p-3">
        <p className="mb-1 flex items-center gap-2 text-xs font-medium text-primary"><CalendarClock className="size-4" />
          {ficha.compromiso || ficha.fecha ? "Compromiso del equipo" : "Sugerencia"}</p>
        <p className="font-medium">{ficha.paso}</p>
        {ficha.fecha && <p className="mt-1 text-xs">Fecha acordada · {ficha.fecha.split("-").reverse().join("/")}</p>}
      </div>}
      {resumida && !breves.length && <p className="text-muted-foreground">Aún no hay criterios de búsqueda registrados.</p>}
      <div className={completa ? "grid gap-x-6 sm:grid-cols-2" : ""}>
        {(resumida ? breves : campos).map(k=>{
          const fuente = fuentes[k];
          return <details key={k} className="min-w-0 border-b py-2">
            <summary className="cursor-pointer text-xs text-muted-foreground">
              {etiquetas[k]} {fuente.version && <LockKeyhole className="inline size-3 text-primary" />}
              <span className="mt-1 block text-sm font-medium text-foreground first-letter:uppercase">
                {k==="temperatura" ? <Badge className={tono}><Icono />{temp==="sin_evaluar"?"Sin evaluar":TEMPERATURAS[temp]}</Badge>
                  : <>{resumida && k === "presupuesto_max" && datos.moneda && <span>{datos.moneda} </span>}{formato(datos[k])}</>}
              </span>
            </summary>
            <div className="mt-2 space-y-1 rounded-md bg-muted/60 p-2 text-xs">
              <p>{[fuente.origen,fuente.actor,fuente.fecha && formatDateTime(fuente.fecha)].filter(Boolean).join(" · ")}</p>
              {fuente.cita && <p>“{fuente.cita}” · Mensaje #{fuente.mensaje_id}</p>}
              {fuente.motivo && <p>{fuente.motivo}</p>}
            </div>
          </details>;
        })}
      </div>
      {!resumida && ficha.falta.length>0 && <div><p className="mb-2 text-xs font-medium text-muted-foreground">Falta saber</p>
        <div className="flex flex-wrap gap-1">{ficha.falta.map(k=><Badge key={k} variant="outline">{etiquetas[k]}</Badge>)}</div></div>}
      {completa && ficha.origen && <p>Propiedad de origen · {ficha.origen.titulo}</p>}
      {!resumida && !completa && ficha.compartidas.map(p=><p className="text-xs" key={p.mensaje_id+p.propiedad_id}>
        Recomendada · {p.titulo} · Mensaje #{p.mensaje_id}</p>)}
      {!resumida && !completa && ficha.reacciones.map(r=><details className="text-xs" key={r.id}>
        <summary className="cursor-pointer">{reacciones[r.tipo]} · {r.titulo}</summary>
        <p className="mt-1 text-muted-foreground">“{r.cita}” · Mensaje #{r.mensaje_id}</p>
      </details>)}
      {compacta && <Button size="sm" variant="ghost" className="-ml-2 text-primary" aria-expanded={ampliar}
        onClick={()=>mostrar(!ampliar)}>{ampliar ? "Mostrar menos" : "Ver todos los datos"}</Button>}
    </CardContent>
  </Card>;
}

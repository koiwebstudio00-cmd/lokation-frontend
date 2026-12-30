import { LeadPerfil } from "@/components/leads/lead-perfil";
import { BusquedasMartina } from "@/components/leads/busquedas-martina";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getFichaMartina, getSeguimientoMartina, getLead, type ReaccionPropiedad, type ValorFicha } from "@/lib/queries";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Ficha de Martina" };

const etiquetas: Record<string, string> = {
  temperatura:"Temperatura", preferencias:"Preferencias", nombre: "Nombre", operacion: "Operación", tipo_propiedad: "Tipo de propiedad",
  ciudad: "Ciudad", zonas: "Zonas", dormitorios_min: "Dormitorios mínimos",
  presupuesto_min: "Presupuesto mínimo", presupuesto_max: "Presupuesto máximo",
  moneda: "Moneda", forma_de_pago: "Forma de pago", urgencia: "Urgencia",
  requisitos: "Requisitos", propiedades_interes: "Propiedades que le interesaron",
  estado_conversacion: "Dónde quedó la conversación", proximo_paso_sugerido: "Próximo paso",
};

const reacciones: Record<ReaccionPropiedad, string> = {
  consulta: "Consultó", interes: "Mostró interés", descarte: "Descartó",
  solicitud_visita: "Pidió una visita", reconsideracion: "Volvió a considerarla",
};

function mostrar(valor: ValorFicha) {
  if (valor === null) return "Criterio retirado";
  if (Array.isArray(valor)) return valor.map(v => v.replaceAll("_", " ")).join(", ");
  return typeof valor === "number" ? valor.toLocaleString("es-AR") : valor;
}

export default async function FichaPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ cursor?: string; cursor_propiedades?: string; cursor_reacciones?: string; busqueda_id?:string; cursor_equipo?:string }>;
}) {
  const [{ id }, { cursor, cursor_propiedades, cursor_reacciones, busqueda_id, cursor_equipo }] = await Promise.all([params, searchParams]);
  const [lead, ficha, seguimiento] = await Promise.all([getLead(id,true), getFichaMartina(id, cursor, cursor_propiedades, cursor_reacciones, busqueda_id, cursor_equipo), getSeguimientoMartina(id)]);
  if (!lead || !ficha) notFound();

  const query = {cursor,cursor_propiedades,cursor_reacciones,busqueda_id,cursor_equipo};
  const propiedades = ficha.propiedades_compartidas;
  const actividad = ficha.reacciones_propiedades;
  const ruta = `/consultas/${id}/ficha`;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Button asChild variant="outline" size="sm">
        <Link href={{pathname:`/consultas/${id}`,query:{busqueda_id}}} prefetch={false}><ArrowLeft /> Volver a la consulta</Link>
      </Button>
      <h1 className="text-2xl font-semibold">Ficha de Martina · {lead.nombre}</h1>
      {!ficha.rapida.conversacion_id && <Card>
        <CardHeader><CardTitle>Consulta original</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm [overflow-wrap:anywhere]">
          <p className="whitespace-pre-wrap">{lead.mensaje}</p>
          <p className="text-muted-foreground">{formatDateTime(lead.created_at)} · {lead.canal}</p>
        </CardContent>
      </Card>}
      <LeadPerfil id={id} ficha={ficha.rapida} completa />
      <Card id="equipo">
        <CardHeader><CardTitle>Correcciones del equipo</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {!ficha.ediciones.length && <p className="text-muted-foreground">Sin correcciones registradas.</p>}
          {ficha.ediciones.map(e=><div key={e.version} className="border-l-2 border-primary/40 pl-3 [overflow-wrap:anywhere]">
            <p className="font-medium">{etiquetas[e.campo]} · {e.accion==="liberar" ? "Corrección liberada" :
              e.campo==="temperatura" && e.valor===null ? "Sin evaluar" : mostrar(e.valor)}</p>
            <p>{e.motivo}</p>
            <p className="text-xs text-muted-foreground">{e.busqueda?.nombre ?? "Consulta"} · {e.actor.nombre} · {formatDateTime(e.fecha)} · v{e.version}</p>
          </div>)}
          {ficha.siguiente_equipo && <Button asChild variant="outline" size="sm">
            <Link prefetch={false} href={{pathname:ruta,query:{...query,cursor_equipo:ficha.siguiente_equipo},hash:"equipo"}}>Correcciones anteriores</Link>
          </Button>}
        </CardContent>
      </Card>
      <Card id="propiedades">
        <CardHeader><CardTitle>Propiedades compartidas por Martina</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {propiedades.data.length ? <ul className="space-y-3">
            {propiedades.data.map(p => <li key={p.mensaje_id + p.propiedad_id}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{p.titulo}</p>
                {p.descartada && <Badge variant="secondary">Descartada</Badge>}
              </div>
              <p className="text-sm text-muted-foreground">Mensaje #{p.mensaje_id} · {formatDateTime(p.fecha)}</p>
            </li>)}
          </ul> : <p>Sin envíos de propiedades registrados en esta página.</p>}
          {propiedades.siguiente && <Button asChild variant="outline" size="sm">
            <Link prefetch={false} href={{ pathname: ruta, query: { ...query, cursor_propiedades: propiedades.siguiente }, hash: "propiedades" }}>
              Ver envíos anteriores
            </Link>
          </Button>}
        </CardContent>
      </Card>
      {actividad && <Card id="reacciones">
        <CardHeader><CardTitle>Qué dijo sobre cada propiedad</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {actividad.data.length ? <ol className="space-y-4">
            {actividad.data.map(r => <li key={r.id}>
              <p className="font-medium">{r.titulo} · {reacciones[r.tipo]}</p>
              {r.motivo && <p className="text-sm">Motivo · {r.motivo}</p>}
              <blockquote className="border-l-2 pl-3 text-sm">“{r.cita}”</blockquote>
              <p className="text-xs text-muted-foreground">Mensaje #{r.mensaje_id} · {formatDateTime(r.fecha)}</p>
            </li>)}
          </ol> : <p>Todavía no hay reacciones registradas.</p>}
          {actividad.siguiente && <Button asChild variant="outline" size="sm">
            <Link prefetch={false} href={{ pathname: ruta, query: { ...query, cursor_reacciones: actividad.siguiente }, hash: "reacciones" }}>
              Ver reacciones anteriores
            </Link>
          </Button>}
        </CardContent>
      </Card>}
      {seguimiento && <BusquedasMartina lead={id} datos={seguimiento} ficha={ficha.rapida}/>}
      <Card id="cambios">
        <CardHeader><CardTitle>Historial de la ficha</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {ficha.historial.length ? <ol className="space-y-4">
            {ficha.historial.map(c => <li key={c.mensaje_id + c.campo}>
              <p className="font-medium">{etiquetas[c.campo] ?? c.campo} · {mostrar(c.valor)}</p>
              <blockquote className="border-l-2 pl-3 text-sm">“{c.cita}”</blockquote>
              <p className="text-xs text-muted-foreground">Mensaje #{c.mensaje_id} · {formatDateTime(c.fecha)}</p>
            </li>)}
          </ol> : <p>Sin cambios registrados en esta página.</p>}
          {ficha.siguiente && <Button asChild variant="outline" size="sm">
            <Link prefetch={false} href={{ pathname: ruta, query: { ...query, cursor: ficha.siguiente }, hash: "cambios" }}>
              Ver cambios anteriores
            </Link>
          </Button>}
        </CardContent>
      </Card>
      {(cursor || cursor_propiedades || cursor_reacciones || cursor_equipo) && <Button asChild variant="outline" size="sm">
        <Link href={{pathname:ruta,query:{busqueda_id}}} prefetch={false}>Ver actividad más reciente</Link>
      </Button>}
    </div>
  );
}

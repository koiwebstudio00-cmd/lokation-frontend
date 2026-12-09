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
  nombre: "Nombre", operacion: "Operación", tipo_propiedad: "Tipo de propiedad",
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
  searchParams: Promise<{ cursor?: string; cursor_propiedades?: string; cursor_reacciones?: string }>;
}) {
  const [{ id }, { cursor, cursor_propiedades, cursor_reacciones }] = await Promise.all([params, searchParams]);
  const [lead, ficha, seguimiento] = await Promise.all([getLead(id), getFichaMartina(id, cursor, cursor_propiedades, cursor_reacciones), getSeguimientoMartina(id)]);
  if (!lead || !ficha) notFound();

  const actuales = Object.entries(ficha.actual).filter(([, valor]) => valor !== null);
  const propiedades = ficha.propiedades_compartidas;
  const actividad = ficha.reacciones_propiedades;
  const ruta = `/consultas/${id}/ficha`;
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <Button asChild variant="outline" size="sm">
        <Link href={`/consultas/${id}`} prefetch={false}><ArrowLeft /> Volver a la consulta</Link>
      </Button>
      <h1 className="text-2xl font-semibold">Ficha de Martina · {lead.nombre}</h1>
      <Card>
        <CardHeader><CardTitle>Qué busca</CardTitle></CardHeader>
        <CardContent>
          {actuales.length ? <dl className="grid gap-3 sm:grid-cols-2">
            {actuales.map(([campo, valor]) => <div key={campo}>
              <dt className="text-sm text-muted-foreground">{etiquetas[campo] ?? campo}</dt>
              <dd className="break-words">{mostrar(valor)}</dd>
            </div>)}
          </dl> : <p>Todavía no hay criterios vigentes registrados.</p>}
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
              <p className="text-sm text-muted-foreground">Envío aceptado · {formatDateTime(p.fecha)}</p>
            </li>)}
          </ul> : <p>Sin envíos de propiedades registrados en esta página.</p>}
          {propiedades.siguiente && <Button asChild variant="outline" size="sm">
            <Link prefetch={false} href={{ pathname: ruta, query: { cursor, cursor_propiedades: propiedades.siguiente, cursor_reacciones }, hash: "propiedades" }}>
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
              <p className="text-xs text-muted-foreground">{formatDateTime(r.fecha)}</p>
            </li>)}
          </ol> : <p>Todavía no hay reacciones registradas.</p>}
          {actividad.siguiente && <Button asChild variant="outline" size="sm">
            <Link prefetch={false} href={{ pathname: ruta, query: { cursor, cursor_propiedades, cursor_reacciones: actividad.siguiente }, hash: "reacciones" }}>
              Ver reacciones anteriores
            </Link>
          </Button>}
        </CardContent>
      </Card>}
      {seguimiento && <BusquedasMartina lead={id} datos={seguimiento}/>}
      <Card id="cambios">
        <CardHeader><CardTitle>Historial de la ficha</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {ficha.historial.length ? <ol className="space-y-4">
            {ficha.historial.map(c => <li key={c.mensaje_id + c.campo}>
              <p className="font-medium">{etiquetas[c.campo] ?? c.campo} · {mostrar(c.valor)}</p>
              <blockquote className="border-l-2 pl-3 text-sm">“{c.cita}”</blockquote>
              <p className="text-xs text-muted-foreground">{formatDateTime(c.fecha)}</p>
            </li>)}
          </ol> : <p>Sin cambios registrados en esta página.</p>}
          {ficha.siguiente && <Button asChild variant="outline" size="sm">
            <Link prefetch={false} href={{ pathname: ruta, query: { cursor: ficha.siguiente, cursor_propiedades, cursor_reacciones }, hash: "cambios" }}>
              Ver cambios anteriores
            </Link>
          </Button>}
        </CardContent>
      </Card>
      {(cursor || cursor_propiedades || cursor_reacciones) && <Button asChild variant="outline" size="sm">
        <Link href={ruta} prefetch={false}>Ver actividad más reciente</Link>
      </Button>}
    </div>
  );
}

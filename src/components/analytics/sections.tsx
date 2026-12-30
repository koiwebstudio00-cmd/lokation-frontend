import {
  Bot,
  ChartNoAxesCombined,
  CheckCheck,
  CircleAlert,
  Clock3,
  ContactRound,
  House,
  HousePlus,
  Inbox,
  MessageCircleReply,
  MessagesSquare,
  Percent,
  SearchX,
  UserRoundCheck,
} from "lucide-react";
import { Table, TableHead, TableRow, TableCell, TableBody, TableHeader } from "@/components/ui/table";
import { DailyVolume } from "@/components/analytics/daily-volume";
import { IdleProperties } from "@/components/analytics/idle-properties";
import {
  AGE_LABELS,
  CHANNEL_LABELS,
  CLASSIFICATION_LABELS,
  HANDOFF_LABELS,
  INTENT_LABELS,
  OPERATION_LABELS,
  ORIGIN_LABELS,
  PROPERTY_RELATION_LABELS,
  PROPERTY_STATE_LABELS,
  STATE_LABELS,
  TEMPERATURE_LABELS,
  TYPE_LABELS,
  WEEKDAY_LABELS,
  minutes,
} from "@/components/analytics/labels";
import { AnalyticsMetric, Breakdown } from "@/components/analytics/metric";
import { TimeDistribution } from "@/components/analytics/time-distribution";
import { TopProperties } from "@/components/analytics/top-properties";
import { ZoneDemand } from "@/components/analytics/zone-demand";
import { ETAPAS } from "@/lib/types";
import type {
  AnalyticsLeads,
  AnalyticsOverview,
  AnalyticsProperties,
  AnalyticsSofia,
} from "@/lib/types";

// Las secciones de Analíticas, compartidas entre la pantalla (con filtros y
// pestañas) y el reporte mensual imprimible. `readOnly` saca lo interactivo
// (botón de destacar) para el PDF.

export function AnalyticsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 border-t-2 border-foreground/15 pt-4 print:break-inside-avoid-page">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

// Horario comercial de referencia para resaltar lo que Agente IA atiende "fuera
// de hora": antes de las 9, después de las 20 y fines de semana.
const offHours = (hour: number) => hour < 9 || hour >= 20;
const weekend = (day: number) => day >= 6;

export function OverviewSections({ data }: { data: AnalyticsOverview }) {
  const { kpis } = data;
  const prev = data.previous_kpis;

  return (
    <>
      <AnalyticsSection
        title="Actividad comercial"
        description="Volumen, velocidad de atención y avance de los leads recibidos."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <AnalyticsMetric
            label="Consultas recibidas"
            value={kpis.leads_created}
            detail="Altas dentro del período"
            icon={Inbox}
            comparison={{ current: kpis.leads_created, previous: prev?.leads_created, format: "count" }}
          />
          <AnalyticsMetric
            label="Consultas tomadas"
            value={kpis.leads_taken}
            detail={`${kpis.take_rate}% de las recibidas`}
            icon={UserRoundCheck}
            comparison={{ current: kpis.take_rate, previous: prev?.take_rate, format: "pct" }}
          />
          <AnalyticsMetric
            label="Tiempo mediano de toma"
            value={minutes(kpis.median_take_minutes)}
            detail="Desde la entrada hasta la primera toma"
            icon={Clock3}
            comparison={{
              current: kpis.median_take_minutes,
              previous: prev?.median_take_minutes,
              format: "minutes",
              lowerIsBetter: true,
            }}
          />
          <AnalyticsMetric
            label="Conversión actual"
            value={`${kpis.cohort_conversion_rate}%`}
            detail={`${kpis.ganadas} leads marcados como ganados`}
            icon={Percent}
            comparison={{ current: kpis.cohort_conversion_rate, previous: prev?.cohort_conversion_rate, format: "pct" }}
          />
        </div>
        <Breakdown
          title="Estado actual de los leads"
          description="Cómo se encuentran hoy los leads que ingresaron en el período."
          values={{ nueva: kpis.nuevas, en_contacto: kpis.en_contacto, ganada: kpis.ganadas, perdida: kpis.perdidas }}
          labels={STATE_LABELS}
        />
      </AnalyticsSection>

      <div className="grid gap-5 lg:grid-cols-2 print:grid-cols-2">
        <AnalyticsSection
          title="Agente IA y derivaciones"
          description="Conversaciones atendidas por el agente y transferidas al equipo."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <AnalyticsMetric
              label="Conversaciones de Agente IA"
              value={kpis.sofia_conversations}
              detail="Iniciadas dentro del período"
              icon={Bot}
              comparison={{ current: kpis.sofia_conversations, previous: prev?.sofia_conversations, format: "count" }}
            />
            <AnalyticsMetric
              label="Derivadas al equipo"
              value={kpis.handed_off_conversations}
              detail={`${kpis.handoff_rate}% de las conversaciones`}
              icon={ContactRound}
              comparison={{ current: kpis.handoff_rate, previous: prev?.handoff_rate, format: "pct" }}
            />
          </div>
        </AnalyticsSection>
        <AnalyticsSection title="Inventario" description="Estado actual de las propiedades disponibles.">
          <div className="grid gap-3 sm:grid-cols-2">
            <AnalyticsMetric label="Disponibles" value={kpis.active_properties} detail="Inventario activo actual" icon={House} />
            <AnalyticsMetric
              label="Sin consultas nunca"
              value={kpis.active_properties_without_leads}
              detail="Disponibles sin ninguna consulta registrada"
              icon={ChartNoAxesCombined}
            />
          </div>
        </AnalyticsSection>
      </div>
    </>
  );
}

function Comercial({ datos }: { datos: AnalyticsLeads["comercial"] }) {
  const porcentaje = (n: number | null) => n === null ? "Sin datos" : n.toLocaleString("es-AR") + "%";
  return (
    <AnalyticsSection title="Gestión comercial"
      description={`Seguimiento de ${datos.consultas} consultas ingresadas en el período. Se excluyen importaciones, pruebas y fechas estimadas.`}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnalyticsMetric label="Para contactar" icon={Inbox} value={datos.pendientes} detail="Pendientes de primer contacto" />
        <AnalyticsMetric label="Visitas confirmadas" icon={House} value={datos.visitas} detail="Una por consulta" />
        <AnalyticsMetric label="Recuperación" icon={MessageCircleReply} value={porcentaje(datos.recuperacion)}
          detail={datos.resueltos ? `Con respuesta · ${datos.recuperados} de ${datos.resueltos}` : "Sin recontactos resueltos"} />
        <AnalyticsMetric label="Éxito comercial" icon={Percent} value={porcentaje(datos.exito)}
          detail={datos.total ? `Ganadas · ${datos.ganadas} de ${datos.total}` : "Sin cierres en el período"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium">Tiempo mediano por etapa completada</h3>
          {datos.etapas.map(e => <div key={e.etapa} className="flex justify-between border-b py-2 text-sm">
            <span>{ETAPAS[e.etapa]}</span><span>{e.minutos < 1 ? Math.round(e.minutos * 60) + " s" : minutes(Math.round(e.minutos))}</span>
          </div>)}
          {!datos.etapas.length && <p className="text-sm text-muted-foreground">Sin datos</p>}
        </div>
        <div className="min-w-0 space-y-2">
          <h3 className="text-sm font-medium">Cierres del período por canal y vendedor</h3>
          <p className="text-xs text-muted-foreground">Se usa la fecha del primer cierre y el resultado actualizado, sin importar cuándo ingresó la consulta.</p>
          {datos.cierres.length ? <Table>
            <TableHeader><TableRow><TableHead>Canal</TableHead><TableHead>Vendedor</TableHead>
              <TableHead>Ganadas</TableHead><TableHead>Perdidas</TableHead></TableRow></TableHeader>
            <TableBody>{datos.cierres.map(c => <TableRow key={c.canal + c.vendedor_id}>
              <TableCell>{CHANNEL_LABELS[c.canal] ?? c.canal}</TableCell><TableCell>{c.vendedor ?? "Sin asignar"}</TableCell>
              <TableCell>{c.ganadas}</TableCell><TableCell>{c.total - c.ganadas}</TableCell>
            </TableRow>)}</TableBody>
          </Table> : <p className="text-sm text-muted-foreground">Sin datos</p>}
        </div>
      </div>
    </AnalyticsSection>
  );
}

export function LeadsSections({ data, readOnly = false }: { data: AnalyticsLeads; readOnly?: boolean }) {
  const delayed = data.pending_by_age.over_24h ?? 0;
  const prev = data.previous_summary;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnalyticsMetric
          label="Leads recibidos"
          value={data.summary.total}
          detail="Una consulta recibida crea un lead"
          icon={Inbox}
          comparison={{ current: data.summary.total, previous: prev?.total, format: "count" }}
        />
        <AnalyticsMetric
          label="Leads tomados"
          value={data.summary.taken}
          detail={`${data.summary.take_rate}% ya tiene atención`}
          icon={CheckCheck}
          comparison={{ current: data.summary.take_rate, previous: prev?.take_rate, format: "pct" }}
        />
        <AnalyticsMetric
          label="Pendientes de toma"
          value={data.summary.untaken}
          detail={delayed > 0 ? `${delayed} con más de 24 horas` : "Sin pendientes demorados"}
          icon={CircleAlert}
          comparison={{ current: data.summary.untaken, previous: prev?.untaken, format: "count", lowerIsBetter: true }}
        />
        <AnalyticsMetric
          label="Tiempo típico de toma"
          value={minutes(data.summary.median_take_minutes)}
          detail="Mediana desde que ingresan"
          icon={Clock3}
          comparison={{
            current: data.summary.median_take_minutes,
            previous: prev?.median_take_minutes,
            format: "minutes",
            lowerIsBetter: true,
          }}
        />
      </div>

      <Comercial datos={data.comercial} />

      <AnalyticsSection
        title="Entrada de consultas"
        description="Cuándo llegan, por qué canal y si están vinculadas a una propiedad."
      >
        <DailyVolume rows={data.daily} />
        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          <Breakdown title="Canal de entrada" values={data.by_channel} labels={CHANNEL_LABELS} />
          <Breakdown title="Consulta general o por propiedad" values={data.by_property_relation} labels={PROPERTY_RELATION_LABELS} />
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        title="Atención del equipo"
        description="Qué tan rápido se toman los leads y cuáles necesitan seguimiento."
      >
        <div className="rounded-xl grid gap-3 border bg-background p-4 sm:grid-cols-3">
          <div><p className="text-xs text-muted-foreground">Asignados</p><p className="mt-1 text-xl font-semibold tabular-nums">{data.summary.assigned}</p></div>
          <div><p className="text-xs text-muted-foreground">Sin asignar</p><p className="mt-1 text-xl font-semibold tabular-nums">{data.summary.unassigned}</p></div>
          <div><p className="text-xs text-muted-foreground">El 90% se tomó antes de</p><p className="mt-1 text-xl font-semibold tabular-nums">{minutes(data.summary.p90_take_minutes)}</p></div>
        </div>
        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          {readOnly ? null : (
            <Breakdown title="Pendientes por antigüedad" values={data.pending_by_age} labels={AGE_LABELS} />
          )}
          <Breakdown title="Dónde se tomó el lead" values={data.by_taken_origin} labels={ORIGIN_LABELS} />
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        title="Estado comercial"
        description="Avance y calidad actual de los leads creados en el período."
      >
        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          <Breakdown title="Etapa actual" values={data.by_state} labels={STATE_LABELS} />
          <Breakdown title="Clasificación" values={data.by_classification} labels={CLASSIFICATION_LABELS} />
        </div>
      </AnalyticsSection>
    </>
  );
}

export function SofiaSections({ data }: { data: AnalyticsSofia }) {
  const s = data.summary;
  const prev = data.previous_summary;
  const offHoursCount =
    data.by_hour.filter((row) => offHours(row.bucket)).reduce((sum, row) => sum + row.count, 0);
  const weekendCount =
    data.by_weekday.filter((row) => weekend(row.bucket)).reduce((sum, row) => sum + row.count, 0);
  const share = (part: number) => (s.conversations === 0 ? 0 : Math.round((part / s.conversations) * 100));

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnalyticsMetric
          label="Conversaciones"
          value={s.conversations}
          detail="Iniciadas en el período"
          icon={Bot}
          comparison={{ current: s.conversations, previous: prev?.conversations, format: "count" }}
        />
        <AnalyticsMetric
          label="Derivadas al equipo"
          value={s.handed_off}
          detail={`${s.handoff_rate}% de las conversaciones`}
          icon={ContactRound}
          comparison={{ current: s.handoff_rate, previous: prev?.handoff_rate, format: "pct" }}
        />
        <AnalyticsMetric
          label="Toma de derivaciones"
          value={minutes(s.median_handoff_take_minutes)}
          detail="Mediana hasta que un vendedor la toma"
          icon={Clock3}
          comparison={{
            current: s.median_handoff_take_minutes,
            previous: prev?.median_handoff_take_minutes,
            format: "minutes",
            lowerIsBetter: true,
          }}
        />
        <AnalyticsMetric
          label="Recuperadas por seguimiento"
          value={s.recovered_by_followup}
          detail={`${s.recovery_rate}% de ${s.followed_up} con seguimiento automático`}
          icon={MessageCircleReply}
          comparison={{ current: s.recovery_rate, previous: prev?.recovery_rate, format: "pct" }}
        />
      </div>

      {!!data.reactivacion?.length && <AnalyticsSection title="Resultados de las novedades" description="Por propiedad y canal. La respuesta es la siguiente entrada del lead antes de otra novedad. Las visitas y reservas tienen vínculo explícito con la oferta. Ganadas cuenta leads que cerraron después del envío.">
        <Table><TableHeader><TableRow>{["Propiedad","Canal","Envió","Leads","Coincidencias","Ofertas enviadas","Respondieron","Visitaron","Reservaron","Ganaron"].map(h=><TableHead key={h}>{h}</TableHead>)}</TableRow></TableHeader><TableBody>
          {data.reactivacion.map((r,i)=><TableRow key={r.propiedad_id+r.canal+i}><TableCell>{r.titulo}</TableCell><TableCell>{r.canal}</TableCell><TableCell>{r.responsable}</TableCell>
            {[r.leads,r.detectadas,r.enviadas,r.respondidas,r.visitas,r.reservas,r.ganadas].map((v,j)=><TableCell key={j}>{v}</TableCell>)}</TableRow>)}
        </TableBody></Table>
      </AnalyticsSection>}
      {data.por_vendedor && <AnalyticsSection title="Atención por vendedor" description="La primera respuesta se mide desde la asignación hasta la aceptación del mensaje por el canal. Los cierres se atribuyen a quien los registró.">
        {data.por_vendedor.length ? <Table><TableHeader><TableRow>
          {["Vendedor","Leads","Asignaciones","Pendientes","Vencidas","Con respuesta","Primera respuesta (mediana)","Ganadas","Perdidas"].map(c=><TableHead key={c}>{c}</TableHead>)}
        </TableRow></TableHeader><TableBody>{data.por_vendedor.map(v=><TableRow key={v.id}><TableCell>{v.nombre}</TableCell>
          <TableCell>{v.leads}</TableCell><TableCell>{v.intentos}</TableCell><TableCell>{v.pendientes}</TableCell><TableCell>{v.vencidos}</TableCell>
          <TableCell>{v.respondidos}</TableCell><TableCell>{minutes(v.minutos_respuesta)}</TableCell><TableCell>{v.ganadas}</TableCell><TableCell>{v.perdidas}</TableCell>
        </TableRow>)}</TableBody></Table> : <p>Sin asignaciones ni cierres en el período.</p>}
      </AnalyticsSection>}

      <AnalyticsSection
        title="Cuándo escriben"
        description={`${share(offHoursCount)}% de las conversaciones empezó fuera de la franja de referencia de 9 a 20 y ${share(weekendCount)}% un fin de semana. Esta franja es orientativa.`}
      >
        <div className="grid gap-3 lg:grid-cols-[2fr_1fr] print:grid-cols-[2fr_1fr]">
          <TimeDistribution
            title="Por hora del día"
            rows={data.by_hour}
            labelFor={(hour) => `${hour}h`}
            highlight={offHours}
          />
          <TimeDistribution
            title="Por día de la semana"
            rows={data.by_weekday}
            labelFor={(day) => WEEKDAY_LABELS[day - 1] ?? String(day)}
            highlight={weekend}
          />
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        title="Calidad de los contactos"
        description="Lo que Agente IA detecta en la charla: qué busca el lead, qué tan decidido está y si es un cliente real."
      >
        <div className="grid gap-3 lg:grid-cols-3 print:grid-cols-3">
          <Breakdown title="Clasificación" values={data.by_classification} labels={CLASSIFICATION_LABELS} />
          <Breakdown title="Temperatura" values={data.by_temperature} labels={TEMPERATURE_LABELS} />
          <Breakdown title="Intención" values={data.by_intent} labels={INTENT_LABELS} />
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        title="Derivaciones y conversación"
        description="Qué pasa cuando Agente IA pasa la charla a un vendedor, y cuánto se conversa."
      >
        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          <Breakdown title="Resultado de las derivaciones" values={data.by_handoff_result} labels={HANDOFF_LABELS} />
          <div className="rounded-xl grid gap-3 border bg-background p-4 sm:grid-cols-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><MessagesSquare className="size-3.5" /> Mensajes de leads</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{s.lead_messages}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Respuestas de Agente IA</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{s.ai_messages}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Mensajes típicos por lead</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{s.median_lead_messages ?? "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Siguen con Agente IA</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{s.still_with_bot}</p>
            </div>
          </div>
        </div>
      </AnalyticsSection>
    </>
  );
}

export function PropertiesSections({ data, readOnly = false }: { data: AnalyticsProperties; readOnly?: boolean }) {
  const s = data.summary;
  const prev = data.previous_summary;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnalyticsMetric
          label="Disponibles"
          value={s.available}
          detail="Inventario publicado hoy"
          icon={House}
        />
        <AnalyticsMetric
          label="Propiedades nuevas"
          value={s.created}
          detail="Cargadas en el período"
          icon={HousePlus}
          comparison={{ current: s.created, previous: prev?.created, format: "count" }}
        />
        <AnalyticsMetric
          label="Consultas por propiedad"
          value={s.leads_with_property}
          detail={`Sobre ${s.properties_with_leads} propiedades distintas`}
          icon={Inbox}
          comparison={{ current: s.leads_with_property, previous: prev?.leads_with_property, format: "count" }}
        />
        <AnalyticsMetric
          label="Disponibles sin consultas"
          value={s.available_without_leads}
          detail="Ninguna consulta en el período"
          icon={SearchX}
          comparison={{
            current: s.available_without_leads,
            previous: prev?.available_without_leads,
            format: "count",
            lowerIsBetter: true,
          }}
        />
      </div>

      <AnalyticsSection
        title="Demanda por zona"
        description="Dónde se concentran las consultas y cuánta oferta hay para responderlas."
      >
        <ZoneDemand rows={data.demand_by_zone} />
        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          <Breakdown
            title="Zonas que le piden a Agente IA"
            description="Lo que el lead dice que busca por WhatsApp, aunque no haya una propiedad publicada."
            values={data.searched_zones}
            labels={{}}
          />
          <Breakdown
            title="Tipos que le piden a Agente IA"
            values={data.searched_types}
            labels={TYPE_LABELS}
          />
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        title="Qué se consulta"
        description="Consultas del período sobre propiedades puntuales, por tipo y operación."
      >
        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          <Breakdown title="Por tipo de propiedad" values={data.leads_by_type} labels={TYPE_LABELS} />
          <Breakdown title="Por operación" values={data.leads_by_operation} labels={OPERATION_LABELS} />
        </div>
        <TopProperties rows={data.top_properties} readOnly={readOnly} />
      </AnalyticsSection>

      <AnalyticsSection
        title="Inventario"
        description="Foto actual de las propiedades cargadas, y las disponibles que no están generando consultas."
      >
        <div className="grid gap-3 lg:grid-cols-2 print:grid-cols-2">
          <Breakdown title="Propiedades por estado" values={data.inventory_by_state} labels={PROPERTY_STATE_LABELS} />
          <Breakdown title="Disponibles por tipo" values={data.available_by_type} labels={TYPE_LABELS} />
        </div>
        <IdleProperties rows={data.idle_properties} total={s.available_without_leads} />
      </AnalyticsSection>
    </>
  );
}

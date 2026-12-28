"use client";

import { useActionState } from "react";
import { ChevronDown, Save } from "lucide-react";
import { saveAgentConfig, type FollowupSettingsState } from "@/actions/followups";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AgentConfig } from "@/lib/types";

type Campo = {
  name: keyof AgentConfig;
  label: string;
  max: number;
  placeholder?: string;
  ayuda?: string;
  filas?: number;
};

const PRESENTACION: Campo[] = [
  { name: "nombre", label: "Nombre", max: 40, placeholder: "Martina" },
  { name: "quien_atiende", label: "Quién sigue la conversación", max: 60, placeholder: "El equipo",
    ayuda: "Se usa al pasar un chat: «José te escribe por acá para coordinar la visita»." },
  { name: "presentacion", label: "Cómo se presenta", max: 160, placeholder: "asistente virtual de tu inmobiliaria",
    ayuda: "Continúa la frase «Soy Martina, …». Por ejemplo: asistente de José." },
  { name: "tono", label: "Tono", max: 300, placeholder: "Cercano y directo" }
];
const DATOS: Campo[] = [
  { name: "ciudad", label: "Localidad principal", max: 100,
    ayuda: "Si nombran un barrio sin aclarar la ciudad, se busca en esta." },
  { name: "faq", label: "Preguntas frecuentes", max: 4000, filas: 4,
    placeholder: "¿En qué horario atienden? De lunes a viernes de 9 a 18." }
];
const REGLAS: Campo[] = [
  { name: "reglas_catalogo", label: "Al recomendar propiedades", max: 2000, filas: 3,
    placeholder: "Ofrecer primero las que tienen cochera." },
  { name: "instructions", label: "Otras indicaciones", max: 6000, filas: 5,
    ayuda: "No incluyas contraseñas ni datos privados." }
];
const AVANZADO: Campo[] = [
  { name: "model", label: "Modelo de OpenAI", max: 120, placeholder: "El que usa la plataforma",
    ayuda: "Dejalo vacío salvo que necesites otro." },
  { name: "plantilla_novedades", label: "Plantilla de novedades de WhatsApp", max: 128,
    ayuda: "Nombre de la plantilla aprobada por Meta." },
  { name: "idioma_plantilla", label: "Idioma de la plantilla", max: 6, placeholder: "es_AR" }
];

function Campos({ campos, config }: { campos: Campo[]; config: AgentConfig | null }) {
  return campos.map(({ name, label, max, placeholder, ayuda, filas }) => {
    const props = {
      id: `agent-${name}`, name, maxLength: max, placeholder, defaultValue: config?.[name] ?? "",
      "aria-describedby": ayuda ? `agent-${name}-ayuda` : undefined
    };
    return (
      <Field key={name}>
        <FieldLabel htmlFor={props.id}>{label}</FieldLabel>
        {filas ? <Textarea {...props} rows={filas} /> : <Input {...props} />}
        {ayuda && <FieldDescription id={`agent-${name}-ayuda`}>{ayuda}</FieldDescription>}
      </Field>
    );
  });
}

export function AgentConfigForm({ config }: { config: AgentConfig | null }) {
  const [state, formAction, pending] = useActionState<FollowupSettingsState, FormData>(saveAgentConfig, {});
  return (
    <form action={formAction} className="space-y-8">
      <FieldSet>
        <FieldLegend>Presentación</FieldLegend>
        <FieldGroup className="grid gap-5 sm:grid-cols-2"><Campos campos={PRESENTACION} config={config} /></FieldGroup>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Datos de la inmobiliaria</FieldLegend>
        <FieldGroup className="gap-5"><Campos campos={DATOS} config={config} /></FieldGroup>
      </FieldSet>
      <FieldSet>
        <FieldLegend>Reglas propias</FieldLegend>
        <FieldGroup className="gap-5"><Campos campos={REGLAS} config={config} /></FieldGroup>
      </FieldSet>
      <Collapsible>
        <CollapsibleTrigger asChild>
          <Button type="button" variant="ghost" size="sm" className="group -ml-2">
            Avanzado <ChevronDown className="transition-transform group-data-[state=open]:rotate-180" />
          </Button>
        </CollapsibleTrigger>
        {/* forceMount: los valores guardados viajan aunque la sección esté cerrada. */}
        <CollapsibleContent forceMount className="pt-4 data-[state=closed]:hidden">
          <FieldGroup className="grid gap-5 sm:grid-cols-2"><Campos campos={AVANZADO} config={config} /></FieldGroup>
        </CollapsibleContent>
      </Collapsible>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
      {state.success && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{state.success}</p>}
      <Button type="submit" disabled={pending}><Save /> {pending ? "Guardando..." : "Guardar comportamiento"}</Button>
    </form>
  );
}

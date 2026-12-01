import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Revisar operación", referrer: "no-referrer" as const };
const states: Record<string, string> = {
  pending: "Pendiente de aprobación", denied: "Rechazada", completed: "Completada", expired: "Vencida",
};
const notices: Record<string, string> = {
  CONFLICT: "La propuesta cambió o venció. Pedí una nueva vista previa al agente.",
  FORBIDDEN: "Ya no tenés permiso para aprobar esta operación.",
  INCOMPLETE: "La propiedad tiene campos obligatorios pendientes en el panel.",
  VALIDATION_ERROR: "La operación requiere revisar los datos en Cubiko.",
  ERROR: "No pudimos verificar el resultado. Volvé a consultar esta misma operación.",
};
type Proposal = {
  cliente: string; inmobiliaria: string; vence: string; estado: string;
  vista_previa: { titulo: string; campos: { nombre: string; valor: string }[] };
  resultado: { cobro_id?: string; contrato_id?: string; propiedad_id?: string } | null;
};

export default async function OperationPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ aviso?: string }>;
}) {
  const [{ id }, { aviso }] = await Promise.all([params, searchParams]);
  if (!z.string().uuid().safeParse(id).success) return <p>Referencia de operación inválida.</p>;
  const path = "/v1/integrations/mcp/operations/" + id;
  let proposal: Proposal;
  try {
    proposal = await apiFetch<Proposal>(path);
  } catch (error) {
    return <p role="alert">{error instanceof ApiError ? error.message : "No se pudo consultar la operación."}</p>;
  }
  async function decide(form: FormData) {
    "use server";
    let destination = "/conexiones-ia/operaciones/" + id;
    try {
      await apiFetch(path, { method: "POST", body: { decision: form.get("decision") } });
    } catch (error) {
      const code = error instanceof ApiError && Object.hasOwn(notices, error.code) ? error.code : "ERROR";
      destination += "?aviso=" + code;
    }
    redirect(destination);
  }

  const result = proposal.resultado;
  return <Card className="mx-auto max-w-xl">
    <CardHeader>
      <CardTitle>{proposal.vista_previa.titulo}</CardTitle>
      <CardDescription>{proposal.cliente} · {proposal.inmobiliaria} · {states[proposal.estado]}</CardDescription>
    </CardHeader>
    <CardContent>
      {aviso && Object.hasOwn(notices, aviso) && <p role="alert">{notices[aviso]}</p>}
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
        {proposal.vista_previa.campos.map((field, index) =>
          <div className="contents" key={index}><dt>{field.nombre}</dt><dd>{field.valor}</dd></div>)}
      </dl>
      {result && <p>Referencia del registro: {result.cobro_id ?? result.contrato_id ?? result.propiedad_id}</p>}
    </CardContent>
    {proposal.estado === "pending" && <CardFooter>
      <form action={decide} className="flex flex-wrap gap-2">
        <Button variant="outline" type="submit" name="decision" value="deny">Rechazar</Button>
        <Button type="submit" name="decision" value="approve">Aprobar operación</Button>
      </form>
    </CardFooter>}
  </Card>;
}

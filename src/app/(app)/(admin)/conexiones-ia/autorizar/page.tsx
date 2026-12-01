import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const endpoint = "/v1/integrations/mcp/consent";
const scopeNames: Record<string, string> = {
  "resumen:leer": "Consultar el resumen de la inmobiliaria",
  "propiedades:leer": "Consultar propiedades y actividad comercial",
  "alquileres:leer": "Consultar contratos, vencimientos y saldos",
  "propiedades:borradores": "Crear y editar propiedades en borrador",
  "alquileres:borradores": "Buscar personas y crear o editar contratos en borrador",
  "propiedades:publicar": "Proponer la publicación de propiedades para tu aprobación",
  "alquileres:activar": "Proponer la activación de contratos para tu aprobación",
  "cobros:registrar": "Preparar cobros para tu aprobación",
};

export const metadata = { title: "Autorizar conexión de IA", referrer: "no-referrer" as const };

export default async function ConsentPage({ searchParams }: {
  searchParams: Promise<{ solicitud?: string }>;
}) {
  const { solicitud } = await searchParams;
  let preview: { client: string; tenant: string; scopes: string[]; review: string };
  try {
    preview = await apiFetch(endpoint, { method: "POST", body: { ticket: solicitud, decision: "preview" } });
  } catch (error) {
    return <Card><CardHeader><CardTitle>No se pudo abrir la solicitud</CardTitle>
      <CardDescription>{error instanceof ApiError ? error.message : "Volvé a iniciar la conexión desde tu agente."}</CardDescription>
    </CardHeader></Card>;
  }

  const { review } = preview;
  async function decide(form: FormData) {
    "use server";
    const { redirect: destination } = await apiFetch<{ redirect: string }>(endpoint, {
      method: "POST", body: { ticket: review, decision: form.get("decision") },
    });
    redirect(destination);
  }

  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle>Conectar {preview.client} a Cubiko</CardTitle>
        <CardDescription>La aplicación solicita acceso a {preview.tenant} con tu cuenta de administrador.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="list-disc pl-5">{preview.scopes.map(scope => <li key={scope}>{scopeNames[scope] ?? scope}</li>)}</ul>
      </CardContent>
      <CardFooter>
        <form action={decide} className="flex flex-wrap gap-2">
          <Button type="submit" name="decision" value="deny" variant="outline">Rechazar</Button>
          <Button type="submit" name="decision" value="allow">Autorizar acceso</Button>
        </form>
      </CardFooter>
    </Card>
  );
}

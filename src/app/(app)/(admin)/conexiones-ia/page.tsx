import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Conexiones de IA" };
const endpoint = "/v1/integrations/mcp/connections";
type Connection = { id: string; clientName: string; createdAt: string; revokedAt: string | null };

async function revoke(form: FormData) {
  "use server";
  const id = z.string().uuid().parse(form.get("id"));
  await apiFetch(endpoint + "/" + id, { method: "DELETE" });
  revalidatePath("/conexiones-ia");
}

export default async function ConnectionsPage() {
  const { connections } = await apiFetch<{ connections: Connection[] }>(endpoint);
  return <Card className="mx-auto max-w-2xl">
    <CardHeader><CardTitle>Conexiones de IA</CardTitle>
      <CardDescription>Aplicaciones que autorizaste a consultar tu inmobiliaria.</CardDescription>
    </CardHeader>
    <CardContent>
      {connections.length === 0 ? <p>Todavía no autorizaste ninguna aplicación.</p> :
        <ul className="flex flex-col gap-4">{connections.map(connection =>
          <li key={connection.id} className="flex flex-wrap items-center justify-between gap-2">
            <div><strong>{connection.clientName}</strong><p>{connection.revokedAt
              ? `Revocada el ${formatDate(connection.revokedAt)}`
              : `Autorizada el ${formatDate(connection.createdAt)}`}</p></div>
            {!connection.revokedAt && <form action={revoke}>
              <input type="hidden" name="id" value={connection.id} />
              <Button variant="outline" type="submit">Revocar acceso</Button>
            </form>}
          </li>)}</ul>}
    </CardContent>
  </Card>;
}

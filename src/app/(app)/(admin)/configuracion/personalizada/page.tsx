import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, KeyRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ApiKeyDialog } from "@/components/settings/api-key-dialog";
import { RevokeApiKeyButton } from "@/components/settings/revoke-api-key-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiKeys, getApiKeyScopes } from "@/lib/queries";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Integración personalizada — Cubiko AI" };

export default async function CustomIntegrationPage() {
  const [keys, scopes] = await Promise.all([getApiKeys(), getApiKeyScopes()]);

  return (
    <div className="min-w-0 space-y-4">
      <Button asChild variant="outline" size="sm">
        <Link href="/configuracion"><ArrowLeft /> Integraciones</Link>
      </Button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Integración personalizada</h1>
          <p className="text-sm text-muted-foreground">
            Administrá las API keys de tu sitio web y de los sistemas que conectás con Cubiko.
          </p>
        </div>
        <ApiKeyDialog scopes={scopes} />
      </div>

      <section className="rounded-xl border bg-background">
        <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-3">
          <KeyRound className="size-5 text-primary" />
          <h2 className="font-semibold">API keys activas ({keys.length})</h2>
        </div>
        <div>
          {keys.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No hay ninguna key activa. Creá una si necesitás conectar una web propia o una integración.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Permisos</TableHead>
                  <TableHead>Prefijo</TableHead>
                  <TableHead>Creada</TableHead>
                  <TableHead>Último uso</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {keys.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell className="min-w-[12rem] font-medium">
                      {k.nombre}
                    </TableCell>
                    <TableCell>
                      <div className="flex min-w-[13rem] flex-wrap gap-1">
                        {k.scopes.map((scope) => (
                          <Badge key={scope} variant="outline" className="font-mono">
                            {scope}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {k.prefix}...
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDate(k.created_at)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {k.last_used_at ? formatDate(k.last_used_at) : "Todavía sin usar"}
                    </TableCell>
                    <TableCell className="text-right">
                      <RevokeApiKeyButton id={k.id} nombre={k.nombre} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Cada key ve solo lo que le habilitan sus permisos, y siempre dentro de
        esta inmobiliaria. Guardá las claves únicamente en el servidor de tu web o integración, incluso las de solo lectura.
        Nunca uses acá una contraseña ni compartas tu sesión del panel.
      </p>
    </div>
  );
}

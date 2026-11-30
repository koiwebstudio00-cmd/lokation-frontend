import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { ClientDetail } from "@/lib/clients";
import { OperationButton } from "@/components/clients/operation-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListFilters } from "./list-filters";
import { Pager } from "./pager";

type Candidates = {
  data: { id: string; nombre: string; email: string | null; estado: string; property: { titulo: string } | null }[];
  meta: { total: number; page: number; limit: number };
};

export async function PersonOperations({ person, readOnly, search, page }: {
  person: ClientDetail; readOnly: boolean; search?: string; page?: string;
}) {
  const q = typeof search === "string" ? search.trim().slice(0, 100) : "";
  const pageNumber = Math.max(1, Math.min(100000, Number.parseInt(page ?? "1", 10) || 1));
  const candidates = readOnly ? null : await apiFetch<Candidates>(`/v1/clients/${person.id}/operation-candidates`, {
    query: { q, page: pageNumber, limit: 10 },
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>Operaciones vinculadas</CardTitle></CardHeader>
        <CardContent>
          {person.commercialLinks.length === 0 ? <p>Sin operaciones vinculadas.</p> : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Consulta</TableHead><TableHead>Propiedad</TableHead><TableHead>Estado</TableHead>
                {!readOnly && <TableHead><span className="sr-only">Acción</span></TableHead>}
              </TableRow></TableHeader>
              <TableBody>{person.commercialLinks.map(({ lead }) => (
                <TableRow key={lead.id}>
                  <TableCell><Link href={`/consultas/${lead.id}`} className="underline">{lead.nombre}</Link></TableCell>
                  <TableCell>{lead.property ? <Link href={`/propiedades/${lead.property.id}`} className="underline">{lead.property.titulo}</Link> : "Sin propiedad"}</TableCell>
                  <TableCell><Badge variant="secondary">{lead.estado.replaceAll("_", " ")}</Badge></TableCell>
                  {!readOnly && <TableCell><OperationButton personId={person.id} leadId={lead.id} unlink /></TableCell>}
                </TableRow>
              ))}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {candidates && (
        <Card>
          <CardHeader><CardTitle>Vincular una operación</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <ListFilters search={{ label: "Buscar operaciones", placeholder: "Nombre o email de la consulta" }} />
            {candidates.data.length === 0 ? <p>No hay operaciones disponibles para esta búsqueda.</p> : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead>Consulta</TableHead><TableHead>Propiedad</TableHead><TableHead><span className="sr-only">Acción</span></TableHead>
                </TableRow></TableHeader>
                <TableBody>{candidates.data.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell>
                      <Link href={`/consultas/${lead.id}`} className="underline">{lead.nombre}</Link>
                      <p className="text-muted-foreground">{[lead.email, lead.estado.replaceAll("_", " ")].filter(Boolean).join(" · ")}</p>
                    </TableCell>
                    <TableCell>{lead.property?.titulo ?? "Sin propiedad"}</TableCell>
                    <TableCell><OperationButton personId={person.id} leadId={lead.id} /></TableCell>
                  </TableRow>
                ))}</TableBody>
              </Table>
            )}
            <Pager path={`/alquileres/personas/${person.id}`} meta={candidates.meta} query={{ tab: "operaciones", q }} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

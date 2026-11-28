import Link from "next/link";
import { ChevronRight, Users } from "lucide-react";
import { apiFetch, getCurrentUser } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { NewPersonDialog } from "@/components/rentals/person-dialog";
import { StatusFilter } from "@/components/rentals/status-filter";
import { clientRoleLabels, type Client } from "@/lib/clients";
import { formatMoney, PORTAL_STATE, personId } from "@/lib/rental-labels";

export const metadata = { title: "Personas — Cubiko AI" };

export type RentalPersonRow = Client & {
  dni: string | null; cuit: string | null; vigentes: number;
  saldo: { currency: string; amount: string }[]; portal: keyof typeof PORTAL_STATE | null;
};

const ROLES = [
  { value: "todas", label: "Todas" },
  { value: "inquilino", label: "Inquilinos" },
  { value: "propietario", label: "Propietarios" },
  { value: "garante", label: "Garantes" },
];

function Debt({ person }: { person: RentalPersonRow }) {
  if (!person.saldo.length) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="font-medium text-destructive tabular-nums">
      {person.saldo.map((s) => formatMoney(s.currency, s.amount)).join(" · ")}
    </span>
  );
}

/** Alquileres → Personas (plan §6.8): inquilinos, propietarios y garantes. */
export default async function PeoplePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const admin = (await getCurrentUser())?.rol === "admin";
  const rol = ROLES.some((r) => r.value === q.rol) ? q.rol! : "todas";
  const result = await apiFetch<{ data: RentalPersonRow[]; meta: { page: number; limit: number; total: number } }>("/v1/rental-people", {
    query: { role: rol === "todas" ? "alquiler" : rol, q: q.q, page: q.page, limit: 20 },
  });
  const { data, meta } = result;
  const href = (id: string) => `/alquileres/personas/${id}`;
  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title="Personas"
        description="Inquilinos, propietarios y garantes"
        primary={<NewPersonDialog />}
        actions={admin ? [{ label: "Ver en Clientes", href: "/clientes?role=alquiler" }] : []}
      />
      <div className="space-y-3">
        <StatusFilter label="Rol" param="rol" value={rol} defaultValue="todas" options={ROLES} />
        <ListFilters search={{ placeholder: "Nombre, DNI, CUIT o email", label: "Buscar personas" }} />
      </div>
      {data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Users /></EmptyMedia>
            <EmptyTitle>{q.q ? "No hay personas con esa búsqueda" : "Todavía no hay personas"}</EmptyTitle>
            <EmptyDescription>
              {q.q ? "Probá con otro nombre, DNI o CUIT." : "Se agregan al cargar un alquiler o con «Nueva persona»."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {/* Celular y tableta: nombre y roles; debajo, teléfono; a la derecha, saldo si debe (§4.3). */}
          <ItemGroup className="rounded-lg border bg-card lg:hidden">
            {data.map((person, index) => (
              <div key={person.id}>
                {index > 0 && <ItemSeparator />}
                <Item asChild size="sm">
                  <Link href={href(person.id)} className="min-h-11">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full truncate">{person.nombre}</ItemTitle>
                      <ItemDescription className="truncate">
                        {person.roles.map((r) => clientRoleLabels[r]).join(", ")}
                        {person.telefono ? ` · ${person.telefono}` : ""}
                      </ItemDescription>
                    </ItemContent>
                    {person.saldo.length > 0 && (
                      <ItemActions className="flex-col items-end gap-0 text-sm">
                        <Debt person={person} />
                        <span className="text-xs text-muted-foreground">Debe</span>
                      </ItemActions>
                    )}
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                </Item>
              </div>
            ))}
          </ItemGroup>
          <Card className="hidden py-0 lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead className="hidden xl:table-cell">Contacto</TableHead>
                  <TableHead className="text-right">Alquileres vigentes</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                  {admin && <TableHead>Portal</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((person) => {
                  const [portalLabel, portalVariant] = person.portal ? PORTAL_STATE[person.portal] : ["", "secondary" as const];
                  const doc = personId(person);
                  return (
                    <TableRow key={person.id} className="relative">
                      <TableCell className="max-w-56">
                        <Link href={href(person.id)} className="font-medium after:absolute after:inset-0 hover:underline">
                          <span className="block truncate">{person.nombre}</span>
                        </Link>
                        {doc && <span className="block truncate text-xs text-muted-foreground tabular-nums">{doc}</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {person.roles.map((r) => <Badge key={r} variant="secondary">{clientRoleLabels[r]}</Badge>)}
                        </div>
                      </TableCell>
                      <TableCell className="hidden max-w-52 xl:table-cell">
                        <span className="block truncate">{person.telefono || "Sin teléfono"}</span>
                        <span className="block truncate text-xs text-muted-foreground">{person.email || "Sin email"}</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{person.vigentes}</TableCell>
                      <TableCell className="text-right"><Debt person={person} /></TableCell>
                      {admin && <TableCell><Badge variant={portalVariant}>{portalLabel}</Badge></TableCell>}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
      <Pager meta={meta} query={{ rol: q.rol, q: q.q }} path="/alquileres/personas" />
    </section>
  );
}

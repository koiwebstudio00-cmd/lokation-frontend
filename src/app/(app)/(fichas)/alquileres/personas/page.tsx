import Link from "next/link";
import { Mail, Phone, Users } from "lucide-react";
import { apiFetch, getCurrentUser } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ExportButton } from "@/components/export-button";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { PersonActions } from "@/components/rentals/person-actions";
import { NewPersonDialog } from "@/components/rentals/person-dialog";
import { StatusFilter } from "@/components/rentals/status-filter";
import { clientRoleLabels, filtrosPersonas, type Client } from "@/lib/clients";
import { formatMoney, PORTAL_STATE, personId } from "@/lib/rental-labels";

export const metadata = { title: "Personas — Cubiko AI" };

export type RentalPersonRow = Client & {
  createdById?: string; deletedAt?: string | null; deleteReason?: string | null;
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

/** Contacto: solo lo que hay (plan 2 §3.5). */
function Contact({ person }: { person: RentalPersonRow }) {
  if (!person.telefono && !person.email) return null;
  return (
    <div className="min-w-0 space-y-0.5 text-sm">
      {person.telefono && (
        <span className="flex min-w-0 items-center gap-1.5"><Phone className="size-3.5 shrink-0 text-muted-foreground" /><span className="truncate">{person.telefono}</span></span>
      )}
      {person.email && (
        <span className="flex min-w-0 items-center gap-1.5"><Mail className="size-3.5 shrink-0 text-muted-foreground" /><span className="truncate">{person.email}</span></span>
      )}
    </div>
  );
}

/** Alquileres → Personas (plan 2 §3.5): inquilinos, propietarios y garantes, con acciones por fila. */
export default async function PeoplePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams;
  const me = await getCurrentUser();
  const admin = me?.rol === "admin";
  const roles = admin ? [...ROLES, { value: "eliminadas", label: "Eliminadas" }] : ROLES;
  // También se pueden abrir los filtros comerciales guardados en el directorio anterior.
  const legacyFilter = [
    { value: "comprador", label: "Compradores" },
    { value: "contacto", label: "Contactos" },
    { value: "alquiler", label: "Roles de alquiler" },
  ].find((option) => option.value === q.rol);
  const filters = legacyFilter ? [...roles, legacyFilter] : roles;
  const rol = filters.find((option) => option.value === q.rol)?.value ?? "todas";
  const deleted = rol === "eliminadas";
  const result = await apiFetch<{ data: RentalPersonRow[]; meta: { page: number; limit: number; total: number } }>("/v1/rental-people", {
    query: { ...filtrosPersonas({ rol, q: q.q }), page: q.page, limit: 20 },
  });
  const canEdit = (person: RentalPersonRow) => admin || person.createdById === me?.id;
  const actions = (person: RentalPersonRow) => (
    <PersonActions person={person} admin={admin} canEdit={canEdit(person)} deleted={Boolean(person.deletedAt)} portal={person.portal} />
  );
  const { data, meta } = result;
  const href = (id: string) => `/alquileres/personas/${id}`;
  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title="Personas"
        description={deleted ? "Personas eliminadas: se pueden restaurar" : "Personas vinculadas a alquileres y operaciones comerciales"}
        primary={<NewPersonDialog />}
      />
      <div className="space-y-3">
        <div className="flex min-w-0 items-center gap-2">
          <StatusFilter className="min-w-0 flex-1" label="Rol" param="rol" value={rol} defaultValue="todas" options={filters} />
          {admin && meta.total > 0 && <ExportButton href="/exportar/personas" query={{ rol, q: q.q }} />}
        </div>
        <ListFilters search={{ placeholder: "Nombre, DNI, CUIT o email", label: "Buscar personas" }} />
      </div>
      {data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Users /></EmptyMedia>
            <EmptyTitle>{q.q ? "No hay personas con esa búsqueda" : deleted ? "No hay personas eliminadas" : "Todavía no hay personas"}</EmptyTitle>
            <EmptyDescription>
              {q.q ? "Probá con otro nombre, DNI o CUIT." : deleted ? "Las que elimines quedan acá y se pueden restaurar." : "Se agregan al cargar un alquiler o con «Nueva persona»."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {/* Celular y tableta: nombre, roles y contacto; a la derecha, saldo y acciones (§4.3). */}
          <ItemGroup className="rounded-lg border bg-card lg:hidden">
            {data.map((person, index) => (
              <div key={person.id}>
                {index > 0 && <ItemSeparator />}
                <Item size="sm">
                  <ItemContent className="min-w-0">
                    <ItemTitle className="w-full truncate">
                      <Link href={href(person.id)} className="truncate hover:underline">{person.nombre}</Link>
                    </ItemTitle>
                    <ItemDescription className="truncate">
                      {person.roles.map((r) => clientRoleLabels[r]).join(", ")}
                      {person.telefono ? ` · ${person.telefono}` : person.email ? ` · ${person.email}` : ""}
                    </ItemDescription>
                  </ItemContent>
                  {person.saldo.length > 0 && (
                    <ItemActions className="flex-col items-end gap-0 text-sm">
                      <Debt person={person} />
                      <span className="text-xs text-muted-foreground">Debe</span>
                    </ItemActions>
                  )}
                  <ItemActions>{actions(person)}</ItemActions>
                </Item>
              </div>
            ))}
          </ItemGroup>
          <Card className="hidden py-0 lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="h-11 pl-4">Nombre</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Contacto</TableHead>
                  <TableHead className="w-28 text-right">Vigentes</TableHead>
                  <TableHead className="w-40 pr-6 text-right">Saldo</TableHead>
                  {admin && <TableHead className="w-32">Portal</TableHead>}
                  <TableHead className="w-12"><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((person) => {
                  const [portalLabel, portalVariant] = person.portal ? PORTAL_STATE[person.portal] : ["", "neutral" as const];
                  const doc = personId(person);
                  return (
                    <TableRow key={person.id} className="relative">
                      <TableCell className="max-w-56 py-3 pl-4">
                        <Link href={href(person.id)} className="font-medium after:absolute after:inset-0 hover:underline">
                          <span className="block truncate">{person.nombre}</span>
                        </Link>
                        {doc && <span className="block truncate text-xs text-muted-foreground tabular-nums">{doc}</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {person.roles.map((r) => <Badge key={r} variant="outline">{clientRoleLabels[r]}</Badge>)}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-56"><Contact person={person} /></TableCell>
                      <TableCell className="text-right tabular-nums">{person.vigentes}</TableCell>
                      <TableCell className="pr-6 text-right whitespace-nowrap"><Debt person={person} /></TableCell>
                      {admin && <TableCell>{portalLabel && <Badge variant={portalVariant}>{portalLabel}</Badge>}</TableCell>}
                      <TableCell className="text-right">{actions(person)}</TableCell>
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

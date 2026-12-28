import Link from "next/link";
import { ChevronRight, Download, FileText, FileUp, MoreHorizontal, Plus } from "lucide-react";
import { apiFetch, getCurrentUser } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DeletedContractMenu } from "@/components/rentals/contract-closure";
import { ListFilters } from "@/components/rentals/list-filters";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { Pager } from "@/components/rentals/pager";
import { StatusFilter } from "@/components/rentals/status-filter";
import { estadoContratoBadge, formatDay, formatMoney, type Tone } from "@/lib/rental-labels";

export const metadata = { title: "Alquileres — Cubiko AI" };

type Contract = {
  id: string;
  status: string;
  display_status: string;
  startDate: string;
  endDate: string;
  days_to_end: number;
  currentRent: string;
  currency: string;
  property: { id: string; titulo: string; direccion: string | null };
  tenantPerson: { id: string; nombre: string };
  owners: string[];
  payment_status: string | null;
  terminationDate: string | null;
  deletedAt: string | null;
};
type Counts = { vigente: number; borrador: number; finalizado: number; rescindido: number; eliminado?: number; todos: number };

const ESTADOS: { value: string; label: string; key: keyof Counts; admin?: boolean; tone?: Tone }[] = [
  { value: "vigente", label: "Vigentes", key: "vigente", tone: "success" },
  { value: "borrador", label: "Borradores", key: "borrador", tone: "warning" },
  { value: "finalizado", label: "Finalizados", key: "finalizado", tone: "neutral" },
  { value: "rescindido", label: "Rescindidos", key: "rescindido", tone: "danger" },
  { value: "eliminado", label: "Eliminados", key: "eliminado", admin: true, tone: "neutral" },
  { value: "todos", label: "Todos", key: "todos" },
];

function owners(list: string[]) {
  if (!list.length) return "—";
  return list.length === 1 ? list[0] : `${list[0]} y ${list.length - 1} más`;
}

function StatusBadge({ contract }: { contract: Contract }) {
  const [label, variant] = estadoContratoBadge[contract.display_status] ?? [contract.display_status, "neutral"];
  return (
    <Badge variant={variant}>
      {contract.display_status === "por_comenzar" ? `Comienza ${formatDay(contract.startDate)}` : label}
    </Badge>
  );
}

/** Vigencia en una línea, con «vence en N días» debajo si faltan menos de 90 (plan 2 §3.2). */
function Vigencia({ contract }: { contract: Contract }) {
  const end = contract.terminationDate ?? contract.endDate;
  const soon = contract.status === "vigente" && contract.days_to_end >= 0 && contract.days_to_end <= 90;
  return (
    <div className="tabular-nums">
      <div className="whitespace-nowrap">
        {formatDay(contract.startDate)} <span className="text-muted-foreground">→</span> {formatDay(end)}
      </div>
      {soon && (
        <div className={contract.days_to_end <= 30 ? "text-xs font-medium text-status-danger-fg" : "text-xs text-status-warning-fg"}>
          {contract.days_to_end === 0 ? "Vence hoy" : contract.days_to_end === 1 ? "Vence mañana" : `Vence en ${contract.days_to_end} días`}
        </div>
      )}
    </div>
  );
}

function RowMenu({ contract, admin }: { contract: Contract; admin: boolean }) {
  if (contract.deletedAt) return <DeletedContractMenu id={contract.id} label={contract.property.titulo} admin={admin} />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative z-10" aria-label={`Acciones de ${contract.property.titulo}`}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href={`/alquileres/contratos/${contract.id}`}>Ver</Link>
        </DropdownMenuItem>
        {contract.status === "vigente" && (
          <DropdownMenuItem asChild>
            <Link href={`/alquileres/contratos/${contract.id}?tab=pagos&cobrar=1`}>Registrar cobro</Link>
          </DropdownMenuItem>
        )}
        {contract.status === "borrador" && !contract.deletedAt && (
          <DropdownMenuItem asChild>
            <Link href={`/alquileres/contratos/${contract.id}`}>Activar</Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default async function ContractsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const q = await searchParams;
  const me = await getCurrentUser();
  const admin = me?.rol === "admin";
  const status = q.status ?? "vigente";
  const [result, users] = await Promise.all([
    apiFetch<{ data: Contract[]; counts: Counts; meta: { page: number; limit: number; total: number } }>("/v1/rental-contracts", {
      query: {
        status: status === "eliminado" && !admin ? "vigente" : status,
        q: q.q,
        vence_en_dias: q.vence,
        responsable: admin ? q.responsable : undefined,
        property_id: q.propiedad,
        page: q.page,
        limit: 20,
      },
    }),
    admin ? apiFetch<{ data: { id: string; nombre: string }[] }>("/v1/users", { query: { estado: "activo" } }) : null,
  ]);
  const { data, counts, meta } = result;
  const query = { status: q.status, q: q.q, vence: q.vence, responsable: q.responsable, propiedad: q.propiedad };
  const exportHref = `/alquileres/contratos/exportar?${new URLSearchParams(
    Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])),
  )}`;
  const filtered = Boolean(q.q || q.vence || q.responsable || q.propiedad);

  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title="Alquileres"
        description={`${counts.todos} ${counts.todos === 1 ? "contrato" : "contratos"}`}
        primary={
          <>
            <Button asChild variant="outline">
              <Link href="/alquileres/contratos/importar">
                <FileUp />
                Importar PDF
              </Link>
            </Button>
            <Button asChild>
              <Link href={q.propiedad ? `/alquileres/contratos/nuevo?propiedad=${q.propiedad}` : "/alquileres/contratos/nuevo"}>
                <Plus />
                Nuevo alquiler
              </Link>
            </Button>
          </>
        }
      />

      <div className="space-y-3">
        <div className="flex min-w-0 items-center gap-2">
          <StatusFilter
            className="min-w-0 flex-1"
            label="Estado del contrato"
            param="status"
            value={status}
            defaultValue="vigente"
            options={ESTADOS.filter((e) => !e.admin || admin).map((e) => ({ value: e.value, label: e.label, count: counts[e.key] ?? 0, tone: e.tone }))}
          />
          <Button asChild variant="outline" size="icon" className="size-11 shrink-0 md:size-9">
            <a href={exportHref} download aria-label="Exportar la lista en CSV" title="Exportar CSV">
              <Download />
            </a>
          </Button>
        </div>
        <ListFilters
          search={{ placeholder: "Propiedad, dirección, inquilino o propietario", label: "Buscar alquileres" }}
          selects={[
            { name: "vence", label: "Vence en", options: [
              { value: "", label: "Vence en: cualquier fecha" },
              { value: "30", label: "Vence en 30 días" },
              { value: "60", label: "Vence en 60 días" },
              { value: "90", label: "Vence en 90 días" },
            ] },
            ...(users ? [{ name: "responsable", label: "Responsable", options: [
              { value: "", label: "Responsable: todos" },
              ...users.data.map((u) => ({ value: u.id, label: u.nombre })),
            ] }] : []),
          ]}
        />
      </div>

      {data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileText />
            </EmptyMedia>
            <EmptyTitle>{counts.todos === 0 && !filtered ? "Todavía no cargaste alquileres" : "No hay contratos con estos filtros"}</EmptyTitle>
            <EmptyDescription>
              {counts.todos === 0 && !filtered ? "Cargá el primero para ver acá su estado y cobros." : "Probá con otro estado o quitá algún filtro."}
            </EmptyDescription>
          </EmptyHeader>
          {((counts.todos === 0 && !filtered) || q.propiedad) && (
            <EmptyContent>
              <Button asChild>
                <Link href={q.propiedad ? `/alquileres/contratos/nuevo?propiedad=${q.propiedad}` : "/alquileres/contratos/nuevo"}>Nuevo alquiler</Link>
              </Button>
            </EmptyContent>
          )}
        </Empty>
      ) : (
        <>
          {/* Celular y tableta (la barra lateral deja poco ancho): lista de ítems (§4.3). */}
          <ItemGroup className="rounded-lg border bg-card lg:hidden">
            {data.map((contract, index) => (
              <div key={contract.id}>
                {index > 0 && <ItemSeparator />}
                <Item asChild size="sm">
                  <Link href={`/alquileres/contratos/${contract.id}`} className="min-h-11">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="w-full truncate">{contract.property.titulo}</ItemTitle>
                      <ItemDescription className="flex min-w-0 flex-wrap gap-x-2">
                        <span className="truncate">{contract.tenantPerson.nombre}</span>
                        <span className="tabular-nums">{formatMoney(contract.currency, contract.currentRent)}</span>
                      </ItemDescription>
                      {contract.status === "vigente" && contract.days_to_end >= 0 && contract.days_to_end <= 90 && (
                        <ItemDescription className="text-xs text-status-warning-fg">Vence el {formatDay(contract.endDate)}</ItemDescription>
                      )}
                    </ItemContent>
                    <ItemActions>
                      <StatusBadge contract={contract} />
                    </ItemActions>
                    <ChevronRight className="size-4 text-muted-foreground" />
                  </Link>
                </Item>
              </div>
            ))}
          </ItemGroup>

          {/* Escritorio: tabla, con columnas reducidas hasta xl. */}
          <Card className="hidden py-0 lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="h-11 pl-4">Propiedad</TableHead>
                  <TableHead>Inquilino</TableHead>
                  <TableHead className="hidden xl:table-cell">Propietario</TableHead>
                  <TableHead className="w-36 pr-8 text-right">Alquiler</TableHead>
                  <TableHead>Vigencia</TableHead>
                  <TableHead className="w-28">Estado</TableHead>
                  <TableHead className="w-12"><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((contract) => (
                  <TableRow key={contract.id} className="relative">
                    <TableCell className="max-w-44 py-3 pl-4 xl:max-w-52">
                      <Link
                        href={`/alquileres/contratos/${contract.id}`}
                        className="font-medium after:absolute after:inset-0 hover:underline"
                      >
                        <span className="block truncate">{contract.property.titulo}</span>
                      </Link>
                      {contract.property.direccion && (
                        <span className="block truncate text-xs text-muted-foreground">{contract.property.direccion}</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-36 truncate">{contract.tenantPerson.nombre}</TableCell>
                    <TableCell className="hidden max-w-36 truncate xl:table-cell">{owners(contract.owners)}</TableCell>
                    <TableCell className="pr-8 text-right font-medium whitespace-nowrap tabular-nums">{formatMoney(contract.currency, contract.currentRent)}</TableCell>
                    <TableCell><Vigencia contract={contract} /></TableCell>
                    <TableCell><StatusBadge contract={contract} /></TableCell>
                    <TableCell className="text-right">
                      <div className="relative z-10 flex items-center justify-end gap-1">
                        <RowMenu contract={contract} admin={admin} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
          <Pager meta={meta} query={{ ...query, page: undefined }} path="/alquileres/contratos" />
        </>
      )}
    </section>
  );
}

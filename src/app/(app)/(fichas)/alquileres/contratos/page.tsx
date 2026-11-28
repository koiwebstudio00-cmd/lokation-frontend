import Link from "next/link";
import { ChevronRight, FileText, MoreHorizontal, Plus } from "lucide-react";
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
import { estadoContratoBadge, formatDay, formatMoney, pagoDelMesBadge } from "@/lib/rental-labels";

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

const ESTADOS: { value: string; label: string; key: keyof Counts; admin?: boolean }[] = [
  { value: "vigente", label: "Vigentes", key: "vigente" },
  { value: "borrador", label: "Borradores", key: "borrador" },
  { value: "finalizado", label: "Finalizados", key: "finalizado" },
  { value: "rescindido", label: "Rescindidos", key: "rescindido" },
  { value: "eliminado", label: "Eliminados", key: "eliminado", admin: true },
  { value: "todos", label: "Todos", key: "todos" },
];

function owners(list: string[]) {
  if (!list.length) return "—";
  return list.length === 1 ? list[0] : `${list[0]} y ${list.length - 1} más`;
}

function StatusBadge({ contract }: { contract: Contract }) {
  const [label, variant] = estadoContratoBadge[contract.display_status] ?? [contract.display_status, "secondary"];
  return (
    <Badge variant={variant}>
      {contract.display_status === "por_comenzar" ? `Comienza ${formatDay(contract.startDate)}` : label}
    </Badge>
  );
}

function PaymentBadge({ status }: { status: string | null }) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  const [label, variant] = pagoDelMesBadge[status] ?? [status, "secondary"];
  return <Badge variant={variant}>{label}</Badge>;
}

function Vigencia({ contract }: { contract: Contract }) {
  const end = contract.terminationDate ?? contract.endDate;
  const soon = contract.status === "vigente" && contract.days_to_end >= 0 && contract.days_to_end <= 90;
  return (
    <div className="tabular-nums">
      <div>{formatDay(contract.startDate)} al</div>
      <div>{formatDay(end)}</div>
      {soon && <div className="text-xs text-muted-foreground">Faltan {contract.days_to_end} días</div>}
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
        pago_del_mes: q.pago,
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
  const query = { status: q.status, q: q.q, pago: q.pago, vence: q.vence, responsable: q.responsable, propiedad: q.propiedad };
  const exportHref = `/alquileres/contratos/exportar?${new URLSearchParams(
    Object.entries(query).filter((e): e is [string, string] => Boolean(e[1])),
  )}`;
  const filtered = Boolean(q.q || q.pago || q.vence || q.responsable || q.propiedad);

  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title="Alquileres"
        description={`${counts.todos} ${counts.todos === 1 ? "contrato" : "contratos"}`}
        primary={
          <Button asChild>
            <Link href={q.propiedad ? `/alquileres/contratos/nuevo?propiedad=${q.propiedad}` : "/alquileres/contratos/nuevo"}>
              <Plus />
              Nuevo alquiler
            </Link>
          </Button>
        }
        actions={[{ label: "Exportar CSV", href: exportHref, download: true }]}
      />

      <div className="space-y-3">
        <StatusFilter
          label="Estado del contrato"
          param="status"
          value={status}
          defaultValue="vigente"
          options={ESTADOS.filter((e) => !e.admin || admin).map((e) => ({ value: e.value, label: e.label, count: counts[e.key] ?? 0 }))}
        />
        <ListFilters
          search={{ placeholder: "Propiedad, dirección, inquilino o propietario", label: "Buscar alquileres" }}
          selects={[
            { name: "pago", label: "Pago del mes", options: [
              { value: "", label: "Pago del mes: todos" },
              { value: "al_dia", label: "Al día" },
              { value: "pendiente", label: "Pendiente" },
              { value: "vencido", label: "Vencido" },
            ] },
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
                    </ItemContent>
                    <ItemActions>
                      {status === "vigente" ? <PaymentBadge status={contract.payment_status} /> : <StatusBadge contract={contract} />}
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
                  <TableHead>Propiedad</TableHead>
                  <TableHead>Inquilino</TableHead>
                  <TableHead className="hidden xl:table-cell">Propietario</TableHead>
                  <TableHead className="text-right">Alquiler vigente</TableHead>
                  <TableHead className="hidden xl:table-cell">Vigencia</TableHead>
                  <TableHead>Pago del mes</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="w-12"><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((contract) => (
                  <TableRow key={contract.id} className="relative">
                    <TableCell className="max-w-44 xl:max-w-52">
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
                    <TableCell className="text-right tabular-nums">{formatMoney(contract.currency, contract.currentRent)}</TableCell>
                    <TableCell className="hidden xl:table-cell"><Vigencia contract={contract} /></TableCell>
                    <TableCell><PaymentBadge status={contract.payment_status} /></TableCell>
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

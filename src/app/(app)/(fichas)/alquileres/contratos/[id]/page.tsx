import { PortalAccess } from "@/components/rentals/portal-access";
import { Paginas } from "@/components/rentals/listado";
import { AvisoContratoCreado } from "@/components/rentals/renovar-contrato";
import { Card } from "@/components/ui/card";
import { PagadorContrato } from "@/components/rentals/pagador";
import { Lista } from "@/components/rentals/solicitudes";
import { DialogoOperacion } from "@/components/rentals/dialogo-operacion";
import { PageTabs } from "@/components/ui/page-tabs";
import { ACTIVITY_TYPES, estadoContratoBadge, formatDay, formatMoney, todayAR } from "@/lib/rental-labels";
import { Badge } from "@/components/ui/badge";
import { ActivityTimeline, type ActivityEntry } from "@/components/rentals/activity-timeline";
import { StatusFilter } from "@/components/rentals/status-filter";
import { DeleteDraft, RescindContract, RestoreDraft } from "@/components/rentals/contract-closure";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Cobrar } from "@/components/rentals/cobrar";
import type { Pagador } from "@/lib/fic";
import {
  ContractDossier,
  type DossierPeople,
} from "@/components/rentals/contract-dossier";
import type { VaultFile } from "@/components/rentals/file-vault";
import {
  ContractTermsPanel,
  type TermsOverview,
} from "@/components/rentals/contract-terms";
import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { RenovarContrato } from "@/components/rentals/renovar-contrato";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import {
  contractAmount,
  contractDate,
  type RentalContract,
} from "@/lib/rental-contracts";
import {
  ContractTransition,
  RepublicarPropiedad,
} from "@/components/rentals/contract-transition";
import { RentalCharges, type RentalCharge } from "@/components/rentals/charges";
import {
  RentalFinancials,
  type RentalAdjustment,
  type RentalSettlement,
} from "@/components/rentals/financials";
import {
  RentalDocuments,
  type RentalDocument,
} from "@/components/rentals/documents";

export const metadata = { title: "Contrato de alquiler — Cubiko AI" };

export default async function ContractPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    tab?: string;
    tipo?: string;
    publicar?: string;
    creado?: string;
    page?: string;
  }>;
}) {
  const { id } = await params;
  let contract: RentalContract;
  try {
    ({ contract } = await apiFetch<{ contract: RentalContract }>(
      `/v1/rental-contracts/${id}`,
    ));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const me = await getCurrentUser();
  const admin = me?.rol === "admin";
  const canRemove = admin || contract.createdById === me?.id;
  const displayStatus = contract.deletedAt ? "eliminado"
    : contract.status === "vigente" && contract.startDate.slice(0, 10) > todayAR() ? "por_comenzar" : contract.status;
  const [charges, adjustments, settlements, documents, terms, dossier, payers] =
    await Promise.all([
      apiFetch<{
        data: RentalCharge[];
        meta: { page: number; total: number; limit: number };
      }>(`/v1/rental-contracts/${id}/charges`, { query: { page } }),
      apiFetch<{ data: RentalAdjustment[] }>(
        `/v1/rental-contracts/${id}/adjustments`,
      ),
      apiFetch<{ data: RentalSettlement[] }>(
        `/v1/rental-contracts/${id}/settlements`,
      ),
      admin
        ? apiFetch<{
            data: (RentalDocument & {
              mimeType: string;
              originalName: string | null;
            })[];
          }>(`/v1/rental-contracts/${id}/documents`)
        : null,
      apiFetch<TermsOverview>(`/v1/rental-contracts/${id}/terms`),
      admin
        ? apiFetch<DossierPeople>(`/v1/rental-contracts/${id}/dossier`)
        : null,
      admin || contract.property.managed
        ? apiFetch<{ data: Pagador[] }>(`/v1/fichas/contratos/${id}/pagadores`)
        : null,
    ]);
  const tabs: Record<string, string> = {
    cuenta: "Cuenta",
    propietario: "Propietario",
    condiciones: "Condiciones",
    personas: "Personas",
    ...(admin ? { documentos: "Documentos" } : {}),
    solicitudes: "Solicitudes",
    historial: "Historial",
  };
  const chosen = (await searchParams).tab ?? "cuenta",
    tab = Object.hasOwn(tabs, chosen) ? chosen : "cuenta",
    base = "/alquileres/contratos/" + id;
  const people =
    tab === "personas" && admin
      ? await Promise.all(
          [contract.tenantPerson, contract.owner].map(async (person) => {
            const [profile, invite] = await Promise.all([
              apiFetch<{
                person: { email: string | null; telefono: string | null };
              }>("/v1/clients/" + person.id),
              apiFetch<{
                pending: boolean;
                access: { active: boolean; account: { email: string } } | null;
              }>("/v1/rental-people/" + person.id + "/portal-access"),
            ]);
            return {
              id: person.id,
              nombre: person.nombre,
              ...profile.person,
              ...invite,
            };
          }),
        )
      : [];
  const balance = contract.outstanding ?? "0";
  const tipo = query.tipo && query.tipo !== "todos" ? query.tipo : undefined;
  const [history, previous] = tab === "historial"
    ? await Promise.all([
        apiFetch<{ data: ActivityEntry[]; meta: { total: number } }>("/v1/rental-activity", {
          query: { contract_id: id, tipo, limit: 100 },
        }),
        apiFetch<{ data: { id: string; startDate: string; endDate: string; terminationDate: string | null; currency: string;
          currentRent: string; display_status: string; tenantPerson: { nombre: string } }[] }>("/v1/rental-contracts", {
          query: { property_id: contract.property.id, status: "todos", limit: 50 },
        }).then((r) => r.data.filter((c) => c.id !== id)),
      ])
    : [null, null];
  return (
    <section className="space-y-6">
      {query.creado === "1" && <AvisoContratoCreado />}
      <header className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-3 rounded-xl border bg-background p-4">
        <section>
          <h1 className="text-2xl font-semibold">
            <Link href={"/alquileres/propiedades/" + contract.property.id}>
              {contract.property.titulo}
            </Link>
          </h1>
          <p className="text-sm">
            {contract.tenantPerson.nombre} · {contract.owner.nombre}
          </p>
          <Badge variant={estadoContratoBadge[displayStatus]?.[1] ?? "secondary"}>
            {estadoContratoBadge[displayStatus]?.[0] ?? displayStatus}
          </Badge>
          <p className="text-sm">
            Alquiler {contract.currency}{" "}
            {contractAmount(contract.currentRent ?? contract.monthlyRent)} ·
            Saldo {contract.currency} {contractAmount(balance)}
          </p>
          <p className="text-xs text-muted-foreground">
            {contractDate(contract.startDate)} al{" "}
            {contractDate(contract.endDate)}
            {contract.terminationDate ? ` · Rescindido el ${formatDay(contract.terminationDate)}` : ""}
            {contract.nextDue
              ? " · Vencimiento " + contractDate(contract.nextDue)
              : ""}
          </p>
        </section>
        <section className="flex flex-wrap gap-2">
          {contract.status === "vigente" && <Cobrar initial={id} />}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">Acciones</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {contract.status === "borrador" && (
                <DropdownMenuItem asChild>
                  <Link href={base + "/editar"}>Editar contrato</Link>
                </DropdownMenuItem>
              )}
              {admin &&
                ["inquilino", "propietario"].map((rol) => (
                  <DropdownMenuItem key={rol} asChild>
                    <Link href={base + "/vistas?rol=" + rol}>
                      Ver como {rol}
                    </Link>
                  </DropdownMenuItem>
                ))}
              <DropdownMenuItem asChild>
                <Link href={base + "?tab=condiciones"}>Ver condiciones</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {contract.deletedAt ? (
            canRemove && <RestoreDraft id={id} />
          ) : contract.status === "borrador" ? (
            <DialogoOperacion
              titulo="Activar contrato"
              descripcion="La propiedad quedará alquilada."
            >
              <ContractTransition id={id} transition="activate" />
            </DialogoOperacion>
          ) : (
            <RenovarContrato id={id} endDate={contract.endDate} />
          )}
          {contract.status === "borrador" && !contract.deletedAt && canRemove && (
            <DeleteDraft id={id} trigger={<Button variant="outline">Eliminar borrador</Button>} />
          )}
          {contract.status === "vigente" && (
            <RescindContract
              id={id}
              currency={contract.currency}
              balance={balance}
              trigger={<Button variant="outline">Rescindir</Button>}
            />
          )}
          {contract.status === "vigente" && (
            <DialogoOperacion
              titulo="Finalizar contrato"
              confirmar
              descripcion={`El contrato quedará finalizado. Saldo pendiente: ${contract.currency} ${contractAmount(balance)}.`}
            >
              <ContractTransition id={id} transition="finish" />
            </DialogoOperacion>
          )}
        </section>
      </header>
      {contract.deletedAt && (
        <Alert variant="destructive">
          <AlertTitle>Borrador eliminado</AlertTitle>
          <AlertDescription>
            {contract.deleteReason ? `Motivo: ${contract.deleteReason}. ` : ""}
            {canRemove ? "Podés restaurarlo para seguir editándolo." : "Solo el Admin o quien lo cargó puede restaurarlo."}
          </AlertDescription>
        </Alert>
      )}
      {(contract.status === "finalizado" || contract.status === "rescindido") &&
        (await searchParams).publicar === "1" && (
          <Card className="p-4">
            <h2>¿Volver a publicar la propiedad como disponible?</h2>
            <RepublicarPropiedad id={id} />
            <Button asChild variant="outline">
              <Link href={base}>Conservar estado actual</Link>
            </Button>
          </Card>
        )}
      <PageTabs
        label="Detalle del contrato"
        active={base + "?tab=" + tab}
        tabs={Object.entries(tabs).map(([k, label]) => ({
          href: base + "?tab=" + k,
          label,
        }))}
      />
      {tab === "cuenta" && (
        <>
          <RentalCharges
            contractId={id}
            status={contract.status}
            charges={charges.data}
            settledChargeIds={settlements.data
              .filter((s) => s.status !== "cancelada")
              .map((s) => s.chargeId)}
            paymentKeys={Object.fromEntries(
              charges.data.map((c) => [c.id, randomUUID()]),
            )}
          />
          <Paginas meta={charges.meta} query={{ tab: "cuenta" }} />
        </>
      )}
      {tab === "propietario" && (
        <RentalFinancials
          contractId={id}
          status={contract.status}
          adjustments={adjustments.data}
          charges={charges.data}
          settlements={settlements.data}
          terms={terms}
        />
      )}
      {tab === "condiciones" && (
        <ContractTermsPanel contractId={id} overview={terms} />
      )}
      {tab === "personas" && (
        <>
          <Card className="p-4">
            Inquilino ·{" "}
            {contract.tenantPerson.canOpenProfile ? (
              <Link href={"/clientes/" + contract.tenantPerson.id}>
                {contract.tenantPerson.nombre}
              </Link>
            ) : (
              contract.tenantPerson.nombre
            )}
            <br />
            Propietario contractual ·{" "}
            {contract.owner.canOpenProfile ? (
              <Link href={"/clientes/" + contract.owner.id}>
                {contract.owner.nombre}
              </Link>
            ) : (
              contract.owner.nombre
            )}
          </Card>
          {people.map((person) => (
            <Card key={person.id} className="p-4">
              <Link href={"/clientes/" + person.id}>{person.nombre}</Link>
              <p>
                {[person.telefono, person.email].filter(Boolean).join(" · ") ||
                  "Sin datos de contacto"}
              </p>
              <PortalAccess
                personId={person.id}
                email={person.email}
                pending={person.pending}
                access={person.access}
              />
            </Card>
          ))}
          <PagadorContrato
            id={id}
            rows={payers?.data ?? []}
            renter={contract.tenantPerson.nombre}
          />
          {dossier && documents && (
            <ContractDossier
              contractId={id}
              people={dossier}
              status={contract.status}
              files={documents.data
                .filter((d) => d.personId)
                .map(
                  (d) =>
                    ({
                      ...d,
                      contractId: id,
                      contract: {
                        property: contract.property,
                        owner: contract.owner,
                        tenantPerson: contract.tenantPerson,
                      },
                    }) as VaultFile,
                )}
            />
          )}
        </>
      )}
      {tab === "documentos" && documents && (
        <RentalDocuments contractId={id} documents={documents.data} />
      )}
      {tab === "solicitudes" && (
        <Lista
          contractId={id}
          propertyId={contract.property.id}
          params={{ estado: "" }}
        />
      )}
      {tab === "historial" && history && (
        <div className="space-y-4">
          <StatusFilter
            label="Tipo de operación"
            param="tipo"
            value={query.tipo ?? "todos"}
            defaultValue="todos"
            options={ACTIVITY_TYPES}
          />
          <ActivityTimeline entries={history.data} />
          {history.meta.total > history.data.length && (
            <p className="text-sm text-muted-foreground">
              Se muestran las últimas {history.data.length} operaciones de {history.meta.total}.
              {admin && (
                <>
                  {" "}
                  <Link href={`/alquileres/actividad?contrato=${id}`} className="underline">Ver todas en Actividad</Link>
                </>
              )}
            </p>
          )}
          {previous && previous.length > 0 && (
            <Card className="p-4">
              <h2 className="mb-2 font-semibold">Contratos anteriores de la propiedad</h2>
              <ul className="space-y-2 text-sm">
                {previous.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                    <Link href={`/alquileres/contratos/${c.id}`} className="underline">
                      {formatDay(c.startDate)} al {formatDay(c.terminationDate ?? c.endDate)} · {c.tenantPerson.nombre}
                    </Link>
                    <span className="flex items-center gap-2 tabular-nums">
                      {formatMoney(c.currency, c.currentRent)}
                      <Badge variant={estadoContratoBadge[c.display_status]?.[1] ?? "secondary"}>
                        {estadoContratoBadge[c.display_status]?.[0] ?? c.display_status}
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </section>
  );
}

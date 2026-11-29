import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ChevronRight, Home, Mail, Phone } from "lucide-react";
import { z } from "zod";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FichaDatos } from "@/components/clients/ficha-administrativa";
import { ActivityTimeline, type ActivityEntry } from "@/components/rentals/activity-timeline";
import { RentalPageHeader } from "@/components/rentals/page-header";
import { ReceivedList, type Received } from "@/components/rentals/payment-detail";
import { PersonActions } from "@/components/rentals/person-actions";
import { EditPersonDialog, SuppressPersonDialog } from "@/components/rentals/person-dialog";
import { PersonNotes } from "@/components/rentals/person-notes";
import type { PersonNote } from "@/actions/rental-people";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { PortalAccess } from "@/components/rentals/portal-access";
import { SettlementList, type Settlement } from "@/components/rentals/settlement-list";
import { clientRoleLabels, type ClientDetail } from "@/lib/clients";
import type { FichaAdministrativa } from "@/lib/fic";
import { estadoContratoBadge, formatDay, formatDayTime, formatMoney, PORTAL_STATE, personId } from "@/lib/rental-labels";

export const metadata = { title: "Persona — Cubiko AI" };

const TABS = { datos: "Datos", alquileres: "Contratos", pagos: "Pagos", notas: "Notas", portal: "Portal", historial: "Actividad" } as const;
type Tab = keyof typeof TABS;

type Rentals = {
  contracts: {
    id: string; status: string; start_date: string; end_date: string; termination_date: string | null; currency: string;
    property_id: string; property: string; tenant: string | null; inquilino: boolean; propietario: boolean; garante: boolean;
    pagador: boolean; percentage: string | null; saldo: string | null;
  }[];
  properties: { id: string; titulo: string; direccion: string | null; percentage: string; capacity: string; contact: boolean; contract_id: string | null }[];
};
type HistoryRow = { id: string; field: string; oldValue: string | null; actorName: string; createdAt: string; source: string };

const FIELD_LABELS: Record<string, string> = {
  nombre: "Nombre", email: "Email", telefono: "Teléfono", roles: "Roles", dni: "DNI", cuit: "CUIT/CUIL", whatsapp: "WhatsApp",
  same_phone: "WhatsApp igual al teléfono", modalidad: "Forma de cobro", entidad: "Entidad bancaria", titular: "Titular de la cuenta",
  cuenta: "CBU, CVU o alias",
};
const percent = (value: string) => `${Number(value).toLocaleString("es-AR", { maximumFractionDigits: 2 })} %`;

function contractRoles(c: Rentals["contracts"][number]) {
  return [
    c.inquilino && "Inquilino",
    (c.propietario || c.percentage) && `Propietario${c.percentage ? ` (${percent(c.percentage)})` : ""}`,
    c.garante && "Garante",
    c.pagador && "Pagador habitual",
  ].filter(Boolean).join(" · ");
}

/** Ficha de persona de Alquileres (plan §6.8). Misma persona que en Clientes. */
export default async function PersonPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const me = await getCurrentUser();
  const admin = me?.rol === "admin";
  let person: ClientDetail & { createdById?: string; deletedAt?: string | null; deleteReason?: string | null };
  try {
    ({ person } = await apiFetch<{ person: ClientDetail & { createdById?: string; deletedAt?: string | null; deleteReason?: string | null } }>(`/v1/rental-people/${id}`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    throw error;
  }
  // El Vendedor edita y ve la ficha completa solo de las personas que cargó.
  const own = admin || person.createdById === me?.id;
  const tabs = (Object.keys(TABS) as Tab[]).filter((t) => t !== "portal" || admin);
  const tab: Tab = query.tab && tabs.includes(query.tab as Tab) ? (query.tab as Tab) : "datos";
  const base = `/alquileres/personas/${id}`;

  const [ficha, rentals, payments, settlements, portal, activity, history, notes, portalSummary] = await Promise.all([
    tab === "datos" && own ? apiFetch<FichaAdministrativa>(`/v1/fichas/clientes/${id}`).catch(() => null) : null,
    tab === "alquileres" ? apiFetch<Rentals>(`/v1/rental-people/${id}/rentals`) : null,
    tab === "pagos" ? apiFetch<{ data: Received[]; meta: { total: number } }>("/v1/rental-payments", { query: { person_id: id, revertidos: "true", limit: 50 } }) : null,
    tab === "pagos" ? apiFetch<{ data: Settlement[]; meta: { total: number } }>("/v1/rental-settlements", { query: { person_id: id, limit: 50 } }) : null,
    tab === "portal" && admin
      ? apiFetch<{ pending: boolean; access: { active: boolean; account: { email: string } } | null }>(`/v1/rental-people/${id}/portal-access`)
      : null,
    tab === "historial" ? apiFetch<{ data: ActivityEntry[]; meta: { total: number } }>("/v1/rental-activity", { query: { person_id: id, limit: 100 } }) : null,
    tab === "historial" && admin ? apiFetch<{ data: HistoryRow[] }>(`/v1/clients/${id}/history`) : null,
    tab === "notas" ? apiFetch<{ data: PersonNote[] }>(`/v1/rental-people/${id}/notes`) : null,
    admin && tab !== "portal"
      ? apiFetch<{ pending: boolean; access: { active: boolean } | null }>(`/v1/rental-people/${id}/portal-access`).catch(() => null)
      : null,
  ]);
  const portalInfo = portal ?? portalSummary;
  const portalForMenu = portalInfo ? (portalInfo.access?.active ? "activo" : portalInfo.pending ? "pendiente" : portalInfo.access ? "desactivado" : "sin_invitar") : null;
  const deleted = Boolean(person.deletedAt);
  const portalState = portal ? (portal.access?.active ? "activo" : portal.pending ? "pendiente" : "sin_invitar") : null;

  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader
        title={person.nombre}
        description={
          <div className="mt-2 flex flex-col gap-2">
            <div className="flex flex-wrap gap-1">
              {person.roles.map((r) => <Badge key={r} variant="secondary">{clientRoleLabels[r]}</Badge>)}
            </div>
            <div className="flex min-w-0 flex-wrap gap-x-4 gap-y-1">
              {person.telefono && (
                <a href={`tel:${person.telefono.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-11 items-center gap-1.5 hover:underline md:min-h-0">
                  <Phone className="size-4" /> {person.telefono}
                </a>
              )}
              {person.email && (
                <a href={`mailto:${person.email}`} className="inline-flex min-h-11 min-w-0 items-center gap-1.5 hover:underline md:min-h-0">
                  <Mail className="size-4 shrink-0" /> <span className="truncate">{person.email}</span>
                </a>
              )}
              {!person.telefono && !person.email && <span>Sin datos de contacto</span>}
            </div>
          </div>
        }
        primary={
          <>
            <PersonActions person={person} admin={admin} canEdit={own} deleted={deleted} portal={portalForMenu} trigger="button" inDetail
              extra={[
                ...(own ? [{ label: "Ver en Clientes", href: `/clientes/${id}` }] : []),
                ...(admin ? [{ label: "Suprimir datos", href: `${base}?tab=historial&suprimir=1` }] : []),
              ]} />
            {own && !deleted && <EditPersonDialog person={person} />}
          </>
        }
      />

      {deleted && (
        <Alert variant="destructive">
          <AlertTitle>Persona eliminada</AlertTitle>
          <AlertDescription>
            {person.deleteReason ? `Motivo: ${person.deleteReason}. ` : ""}
            No aparece en las listas ni en los buscadores. {own ? "Podés restaurarla desde «Más acciones»." : ""}
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={tab}>
        <ScrollArea className="w-full whitespace-nowrap">
          <TabsList className="w-max">
            {tabs.map((key) => (
              <TabsTrigger key={key} value={key} asChild className="min-h-9 px-3">
                <Link href={key === "datos" ? base : `${base}?tab=${key}`} scroll={false}>{TABS[key]}</Link>
              </TabsTrigger>
            ))}
          </TabsList>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </Tabs>

      {tab === "datos" && (
        own && ficha ? (
          <div className="min-w-0 space-y-4">
            {personId(ficha.profile ?? {}) && <p className="text-sm text-muted-foreground tabular-nums">{personId(ficha.profile ?? {})}</p>}
            <FichaDatos id={id} detail={ficha} telefono={person.telefono} />
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Datos de contacto</CardTitle>
              <CardDescription>
                Esta persona la cargó otro usuario. Ves su identidad y contacto por participar en un contrato de tus inmuebles;
                los datos fiscales y bancarios los administra quien la cargó o el Admin.
              </CardDescription>
            </CardHeader>
          </Card>
        )
      )}

      {tab === "alquileres" && rentals && (
        <div className="space-y-6">
          {rentals.properties.length > 0 && (
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Inmuebles</CardTitle>
                <CardDescription>Titularidad vigente y porcentaje de cada inmueble.</CardDescription>
              </CardHeader>
              <CardContent>
                <ItemGroup className="rounded-lg border">
                  {rentals.properties.map((p, i) => (
                    <div key={p.id}>
                      {i > 0 && <ItemSeparator />}
                      <Item size="sm" asChild={Boolean(p.contract_id)}>
                        {p.contract_id ? (
                          <Link href={`/alquileres/contratos/${p.contract_id}`} className="min-h-11">
                            <PropertyRow p={p} />
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </Link>
                        ) : (
                          <PropertyRow p={p} />
                        )}
                      </Item>
                    </div>
                  ))}
                </ItemGroup>
              </CardContent>
            </Card>
          )}
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Contratos</CardTitle>
              <CardDescription>Alquileres donde participa y con qué rol.</CardDescription>
            </CardHeader>
            <CardContent>
              {rentals.contracts.length === 0 ? (
                <Empty className="border">
                  <EmptyHeader>
                    <EmptyMedia variant="icon"><Home /></EmptyMedia>
                    <EmptyTitle>Sin alquileres</EmptyTitle>
                    <EmptyDescription>Todavía no participa en ningún contrato.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <ItemGroup className="rounded-lg border">
                  {rentals.contracts.map((c, i) => {
                    const [label, variant] = estadoContratoBadge[c.status] ?? [c.status, "secondary" as const];
                    const debt = c.saldo && Number(c.saldo) > 0;
                    return (
                      <div key={c.id}>
                        {i > 0 && <ItemSeparator />}
                        <Item asChild size="sm">
                          <Link href={`/alquileres/contratos/${c.id}`} className="min-h-11">
                            <ItemContent className="min-w-0">
                              <ItemTitle className="w-full truncate">{c.property}</ItemTitle>
                              <ItemDescription className="truncate">{contractRoles(c)}</ItemDescription>
                              <ItemDescription className="tabular-nums">
                                {formatDay(c.start_date)} al {formatDay(c.termination_date ?? c.end_date)}
                                {!c.inquilino && c.tenant ? ` · Inquilino: ${c.tenant}` : ""}
                              </ItemDescription>
                              <div className="flex flex-wrap items-center gap-2 md:hidden">
                                <Badge variant={variant}>{label}</Badge>
                                {debt && <span className="text-sm font-medium text-destructive tabular-nums">Debe {formatMoney(c.currency, c.saldo!)}</span>}
                              </div>
                            </ItemContent>
                            <ItemActions className="flex-col items-end gap-1 max-md:hidden">
                              <Badge variant={variant}>{label}</Badge>
                              {debt && <span className="text-sm font-medium text-destructive tabular-nums">Debe {formatMoney(c.currency, c.saldo!)}</span>}
                            </ItemActions>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                          </Link>
                        </Item>
                      </div>
                    );
                  })}
                </ItemGroup>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "pagos" && payments && settlements && (
        <div className="space-y-6">
          {(payments.data.length > 0 || settlements.data.length === 0) && (
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Cobros</CardTitle>
                <CardDescription>Cobros de sus alquileres como inquilino o como quien pagó.</CardDescription>
              </CardHeader>
              <CardContent>
                {payments.data.length ? <ReceivedList rows={payments.data} /> : (
                  <Empty className="border">
                    <EmptyHeader>
                      <EmptyTitle>Sin cobros</EmptyTitle>
                      <EmptyDescription>No hay cobros ni liquidaciones de esta persona.</EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </CardContent>
            </Card>
          )}
          {settlements.data.length > 0 && (
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>Liquidaciones</CardTitle>
                <CardDescription>Pagos a la persona como propietaria.</CardDescription>
              </CardHeader>
              <CardContent><SettlementList rows={settlements.data} /></CardContent>
            </Card>
          )}
        </div>
      )}

      {tab === "notas" && notes && (
        <PersonNotes personId={id} notes={notes.data} meId={me?.id} admin={admin} readOnly={deleted} />
      )}

      {tab === "portal" && portal && (
        <div className="space-y-3">
          {portalState && <Badge variant={PORTAL_STATE[portalState][1]}>{PORTAL_STATE[portalState][0]}</Badge>}
          <PortalAccess personId={id} email={person.email} pending={portal.pending} access={portal.access} />
        </div>
      )}

      {tab === "historial" && activity && (
        <div className="space-y-4">
          {admin && (
            <div className="flex flex-wrap gap-2">
              <SuppressPersonDialog id={id} name={person.nombre} defaultOpen={query.suprimir === "1"} />
            </div>
          )}
          <ActivityTimeline entries={activity.data} showProperty emptyText="Todavía no hay cambios registrados de esta persona." />
          {history && history.data.length > 0 && (
            <Collapsible className="rounded-lg border">
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="group h-11 w-full justify-between px-4">
                  Ver valores anteriores ({history.data.length})
                  <ChevronDown className="transition-transform group-data-[state=open]:rotate-180" />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <p className="px-4 pb-2 text-sm text-muted-foreground">Datos completos antes de cada cambio. Solo los ve el Admin.</p>
                <ItemGroup>
                  {history.data.map((h, i) => (
                    <div key={h.id}>
                      {i > 0 && <ItemSeparator />}
                      <Item size="sm">
                        <ItemContent className="min-w-0">
                          <ItemTitle className="font-normal">{FIELD_LABELS[h.field] ?? h.field}: <span className="break-all font-medium">{h.oldValue || "(vacío)"}</span></ItemTitle>
                          <ItemDescription className="tabular-nums">{formatDayTime(h.createdAt)} · {h.actorName}</ItemDescription>
                        </ItemContent>
                      </Item>
                    </div>
                  ))}
                </ItemGroup>
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      )}
    </section>
  );
}

function PropertyRow({ p }: { p: Rentals["properties"][number] }) {
  return (
    <>
      <ItemContent className="min-w-0">
        <ItemTitle className="w-full truncate">{p.titulo}</ItemTitle>
        <ItemDescription className="truncate">
          {p.capacity.charAt(0).toUpperCase() + p.capacity.slice(1)}{p.contact ? " · interlocutor" : ""}
          {p.direccion ? ` · ${p.direccion}` : ""}
        </ItemDescription>
      </ItemContent>
      <ItemActions className="flex-col items-end gap-1">
        <span className="text-sm font-medium tabular-nums">{percent(p.percentage)}</span>
        {p.contract_id ? <Badge variant="success">Alquilado</Badge> : <Badge variant="secondary">Sin contrato vigente</Badge>}
      </ItemActions>
    </>
  );
}

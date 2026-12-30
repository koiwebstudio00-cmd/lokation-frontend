import Link from "next/link";
import { ArrowUpRight, Building2, CalendarDays, ClipboardList, FileText, FolderOpen, History, ImageOff, LayoutList, MapPin, Users, Wallet, type LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { imageUrl } from "@/lib/utils";
import { notFound } from "next/navigation";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ActivityTimeline, type ActivityEntry } from "@/components/rentals/activity-timeline";
import { PersonContactActions, type PersonContact } from "@/components/rentals/person-contact-actions";
import { CardEditor } from "@/components/rentals/card-editor";
import type { RentalCharge } from "@/lib/rental-contracts";
import { MonthlyAmountDialog, type BuildingExpense } from "@/components/rentals/monthly-amount-dialog";
import { ContractPayments } from "@/components/rentals/contract-payments";
import type { Received } from "@/components/rentals/payment-detail";
import { CollectDialog } from "@/components/rentals/collect-dialog";
import { ContractActionsMenu, ContractPrimaryAction, type ContractActionsProps } from "@/components/rentals/contract-actions";
import { ContractDossier, type DossierPeople } from "@/components/rentals/contract-dossier";
import { ContractTermsPanel, type TermsOverview } from "@/components/rentals/contract-terms";
import { RepublicarPropiedad } from "@/components/rentals/contract-transition";
import { RentalDocuments, type RentalDocument } from "@/components/rentals/documents";
import type { VaultFile } from "@/components/rentals/file-vault";
import { RentalFinancials, type RentalSettlement } from "@/components/rentals/financials";
import { Honorarios } from "@/components/rentals/honorarios";
import { PagadorContrato } from "@/components/rentals/pagador";
import { Pager } from "@/components/rentals/pager";
import { PortalAccess } from "@/components/rentals/portal-access";
import { PrimaryActionBar } from "@/components/rentals/primary-action-bar";
import { AvisoContratoCreado } from "@/components/rentals/renovar-contrato";
import { ServiceAccounts, type RentalServiceAccount } from "@/components/rentals/service-account-form";
import { Lista } from "@/components/rentals/solicitudes";
import { StatusFilter } from "@/components/rentals/status-filter";
import { CambiarFicha } from "@/components/rentals/titularidad";
import type { Pagador } from "@/lib/fic";
import type { RentalContract } from "@/lib/rental-contracts";
import { ACTIVITY_TYPES, adjustmentLabels, commissionLabels, estadoContratoBadge, formatDay, formatMoney, periodo, saldoBadge, todayAR } from "@/lib/rental-labels";

export const metadata = { title: "Alquiler — Cubiko AI" };

type Detail = RentalContract & {
  property: RentalContract["property"] & { direccion: string | null; portada: string | null; administrationOnly: boolean };
  deposit: string | null;
  depositCurrency: string | null;
  owners: { person_id: string; nombre: string | null; percentage: string; capacity: string; contact: boolean }[];
  contacts: (PersonContact & { id: string })[];
  guarantors: { id: string; nombre: string; canOpenProfile: boolean }[];
  payer: { person_id: string | null; nombre: string; isTenant?: boolean } | null;
  /** Situación cargada de un contrato que ya había empezado. */
  opening: object | null;
  credit: string;
  responsible: { id: string; nombre: string } | null;
  fee: { percentage: string | null; category: string | null } | null;
};
type PortalState = { pending: boolean; access: { active: boolean; account: { email: string } } | null };

const TABS = {
  resumen: { label: "Resumen", icon: LayoutList },
  pagos: { label: "Pagos", icon: Wallet },
  solicitudes: { label: "Solicitudes", icon: ClipboardList },
  documentos: { label: "Documentos", icon: FolderOpen },
  historial: { label: "Historial", icon: History },
} as const;
type Tab = keyof typeof TABS;

function Row({ label, children, action }: { label: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Item size="sm" className="px-0 py-2 md:px-0">
      <ItemContent className="min-w-0">
        <ItemDescription>{label}</ItemDescription>
        <ItemTitle className="w-full font-normal break-words whitespace-normal">
          {children}
        </ItemTitle>
        {action && <ItemActions className="mt-1 flex-wrap">{action}</ItemActions>}
      </ItemContent>
    </Item>
  );
}

function SectionTitle({ icon: Icon, tone, children }: { icon: LucideIcon; tone: string; children: React.ReactNode }) {
  return <CardTitle className="flex items-center gap-2.5">
    <span className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
      <Icon className="size-4" aria-hidden="true" />
    </span>
    {children}
  </CardTitle>;
}

function ReadCard({ title, icon, tone, editor, children, wide = false }: {
  title: string; icon: LucideIcon; tone: string; editor?: React.ReactNode; wide?: boolean; children: React.ReactNode;
}) {
  return (
    <Card className={wide ? "col-span-full min-w-0" : "min-w-0"}>
      <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
        <SectionTitle icon={icon} tone={tone}>{title}</SectionTitle>
        {editor}
      </CardHeader>
      <CardContent>
        <ItemGroup className={wide ? "grid items-start gap-x-6 gap-y-1 @min-[32rem]/summary:grid-cols-2 @min-[56rem]/summary:grid-cols-4" : undefined}>{children}</ItemGroup>
      </CardContent>
    </Card>
  );
}

function PortalBadge({ state }: { state: PortalState | null }) {
  if (!state) return null;
  if (state.access?.active) return <Badge variant="success">Portal activo</Badge>;
  if (state.pending) return <Badge variant="info">Invitación pendiente</Badge>;
  return <Badge variant="outline">Sin invitar</Badge>;
}

function Participant({ id, name, role, contact, portal }: {
  id: string | null; name: string; role: string; contact?: PersonContact; portal?: PortalState | null;
}) {
  return (
    <Item size="sm" className="px-0 py-3 md:px-0">
      <ItemContent className="min-w-0">
        <ItemDescription>{role}</ItemDescription>
        <ItemTitle className="w-full flex-wrap break-words font-medium">
          {id ? <Link href={`/alquileres/personas/${id}`} className="min-w-0 wrap-anywhere underline-offset-4 hover:underline">{name}</Link> : name}
          {portal && <PortalBadge state={portal} />}
        </ItemTitle>
        <PersonContactActions name={name} contact={contact} />
      </ItemContent>
    </Item>
  );
}

export default async function ContractPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { id } = await params;
  let contract: Detail;
  try {
    ({ contract } = await apiFetch<{ contract: Detail }>(`/v1/rental-contracts/${id}`));
  } catch (error) {
    if (error instanceof ApiError && [400, 404].includes(error.status)) notFound();
    throw error;
  }
  const query = await searchParams;
  const tab: Tab = query.tab && query.tab in TABS ? (query.tab as Tab) : query.tab === "cuenta" ? "pagos" : "resumen";
  const me = await getCurrentUser();
  const admin = me?.rol === "admin";
  const canRemove = admin || contract.createdById === me?.id;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const base = `/alquileres/contratos/${id}`;
  const today = todayAR();
  const displayStatus = contract.deletedAt ? "eliminado"
    : contract.status === "vigente" && contract.startDate.slice(0, 10) > today ? "por_comenzar" : contract.status;
  const [statusLabel, statusVariant] = estadoContratoBadge[displayStatus] ?? [displayStatus, "secondary" as const];
  const balance = contract.outstanding ?? "0";
  const debt = Number(balance) > 0;
  const rent = contract.currentRent ?? contract.monthlyRent;
  const summary = tab === "resumen";

  const contacts = new Map(contract.contacts.map((person) => [person.id, person]));
  const [charges, terms, settlements, batches, services, team, fees, payers, dossier, documents, portal, expenses] = await Promise.all([
    summary || tab === "pagos"
      ? apiFetch<{ data: RentalCharge[]; meta: { page: number; total: number; limit: number } }>(`/v1/rental-contracts/${id}/charges`, { query: { page: tab === "pagos" ? page : 1 } })
      : null,
    summary ? apiFetch<TermsOverview>(`/v1/rental-contracts/${id}/terms`) : null,
    tab === "pagos" ? apiFetch<{ data: RentalSettlement[] }>(`/v1/rental-contracts/${id}/settlements`) : null,
    tab === "pagos" ? apiFetch<{ data: Received[] }>("/v1/rental-payments", { query: { contract_id: id, revertidos: "true", limit: 100 } }) : null,
    summary ? apiFetch<{ data: RentalServiceAccount[] }>(`/v1/rental-properties/${contract.property.id}/services`).catch(() => ({ data: [] })) : null,
    summary && admin
      ? apiFetch<{ data: { id: string; nombre: string; rol: string }[] }>("/v1/users", { query: { estado: "activo" } }).then((r) => r.data.filter((u) => ["admin", "agente"].includes(u.rol)))
      : null,
    summary && admin
      ? apiFetch<{ data: { id: string; name: string; percentage: string; active: boolean }[] }>("/v1/honorarios-alquiler").then((r) => r.data.filter((c) => c.active))
      : null,
    summary && (admin || contract.property.managed) ? apiFetch<{ data: Pagador[] }>(`/v1/fichas/contratos/${id}/pagadores`).catch(() => null) : null,
    (summary || tab === "documentos") && admin ? apiFetch<DossierPeople>(`/v1/rental-contracts/${id}/dossier`).catch(() => null) : null,
    (summary || tab === "documentos") && admin
      ? apiFetch<{ data: (RentalDocument & { mimeType: string; originalName: string | null })[] }>(`/v1/rental-contracts/${id}/documents`)
      : null,
    summary && admin
      ? Promise.all([contract.tenantPerson, contract.owner].map(async (person) => {
          const state = await apiFetch<PortalState>(`/v1/rental-people/${person.id}/portal-access`);
          return { id: person.id, nombre: person.nombre, email: contacts.get(person.id)?.email ?? null, ...state };
        })).catch(() => null)
      : null,
    (summary || tab === "pagos") && contract.status === "vigente"
      ? apiFetch<{ data: BuildingExpense[] }>(`/v1/rental-contracts/${id}/building-expenses`) : null,
  ]);
  const [history, previous] = tab === "historial"
    ? await Promise.all([
        apiFetch<{ data: ActivityEntry[]; meta: { total: number } }>("/v1/rental-activity", {
          query: { contract_id: id, tipo: query.tipo && query.tipo !== "todos" ? query.tipo : undefined, limit: 100 },
        }),
        apiFetch<{ data: { id: string; startDate: string; endDate: string; terminationDate: string | null; currency: string;
          currentRent: string; display_status: string; tenantPerson: { nombre: string } }[] }>("/v1/rental-contracts", {
          query: { property_id: contract.property.id, status: "todos", limit: 50 },
        }).then((r) => r.data.filter((c) => c.id !== id)),
      ])
    : [null, null];

  const month = today.slice(0, 7);
  const startMonth = contract.startDate.slice(0, 7);
  const maxMonth = contract.endDate.slice(0, 7);
  const expenseAction = expenses && <MonthlyAmountDialog kind="expenses" contractId={id} currency={contract.currency}
    entries={expenses.data} minMonth={month > startMonth ? month : startMonth} maxMonth={maxMonth} />;
  const monthlyExpenses = expenses?.data.filter((item) => item.period.startsWith(month)) ?? [];
  const actions: ContractActionsProps = {
    id, status: contract.status, deleted: Boolean(contract.deletedAt), endDate: contract.endDate,
    terminationDate: contract.terminationDate ?? null, currency: contract.currency, balance, admin, canRemove,
    propertyId: contract.property.id, propertyTitle: contract.property.titulo, published: !contract.property.administrationOnly,
    initialDialog: query.accion === "renovar" || query.accion === "finalizar" ? query.accion : undefined,
    // Un borrador que ya empezó pide la situación actual al activarlo.
    opening: contract.status === "borrador" && !contract.opening && startMonth < month
      ? { startMonth, endMonth: maxMonth, rent: contract.monthlyRent } : undefined,
    collect: <CollectDialog contractId={id} defaultOpen={query.cobrar === "1"} />,
  };
  const applicable = terms?.applicable ?? contract.terms?.[0] ?? null;
  const dossierFiles = (documents?.data ?? []).filter((d) => d.personId).map((d) => ({
    ...d, contractId: id, contract: { property: contract.property, owner: contract.owner, tenantPerson: contract.tenantPerson },
  }) as VaultFile);
  const portalOf = (personId: string) => portal?.find((p) => p.id === personId) ?? null;
  const lastPeriods = (charges?.data ?? []).slice(0, 6);

  return (
    <section className="min-w-0 space-y-6">
      {query.creado === "1" && <AvisoContratoCreado />}

      {/* Encabezado: compacto en celular; completo y fijo al desplazar en escritorio. */}
      <header className="z-20 rounded-xl border bg-background p-4 md:sticky md:top-14">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h1 className="truncate text-xl font-semibold tracking-tight md:text-2xl">{contract.property.titulo}</h1>
            {contract.property.direccion && <p className="hidden truncate text-sm text-muted-foreground md:block">{contract.property.direccion}</p>}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <Badge variant={statusVariant}>
                {displayStatus === "por_comenzar" ? `Comienza ${formatDay(contract.startDate)}` : statusLabel}
              </Badge>
              <span className="hidden md:inline">{contract.tenantPerson.nombre}</span>
              <span className="hidden tabular-nums md:inline">{formatMoney(contract.currency, rent)}</span>
              <span className={debt ? "font-medium text-destructive tabular-nums" : "tabular-nums text-muted-foreground"}>
                Saldo {formatMoney(contract.currency, balance)}
              </span>
              {contract.nextDue && <span className="hidden text-muted-foreground md:inline">Vence {formatDay(contract.nextDue)}</span>}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="md:hidden"><ContractActionsMenu {...actions} trigger="icon" /></div>
            <div className="hidden md:block"><ContractActionsMenu {...actions} trigger="button" /></div>
            <PrimaryActionBar><ContractPrimaryAction {...actions} /></PrimaryActionBar>
          </div>
        </div>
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
      {(contract.status === "finalizado" || contract.status === "rescindido") && query.publicar === "1" && (
        <Alert>
          <AlertTitle>¿La propiedad vuelve a publicarse?</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            <RepublicarPropiedad id={id} />
            <Button asChild variant="outline">
              <Link href={base}>Conservar estado actual</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Tabs value={tab} className="min-w-0">
        <TabsList aria-label="Secciones del contrato" className="max-w-full flex-wrap justify-start gap-1 group-data-[orientation=horizontal]/tabs:h-auto">
          {Object.entries(TABS).filter(([key]) => key !== "documentos" || admin).map(([key, { label, icon: Icon }]) => (
            <TabsTrigger key={key} value={key} asChild className="h-9 flex-auto px-3 after:hidden">
              <Link href={key === "resumen" ? base : `${base}?tab=${key}`} scroll={false}>
                <Icon aria-hidden="true" /> {label}
              </Link>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {summary && (
        <div className="@container/summary space-y-6">
          <div className="grid min-w-0 grid-cols-1 gap-4 @min-[52rem]/summary:grid-cols-2 @min-[52rem]/summary:gap-6">
            <ReadCard
              title="Contrato" icon={FileText} tone="bg-primary/10 text-primary" wide
              editor={contract.status === "borrador" && !contract.deletedAt ? (
                <Button asChild variant="ghost" size="sm" className="-my-1 h-11 md:h-8"><Link href={`${base}/editar`}>Editar</Link></Button>
              ) : terms && contract.status === "vigente" ? (
                <CardEditor param={query.ajustar === "1" ? undefined : "condiciones"} title="Actualización y comisión" description="Las condiciones nuevas rigen desde el período que elijas.">
                  <ContractTermsPanel contractId={id} overview={terms} currency={contract.currency} />
                </CardEditor>
              ) : null}
            >
              <Row label="Vigencia">{formatDay(contract.startDate)} al {formatDay(contract.terminationDate ?? contract.endDate)}</Row>
              <Row label={contract.opening ? "Alquiler al cargar el contrato" : "Alquiler inicial"}>{formatMoney(contract.currency, contract.monthlyRent)}</Row>
              <Row label="Alquiler vigente" action={terms && contract.status === "vigente" && <>
                <MonthlyAmountDialog kind="rent" contractId={id} currency={contract.currency}
                  current={rent} minMonth={terms.firstOpenRentMonth} maxMonth={maxMonth}
                  suggestedMonth={terms.nextAdjustmentPeriod?.slice(0, 7)} suggestedAmount={terms.suggestedAmount}
                  detail={terms.proposals[0] ? `${terms.proposals[0].label} · ${terms.proposals[0].detail}` : terms.waiting}
                  defaultOpen={query.ajustar === "1"} />
                {terms.firstOpenRentMonth > maxMonth && <CardDescription>No quedan meses disponibles para ajustar.</CardDescription>}
              </>}>
                <span className="tabular-nums">{formatMoney(contract.currency, rent)}</span>
                {contract.currentRentSince && !(contract.opening && contract.currentRentSince === contract.startDate) && <span className="text-muted-foreground"> · desde {periodo(contract.currentRentSince)}</span>}
              </Row>
              {expenseAction && <Row label={`Expensas de ${periodo(today)}`} action={expenseAction}>
                {monthlyExpenses.length ? formatMoney(contract.currency, monthlyExpenses.reduce((sum, e) => sum + Number(e.amount), 0).toFixed(2)) : "Pendientes de informar"}
              </Row>}
              <Row label="Día de vencimiento">{contract.dueDay}</Row>
              <Row label="Depósito">{contract.deposit ? formatMoney(contract.depositCurrency ?? contract.currency, contract.deposit) : "Sin depósito"}</Row>
              <Row label="Actualización">
                {applicable ? (
                  <>
                    {adjustmentLabels[applicable.adjustmentMethod] ?? applicable.adjustmentMethod}
                    {applicable.frequencyMonths ? ` cada ${applicable.frequencyMonths} meses` : ""}
                    {terms?.nextAdjustmentPeriod && <span className="text-muted-foreground"> · próximo ajuste {periodo(terms.nextAdjustmentPeriod)}</span>}
                  </>
                ) : "Sin condiciones cargadas"}
              </Row>
              <Row label="Comisión">
                {applicable ? `${Number(applicable.commissionRate).toLocaleString("es-AR")} % sobre ${(commissionLabels[applicable.commissionBasis] ?? applicable.commissionBasis).toLowerCase()}` : "—"}
              </Row>
              {Number(contract.credit) > 0 && <Row label="Saldo a favor del inquilino">{formatMoney(contract.currency, contract.credit)} · se descuenta de los próximos meses</Row>}
              {contract.status === "vigente" && terms?.nextScheduledAdjustment && (
                <Row label="Alquiler programado">{formatMoney(contract.currency, terms.nextScheduledAdjustment.amount)} desde {periodo(terms.nextScheduledAdjustment.effectivePeriod)}</Row>
              )}
            </ReadCard>

            <ReadCard
              title="Personas" icon={Users} tone="bg-status-info-bg text-status-info-fg"
              editor={
                <CardEditor title="Personas del contrato" description="Quién paga, propietarios, garantes y acceso al portal.">
                  {payers && <PagadorContrato id={id} rows={payers.data} renter={contract.tenantPerson.nombre} />}
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Titularidad</p>
                    <CambiarFicha id={contract.property.id} />
                  </div>
                  {dossier && <ContractDossier contractId={id} people={dossier} status={contract.status} files={dossierFiles} />}
                  {portal?.map((person) => (
                    <div key={person.id} className="space-y-2">
                      <p className="text-sm font-medium">Portal · {person.nombre}</p>
                      <PortalAccess personId={person.id} email={person.email} pending={person.pending} access={person.access} />
                    </div>
                  ))}
                </CardEditor>
              }
            >
              <Participant role="Inquilino" id={contract.tenantPerson.id} name={contract.tenantPerson.nombre}
                contact={contacts.get(contract.tenantPerson.id)} portal={portalOf(contract.tenantPerson.id)} />
              <ItemSeparator />
              {!contract.owners.some((owner) => owner.person_id === contract.owner.id) && (
                <Participant role={contract.owners.length ? "Propietario del contrato" : "Propietario"}
                  id={contract.owner.id} name={contract.owner.nombre} contact={contacts.get(contract.owner.id)} portal={portalOf(contract.owner.id)} />
              )}
              {contract.owners.map((owner) => (
                <Participant key={owner.person_id} role={`Propietario · ${Number(owner.percentage).toLocaleString("es-AR")} %${owner.contact && contract.owners.length > 1 ? " · interlocutor" : ""}`}
                  id={owner.person_id} name={owner.nombre ?? "Nombre no disponible"} contact={contacts.get(owner.person_id)} portal={portalOf(owner.person_id)} />
              ))}
              <ItemSeparator />
              {contract.guarantors.length ? contract.guarantors.map((person) => (
                <Participant key={person.id} role="Garante" id={person.id} name={person.nombre} contact={contacts.get(person.id)} />
              )) : <Row label="Garante">Sin garantes</Row>}
              <ItemSeparator />
              {contract.payer && contract.payer.person_id !== contract.tenantPerson.id && !contract.payer.isTenant ? (
                <Participant role="Quién paga" id={contract.payer.person_id} name={contract.payer.nombre}
                  contact={contract.payer.person_id ? contacts.get(contract.payer.person_id) : undefined} />
              ) : <Row label="Quién paga">El inquilino</Row>}
            </ReadCard>

            <ReadCard
              title="Propiedad" icon={Building2} tone="bg-status-success-bg text-status-success-fg"
              editor={
                <CardEditor title="Propiedad" description="Responsable, honorarios y servicios." param="propiedad">
                  {team && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Responsable</p>
                      <CambiarFicha id={contract.property.id} users={team} />
                    </div>
                  )}
                  {fees && <Honorarios id={contract.property.id} categorias={fees} />}
                  {services && <ServiceAccounts propertyId={contract.property.id} contractId={id} accounts={services.data} />}
                </CardEditor>
              }
            >
              <Avatar className={contract.property.portada ? "aspect-[5/2] h-auto max-h-56 w-full rounded-lg" : "h-20 w-full rounded-lg"}>
                {contract.property.portada && <AvatarImage src={imageUrl(contract.property.portada)}
                  alt={`Foto de ${contract.property.titulo}`} className="rounded-lg object-cover" />}
                <AvatarFallback className="gap-2 rounded-lg"><ImageOff className="size-4" /> Sin foto disponible</AvatarFallback>
              </Avatar>
              <Item size="sm" className="flex-col items-start px-0 py-3">
                <ItemContent className="w-full min-w-0">
                  <ItemTitle className="block w-full wrap-anywhere text-base">{contract.property.titulo}</ItemTitle>
                  <ItemDescription className="flex items-start gap-1.5 wrap-anywhere">
                    <MapPin className="mt-0.5 size-4 shrink-0" /><span>{contract.property.direccion?.trim() || "Sin dirección"}</span>
                  </ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Button asChild variant="outline" size="sm" className="min-h-11 md:min-h-8">
                    <Link href={`/propiedades/${contract.property.id}`}>Abrir ficha de la propiedad <ArrowUpRight /></Link>
                  </Button>
                </ItemActions>
              </Item>
              <ItemSeparator />
              <Row label="Responsable">{contract.responsible?.nombre ?? "—"}</Row>
              <ItemSeparator />
              <Row label="Honorarios">
                {contract.fee?.category ?? "Sin categoría"}
                {contract.fee?.percentage ? <span className="text-muted-foreground"> · {Number(contract.fee.percentage).toLocaleString("es-AR")} %</span> : null}
              </Row>
              <ItemSeparator />
              <Row label="Servicios">
                {services?.data.filter((s) => s.active).length
                  ? services.data.filter((s) => s.active).map((s) => `${s.type} (${s.provider})`).join(", ")
                  : "Sin servicios cargados"}
              </Row>
            </ReadCard>
          </div>

          <Card className="min-w-0">
            <CardHeader className="flex flex-row items-start justify-between gap-2">
              <div className="space-y-1.5">
                <SectionTitle icon={CalendarDays} tone="bg-status-warning-bg text-status-warning-fg">Últimos períodos</SectionTitle>
                <CardDescription>Cargos más recientes y su estado</CardDescription>
              </div>
              <Button asChild variant="ghost" size="sm" className="-my-1"><Link href={`${base}?tab=pagos`}>Ver pagos</Link></Button>
            </CardHeader>
            <CardContent>
              {lastPeriods.length === 0 ? (
                <p className="text-sm text-muted-foreground">Todavía no hay cargos.</p>
              ) : (
                <ItemGroup>
                  {lastPeriods.map((c, i) => {
                    const status = Number(c.balance) <= 0 ? "pagado" : c.dueDate.slice(0, 10) < today ? "vencido" : Number(c.paid) > 0 ? "parcial" : "pendiente";
                    const [label, variant] = saldoBadge[status] ?? [status, "secondary" as const];
                    return (
                      <div key={c.id}>
                        {i > 0 && <ItemSeparator />}
                        <Item size="sm" className="px-0 md:px-0">
                          <ItemContent className="min-w-0">
                            <ItemTitle className="truncate">{c.concept && c.concept !== "alquiler" ? c.concept : "Alquiler"} {periodo(c.period)}</ItemTitle>
                            <ItemDescription className="tabular-nums">Vence {formatDay(c.dueDate)}</ItemDescription>
                          </ItemContent>
                          <ItemActions className="flex-col items-end gap-1">
                            <span className="text-sm tabular-nums">{formatMoney(c.currency, Number(c.balance) > 0 ? c.balance : c.amount)}</span>
                            <Badge variant={variant}>{label}</Badge>
                          </ItemActions>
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

      {tab === "pagos" && charges && settlements && batches && (
        <div className="min-w-0 space-y-6">
          <ContractPayments contractId={id} status={contract.status} currency={contract.currency} charges={charges.data} batches={batches.data} expensesAction={expenseAction} />
          <Pager meta={charges.meta} query={{ tab: "pagos" }} path={base} />
          <RentalFinancials contractId={id} charges={charges.data} settlements={settlements.data} />
        </div>
      )}

      {tab === "solicitudes" && <Lista contractId={id} propertyId={contract.property.id} params={{ estado: "" }} />}

      {tab === "documentos" && documents && <RentalDocuments contractId={id} documents={documents.data} />}

      {tab === "historial" && history && (
        <div className="space-y-4">
          <StatusFilter label="Tipo de operación" param="tipo" value={query.tipo ?? "todos"} defaultValue="todos" options={ACTIVITY_TYPES} />
          <ActivityTimeline entries={history.data} />
          {history.meta.total > history.data.length && (
            <p className="text-sm text-muted-foreground">
              Se muestran las últimas {history.data.length} operaciones de {history.meta.total}.
              {admin && <> <Link href={`/alquileres/actividad?contrato=${id}`} className="underline">Ver todas en Actividad</Link></>}
            </p>
          )}
          {previous && previous.length > 0 && (
            <Card className="min-w-0">
              <CardHeader><CardTitle>Contratos anteriores de la propiedad</CardTitle></CardHeader>
              <CardContent>
                <ItemGroup>
                  {previous.map((c, i) => {
                    const [label, variant] = estadoContratoBadge[c.display_status] ?? [c.display_status, "secondary" as const];
                    return (
                      <div key={c.id}>
                        {i > 0 && <ItemSeparator />}
                        <Item asChild size="sm" className="px-0 md:px-0">
                          <Link href={`/alquileres/contratos/${c.id}`} className="min-h-11">
                            <ItemContent className="min-w-0">
                              <ItemTitle className="truncate tabular-nums">{formatDay(c.startDate)} al {formatDay(c.terminationDate ?? c.endDate)}</ItemTitle>
                              <ItemDescription className="truncate">{c.tenantPerson.nombre} · {formatMoney(c.currency, c.currentRent)}</ItemDescription>
                            </ItemContent>
                            <ItemActions><Badge variant={variant}>{label}</Badge></ItemActions>
                          </Link>
                        </Item>
                      </div>
                    );
                  })}
                </ItemGroup>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </section>
  );
}

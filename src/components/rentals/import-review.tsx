"use client";

/**
 * Revisión de un contrato leído de un PDF: propiedad y condiciones, depósito y
 * ajustes, partes, situación actual y confirmación, en una sola página. Todo se
 * guarda junto al confirmar.
 */

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { format } from "date-fns";
import { Building2, CalendarClock, CircleCheck, ClipboardCheck, House, MapPin, Plus, TrendingUp, Users, Wallet, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { attachImport } from "@/actions/importar-contratos";
import { createRental, findMatches, propertyInfo, wizardProperties, type PropertyInfo, type PropertyMatch } from "@/actions/nuevo-alquiler";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { NEW_PROPERTY, PARTY_ROLES, emptyParty, evenShares, initialImport, type ImportDetail, type ImportForm, type Party, type PartyRole } from "@/lib/importar-contrato";
import { PROPERTY_TYPES, adjustmentLabels, formatDay, formatMoney, onlyPercent, parseAmount, propertyType, todayAR } from "@/lib/rental-labels";
import { cn } from "@/lib/utils";
import { Combobox } from "./combobox";
import { DatePicker } from "./date-picker";
import { ImportParty } from "./import-party";
import { ImportStep } from "./import-step";
import { MonthPicker, formatMonth } from "./month-picker";
import { OpeningBalance, emptyOpening, firstBilledMonth, openingErrors, openingPayload, payableMonths, type Opening } from "./opening-fields";
import { useRemoteOptions } from "./use-remote-options";

const LAST_FEE = "alquileres.ultima-comision";
const PAYMENTS = [["pagado", "Pagado hasta un mes"], ["ninguno", "Todavía no hubo pagos"], ["despues", "Completar más adelante"]] as const;
const digits = (v: string) => v.replace(/\D/g, "");
const dateOf = (v: string) => v ? new Date(`${v}T12:00:00`) : undefined;
const addMonths = (month: string, n: number) => format(new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1 + n, 1), "yyyy-MM");
const lastDay = (v: string) => new Date(Number(v.slice(0, 4)), Number(v.slice(5, 7)), 0).getDate();
const loadProperties = async (q: string) => {
  const result = await wizardProperties(q);
  return "error" in result ? [] : result.items.map((p) => ({ value: p.id, label: p.titulo, description: [p.direccion, p.ciudad].filter(Boolean).join(" · ") || undefined }));
};
const positive = (v: string) => Number(parseAmount(v)) > 0;

function PropertyMatches({ rows, value, onPick }: { rows: PropertyMatch[]; value: string; onPick: (p: PropertyMatch) => void }) {
  if (!rows.length) return null;
  return (
    <div className="grid min-w-0 gap-2">
      <h3 className="flex items-center gap-2 font-semibold"><MapPin className="size-5 text-blue-500" aria-hidden />
        {rows.length === 1 ? "Una propiedad en esta dirección" : `${rows.length} propiedades en esta dirección`}</h3>
      {rows.length > 1 && <p className="text-sm text-muted-foreground">Compará las unidades antes de elegir.</p>}
      {rows.map((p) => {
        const Icon = p.tipo === "galpon" ? Warehouse : p.tipo === "casa" ? House : Building2;
        return (
          <button key={p.id} type="button" aria-pressed={value === p.id} onClick={() => onPick(p)}
            className="grid min-w-0 gap-2 rounded-lg border p-3 text-left text-sm transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-pressed:border-primary aria-pressed:bg-primary/5">
            <span className="flex items-center gap-2">
              <Icon className="size-5 shrink-0 text-blue-500" aria-hidden />
              <strong className="min-w-0 flex-1 break-words">{propertyType(p.tipo)} · {p.direccion}</strong>
              {value === p.id && <CircleCheck className="size-5 shrink-0 text-status-success-fg" aria-hidden />}
            </span>
            <span className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words text-muted-foreground">{p.titulo}</span>
              {p.exact && <Badge variant="secondary">Misma unidad</Badge>}
              {!p.elegible && <Badge variant="outline">En venta, no en alquiler</Badge>}
            </span>
            {p.contrato && (
              <span className="rounded-md bg-status-warning-bg p-2 text-xs text-status-warning-fg">
                Contrato vigente del {formatDay(p.contrato.inicio)} al {formatDay(p.contrato.fin)}{p.contrato.inquilino ? `, con ${p.contrato.inquilino}` : ""}.
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** El contrato ya estaba registrado: se compara con el PDF y solo se le agrega el archivo. */
function ExistingContract({ importId, property, form }: { importId: string; property: PropertyMatch; form: ImportForm }) {
  const [pending, start] = useTransition();
  const c = property.contrato!;
  const different = (form.start && form.start !== c.inicio) || (form.end && form.end !== c.fin);
  return (
    <ImportStep icon={ClipboardCheck} tone="bg-orange-500/10 text-orange-600 dark:text-orange-400" title="3. Agregar el PDF">
      <div className="space-y-1 rounded-lg border p-3 text-sm">
        <strong>Se conserva el contrato de {property.titulo}</strong>
        <p>{formatDay(c.inicio)} al {formatDay(c.fin)} · {formatMoney(c.moneda, c.alquiler)}{c.inquilino ? ` · ${c.inquilino}` : ""}</p>
      </div>
      {different && <p role="alert" className="rounded-lg bg-status-warning-bg p-3 text-sm text-status-warning-fg">Las fechas del PDF son distintas de las del contrato registrado. Compará el original antes de seguir.</p>}
      <p className="text-sm text-muted-foreground">El PDF se guarda en los documentos del contrato. Sus condiciones, participantes y cobros no cambian.</p>
      <Button type="button" className="h-11 w-full sm:w-fit md:h-9" disabled={pending} onClick={() => start(async () => {
        const result = await attachImport(importId, c.id);
        if (result?.error) toast.error(result.error);
      })}>{pending && <Spinner />} Agregar el PDF a este contrato</Button>
    </ImportStep>
  );
}

export function ImportReview({ detail }: { detail: ImportDetail }) {
  const today = todayAR(), month = today.slice(0, 7);
  const [form, setForm] = useState(() => initialImport(detail, today));
  const set = <K extends keyof ImportForm>(field: K) => (value: ImportForm[K]) => setForm((f) => ({ ...f, [field]: value }));
  const [found, setFound] = useState<Record<string, string>>({});
  const [saving, startSave] = useTransition();
  // "" registra un contrato nuevo; si no, el id de la propiedad cuyo contrato recibe el PDF.
  // Con la misma unidad y las mismas fechas, el contrato ya está cargado.
  const [target, setTarget] = useState(() => (detail.matches?.properties ?? [])
    .find((p) => p.exact && p.contrato && p.contrato.inicio === detail.reading?.inicio && p.contrato.fin === detail.reading?.fin)?.id ?? "");
  const [payments, setPayments] = useState<"" | (typeof PAYMENTS)[number][0]>("");
  const [opening, setOpening] = useState<Opening>(emptyOpening);
  const [fee, setFee] = useState("");
  const feeTouched = useRef(false);
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  /* Propiedad: las de la misma dirección, el buscador de la cartera o una nueva. */
  const search = useRemoteOptions(loadProperties);
  const address = JSON.stringify([form.direccion.trim(), form.ciudad.trim()]);
  const [near, setNear] = useState(() => ({ for: address, rows: detail.matches?.properties ?? [] }));
  useEffect(() => {
    if (near.for === address) return;
    let active = true;
    const timer = setTimeout(async () => {
      const [direccion, ciudad] = JSON.parse(address) as string[];
      const { propiedades } = await findMatches({ direccion, ciudad });
      if (active) setNear({ for: address, rows: propiedades });
    }, 500);
    return () => { active = false; clearTimeout(timer); };
  }, [address, near.for]);
  const isNew = form.propertyId === NEW_PROPERTY;
  const usable = near.rows.filter((p) => p.elegible && !p.ocupada);
  const occupied = near.rows.filter((p) => p.contrato);
  const propertyOptions = [{ value: NEW_PROPERTY, label: "Crear propiedad nueva", description: "Queda privada, sin publicar" },
    ...usable.map((p) => ({ value: p.id, label: p.titulo, description: p.direccion ?? undefined })),
    ...search.options.filter((o) => !usable.some((p) => p.id === o.value))];
  const [info, setInfo] = useState<{ id: string; data: PropertyInfo | null } | null>(null);
  useEffect(() => {
    if (!form.propertyId || isNew) return;
    let active = true;
    const id = form.propertyId;
    propertyInfo(id).then((result) => {
      if (!active) return;
      const data = "error" in result ? null : result;
      if (!data) toast.error((result as { error: string }).error);
      setInfo({ id, data });
      if (data?.fee && !feeTouched.current) setFee(Number(data.fee).toLocaleString("es-AR"));
    });
    return () => { active = false; };
  }, [form.propertyId, isNew]);
  const owned = !isNew && info?.id === form.propertyId ? info.data : null;
  const infoLoading = Boolean(form.propertyId) && !isNew && info?.id !== form.propertyId;
  // Se completa con la última comisión usada; se puede cambiar.
  useEffect(() => {
    const timer = setTimeout(() => {
      try { const last = localStorage.getItem(LAST_FEE); if (last) setFee((f) => f || last); } catch { /* sin almacenamiento */ }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  /* Condiciones. */
  const startMonth = form.start.slice(0, 7);
  const inProgress = Boolean(startMonth) && startMonth < month;
  const partial = Boolean(form.start && form.end) && (Number(form.start.slice(8)) !== 1 || Number(form.end.slice(8)) !== lastDay(form.end));
  const money = (v: string) => { const n = parseAmount(v); return n && n !== "invalid" ? n : ""; };
  const every = Number(form.frequency);
  /** Los ajustes que pasaron, incluido el de este mes, ya están en el alquiler vigente. */
  const proposed = useMemo(() => {
    if (!startMonth || !Number.isInteger(every) || every < 1) return "";
    let next = /^\d{4}-\d{2}$/.test(form.firstAdjustment) ? form.firstAdjustment : addMonths(startMonth, every);
    while (inProgress && next <= month) next = addMonths(next, every);
    return next;
  }, [startMonth, every, form.firstAdjustment, inProgress, month]);
  const [touchedAdjustment, setTouchedAdjustment] = useState("");
  const adjustment = touchedAdjustment || proposed;
  const adjusts = form.method !== "" && form.method !== "sin_actualizacion";
  const initial = detail.reading?.alquiler;

  /* Partes. */
  const updateParty = useCallback((key: string, change: Partial<Party>) =>
    setForm((f) => ({ ...f, people: f.people.map((p) => p.key === key ? { ...p, ...change } : p) })), []);
  const hasOwners = Boolean(owned?.owners.length);
  const roles = (Object.keys(PARTY_ROLES) as PartyRole[]).filter((rol) => !hasOwners || rol !== "propietario");
  // La propiedad ya tiene propietarios: los del PDF no se cargan de nuevo.
  const people = form.people.filter((p) => !hasOwners || p.rol !== "propietario");
  const parties = people.filter((p) => p.choice !== "omitir");
  const owners = parties.filter((p) => p.rol === "propietario"), tenants = parties.filter((p) => p.rol === "inquilino");
  function addParty() {
    setForm((f) => ({ ...f, people: [...f.people, { ...emptyParty("garante"), key: `parte-${Date.now()}` }] }));
  }

  /* Situación actual. */
  const openingValue: Opening = { ...opening, paidUntil: payments === "ninguno" ? "ninguno" : payments === "pagado" && opening.paidUntil !== "ninguno" ? opening.paidUntil : "" };
  const later = inProgress && payments === "despues";
  const nextMonth = !startMonth || (inProgress && !openingValue.paidUntil) ? "" : firstBilledMonth(openingValue, startMonth);
  const dueDate = nextMonth && Number(form.dueDay) >= 1 ? `${nextMonth}-${String(Math.min(Number(form.dueDay), lastDay(`${nextMonth}-01`))).padStart(2, "0")}` : "";
  // El primer mes no vence antes de que empiece el contrato.
  const due = dueDate && dueDate < form.start ? form.start : dueDate;
  /** Igual que al emitir: el importe acordado del primer mes, los días que cubre el contrato o el mes entero. */
  const nextAmount = (() => {
    const rent = Number(money(form.rent));
    if (!rent || !nextMonth) return 0;
    if (nextMonth === startMonth && !inProgress && positive(form.firstAmount)) return Number(money(form.firstAmount));
    if (form.partialMonths === "completo") return rent;
    const days = lastDay(`${nextMonth}-01`);
    const from = nextMonth === startMonth ? Number(form.start.slice(8)) : 1, to = nextMonth === form.end.slice(0, 7) ? Number(form.end.slice(8)) : days;
    return rent * (to - from + 1) / days;
  })();

  function validate() {
    const e: Record<string, string> = {};
    if (!form.propertyId) e.property = "Elegí la propiedad o creá una nueva.";
    else if (infoLoading) e.property = "Esperá a que carguen los datos de la propiedad.";
    else if (!isNew && !owned) e.property = "No pudimos leer la propiedad. Elegila de nuevo.";
    else if (owned?.activeContractId) e.property = "Esa propiedad ya tiene un alquiler vigente.";
    if (isNew) {
      if (form.direccion.trim().length < 3) e.direccion = "Ingresá la dirección.";
      else if (near.for === address && near.rows.some((p) => p.exact)) e.direccion = "Esa unidad ya está cargada. Elegila o corregí el piso o departamento.";
      if (!form.tipo) e.tipo = "Elegí el tipo.";
    }
    if (!form.start) e.start = "Falta la fecha de inicio.";
    if (!form.end) e.end = "Falta la fecha de fin.";
    else if (form.start && form.end <= form.start) e.end = "Tiene que ser posterior al inicio.";
    else if (form.end < today) e.end = "El contrato ya terminó.";
    const day = Number(form.dueDay);
    if (!Number.isInteger(day) || day < 1 || day > 30) e.dueDay = "Elegí un día entre 1 y 30.";
    if (!positive(form.rent)) e.rent = "Ingresá el alquiler, por ejemplo 420.000,00.";
    if (form.deposit.trim() && !positive(form.deposit)) e.deposit = "Revisá el importe.";
    if (partial && !inProgress && form.firstAmount.trim() && !positive(form.firstAmount)) e.firstAmount = "Revisá el importe.";
    if (!form.method) e.method = "Elegí cómo se actualiza.";
    if (adjusts) {
      if (!Number.isInteger(every) || every < 1 || every > 36) e.frequency = "Va de 1 a 36 meses.";
      if (!adjustment) e.adjustment = "Elegí el mes.";
      else if (inProgress && adjustment < month) e.adjustment = "No puede ser anterior a este mes.";
      if (form.method === "fijo" && !(Number(form.fixedPercent.replace(",", ".")) > 0)) e.fixedPercent = "Ingresá el porcentaje.";
    }
    const rate = Number(fee.replace(",", "."));
    if (!fee.trim() || Number.isNaN(rate) || rate > 100) e.fee = "Ingresá la comisión, de 0 a 100 %.";
    for (const p of parties) {
      const match = p.matches.find((m) => m.id === p.choice);
      if (!p.choice) e[`${p.key}.choice`] = "Elegí la ficha, creá un cliente u omitilo.";
      else if (p.choice === "nuevo") {
        if (!p.nombre.trim()) e[`${p.key}.nombre`] = "Ingresá el nombre.";
        if (p.dni.trim() && !/^\d{7,8}$/.test(digits(p.dni))) e[`${p.key}.dni`] = "El DNI tiene 7 u 8 números.";
        if (p.cuit.trim() && digits(p.cuit).length !== 11) e[`${p.key}.cuit`] = "Tiene 11 números.";
        if (p.email.trim() && !/^\S+@\S+\.\S+$/.test(p.email.trim())) e[`${p.key}.email`] = "Revisá el correo.";
        if (p.matches.some((m) => m.reason === "documento")) e[`${p.key}.choice`] = "Ya hay una ficha con ese documento. Usala o corregí el número.";
        else if (p.matches.length && !p.confirmed) e[`${p.key}.confirmed`] = "Confirmá que es otra persona o usá la ficha.";
      } else {
        if (match?.reason !== "documento" && !p.confirmed) e[`${p.key}.confirmed`] = "Confirmá que es la misma persona.";
        if (match && !match.dni && !match.cuit && p.dni.trim() && !/^\d{7,8}$/.test(digits(p.dni))) e[`${p.key}.dni`] = "El DNI tiene 7 u 8 números.";
      }
    }
    if (!hasOwners && !owners.length) e.owners = "Falta el propietario.";
    if (owners.length > 1) {
      const total = owners.reduce((sum, p) => sum + (Number(p.percentage.replace(",", ".")) || 0), 0);
      if (Math.round(total * 100) !== 10000) e.owners = `Los porcentajes de los propietarios suman ${total.toLocaleString("es-AR")} %: tienen que sumar 100 %.`;
    }
    if (tenants.length !== 1) e.tenants = tenants.length ? "El alquiler lleva un solo inquilino. Omití a los demás o cambiales el rol." : "Falta el inquilino.";
    if (inProgress) {
      if (!payments) e.payments = "Indicá cómo están los pagos.";
      else if (!later) Object.assign(e, openingErrors(openingValue, startMonth, form.rent));
    }
    if (!confirmed) e.confirmed = "Confirmá que comparaste los datos con el contrato.";
    return e;
  }
  const current = validate();
  // Un error deja de mostrarse apenas se corrige el dato.
  const errors = Object.fromEntries(Object.entries(found).filter(([field]) => field in current).map(([field]) => [field, current[field]!]));

  const person = (p: Party) => ({ nombre: p.nombre.trim(), ...(p.dni.trim() ? { dni: digits(p.dni) } : {}), ...(p.cuit.trim() ? { cuit: digits(p.cuit) } : {}),
    ...(p.email.trim() ? { email: p.email.trim() } : {}), ...(p.telefono.trim() ? { telefono: p.telefono.trim() } : {}) });
  function save() {
    if (Object.keys(current).length) {
      setFound(current);
      requestAnimationFrame(() => document.querySelector("[data-import-review] [data-invalid=true]")?.scrollIntoView({ block: "center", behavior: "smooth" }));
      return;
    }
    const isNewPerson = (p: Party) => p.choice === "nuevo";
    const guarantors = parties.filter((p) => p.rol === "garante"), tenant = tenants[0]!;
    const contact = owned?.owners.find((o) => o.contact) ?? owned?.owners[0];
    const missing = parties.filter((p) => !isNewPerson(p)).flatMap((p) => {
      const match = p.matches.find((m) => m.id === p.choice);
      const dni = match && !match.dni && !match.cuit ? digits(p.dni) : "", telefono = match && !match.telefono ? p.telefono.trim() : "";
      return dni || telefono ? [{ person_id: p.choice, ...(dni ? { dni } : {}), ...(telefono ? { telefono } : {}) }] : [];
    });
    const observations = `Cargado desde el contrato en PDF.${note.trim() ? ` ${note.trim()}` : ""}`;
    const payload = {
      ...(isNew ? { nueva_propiedad: { titulo: `${propertyType(form.tipo)} ${form.direccion.trim()}`.slice(0, 160), direccion: form.direccion.trim(), tipo: form.tipo,
        ...(form.ciudad.trim() ? { ciudad: form.ciudad.trim() } : {}), ...(form.zona.trim() ? { zona: form.zona.trim() } : {}), publicar: false } } : { property_id: form.propertyId }),
      ...(hasOwners ? { owner_person_id: contact!.person_id } : { titularidad: { effective_date: today, shares: owners.map((p, i) => ({
        ...(isNewPerson(p) ? { nueva: person(p) } : { person_id: p.choice }), percentage: owners.length === 1 ? 100 : Number(p.percentage.replace(",", ".")), capacity: "titular", contact: i === 0 })) } }),
      ...(isNewPerson(tenant) ? { nuevo_inquilino: person(tenant) } : { tenant_person_id: tenant.choice }),
      guarantor_ids: guarantors.filter((p) => !isNewPerson(p)).map((p) => p.choice), nuevos_garantes: guarantors.filter(isNewPerson).map(person),
      ...(missing.length ? { completar: missing } : {}),
      payer: "inquilino",
      start_date: form.start, end_date: form.end, monthly_rent: money(form.rent), currency: form.currency, due_day: Number(form.dueDay),
      ...(form.deposit.trim() ? { deposito: money(form.deposit), deposito_moneda: form.depositCurrency } : {}),
      ...(partial ? { meses_incompletos: form.partialMonths, ...(!inProgress && form.firstAmount.trim() ? { primer_importe: money(form.firstAmount) } : {}) } : {}),
      ...(inProgress && !later ? { situacion: openingPayload(openingValue, startMonth, form.rent) } : {}),
      importacion: detail.import.id,
      condiciones: { effective_period: startMonth, commission_rate: String(Number(fee.replace(",", "."))), commission_basis: "alquiler_periodo", adjustment_method: form.method,
        frequency_months: adjusts ? every : null, first_adjustment_period: adjusts ? adjustment : null,
        fixed_percent: form.method === "fijo" ? String(Number(form.fixedPercent.replace(",", "."))) : null, note: observations },
      ...(later ? {} : { activar: { note: observations } }),
    };
    startSave(async () => {
      try { localStorage.setItem(LAST_FEE, fee); } catch { /* sin almacenamiento */ }
      const result = await createRental(payload);
      if (result?.error) toast.error(result.error);
    });
  }

  const invalid = (field: string) => ({ "data-invalid": Boolean(errors[field]) || undefined });
  const amount = (id: string, field: "rent" | "firstAmount" | "deposit", currency: string) => (
    <InputGroup className="h-11 md:h-9">
      <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
      <InputGroupInput id={id} inputMode="decimal" className="text-right tabular-nums" placeholder="0,00" aria-invalid={Boolean(errors[field])} value={form[field]} onChange={(e) => set(field)(e.target.value)} />
    </InputGroup>
  );
  const currencies = (id: string, field: "currency" | "depositCurrency") => (
    <NativeSelect id={id} className="h-11 md:h-9" value={form[field]} onChange={(e) => set(field)(e.target.value as "ARS" | "USD")}>
      <NativeSelectOption value="ARS">Pesos (ARS)</NativeSelectOption><NativeSelectOption value="USD">Dólares (USD)</NativeSelectOption>
    </NativeSelect>
  );
  const grid = "grid gap-4 sm:grid-cols-2";

  const contract = occupied.find((p) => p.id === target);
  const destination = occupied.length > 0 && (
    <>
      {occupied.map((p) => (
        <div key={p.id} className="grid gap-1 rounded-lg bg-status-warning-bg p-3 text-sm text-status-warning-fg">
          <strong>Posible contrato ya registrado</strong>
          <p>{p.titulo} · {formatDay(p.contrato!.inicio)} al {formatDay(p.contrato!.fin)}. Coincide el domicilio{p.contrato!.fin === form.end ? " y la fecha de fin" : ""}.</p>
        </div>
      ))}
      <Field>
        <FieldLabel htmlFor="importar-destino">Destino de la carga</FieldLabel>
        <NativeSelect id="importar-destino" className="h-11 md:h-9" value={target} onChange={(e) => setTarget(e.target.value)}>
          <NativeSelectOption value="">Registrar un contrato nuevo</NativeSelectOption>
          {occupied.map((p) => <NativeSelectOption key={p.id} value={p.id}>Agregar el PDF al de {p.titulo}</NativeSelectOption>)}
        </NativeSelect>
      </Field>
    </>
  );
  if (contract) return (
    <>
      <ImportStep icon={Building2} tone="bg-violet-500/10 text-violet-600 dark:text-violet-400" title="2. Propiedad y contrato">{destination}</ImportStep>
      <ExistingContract importId={detail.import.id} property={contract} form={form} />
    </>
  );

  return (
    <form data-import-review noValidate onSubmit={(event) => { event.preventDefault(); save(); }}>
      <fieldset disabled={saving} className="grid min-w-0 grid-cols-1 gap-4">
        <ImportStep icon={Building2} tone="bg-violet-500/10 text-violet-600 dark:text-violet-400" title="2. Propiedad y contrato">
          {destination}
          <PropertyMatches rows={near.rows} value={form.propertyId} onPick={(p) => {
            if (p.contrato) toast.info("Esa propiedad ya tiene un alquiler vigente. Podés agregarle el PDF desde «Destino de la carga».");
            else if (!p.elegible) toast.info("Esa propiedad está en venta. Marcala también en alquiler para usarla.");
            else set("propertyId")(p.id);
          }} />
          <Field {...invalid("property")}>
            <FieldLabel htmlFor="importar-propiedad">Propiedad</FieldLabel>
            <Combobox id="importar-propiedad" title="Elegí la propiedad" placeholder="Buscar en la cartera" searchPlaceholder="Buscá por título o dirección" required options={propertyOptions}
              loading={search.loading} onSearchChange={search.search} value={form.propertyId} aria-invalid={Boolean(errors.property)} onValueChange={(id) => set("propertyId")(id)} />
            {infoLoading && <FieldDescription className="flex items-center gap-2"><Spinner /> Leyendo la titularidad…</FieldDescription>}
            {errors.property && <FieldError>{errors.property}</FieldError>}
          </Field>
          {isNew && (
            <div className={grid}>
              <Field className="sm:col-span-2" {...invalid("direccion")}>
                <FieldLabel htmlFor="importar-direccion">Dirección y unidad</FieldLabel>
                <Input id="importar-direccion" className="h-11 md:h-9" maxLength={300} value={form.direccion} aria-invalid={Boolean(errors.direccion)} onChange={(e) => set("direccion")(e.target.value)} />
                {errors.direccion && <FieldError>{errors.direccion}</FieldError>}
              </Field>
              <Field {...invalid("tipo")}>
                <FieldLabel htmlFor="importar-tipo">Tipo de inmueble</FieldLabel>
                <NativeSelect id="importar-tipo" className="h-11 md:h-9" value={form.tipo} aria-invalid={Boolean(errors.tipo)} onChange={(e) => set("tipo")(e.target.value)}>
                  <NativeSelectOption value="" disabled>Elegir</NativeSelectOption>
                  {PROPERTY_TYPES.map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
                </NativeSelect>
                {errors.tipo && <FieldError>{errors.tipo}</FieldError>}
              </Field>
              <Field>
                <FieldLabel htmlFor="importar-ciudad">Localidad</FieldLabel>
                <Input id="importar-ciudad" className="h-11 md:h-9" maxLength={120} value={form.ciudad} onChange={(e) => set("ciudad")(e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="importar-barrio">Barrio (opcional)</FieldLabel>
                <Input id="importar-barrio" className="h-11 md:h-9" maxLength={120} value={form.zona} onChange={(e) => set("zona")(e.target.value)} />
              </Field>
            </div>
          )}
          <h3 className="border-t pt-4 font-semibold">Datos del alquiler</h3>
          <div className={grid}>
            <Field {...invalid("start")}>
              <FieldLabel htmlFor="importar-inicio">Inicio</FieldLabel>
              <DatePicker id="importar-inicio" value={dateOf(form.start)} aria-invalid={Boolean(errors.start)} onValueChange={(d) => set("start")(d ? format(d, "yyyy-MM-dd") : "")} />
              {errors.start && <FieldError>{errors.start}</FieldError>}
            </Field>
            <Field {...invalid("end")}>
              <FieldLabel htmlFor="importar-fin">Fin</FieldLabel>
              <DatePicker id="importar-fin" value={dateOf(form.end)} aria-invalid={Boolean(errors.end)} onValueChange={(d) => set("end")(d ? format(d, "yyyy-MM-dd") : "")} />
              {errors.end && <FieldError>{errors.end}</FieldError>}
            </Field>
            <Field {...invalid("rent")}>
              <FieldLabel htmlFor="importar-alquiler">Alquiler vigente</FieldLabel>
              {amount("importar-alquiler", "rent", form.currency)}
              {errors.rent && <FieldError>{errors.rent}</FieldError>}
            </Field>
            <Field>
              <FieldLabel htmlFor="importar-moneda">Moneda del alquiler</FieldLabel>
              {currencies("importar-moneda", "currency")}
            </Field>
            {inProgress && initial?.importe && (
              <p className="rounded-lg bg-status-warning-bg p-3 text-sm text-status-warning-fg sm:col-span-2">
                El contrato empezó en {formatMoney(initial.moneda ?? "ARS", initial.importe)}. {detail.estimate
                  ? `Con ${detail.estimate.adjustments === 1 ? "el ajuste que pasó" : `los ${detail.estimate.adjustments} ajustes que pasaron`}, hoy serían ${formatMoney(initial.moneda ?? "ARS", detail.estimate.amount)}. Es una estimación: comparala`
                  : "No pudimos calcular los ajustes que pasaron: comparalo"} con el último recibo.
              </p>
            )}
            <Field {...invalid("dueDay")}>
              <FieldLabel htmlFor="importar-dia">Día de vencimiento</FieldLabel>
              <Input id="importar-dia" className="h-11 md:h-9" type="number" min={1} max={30} inputMode="numeric" value={form.dueDay} aria-invalid={Boolean(errors.dueDay)} onChange={(e) => set("dueDay")(e.target.value)} />
              {errors.dueDay && <FieldError>{errors.dueDay}</FieldError>}
            </Field>
            {partial && (
              <Field>
                <FieldLabel htmlFor="importar-parcial">Meses que no son enteros</FieldLabel>
                <NativeSelect id="importar-parcial" className="h-11 md:h-9" value={form.partialMonths} onChange={(e) => set("partialMonths")(e.target.value as ImportForm["partialMonths"])}>
                  <NativeSelectOption value="proporcional">Cobrar los días que corresponden</NativeSelectOption>
                  <NativeSelectOption value="completo">Cobrar el mes entero desde el inicio</NativeSelectOption>
                </NativeSelect>
              </Field>
            )}
            {partial && !inProgress && (
              <Field {...invalid("firstAmount")}>
                <FieldLabel htmlFor="importar-primer-mes">Primer mes, si se acordó otro importe</FieldLabel>
                {amount("importar-primer-mes", "firstAmount", form.currency)}
                {errors.firstAmount && <FieldError>{errors.firstAmount}</FieldError>}
              </Field>
            )}
          </div>
        </ImportStep>

        <ImportStep icon={TrendingUp} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" title="3. Revisar depósito y ajustes">
          <p className="text-sm text-muted-foreground">Dejá vacío el depósito si no corresponde. La comisión es lo que cobra la inmobiliaria por administrar y no suele figurar en el contrato.</p>
          <div className={grid}>
            <Field {...invalid("deposit")}>
              <FieldLabel htmlFor="importar-deposito">Depósito</FieldLabel>
              {amount("importar-deposito", "deposit", form.depositCurrency)}
              {errors.deposit && <FieldError>{errors.deposit}</FieldError>}
            </Field>
            {form.deposit.trim() && (
              <Field>
                <FieldLabel htmlFor="importar-deposito-moneda">Moneda del depósito</FieldLabel>
                {currencies("importar-deposito-moneda", "depositCurrency")}
              </Field>
            )}
            <Field {...invalid("method")}>
              <FieldLabel htmlFor="importar-indice">Índice</FieldLabel>
              <NativeSelect id="importar-indice" className="h-11 md:h-9" value={form.method} aria-invalid={Boolean(errors.method)} onChange={(e) => set("method")(e.target.value)}>
                <NativeSelectOption value="" disabled>Elegir</NativeSelectOption>
                {Object.entries(adjustmentLabels).map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
              </NativeSelect>
              {errors.method && <FieldError>{errors.method}</FieldError>}
            </Field>
            {adjusts && (
              <>
                <Field {...invalid("frequency")}>
                  <FieldLabel htmlFor="importar-frecuencia">Cada cuántos meses</FieldLabel>
                  <Input id="importar-frecuencia" className="h-11 md:h-9" type="number" min={1} max={36} inputMode="numeric" value={form.frequency} aria-invalid={Boolean(errors.frequency)} onChange={(e) => set("frequency")(e.target.value)} />
                  {errors.frequency && <FieldError>{errors.frequency}</FieldError>}
                </Field>
                <Field {...invalid("adjustment")}>
                  <FieldLabel htmlFor="importar-ajuste">{inProgress ? "Próximo ajuste a controlar" : "Primer ajuste a controlar"}</FieldLabel>
                  <MonthPicker id="importar-ajuste" value={adjustment} minMonth={inProgress ? month : startMonth || undefined} onValueChange={setTouchedAdjustment} aria-invalid={Boolean(errors.adjustment)} />
                  {errors.adjustment && <FieldError>{errors.adjustment}</FieldError>}
                </Field>
                {form.method === "fijo" && (
                  <Field {...invalid("fixedPercent")}>
                    <FieldLabel htmlFor="importar-fijo">Porcentaje de cada ajuste</FieldLabel>
                    <InputGroup className="h-11 md:h-9">
                      <InputGroupInput id="importar-fijo" inputMode="decimal" className="text-right tabular-nums" value={form.fixedPercent} onChange={(e) => set("fixedPercent")(onlyPercent(e.target.value))} />
                      <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
                    </InputGroup>
                    {errors.fixedPercent && <FieldError>{errors.fixedPercent}</FieldError>}
                  </Field>
                )}
              </>
            )}
            <Field {...invalid("fee")}>
              <FieldLabel htmlFor="importar-comision">Comisión de administración</FieldLabel>
              <InputGroup className="h-11 md:h-9">
                <InputGroupInput id="importar-comision" inputMode="decimal" className="text-right tabular-nums" aria-invalid={Boolean(errors.fee)} value={fee} onChange={(e) => { feeTouched.current = true; setFee(onlyPercent(e.target.value)); }} />
                <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
              </InputGroup>
              {errors.fee && <FieldError>{errors.fee}</FieldError>}
            </Field>
          </div>
        </ImportStep>

        <ImportStep icon={Users} tone="bg-cyan-500/10 text-cyan-600 dark:text-cyan-400" title="4. Identificar a las partes">
          <p className="text-sm text-muted-foreground">Buscamos por DNI, teléfono y nombre. Verificá las fichas similares y completá lo que falte. Todo se guarda junto con el contrato.</p>
          {hasOwners && (
            <div className="grid gap-1 rounded-lg border bg-muted/40 p-3 text-sm">
              <strong className="flex items-center gap-2"><CircleCheck className="size-4 text-status-success-fg" aria-hidden /> {owned!.owners.length === 1 ? "Propietario de la propiedad" : "Propietarios de la propiedad"}</strong>
              <p>{owned!.owners.map((o) => `${o.nombre ?? "—"} (${Number(o.percentage).toLocaleString("es-AR")} %)`).join(", ")}</p>
            </div>
          )}
          {people.map((p) => (
            <ImportParty key={p.key} value={p} onUpdate={updateParty} roles={roles} shared={owners.length > 1} errors={errors}
              onRemove={() => setForm((f) => ({ ...f, people: f.people.filter((x) => x.key !== p.key) }))} />
          ))}
          {(["owners", "tenants"] as const).map((field) => errors[field] && (
            <Field key={field} data-invalid>
              <FieldError>{errors[field]}</FieldError>
              {field === "owners" && owners.length > 1 && <Button type="button" variant="outline" size="sm" className="h-11 w-fit md:h-8" onClick={() => {
                const shares = evenShares(owners.length);
                owners.forEach((p, i) => updateParty(p.key, { percentage: shares[i]! }));
              }}>Repartir en partes iguales</Button>}
            </Field>
          ))}
          <Button type="button" variant="outline" className="h-11 w-full sm:w-fit md:h-9" onClick={addParty}><Plus /> Agregar participante</Button>
        </ImportStep>

        <ImportStep icon={Wallet} tone="bg-blue-500/10 text-blue-600 dark:text-blue-400" title="5. Situación actual del alquiler">
          {inProgress ? (
            <>
              <p className="text-sm text-muted-foreground">Verificá el último recibo. El contrato por sí solo no dice qué meses se pagaron.</p>
              <FieldSet {...invalid("payments")}>
                <FieldLegend variant="label">Estado de los pagos</FieldLegend>
                <RadioGroup value={payments} onValueChange={(v) => setPayments(v as typeof payments)} className="flex flex-wrap gap-2">
                  {PAYMENTS.map(([value, label]) => (
                    <FieldLabel key={value} htmlFor={`pagos-${value}`} className="min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 font-normal sm:w-auto md:min-h-9">
                      <RadioGroupItem id={`pagos-${value}`} value={value} /> {label}
                    </FieldLabel>
                  ))}
                </RadioGroup>
                {errors.payments && <FieldError>{errors.payments}</FieldError>}
              </FieldSet>
              {payments === "pagado" && form.end && (
                <Field {...invalid("opening.paidUntil")} className="sm:max-w-sm">
                  <FieldLabel htmlFor="importar-pagado">Último mes pagado</FieldLabel>
                  <NativeSelect id="importar-pagado" className="h-11 md:h-9" value={openingValue.paidUntil} aria-invalid={Boolean(errors["opening.paidUntil"])} onChange={(e) => setOpening({ ...opening, paidUntil: e.target.value })}>
                    <NativeSelectOption value="" disabled>Elegí un mes</NativeSelectOption>
                    {payableMonths(startMonth, form.end.slice(0, 7)).map((m) => <NativeSelectOption key={m} value={m}>{formatMonth(m)}</NativeSelectOption>)}
                  </NativeSelect>
                  {errors["opening.paidUntil"] && <FieldError>{errors["opening.paidUntil"]}</FieldError>}
                </Field>
              )}
              {openingValue.paidUntil && <OpeningBalance value={openingValue} onChange={setOpening} startMonth={startMonth} currency={form.currency} rent={form.rent} errors={errors} />}
            </>
          ) : <p className="text-sm text-muted-foreground">{form.start ? "El contrato no tiene meses anteriores: no hay pagos ni deudas para cargar." : "Completá la fecha de inicio en el paso 2."}</p>}
          <div aria-live="polite" className="grid gap-2 rounded-lg bg-muted p-3 text-sm empty:hidden">
            {later ? <p>El contrato queda como borrador, con el PDF y todos los datos. Para empezar a cobrar, completá la situación al activarlo.</p>
              : nextMonth && form.end && nextMonth > form.end.slice(0, 7) ? <p>No quedan meses por cobrar dentro del contrato.</p>
              : due ? (
                <>
                  <strong className="flex items-center gap-2"><CalendarClock className="size-5 text-blue-500" aria-hidden /> Próximo cobro estimado · {formatMonth(nextMonth)}</strong>
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <b className="tabular-nums">{nextAmount > 0 ? formatMoney(form.currency, nextAmount) : "Importe por confirmar"}</b>
                    <span>Vence el {formatDay(due)}</span>
                    <span className={cn("font-medium", due < today ? "text-destructive" : "text-status-success-fg")}>{due < today ? "Vencido" : due === today ? "Vence hoy" : "Por vencer"}</span>
                  </p>
                  {adjusts && adjustment === nextMonth && <p>Ese mes le toca ajuste: el importe nuevo se confirma en Ajustes.</p>}
                </>
              ) : inProgress ? <p>Indicá cómo están los pagos para ver el próximo cobro.</p> : null}
          </div>
        </ImportStep>

        <ImportStep icon={ClipboardCheck} tone="bg-orange-500/10 text-orange-600 dark:text-orange-400" title="6. Confirmar la carga">
          <Field>
            <FieldLabel htmlFor="importar-nota">Observaciones (opcional)</FieldLabel>
            <Textarea id="importar-nota" className="min-h-20" maxLength={900} placeholder="Importes especiales, representación o aclaraciones" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Field {...invalid("confirmed")}>
            <FieldLabel htmlFor="importar-confirmo" className="w-full cursor-pointer items-start gap-2 rounded-lg border p-3 font-normal">
              <Checkbox id="importar-confirmo" className="mt-0.5" checked={confirmed} aria-invalid={Boolean(errors.confirmed)} onCheckedChange={(v) => setConfirmed(v === true)} />
              <span>Confirmo que comparé el contrato original con los participantes y las condiciones que voy a guardar.</span>
            </FieldLabel>
            {errors.confirmed && <FieldError>{errors.confirmed}</FieldError>}
          </Field>
          <p className="text-sm text-muted-foreground">{later ? "Al guardar queda como borrador: no genera cobros." : "Al guardar, el contrato queda vigente y Cubiko empieza a generar los cobros."} El PDF se guarda en sus documentos.</p>
          {Object.keys(errors).length > 0 && <p role="alert" className="text-sm text-destructive">Faltan datos. Revisá lo que quedó marcado en rojo.</p>}
          <Button type="submit" className="h-11 w-full sm:w-fit md:h-9">{saving && <Spinner />} {saving ? "Guardando…" : later ? "Guardar borrador" : "Guardar contrato"}</Button>
        </ImportStep>
      </fieldset>
    </form>
  );
}

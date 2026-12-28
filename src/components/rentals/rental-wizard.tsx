"use client";

/**
 * Asistente «Nuevo alquiler» (plan §6.4): Propiedad → Personas → Condiciones
 * → Revisar. Todo queda en el estado del cliente hasta el final: volver atrás
 * no pierde datos y el alta se hace en una sola operación (borrador o activo).
 */

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import {
  ArrowRight, Banknote, Building2, Check, ClipboardCheck, ListChecks, UsersRound, CalendarClock, CalendarRange, Eye, EyeOff, HandCoins, KeyRound, MapPin, Pencil, Percent, PiggyBank,
  Plus, ShieldCheck, Trash2, TrendingUp, UserPlus, UserRound, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { createRental, propertyInfo, wizardOptions, type OptionKind, type PropertyInfo, type WizardProperty } from "@/actions/nuevo-alquiler";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PROPERTY_TYPES, formatDay, formatMoney, onlyPercent, parseAmount, propertyType, todayAR } from "@/lib/rental-labels";
import { Combobox } from "./combobox";
import { DatePicker } from "./date-picker";
import { PersonMatches, PropertyMatches } from "./matches";
import { formatMonth, MonthPicker } from "./month-picker";
import { emptyOpening, openingErrors, OpeningFields, openingPayload, owedMonths, type Opening } from "./opening-fields";
import { PrimaryActionBar } from "./primary-action-bar";
import { PropertyListPicker } from "./property-list-picker";
import { useRemoteOptions } from "./use-remote-options";

/* ── Tipos y utilidades ─────────────────────────────────────────────── */

type PersonDraft = { nombre: string; dni: string; cuit: string; email: string; telefono: string };
type Pick = { id: string; label: string };
type OwnerRow = { key: string; existing: Pick | null; nueva: PersonDraft | null; percentage: string };
type GuarantorRow = { key: string; existing: Pick | null; nueva: PersonDraft | null };

const emptyPerson = (): PersonDraft => ({ nombre: "", dni: "", cuit: "", email: "", telefono: "" });
const key = () => Math.random().toString(36).slice(2);
const STEPS = [
  { label: "Propiedad", icon: Building2, tone: "bg-status-info-bg text-status-info-fg" },
  { label: "Personas", icon: UsersRound, tone: "bg-status-warning-bg text-status-warning-fg" },
  { label: "Condiciones", icon: Banknote, tone: "bg-status-success-bg text-status-success-fg" },
  { label: "Revisar", icon: ClipboardCheck, tone: "bg-primary/10 text-primary" },
] as const;
const METHODS: [string, string][] = [
  ["IPC", "IPC"], ["ICL", "ICL"], ["fijo", "Porcentaje fijo"], ["manual", "Acuerdo manual"],
  ["otro", "Otro índice o acuerdo"], ["sin_actualizacion", "Sin actualización"],
];
const RELATIONS: [string, string][] = [["familiar", "Familiar"], ["empresa", "Empresa"], ["garante", "Garante"], ["otra", "Otra"]];

const toDecimal = parseAmount;
const ymd = (date: Date) => format(date, "yyyy-MM-dd");
function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + months);
  next.setDate(next.getDate() - 1);
  return next;
}
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
const digits = (value: string) => value.replace(/\D/g, "");

/* ── Piezas de formulario ───────────────────────────────────────────── */

function PersonFields({ prefix, value, onChange, onUse, errors, cuitRequired = false }: {
  prefix: string; value: PersonDraft; onChange: (v: PersonDraft) => void; errors: Record<string, string>; cuitRequired?: boolean;
  /** Elegir una ficha que ya existe en lugar de cargarla de nuevo. */
  onUse: (person: Pick) => void;
}) {
  const set = (field: keyof PersonDraft) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [field]: e.target.value });
  return (
    <FieldGroup className="gap-4 md:grid md:grid-cols-2">
      <Field data-invalid={Boolean(errors[`${prefix}.nombre`]) || undefined} className="md:col-span-2">
        <FieldLabel htmlFor={`${prefix}-nombre`}>Nombre y apellido o razón social</FieldLabel>
        <Input id={`${prefix}-nombre`} className="h-11 md:h-9" placeholder="Ej.: Laura Gómez o Inmuebles SRL" value={value.nombre} onChange={set("nombre")} autoComplete="off" />
        {errors[`${prefix}.nombre`] && <FieldError>{errors[`${prefix}.nombre`]}</FieldError>}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${prefix}-dni`}>DNI</FieldLabel>
        <Input id={`${prefix}-dni`} className="h-11 md:h-9" inputMode="numeric" placeholder="30123456" value={value.dni} onChange={set("dni")} />
      </Field>
      <Field data-invalid={Boolean(errors[`${prefix}.cuit`]) || undefined}>
        <FieldLabel htmlFor={`${prefix}-cuit`}>CUIT/CUIL{cuitRequired ? "" : " (opcional)"}</FieldLabel>
        <Input id={`${prefix}-cuit`} className="h-11 md:h-9" inputMode="numeric" placeholder="20-12345678-6" value={value.cuit} onChange={set("cuit")} />
        {errors[`${prefix}.cuit`] && <FieldError>{errors[`${prefix}.cuit`]}</FieldError>}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${prefix}-telefono`}>Teléfono</FieldLabel>
        <Input id={`${prefix}-telefono`} className="h-11 md:h-9" type="tel" placeholder="381 555 1234" value={value.telefono} onChange={set("telefono")} />
      </Field>
      <Field data-invalid={Boolean(errors[`${prefix}.email`]) || undefined}>
        <FieldLabel htmlFor={`${prefix}-email`}>Email</FieldLabel>
        <Input id={`${prefix}-email`} className="h-11 md:h-9" type="email" placeholder="nombre@correo.com" value={value.email} onChange={set("email")} />
        {errors[`${prefix}.email`] && <FieldError>{errors[`${prefix}.email`]}</FieldError>}
      </Field>
      <div className="empty:hidden md:col-span-2"><PersonMatches person={value} onUse={onUse} /></div>
    </FieldGroup>
  );
}

/** Elegir una persona ya registrada o cargar una nueva: visible arriba de cada persona. */
function PersonModeToggle({ value, onChange, label, newLabel }: {
  value: "existente" | "nueva"; onChange: (v: "existente" | "nueva") => void; label: string; newLabel: string;
}) {
  return (
    <ToggleGroup type="single" variant="outline" size="sm" aria-label={label} value={value}
      onValueChange={(v) => v && onChange(v as "existente" | "nueva")} className="w-full sm:w-auto">
      <ToggleGroupItem value="existente" className="h-11 flex-1 px-3 md:h-8">Ya registrado</ToggleGroupItem>
      <ToggleGroupItem value="nueva" className="h-11 flex-1 px-3 md:h-8"><UserPlus className="max-sm:hidden" /> {newLabel}</ToggleGroupItem>
    </ToggleGroup>
  );
}

function PersonPicker({ id, kind, title, value, onPick, invalid }: {
  id: string; kind: OptionKind; title: string; value: Pick | null; onPick: (p: Pick | null) => void; invalid?: boolean;
}) {
  const load = useCallback(async (q: string) => (await wizardOptions(kind, q)).options, [kind]);
  const remote = useRemoteOptions(load);
  const options = value && !remote.options.some((o) => o.value === value.id)
    ? [{ value: value.id, label: value.label }, ...remote.options] : remote.options;
  return (
    <Combobox
      id={id}
      title={title}
      placeholder="Buscá por nombre o email"
      searchPlaceholder="Escribí para buscar…"
      emptyMessage="No hay coincidencias. Podés cargar una persona nueva."
      options={options}
      value={value?.id ?? ""}
      loading={remote.loading}
      onSearchChange={remote.search}
      onValueChange={(v, o) => onPick(v && o ? { id: v, label: o.label } : null)}
      aria-invalid={invalid}
    />
  );
}

/** Bloque del paso Revisar: título con ícono y acceso al paso para corregir. Sin tarjetas anidadas. */
function ReviewSection({ icon: Icon, title, onChange, children }: {
  icon: LucideIcon; title: string; onChange: () => void; children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-4" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <span className="flex size-8 items-center justify-center rounded-md bg-muted text-muted-foreground"><Icon className="size-4" /></span>
          {title}
        </h3>
        <Button type="button" variant="ghost" size="sm" className="h-11 md:h-8" onClick={onChange} aria-label={`Cambiar ${title.toLowerCase()}`}>
          <Pencil /> Cambiar
        </Button>
      </div>
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">{children}</dl>
    </section>
  );
}

/** Un dato del paso Revisar: ícono, etiqueta y valor; `wide` ocupa las dos columnas. */
function ReviewItem({ icon: Icon, label, wide, children }: {
  icon: LucideIcon; label: string; wide?: boolean; children: React.ReactNode;
}) {
  return (
    <div className={`flex min-w-0 gap-3 ${wide ? "sm:col-span-2" : ""}`}>
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 space-y-0.5">
        <dt className="text-sm text-muted-foreground">{label}</dt>
        <dd className="text-sm font-medium break-words">{children}</dd>
      </div>
    </div>
  );
}

const NewBadge = () => <Badge variant="secondary" className="ml-1.5 align-middle font-normal">Nueva</Badge>;

function ReviewRow({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <Item size="sm" className="px-0 py-2 md:px-0">
      <ItemContent className="min-w-0">
        <ItemDescription className="flex items-center gap-2"><Icon className="size-4 shrink-0" aria-hidden />{label}</ItemDescription>
        <ItemTitle className="w-full font-normal break-words whitespace-normal">{children}</ItemTitle>
      </ItemContent>
    </Item>
  );
}

/* ── Asistente ──────────────────────────────────────────────────────── */

export function RentalWizard({ initialProperty }: { initialProperty?: WizardProperty }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [found, setErrors] = useState<Record<string, string>>({});
  const [submitting, startSubmit] = useTransition();
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const today = todayAR();

  // Paso 1
  const [propertyMode, setPropertyMode] = useState<"existente" | "nueva">("existente");
  const [property, setProperty] = useState<WizardProperty | null>(initialProperty ?? null);
  const [info, setInfo] = useState<PropertyInfo | null>(null);
  const [infoLoading, setInfoLoading] = useState(Boolean(initialProperty));
  const [newProperty, setNewProperty] = useState({
    titulo: "", direccion: "", unidad: "", ciudad: "", zona: "", tipo: "departamento", noPublicar: true,
  });
  // La propiedad elegida ya tiene propietarios, pero se cambian o se suman otros.
  const [editOwners, setEditOwners] = useState(false);
  const [owners, setOwners] = useState<OwnerRow[]>([{ key: key(), existing: null, nueva: null, percentage: "100" }]);
  // Paso 2
  const [tenantMode, setTenantMode] = useState<"existente" | "nueva">("nueva");
  const [tenant, setTenant] = useState<Pick | null>(null);
  const [newTenant, setNewTenant] = useState<PersonDraft>(emptyPerson());
  // Arranca con un garante nuevo abierto; si queda vacío, no se carga.
  const [guarantors, setGuarantors] = useState<GuarantorRow[]>(() => [{ key: key(), existing: null, nueva: emptyPerson() }]);
  const usedGuarantors = guarantors.filter((g) => g.existing || (g.nueva && Object.values(g.nueva).some((v) => v.trim())));
  const [payerMode, setPayerMode] = useState<"inquilino" | "otra">("inquilino");
  const [payerKind, setPayerKind] = useState<"existente" | "nueva">("nueva");
  const [payer, setPayer] = useState<Pick | null>(null);
  const [newPayer, setNewPayer] = useState<PersonDraft>(emptyPerson());
  const [payerRelation, setPayerRelation] = useState("familiar");
  // Paso 3
  const [rent, setRent] = useState("");
  const [currency, setCurrency] = useState<"ARS" | "USD">("ARS");
  const [dueDay, setDueDay] = useState("10");
  const [deposit, setDeposit] = useState("");
  const [depositCurrency, setDepositCurrency] = useState<"ARS" | "USD">("ARS");
  // Propone el 1.º del mes que viene (o hoy, si hoy es 1.º). Se puede elegir una fecha
  // pasada para cargar un alquiler que ya está en curso.
  const [start, setStart] = useState<Date | undefined>(() => {
    const d = new Date(`${today}T12:00:00`);
    return d.getDate() === 1 ? d : new Date(d.getFullYear(), d.getMonth() + 1, 1, 12);
  });
  const [months, setMonths] = useState("24");
  const [end, setEnd] = useState<Date | undefined>(undefined);
  const [endTouched, setEndTouched] = useState(false);
  const [method, setMethod] = useState("IPC");
  const [frequency, setFrequency] = useState("3");
  const [firstAdjustment, setFirstAdjustment] = useState("");
  const [fixedPercent, setFixedPercent] = useState("");
  const [commission, setCommission] = useState("");
  // Alquiler que ya empezó: qué está pago y qué se debe.
  const [opening, setOpening] = useState<Opening>(emptyOpening);
  // Contrato que no arranca el día 1 o no termina a fin de mes.
  const [partialMonths, setPartialMonths] = useState<"proporcional" | "completo">("proporcional");
  const [firstAmount, setFirstAmount] = useState("");

  const dirty = Boolean(property || newProperty.titulo || tenant || newTenant.nombre || rent);

  // Titularidad y comisión de la propiedad elegida.
  const commissionTouchedRef = useRef(false);
  const applyInfo = useCallback((result: PropertyInfo | { error: string }) => {
    setInfoLoading(false);
    if ("error" in result) {
      toast.error(result.error);
      setInfo(null);
      return;
    }
    setInfo(result);
    if (result.fee && !commissionTouchedRef.current) setCommission(Number(result.fee).toLocaleString("es-AR"));
  }, []);
  const requestId = useRef(0);
  function pickProperty(p: WizardProperty | null) {
    setProperty(p);
    setErrors({});
    setInfo(null);
    setEditOwners(false);
    setOwners([{ key: key(), existing: null, nueva: null, percentage: "100" }]);
    const current = ++requestId.current;
    setInfoLoading(Boolean(p));
    if (!p) return;
    propertyInfo(p.id).then((result) => current === requestId.current && applyInfo(result));
  }
  useEffect(() => {
    if (!initialProperty) return;
    const current = ++requestId.current;
    propertyInfo(initialProperty.id).then((result) => current === requestId.current && applyInfo(result));
  }, [initialProperty, applyInfo]);

  // Fecha de fin calculada desde el inicio y la duración (ajustable a mano).
  const computedEnd = useMemo(() => {
    const m = Number(months);
    return start && Number.isInteger(m) && m > 0 ? addMonths(start, m) : undefined;
  }, [start, months]);
  const endDate = endTouched ? end : computedEnd;
  const proposedFirst = useMemo(() => {
    const f = Number(frequency);
    if (!start || !f) return "";
    // En un alquiler en curso el importe cargado es el de hoy: los ajustes que pasaron,
    // incluido el de este mes, ya están adentro.
    const current = today.slice(0, 7);
    let d = new Date(start.getFullYear(), start.getMonth() + f, 1);
    while (format(d, "yyyy-MM") <= current) d = new Date(d.getFullYear(), d.getMonth() + f, 1);
    return format(d, "yyyy-MM");
  }, [start, frequency, today]);
  const firstAdj = firstAdjustment || proposedFirst;
  const startMonth = start ? format(start, "yyyy-MM") : "";
  const inProgress = Boolean(startMonth) && startMonth < today.slice(0, 7);
  /** Este mes le toca ajuste: puede que el alquiler cargado todavía no lo incluya. */
  const adjustsNow = (() => {
    const f = Number(frequency);
    if (!inProgress || !f || !/^\d{4}-\d{2}$/.test(proposedFirst)) return false;
    const [y, m] = proposedFirst.split("-").map(Number) as [number, number];
    return format(new Date(y, m - 1 - f, 1), "yyyy-MM") === today.slice(0, 7);
  })();
  const lastOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const partial = Boolean(start && endDate && (start.getDate() !== 1 || endDate.getDate() !== lastOfMonth(endDate)));
  /** Lo que se cobra el primer mes si no se pactó otro importe. */
  const firstProposed = (() => {
    const value = toDecimal(rent);
    if (!start || !value || value === "invalid") return "";
    const days = lastOfMonth(start);
    return partialMonths === "completo" ? value : (Number(value) * (days - start.getDate() + 1) / days).toFixed(2);
  })();

  const hasOwners = propertyMode === "existente" && Boolean(info?.owners.length) && !editOwners;
  /** Pasa la titularidad vigente a filas editables para cambiar o sumar propietarios. */
  function startEditOwners() {
    const current = [...(info?.owners ?? [])].sort((x, y) => Number(y.contact) - Number(x.contact));
    setOwners(current.map((o) => ({ key: key(), existing: { id: o.person_id, label: o.nombre ?? "—" }, nueva: null,
      percentage: String(Number(o.percentage)) })));
    setEditOwners(true);
    setErrors({});
  }
  const ownerTotal = owners.reduce((sum, o) => sum + (Number(o.percentage.replace(",", ".")) || 0), 0);

  // Confirmación al salir con datos cargados.
  // Al confirmar «Salir» se navega dentro de la app (sin recargar), así el
  // navegador no vuelve a preguntar. Su aviso queda solo para cerrar o recargar la pestaña.
  const leavingRef = useRef(false);
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { if (!leavingRef.current) event.preventDefault(); };
    const click = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement | null)?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.closest("[data-wizard]") || anchor.target || event.metaKey || event.ctrlKey) return;
      const url = new URL(anchor.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      event.preventDefault();
      event.stopPropagation();
      setLeaveTo(url.pathname + url.search);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);

  /* Validación por paso. */
  function personErrors(prefix: string, p: PersonDraft, cuitRequired = false) {
    const e: Record<string, string> = {};
    if (!p.nombre.trim()) e[`${prefix}.nombre`] = "Ingresá el nombre.";
    if (p.email.trim() && !/^\S+@\S+\.\S+$/.test(p.email.trim())) e[`${prefix}.email`] = "Revisá el email.";
    if ((cuitRequired || p.cuit.trim()) && digits(p.cuit).length !== 11) e[`${prefix}.cuit`] = "El CUIT/CUIL tiene 11 dígitos.";
    return e;
  }
  function validate(target: number): Record<string, string> {
    const e: Record<string, string> = {};
    if (target === 0) {
      if (propertyMode === "existente") {
        if (!property) e.property = "Elegí una propiedad o cargá una nueva.";
        else if (infoLoading) e.property = "Esperá a que carguen los datos de la propiedad.";
        else if (!info) e.property = "No se pudieron leer los datos de la propiedad.";
        else if (info.activeContractId) e.property = "La propiedad ya tiene un alquiler vigente.";
      } else {
        if (newProperty.titulo.trim().length < 3) e.titulo = "El título necesita al menos 3 caracteres.";
        if (newProperty.direccion.trim().length < 3) e.direccion = "Ingresá la dirección.";
      }
      if (!hasOwners) {
        owners.forEach((o, i) => {
          if (o.nueva) Object.assign(e, personErrors(`owner${i}`, o.nueva));
          else if (!o.existing) e[`owner${i}`] = "Elegí un propietario o cargá uno nuevo.";
        });
        if (Math.round(ownerTotal * 100) !== 10000) e.owners = `Los porcentajes suman ${ownerTotal.toLocaleString("es-AR")} %: tienen que sumar 100 %.`;
      }
    }
    if (target === 1) {
      if (tenantMode === "existente" && !tenant) e.tenant = "Elegí el inquilino o cargá uno nuevo.";
      if (tenantMode === "nueva") Object.assign(e, personErrors("tenant", newTenant));
      guarantors.forEach((g, i) => {
        if (!usedGuarantors.includes(g)) return;
        if (g.nueva) Object.assign(e, personErrors(`guarantor${i}`, g.nueva));
        else if (!g.existing) e[`guarantor${i}`] = "Elegí el garante o quitalo.";
      });
      if (payerMode === "otra") {
        if (payerKind === "existente" && !payer) e.payer = "Elegí quién paga.";
        if (payerKind === "nueva") Object.assign(e, personErrors("payer", newPayer, true));
      }
    }
    if (target === 2) {
      const amount = toDecimal(rent);
      if (!amount || amount === "invalid" || Number(amount) <= 0) e.rent = "Ingresá el alquiler, por ejemplo 420.000,00.";
      if (deposit && toDecimal(deposit) === "invalid") e.deposit = "Revisá el importe del depósito.";
      const day = Number(dueDay);
      if (!Number.isInteger(day) || day < 1 || day > 30) e.dueDay = "Elegí un día entre 1 y 30.";
      if (!start) e.start = "Elegí la fecha de inicio.";
      if (!endDate) e.end = "Indicá la duración o la fecha de fin.";
      else if (start && endDate <= start) e.end = "La fecha de fin tiene que ser posterior al inicio.";
      else if (ymd(endDate) < today) e.end = "La fecha de fin ya pasó.";
      if (method !== "sin_actualizacion") {
        const f = Number(frequency);
        if (!Number.isInteger(f) || f < 1 || f > 36) e.frequency = "La frecuencia va de 1 a 36 meses.";
        if (!/^\d{4}-\d{2}$/.test(firstAdj)) e.firstAdjustment = "Elegí el mes del primer ajuste.";
        else if (firstAdj < today.slice(0, 7)) e.firstAdjustment = "El próximo ajuste no puede ser anterior al mes actual.";
        if (method === "fijo" && !(Number(fixedPercent.replace(",", ".")) > 0)) e.fixedPercent = "Ingresá el porcentaje de ajuste.";
      }
      if (inProgress) Object.assign(e, openingErrors(opening, startMonth, rent));
      if (partial && !inProgress && firstAmount.trim() && !(Number(toDecimal(firstAmount)) > 0)) e.firstAmount = "Revisá el importe del primer mes.";
      const rate = Number(commission.replace(",", "."));
      if (commission.trim() === "" || Number.isNaN(rate) || rate < 0 || rate > 100) e.commission = "Ingresá la comisión, de 0 a 100 %.";
    }
    return e;
  }
  const currentErrors = validate(step);
  // Un error deja de mostrarse apenas se corrige el dato.
  const errors = Object.fromEntries(Object.entries(found).filter(([field]) => field in currentErrors));
  const canContinue = Object.keys(currentErrors).length === 0;

  function next() {
    if (!canContinue) {
      setErrors(currentErrors);
      return;
    }
    setErrors({});
    setStep((s) => Math.min(3, s + 1));
    window.scrollTo({ top: 0 });
  }
  function back() {
    setErrors({});
    setStep((s) => Math.max(0, s - 1));
    window.scrollTo({ top: 0 });
  }

  function personPayload(p: PersonDraft) {
    return {
      nombre: p.nombre.trim(),
      ...(p.dni.trim() ? { dni: p.dni.trim() } : {}),
      ...(p.cuit.trim() ? { cuit: digits(p.cuit) } : {}),
      ...(p.email.trim() ? { email: p.email.trim() } : {}),
      ...(p.telefono.trim() ? { telefono: p.telefono.trim() } : {}),
    };
  }

  function submit(activate: boolean) {
    for (const s of [0, 1, 2]) {
      const e = validate(s);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    const contact = info?.owners.find((o) => o.contact) ?? info?.owners[0];
    const payload: Record<string, unknown> = {
      ...(propertyMode === "existente"
        ? { property_id: property!.id }
        : { nueva_propiedad: {
            titulo: newProperty.titulo.trim(),
            // Piso y depto van con la dirección (la propiedad no tiene un campo aparte).
            direccion: [newProperty.direccion.trim(), newProperty.unidad.trim()].filter(Boolean).join(", "),
            tipo: newProperty.tipo,
            ...(newProperty.ciudad.trim() ? { ciudad: newProperty.ciudad.trim() } : {}),
            ...(newProperty.zona.trim() ? { zona: newProperty.zona.trim() } : {}),
            publicar: !newProperty.noPublicar,
          } }),
      ...(hasOwners && contact
        ? { owner_person_id: contact.person_id }
        : { titularidad: { effective_date: today, shares: owners.map((o, i) => ({
            ...(o.nueva ? { nueva: personPayload(o.nueva) } : { person_id: o.existing!.id }),
            percentage: Number(o.percentage.replace(",", ".")), capacity: "titular", contact: i === 0,
          })) } }),
      ...(tenantMode === "existente" ? { tenant_person_id: tenant!.id } : { nuevo_inquilino: personPayload(newTenant) }),
      guarantor_ids: usedGuarantors.filter((g) => g.existing).map((g) => g.existing!.id),
      nuevos_garantes: usedGuarantors.filter((g) => g.nueva).map((g) => personPayload(g.nueva!)),
      payer: payerMode === "inquilino" ? "inquilino"
        : payerKind === "existente" ? { person_id: payer!.id }
        : { nueva: personPayload(newPayer), relacion: payerRelation },
      start_date: ymd(start!), end_date: ymd(endDate!),
      monthly_rent: toDecimal(rent), currency, due_day: Number(dueDay),
      ...(deposit.trim() ? { deposito: toDecimal(deposit), deposito_moneda: depositCurrency } : {}),
      ...(partial ? { meses_incompletos: partialMonths, ...(!inProgress && firstAmount.trim() ? { primer_importe: toDecimal(firstAmount) } : {}) } : {}),
      ...(inProgress ? { situacion: openingPayload(opening, startMonth, rent) } : {}),
      condiciones: {
        effective_period: format(start!, "yyyy-MM"),
        commission_rate: String(Number(commission.replace(",", "."))),
        // La comisión se calcula siempre sobre el alquiler del mes.
        commission_basis: "alquiler_periodo",
        adjustment_method: method,
        frequency_months: method === "sin_actualizacion" ? null : Number(frequency),
        first_adjustment_period: method === "sin_actualizacion" ? null : firstAdj,
        fixed_percent: method === "fijo" ? String(Number(fixedPercent.replace(",", "."))) : null,
        note: "Condiciones cargadas al crear el alquiler.",
      },
      ...(activate ? { activar: { note: "Alta desde el asistente Nuevo alquiler." } } : {}),
    };
    startSubmit(async () => {
      const result = await createRental(payload);
      if (result?.error) toast.error(result.error);
    });
  }

  /* Datos para el resumen lateral y el paso Revisar. */
  const propertyLabel = propertyMode === "existente" ? property?.titulo : newProperty.titulo || undefined;
  const ownerLabels = hasOwners
    ? info!.owners.map((o) => `${o.nombre ?? "—"} (${Number(o.percentage).toLocaleString("es-AR")} %)`)
    : owners.filter((o) => o.existing || o.nueva?.nombre.trim())
        .map((o) => `${o.existing?.label ?? o.nueva!.nombre} (${o.percentage || 0} %)`);
  const tenantLabel = tenantMode === "existente" ? tenant?.label : newTenant.nombre || undefined;
  const payerLabel = payerMode === "inquilino" ? "El inquilino" : payerKind === "existente" ? payer?.label : newPayer.nombre;
  const methodLabel = METHODS.find(([v]) => v === method)?.[1] ?? method;
  const amount = toDecimal(rent);
  const debt = inProgress ? owedMonths(opening, startMonth).reduce((sum, m) => sum + (Number(toDecimal(opening.pending[m] ?? rent)) || 0), 0) : 0;
  const credit = toDecimal(opening.credit);

  /* ── Pasos ── */

  const stepProperty = (
    <FieldGroup>
      <FieldSet>
        <FieldLegend variant="label" className="sr-only">Cómo elegir la propiedad</FieldLegend>
        <RadioGroup value={propertyMode} onValueChange={(v) => { setPropertyMode(v as typeof propertyMode); setErrors({}); }} className="grid gap-3 md:grid-cols-2">
          {[["existente", "Elegir una propiedad"], ["nueva", "Cargar propiedad nueva"]].map(([value, label]) => (
            <Field key={value} orientation="horizontal">
              <RadioGroupItem value={value} id={`propiedad-${value}`} />
              <FieldLabel htmlFor={`propiedad-${value}`} className="font-normal">{label}</FieldLabel>
            </Field>
          ))}
        </RadioGroup>
      </FieldSet>
      {propertyMode === "existente" ? (
        <Field data-invalid={Boolean(errors.property) || undefined}>
          <FieldLabel htmlFor="wizard-propiedad">Propiedad</FieldLabel>
          <PropertyListPicker value={property} onPick={pickProperty} invalid={Boolean(errors.property)}
            typeLabel={propertyType} />
          {infoLoading && <FieldDescription className="flex items-center gap-2"><Spinner /> Leyendo la titularidad…</FieldDescription>}
          {info?.activeContractId ? (
            <FieldDescription>Esta propiedad ya tiene un alquiler activo.{" "}
              <Link className="font-medium underline underline-offset-4" href={`/alquileres/contratos/${info.activeContractId}`}>Ver contrato</Link>
            </FieldDescription>
          ) : errors.property && <FieldError>{errors.property}</FieldError>}
        </Field>
      ) : (
        <FieldGroup className="gap-4 md:grid md:grid-cols-2">
          <Field data-invalid={Boolean(errors.titulo) || undefined} className="md:col-span-2">
            <FieldLabel htmlFor="nueva-titulo">Título</FieldLabel>
            <Input id="nueva-titulo" className="h-11 md:h-9" placeholder="Depto 3 ambientes en Centro" value={newProperty.titulo}
              onChange={(e) => setNewProperty({ ...newProperty, titulo: e.target.value })} />
            {errors.titulo && <FieldError>{errors.titulo}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(errors.direccion) || undefined}>
            <FieldLabel htmlFor="nueva-direccion">Calle y altura</FieldLabel>
            <Input id="nueva-direccion" className="h-11 md:h-9" placeholder="San Martín 1250" value={newProperty.direccion}
              onChange={(e) => setNewProperty({ ...newProperty, direccion: e.target.value })} />
            {errors.direccion && <FieldError>{errors.direccion}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="nueva-unidad">Piso y depto (opcional)</FieldLabel>
            <Input id="nueva-unidad" className="h-11 md:h-9" placeholder="3.º B" value={newProperty.unidad}
              onChange={(e) => setNewProperty({ ...newProperty, unidad: e.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="nueva-ciudad">Localidad</FieldLabel>
            <Input id="nueva-ciudad" className="h-11 md:h-9" placeholder="San Miguel de Tucumán" value={newProperty.ciudad}
              onChange={(e) => setNewProperty({ ...newProperty, ciudad: e.target.value })} />
          </Field>
          <Field>
            <FieldLabel htmlFor="nueva-zona">Barrio</FieldLabel>
            <Input id="nueva-zona" className="h-11 md:h-9" placeholder="Barrio Norte" value={newProperty.zona}
              onChange={(e) => setNewProperty({ ...newProperty, zona: e.target.value })} />
          </Field>
          <div className="empty:hidden md:col-span-2">
            <PropertyMatches direccion={[newProperty.direccion.trim(), newProperty.unidad.trim()].filter(Boolean).join(", ")} ciudad={newProperty.ciudad}
              onUse={(found) => { setPropertyMode("existente"); pickProperty(found); }} />
          </div>
          <Field>
            <FieldLabel htmlFor="nueva-tipo">Tipo</FieldLabel>
            <NativeSelect id="nueva-tipo" className="h-11 md:h-9" value={newProperty.tipo} onChange={(e) => setNewProperty({ ...newProperty, tipo: e.target.value })}>
              {PROPERTY_TYPES.map(([v, l]) => <NativeSelectOption key={v} value={v}>{l}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <Field orientation="horizontal" className="md:col-span-2">
            <Switch id="nueva-no-publicar" checked={newProperty.noPublicar} onCheckedChange={(v) => setNewProperty({ ...newProperty, noPublicar: v })} />
            <FieldLabel htmlFor="nueva-no-publicar" className="font-normal">No publicar en el sitio</FieldLabel>
          </Field>
        </FieldGroup>
      )}

      {(propertyMode === "nueva" || (property && !infoLoading && info)) && <FieldSeparator />}
      {(propertyMode === "nueva" || (property && !infoLoading && info)) && <FieldSet>
        <FieldLegend variant="label" className="inline-flex items-center gap-2"><KeyRound aria-hidden className="size-4 text-status-info-fg" />Propietarios</FieldLegend>
        {hasOwners ? (
          <>
            <FieldDescription>Titularidad vigente de la propiedad.</FieldDescription>
            <ItemGroup className="rounded-lg border">
              {info!.owners.map((o, i) => (
                <div key={o.person_id}>
                  {i > 0 && <ItemSeparator />}
                  <Item size="sm">
                    <ItemContent><ItemTitle>{o.nombre ?? "—"}</ItemTitle>{o.contact && <ItemDescription>Interlocutor</ItemDescription>}</ItemContent>
                    <ItemActions className="tabular-nums">{Number(o.percentage).toLocaleString("es-AR")} %</ItemActions>
                  </Item>
                </div>
              ))}
            </ItemGroup>
            <Button type="button" variant="outline" className="h-11 w-fit md:h-9" onClick={startEditOwners}>
              <Pencil /> Cambiar o agregar propietarios
            </Button>
          </>
        ) : (
          <div className="space-y-4">
            {editOwners && (
              <FieldDescription>
                Se guarda una titularidad nueva desde hoy; la anterior queda en el historial.{" "}
                <Button type="button" variant="link" className="h-auto p-0" onClick={() => { setEditOwners(false); setErrors({}); }}>
                  Mantener la vigente
                </Button>
              </FieldDescription>
            )}
            {owners.length > 1 && <FieldDescription>El primero es el interlocutor del contrato.</FieldDescription>}
            {owners.map((o, i) => (
              <Card key={o.key} className="gap-3 py-4">
                <CardContent className="space-y-4 px-4">
                  <PersonModeToggle label={`Propietario ${i + 1}`} newLabel="Nuevo propietario" value={o.nueva ? "nueva" : "existente"}
                    onChange={(mode) => setOwners(owners.map((x) => (x.key === o.key
                      ? { ...x, nueva: mode === "nueva" ? (x.nueva ?? emptyPerson()) : null, existing: mode === "nueva" ? null : x.existing } : x)))} />
                  {o.nueva ? (
                    <PersonFields prefix={`owner${i}`} value={o.nueva} errors={errors}
                      onUse={(p) => setOwners(owners.map((x) => (x.key === o.key ? { ...x, existing: p, nueva: null } : x)))}
                      onChange={(v) => setOwners(owners.map((x) => (x.key === o.key ? { ...x, nueva: v } : x)))} />
                  ) : (
                    <Field data-invalid={Boolean(errors[`owner${i}`]) || undefined}>
                      <FieldLabel htmlFor={`owner-${o.key}`}>Propietario</FieldLabel>
                      <PersonPicker id={`owner-${o.key}`} kind="propietario" title="Elegí el propietario" value={o.existing}
                        onPick={(p) => setOwners(owners.map((x) => (x.key === o.key ? { ...x, existing: p } : x)))} invalid={Boolean(errors[`owner${i}`])} />
                      {errors[`owner${i}`] && <FieldError>{errors[`owner${i}`]}</FieldError>}
                    </Field>
                  )}
                  <div className="flex flex-wrap items-end gap-3">
                    <Field className="w-32">
                      <FieldLabel htmlFor={`owner-pct-${o.key}`}>Porcentaje</FieldLabel>
                      <InputGroup className="h-11 md:h-9">
                        <InputGroupInput id={`owner-pct-${o.key}`} inputMode="decimal" placeholder="100" className="text-right tabular-nums" value={o.percentage}
                          onChange={(e) => setOwners(owners.map((x) => (x.key === o.key ? { ...x, percentage: e.target.value } : x)))} />
                        <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
                      </InputGroup>
                    </Field>
                    {owners.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" className="size-11 md:size-9" aria-label="Quitar propietario"
                        onClick={() => {
                          const rest = owners.filter((x) => x.key !== o.key);
                          setOwners(rest.length === 1 ? [{ ...rest[0]!, percentage: "100" }] : rest);
                        }}>
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            <Button type="button" variant="outline" className="h-11 md:h-9"
              onClick={() => setOwners([...owners.map((o) => (owners.length === 1 ? { ...o, percentage: "50" } : o)),
                { key: key(), existing: null, nueva: null, percentage: owners.length === 1 ? "50" : "" }])}>
              <Plus /> Agregar propietario
            </Button>
            {errors.owners && <FieldError>{errors.owners}</FieldError>}
          </div>
        )}
      </FieldSet>}
    </FieldGroup>
  );

  const stepPeople = (
    <FieldGroup>
      <FieldSet>
        <FieldLegend variant="label" className="inline-flex items-center gap-2"><UserRound aria-hidden className="size-4 text-status-warning-fg" />Inquilino</FieldLegend>
        <PersonModeToggle label="Inquilino" newLabel="Nuevo inquilino" value={tenantMode}
          onChange={(mode) => { setTenantMode(mode); setErrors({}); }} />
        {tenantMode === "existente" ? (
          <Field data-invalid={Boolean(errors.tenant) || undefined}>
            <FieldLabel htmlFor="wizard-inquilino" className="sr-only">Inquilino</FieldLabel>
            <PersonPicker id="wizard-inquilino" kind="inquilino" title="Elegí el inquilino" value={tenant} onPick={setTenant} invalid={Boolean(errors.tenant)} />
            {errors.tenant && <FieldError>{errors.tenant}</FieldError>}
          </Field>
        ) : (
          <PersonFields prefix="tenant" value={newTenant} onChange={setNewTenant} errors={errors}
            onUse={(p) => { setTenant(p); setTenantMode("existente"); setErrors({}); }} />
        )}
      </FieldSet>

      <FieldSeparator />
      <FieldSet>
        <FieldLegend variant="label" className="inline-flex items-center gap-2"><ShieldCheck aria-hidden className="size-4 text-status-warning-fg" />Garantes</FieldLegend>
        <FieldDescription>{guarantors.length ? "Si no hay garante, dejalo vacío o quitalo." : "Sin garantes. Podés agregar uno o más."}</FieldDescription>
        {guarantors.map((g, i) => (
          <Card key={g.key} className="gap-3 py-4">
            <CardContent className="space-y-3 px-4">
              <PersonModeToggle label={`Garante ${i + 1}`} newLabel="Nuevo garante" value={g.nueva ? "nueva" : "existente"}
                onChange={(mode) => setGuarantors(guarantors.map((x) => (x.key === g.key
                  ? { ...x, nueva: mode === "nueva" ? (x.nueva ?? emptyPerson()) : null, existing: mode === "nueva" ? null : x.existing } : x)))} />
              {g.nueva ? (
                <PersonFields prefix={`guarantor${i}`} value={g.nueva} errors={errors}
                  onUse={(p) => setGuarantors(guarantors.map((x) => (x.key === g.key ? { ...x, existing: p, nueva: null } : x)))}
                  onChange={(v) => setGuarantors(guarantors.map((x) => (x.key === g.key ? { ...x, nueva: v } : x)))} />
              ) : (
                <Field data-invalid={Boolean(errors[`guarantor${i}`]) || undefined}>
                  <FieldLabel htmlFor={`garante-${g.key}`}>Garante</FieldLabel>
                  <PersonPicker id={`garante-${g.key}`} kind="client" title="Elegí el garante" value={g.existing}
                    onPick={(p) => setGuarantors(guarantors.map((x) => (x.key === g.key ? { ...x, existing: p } : x)))} invalid={Boolean(errors[`guarantor${i}`])} />
                  {errors[`guarantor${i}`] && <FieldError>{errors[`guarantor${i}`]}</FieldError>}
                </Field>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => setGuarantors(guarantors.filter((x) => x.key !== g.key))}>
                  <Trash2 /> Quitar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        <Button type="button" variant="outline" className="h-11 w-fit md:h-9" onClick={() => setGuarantors([...guarantors, { key: key(), existing: null, nueva: emptyPerson() }])}>
          <Plus /> Agregar garante
        </Button>
      </FieldSet>

      <FieldSeparator />
      <FieldSet>
        <FieldLegend variant="label" className="inline-flex items-center gap-2"><HandCoins aria-hidden className="size-4 text-status-warning-fg" />¿Quién paga el alquiler?</FieldLegend>
        <RadioGroup value={payerMode} onValueChange={(v) => setPayerMode(v as typeof payerMode)} className="grid gap-3 md:grid-cols-2">
          {[["inquilino", "El inquilino"], ["otra", "Otra persona"]].map(([value, label]) => (
            <Field key={value} orientation="horizontal">
              <RadioGroupItem value={value} id={`paga-${value}`} />
              <FieldLabel htmlFor={`paga-${value}`} className="font-normal">{label}</FieldLabel>
            </Field>
          ))}
        </RadioGroup>
        {payerMode === "otra" && (
          <div className="space-y-3">
            {payerKind === "existente" ? (
              <Field data-invalid={Boolean(errors.payer) || undefined}>
                <FieldLabel htmlFor="wizard-pagador">Pagador</FieldLabel>
                <PersonPicker id="wizard-pagador" kind="client" title="Elegí quién paga" value={payer} onPick={setPayer} invalid={Boolean(errors.payer)} />
                <FieldDescription>Necesita CUIT/CUIL cargado en su ficha.</FieldDescription>
                {errors.payer && <FieldError>{errors.payer}</FieldError>}
              </Field>
            ) : (
              <>
                <PersonFields prefix="payer" value={newPayer} onChange={setNewPayer} errors={errors} cuitRequired
                  onUse={(p) => { setPayer(p); setPayerKind("existente"); setErrors({}); }} />
                <Field className="md:w-1/2">
                  <FieldLabel htmlFor="pagador-relacion">Relación con el inquilino</FieldLabel>
                  <NativeSelect id="pagador-relacion" className="h-11 md:h-9" value={payerRelation} onChange={(e) => setPayerRelation(e.target.value)}>
                    {RELATIONS.map(([v, l]) => <NativeSelectOption key={v} value={v}>{l}</NativeSelectOption>)}
                  </NativeSelect>
                </Field>
              </>
            )}
            <Button type="button" variant="ghost" className="h-11 w-fit md:h-9" onClick={() => setPayerKind(payerKind === "existente" ? "nueva" : "existente")}>
              {payerKind === "existente" ? <><UserPlus /> Cargar persona nueva</> : "Elegir una existente"}
            </Button>
          </div>
        )}
      </FieldSet>
    </FieldGroup>
  );

  const stepTerms = (
    <FieldGroup>
      <FieldSet>
        <FieldLegend className="inline-flex items-center gap-2"><Banknote aria-hidden className="size-4 text-status-success-fg" />Importe</FieldLegend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field data-invalid={Boolean(errors.rent) || undefined}>
            <FieldLabel htmlFor="wizard-alquiler">{inProgress ? "Alquiler actual" : "Alquiler mensual"}</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupAddon className="pl-1">
                <ToggleGroup type="single" size="sm" aria-label="Moneda" value={currency}
                  onValueChange={(v) => v && setCurrency(v as "ARS" | "USD")} className="gap-0.5">
                  <ToggleGroupItem value="ARS" className="h-9 px-2.5 text-xs md:h-7">ARS</ToggleGroupItem>
                  <ToggleGroupItem value="USD" className="h-9 px-2.5 text-xs md:h-7">USD</ToggleGroupItem>
                </ToggleGroup>
              </InputGroupAddon>
              <InputGroupInput id="wizard-alquiler" inputMode="decimal" placeholder="420.000,00" className="text-right tabular-nums" value={rent} onChange={(e) => setRent(e.target.value)} />
            </InputGroup>
            {errors.rent ? <FieldError>{errors.rent}</FieldError>
              : inProgress && <FieldDescription>Lo que paga hoy, con los ajustes anteriores ya aplicados.</FieldDescription>}
          </Field>
          <Field data-invalid={Boolean(errors.dueDay) || undefined}>
            <FieldLabel htmlFor="wizard-vencimiento">Día de vencimiento</FieldLabel>
            <Input id="wizard-vencimiento" className="h-11 md:h-9" type="number" min={1} max={30} inputMode="numeric" placeholder="10" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />
            <FieldDescription>Del 1 al 30. En febrero vence el último día del mes.</FieldDescription>
            {errors.dueDay && <FieldError>{errors.dueDay}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(errors.deposit) || undefined}>
            <FieldLabel htmlFor="wizard-deposito">Depósito (opcional)</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupAddon className="pl-1">
                <ToggleGroup type="single" size="sm" aria-label="Moneda del depósito" value={depositCurrency}
                  onValueChange={(v) => v && setDepositCurrency(v as "ARS" | "USD")} className="gap-0.5">
                  <ToggleGroupItem value="ARS" className="h-9 px-2.5 text-xs md:h-7">ARS</ToggleGroupItem>
                  <ToggleGroupItem value="USD" className="h-9 px-2.5 text-xs md:h-7">USD</ToggleGroupItem>
                </ToggleGroup>
              </InputGroupAddon>
              <InputGroupInput id="wizard-deposito" inputMode="decimal" placeholder="0,00" className="text-right tabular-nums" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            </InputGroup>
            {errors.deposit && <FieldError>{errors.deposit}</FieldError>}
          </Field>
        </div>
      </FieldSet>
      <FieldSeparator />
      <FieldSet>
        <FieldLegend className="inline-flex items-center gap-2"><CalendarRange aria-hidden className="size-4 text-status-info-fg" />Vigencia</FieldLegend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field data-invalid={Boolean(errors.start) || undefined}>
            <FieldLabel htmlFor="wizard-inicio">Inicio</FieldLabel>
            <DatePicker id="wizard-inicio" value={start} aria-invalid={Boolean(errors.start)}
              onValueChange={(d) => { setStart(d); setEndTouched(false); }} />
            {errors.start && <FieldError>{errors.start}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(errors.end) || undefined}>
            <FieldLabel htmlFor="wizard-fin">Fin</FieldLabel>
            <DatePicker id="wizard-fin" key={endTouched ? "manual" : `auto-${computedEnd?.toISOString()}`} value={endDate}
              minDate={start ? addDays(start, 1) : undefined} aria-invalid={Boolean(errors.end)}
              onValueChange={(d) => { setEnd(d); setEndTouched(true); }} />
            {errors.end && <FieldError>{errors.end}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="wizard-meses">Duración del contrato</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupInput id="wizard-meses" type="number" min={1} max={120} inputMode="numeric" placeholder="24" value={months}
                onChange={(e) => { setMonths(e.target.value); setEndTouched(false); }} />
              <InputGroupAddon align="inline-end"><InputGroupText>meses</InputGroupText></InputGroupAddon>
            </InputGroup>
            <FieldDescription>La fecha de fin se calcula con la duración; también podés elegirla a mano.</FieldDescription>
          </Field>
        </div>
        {partial && start && endDate && (
          <FieldSet>
            <FieldLegend variant="label">Meses que el contrato no cubre enteros</FieldLegend>
            <RadioGroup value={partialMonths} onValueChange={(v) => setPartialMonths(v as typeof partialMonths)} className="grid gap-3 md:grid-cols-2">
              <Field orientation="horizontal">
                <RadioGroupItem value="proporcional" id="meses-proporcional" />
                <FieldLabel htmlFor="meses-proporcional" className="font-normal">Cobrar solo los días que corresponden</FieldLabel>
              </Field>
              <Field orientation="horizontal">
                <RadioGroupItem value="completo" id="meses-completo" />
                <FieldLabel htmlFor="meses-completo" className="font-normal">Cobrar el mes entero desde el inicio</FieldLabel>
              </Field>
            </RadioGroup>
            {!inProgress && (
              <Field data-invalid={Boolean(errors.firstAmount) || undefined} className="md:max-w-sm">
                <FieldLabel htmlFor="wizard-primer-mes">Primer mes: importe acordado (opcional)</FieldLabel>
                <InputGroup className="h-11 md:h-9">
                  <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
                  <InputGroupInput id="wizard-primer-mes" inputMode="decimal" className="text-right tabular-nums" value={firstAmount}
                    placeholder={firstProposed ? Number(firstProposed).toLocaleString("es-AR", { minimumFractionDigits: 2 }) : "0,00"} onChange={(e) => setFirstAmount(e.target.value)} />
                </InputGroup>
                {errors.firstAmount ? <FieldError>{errors.firstAmount}</FieldError>
                  : <FieldDescription>{firstProposed ? `Si lo dejás vacío se cobran ${formatMoney(currency, firstProposed)}.` : "Si lo dejás vacío se calcula solo."}</FieldDescription>}
              </Field>
            )}
          </FieldSet>
        )}
      </FieldSet>
      {inProgress && endDate && (
        <>
          <FieldSeparator />
          <FieldSet>
            <FieldLegend className="inline-flex items-center gap-2"><HandCoins aria-hidden className="size-4 text-status-warning-fg" />Situación actual</FieldLegend>
            <FieldDescription>El contrato ya empezó. Indicá cómo están los pagos para arrancar con la cuenta al día.</FieldDescription>
            <OpeningFields value={opening} onChange={setOpening} startMonth={startMonth} endMonth={format(endDate, "yyyy-MM")} currency={currency} rent={rent} errors={errors} />
          </FieldSet>
        </>
      )}
      <FieldSeparator />
      <FieldSet>
        <FieldLegend className="inline-flex items-center gap-2"><TrendingUp aria-hidden className="size-4 text-status-success-fg" />Actualización y comisión</FieldLegend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="wizard-metodo">Método de actualización</FieldLabel>
            <NativeSelect id="wizard-metodo" className="h-11 md:h-9" value={method} onChange={(e) => setMethod(e.target.value)}>
              {METHODS.map(([v, l]) => <NativeSelectOption key={v} value={v}>{l}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          {method !== "sin_actualizacion" && (
            <Field data-invalid={Boolean(errors.frequency) || undefined}>
              <FieldLabel htmlFor="wizard-frecuencia">Frecuencia</FieldLabel>
              <InputGroup className="h-11 md:h-9">
                <InputGroupInput id="wizard-frecuencia" type="number" min={1} max={36} inputMode="numeric" placeholder="3" value={frequency} onChange={(e) => setFrequency(e.target.value)} />
                <InputGroupAddon align="inline-end"><InputGroupText>meses</InputGroupText></InputGroupAddon>
              </InputGroup>
              {errors.frequency && <FieldError>{errors.frequency}</FieldError>}
            </Field>
          )}
          {method !== "sin_actualizacion" && (
            <Field data-invalid={Boolean(errors.firstAdjustment) || undefined}>
              <FieldLabel htmlFor="wizard-primer-ajuste">{inProgress ? "Próximo ajuste" : "Primer ajuste"}</FieldLabel>
              <MonthPicker id="wizard-primer-ajuste" value={firstAdj} onValueChange={setFirstAdjustment}
                minMonth={today.slice(0, 7)} aria-invalid={Boolean(errors.firstAdjustment)} />
              <FieldDescription>{adjustsNow && !firstAdjustment ? `En ${formatMonth(today.slice(0, 7))} le toca ajuste. Si el alquiler que cargaste todavía no lo incluye, elegí ese mes.`
                : "Propuesto según el inicio y la frecuencia."}</FieldDescription>
              {errors.firstAdjustment && <FieldError>{errors.firstAdjustment}</FieldError>}
            </Field>
          )}
          {method === "fijo" && (
            <Field data-invalid={Boolean(errors.fixedPercent) || undefined}>
              <FieldLabel htmlFor="wizard-fijo">Ajuste fijo</FieldLabel>
              <InputGroup className="h-11 md:h-9">
                <InputGroupInput id="wizard-fijo" inputMode="decimal" placeholder="10" className="text-right tabular-nums" value={fixedPercent} onChange={(e) => setFixedPercent(onlyPercent(e.target.value))} />
                <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
              </InputGroup>
              {errors.fixedPercent && <FieldError>{errors.fixedPercent}</FieldError>}
            </Field>
          )}
          <Field data-invalid={Boolean(errors.commission) || undefined}>
            <FieldLabel htmlFor="wizard-comision">Comisión de administración</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupInput id="wizard-comision" inputMode="decimal" placeholder="8" className="text-right tabular-nums" value={commission}
                onChange={(e) => { setCommission(onlyPercent(e.target.value)); commissionTouchedRef.current = true; }} />
              <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
            </InputGroup>
            <FieldDescription>{info?.fee ? "Propuesta por la categoría de honorarios de la propiedad." : "La propiedad no tiene categoría de honorarios."}</FieldDescription>
            {errors.commission && <FieldError>{errors.commission}</FieldError>}
          </Field>
        </div>
      </FieldSet>
    </FieldGroup>
  );

  const ownersList = hasOwners
    ? info!.owners.map((o) => ({ nombre: o.nombre ?? "—", pct: Number(o.percentage).toLocaleString("es-AR"), nueva: false }))
    : owners.filter((o) => o.existing || o.nueva?.nombre.trim())
        .map((o) => ({ nombre: o.existing?.label ?? o.nueva!.nombre, pct: o.percentage || "0", nueva: Boolean(o.nueva) }));
  const address = propertyMode === "nueva"
    ? [[newProperty.direccion.trim(), newProperty.unidad.trim()].filter(Boolean).join(", "), newProperty.zona.trim(), newProperty.ciudad.trim()]
        .filter(Boolean).join(" · ")
    : "";
  // Duración: la cargada; si la fecha de fin se eligió a mano, aproximada en meses.
  const termMonths = !endTouched ? Number(months) || 0
    : start && endDate ? Math.round((endDate.getTime() - start.getTime() + 86_400_000) / (30.4375 * 86_400_000)) : 0;
  const review = (
    <div className="space-y-6">
      <ReviewSection icon={Building2} title="Propiedad" onChange={() => setStep(0)}>
        <ReviewItem icon={Building2} label="Propiedad">
          {propertyLabel ?? "—"}{propertyMode === "nueva" && <NewBadge />}
        </ReviewItem>
        {propertyMode === "nueva" && (
          <ReviewItem icon={newProperty.noPublicar ? EyeOff : Eye} label="Sitio web">
            {newProperty.noPublicar ? "No se publica" : "Se publica cuando esté completa"}
          </ReviewItem>
        )}
        {address && <ReviewItem icon={MapPin} label="Dirección" wide>{address}</ReviewItem>}
        <ReviewItem icon={KeyRound} label={ownersList.length > 1 ? "Propietarios" : "Propietario"} wide>
          {ownersList.length ? (
            <ul className="space-y-1">
              {ownersList.map((o, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-2">
                  <span>{o.nombre}</span>
                  <span className="text-muted-foreground tabular-nums">{o.pct} %</span>
                  {ownersList.length > 1 && i === 0 && <span className="text-muted-foreground">· interlocutor</span>}
                  {o.nueva && <NewBadge />}
                </li>
              ))}
            </ul>
          ) : "—"}
        </ReviewItem>
      </ReviewSection>
      <Separator />
      <ReviewSection icon={UserRound} title="Personas" onChange={() => setStep(1)}>
        <ReviewItem icon={UserRound} label="Inquilino">{tenantLabel ?? "—"}{tenantMode === "nueva" && <NewBadge />}</ReviewItem>
        <ReviewItem icon={HandCoins} label="Paga el alquiler">{payerLabel || "—"}{payerMode === "otra" && payerKind === "nueva" && <NewBadge />}</ReviewItem>
        <ReviewItem icon={ShieldCheck} label={usedGuarantors.length > 1 ? "Garantes" : "Garante"} wide>
          {usedGuarantors.length ? (
            <ul className="space-y-1">
              {usedGuarantors.map((g) => <li key={g.key}>{g.existing?.label ?? (g.nueva?.nombre || "—")}{g.nueva && <NewBadge />}</li>)}
            </ul>
          ) : <span className="font-normal text-muted-foreground">Sin garantes</span>}
        </ReviewItem>
      </ReviewSection>
      <Separator />
      <ReviewSection icon={Banknote} title="Condiciones" onChange={() => setStep(2)}>
        <ReviewItem icon={Banknote} label={inProgress ? "Alquiler actual" : "Alquiler mensual"}>
          <span className="tabular-nums">{amount && amount !== "invalid" ? formatMoney(currency, amount) : "—"}</span>
          {partial && !inProgress && (firstAmount.trim() || firstProposed) && (
            <span className="block font-normal text-muted-foreground tabular-nums">Primer mes: {formatMoney(currency, firstAmount.trim() ? toDecimal(firstAmount) : firstProposed)}</span>
          )}
        </ReviewItem>
        <ReviewItem icon={CalendarClock} label="Vencimiento">Día {dueDay} de cada mes</ReviewItem>
        <ReviewItem icon={CalendarRange} label="Vigencia">
          <span className="tabular-nums">{start ? formatDay(ymd(start)) : "—"} al {endDate ? formatDay(ymd(endDate)) : "—"}</span>
          {termMonths > 0 && <span className="block font-normal text-muted-foreground">{termMonths} {termMonths === 1 ? "mes" : "meses"}</span>}
        </ReviewItem>
        <ReviewItem icon={PiggyBank} label="Depósito">
          {deposit.trim() && toDecimal(deposit) !== "invalid"
            ? <span className="tabular-nums">{formatMoney(depositCurrency, toDecimal(deposit))}</span>
            : <span className="font-normal text-muted-foreground">Sin depósito</span>}
        </ReviewItem>
        <ReviewItem icon={TrendingUp} label="Actualización">
          {methodLabel}
          {method !== "sin_actualizacion" && (
            <span className="block font-normal text-muted-foreground">
              Cada {frequency} {Number(frequency) === 1 ? "mes" : "meses"} · {inProgress ? "próximo" : "primer"} ajuste en <span className="lowercase">{formatMonth(firstAdj)}</span>
              {method === "fijo" && fixedPercent ? ` · ${fixedPercent} %` : ""}
            </span>
          )}
        </ReviewItem>
        <ReviewItem icon={Percent} label="Comisión de administración">
          <span className="tabular-nums">{commission || "—"} %</span>
          <span className="block font-normal text-muted-foreground">Sobre el alquiler del mes</span>
        </ReviewItem>
        {inProgress && opening.paidUntil && (
          <ReviewItem icon={HandCoins} label="Situación actual" wide>
            {opening.paidUntil === "ninguno" ? "Todavía no pagó ningún mes" : <>Pagó hasta <span className="lowercase">{formatMonth(opening.paidUntil)}</span></>}
            <span className="block font-normal text-muted-foreground tabular-nums">
              {[debt > 0 ? `Debe ${formatMoney(currency, debt)}` : "Sin deuda anterior", Number(credit) > 0 ? `${formatMoney(currency, credit)} a favor` : ""].filter(Boolean).join(" · ")}
            </span>
          </ReviewItem>
        )}
      </ReviewSection>
    </div>
  );

  const current = STEPS[step];
  const StepIcon = current.icon;

  return (
    <div data-wizard className="@container/wizard min-w-0 space-y-5">
      <p className="sr-only" aria-live="polite">Paso {step + 1} de {STEPS.length}: {current.label}</p>
      <ol aria-label="Progreso del nuevo alquiler" className="grid grid-cols-4 gap-1.5 sm:gap-3">
        {STEPS.map(({ label, icon: Icon, tone }, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}
            className={cn("flex min-w-0 flex-col items-center gap-1.5 rounded-t-lg border-b-[3px] border-border p-2 text-muted-foreground @2xl/wizard:flex-row @2xl/wizard:gap-3 @2xl/wizard:px-4",
              index === step && "border-primary bg-primary/5 text-foreground",
              index < step && "border-status-success-solid text-foreground")}>
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full",
              index < step ? "bg-status-success-bg text-status-success-fg" : index === step ? tone : "bg-muted")}>
              {index < step ? <Check className="size-4" aria-hidden /> : <Icon className="size-4" aria-hidden />}
            </span>
            <span className="min-w-0 text-center @2xl/wizard:text-left">
              <span className="hidden text-xs text-muted-foreground @2xl/wizard:block">Paso {index + 1}</span>
              <span className="text-xs font-semibold sm:text-sm">{label}</span>
              {index < step && <span className="sr-only"> completado</span>}
            </span>
          </li>
        ))}
      </ol>

      <div className="grid min-w-0 gap-5 @min-[54rem]/wizard:grid-cols-[minmax(0,1fr)_minmax(15rem,22%)]">
        <form
          className="min-w-0"
          noValidate
          onSubmit={(event) => { event.preventDefault(); if (step < 3) next(); }}
        >
          <Card className="min-w-0">
            <CardHeader className="flex-row items-center gap-3 space-y-0 border-b bg-muted/30 sm:px-6">
              <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", current.tone)}>
                <StepIcon className="size-5" aria-hidden />
              </span>
              <div className="space-y-1">
                <CardTitle className="text-lg">{current.label}</CardTitle>
                <CardDescription>
                  {[
                    "Elegí la propiedad o cargala en el momento, con sus propietarios.",
                    "Inquilino, garantes y quién paga el alquiler.",
                    "Importe, vigencia, actualización y comisión.",
                    "Revisá los datos antes de crear el alquiler.",
                  ][step]}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6">{[stepProperty, stepPeople, stepTerms, review][step]}</CardContent>
          </Card>

          {/* Navegación: fija abajo en celular, al pie en escritorio. */}
          <div className="mt-4 flex justify-end">
            <PrimaryActionBar>
              {step > 0 ? (
                <Button type="button" variant="outline" onClick={back} disabled={submitting}
                  className={step === 3 ? "max-md:hidden" : undefined}>Volver</Button>
              ) : (
                <Button type="button" variant="outline" onClick={() => (dirty ? setLeaveTo("/alquileres/contratos") : router.push("/alquileres/contratos"))}>
                  Cancelar
                </Button>
              )}
              {step < 3 ? (
                <Button type="submit" aria-disabled={!canContinue} className="aria-disabled:opacity-60">Continuar <ArrowRight aria-hidden /></Button>
              ) : (
                <>
                  <Button type="button" variant="outline" disabled={submitting} onClick={() => submit(false)}>
                    {submitting && <Spinner />}
                    <span className="md:hidden">Borrador</span>
                    <span className="hidden md:inline">Guardar como borrador</span>
                  </Button>
                  <Button type="button" disabled={submitting} onClick={() => submit(true)}>
                    {submitting && <Spinner />}
                    Crear y activar
                  </Button>
                </>
              )}
            </PrimaryActionBar>
          </div>
        </form>

        {/* Escritorio: resumen de lo cargado. En celular se ve en el paso 4. */}
        <aside className="hidden min-w-0 @min-[54rem]/wizard:block">
          <Card className="sticky top-20 gap-2">
            <CardHeader className="border-b bg-muted/30"><CardTitle className="flex items-center gap-2"><ListChecks className="size-5 text-primary" aria-hidden />Resumen</CardTitle></CardHeader>
            <CardContent>
              <ItemGroup>
                <ReviewRow icon={Building2} label="Propiedad">{propertyLabel ?? "Sin elegir"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow icon={KeyRound} label="Propietarios">{ownerLabels.join(", ") || "Sin elegir"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow icon={UserRound} label="Inquilino">{tenantLabel ?? "Sin elegir"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow icon={Banknote} label="Alquiler">{amount && amount !== "invalid" ? formatMoney(currency, amount) : "—"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow icon={CalendarRange} label="Vigencia">{start && endDate ? `${formatDay(ymd(start))} al ${formatDay(ymd(endDate))}` : "—"}</ReviewRow>
              </ItemGroup>
            </CardContent>
          </Card>
        </aside>
      </div>

      <AlertDialog open={leaveTo !== null} onOpenChange={(open) => !open && setLeaveTo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Salir sin crear el alquiler?</AlertDialogTitle>
            <AlertDialogDescription>Se pierden los datos que cargaste en el asistente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Seguir cargando</AlertDialogCancel>
            <AlertDialogAction onClick={() => { const to = leaveTo; setLeaveTo(null); if (to) { leavingRef.current = true; router.push(to); } }}>
              Salir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

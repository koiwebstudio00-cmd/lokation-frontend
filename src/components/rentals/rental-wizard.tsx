"use client";

/**
 * Asistente «Nuevo alquiler» (plan §6.4): Propiedad → Personas → Condiciones
 * → Revisar. Todo queda en el estado del cliente hasta el final: volver atrás
 * no pierde datos y el alta se hace en una sola operación (borrador o activo).
 */

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Plus, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { createRental, propertyInfo, wizardOptions, type OptionKind, type PropertyInfo } from "@/actions/nuevo-alquiler";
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
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { formatDay, formatMoney, parseAmount, todayAR } from "@/lib/rental-labels";
import { Combobox, type ComboboxOption } from "./combobox";
import { DatePicker } from "./date-picker";
import { PrimaryActionBar } from "./primary-action-bar";

/* ── Tipos y utilidades ─────────────────────────────────────────────── */

type PersonDraft = { nombre: string; dni: string; cuit: string; email: string; telefono: string };
type Pick = { id: string; label: string };
type OwnerRow = { key: string; existing: Pick | null; nueva: PersonDraft | null; percentage: string };
type GuarantorRow = { key: string; existing: Pick | null; nueva: PersonDraft | null };

const emptyPerson = (): PersonDraft => ({ nombre: "", dni: "", cuit: "", email: "", telefono: "" });
const key = () => Math.random().toString(36).slice(2);
const STEPS = ["Propiedad", "Personas", "Condiciones", "Revisar"] as const;
const TIPOS: [string, string][] = [
  ["departamento", "Departamento"], ["casa", "Casa"], ["monoambiente", "Monoambiente"], ["duplex", "Dúplex"],
  ["local_comercial", "Local comercial"], ["oficina", "Oficina"], ["galpon", "Galpón"], ["estacionamiento", "Cochera"],
  ["terreno", "Terreno"], ["otro", "Otro"],
];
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
const digits = (value: string) => value.replace(/\D/g, "");

/** Opciones remotas para un combobox (primera página al abrir, búsqueda con espera). */
function useRemoteOptions(kind: OptionKind) {
  const [options, setOptions] = useState<ComboboxOption[]>([]);
  const [loading, setLoading] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const load = useCallback((q: string) => {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(async () => {
      const result = await wizardOptions(kind, q);
      setOptions(result.options);
      setLoading(false);
    }, q ? 300 : 0);
  }, [kind]);
  useEffect(() => {
    let active = true;
    wizardOptions(kind, "").then((result) => {
      if (!active) return;
      setOptions(result.options);
      setLoading(false);
    });
    return () => {
      active = false;
      clearTimeout(timer.current);
    };
  }, [kind]);
  return { options, loading, search: load };
}

/* ── Piezas de formulario ───────────────────────────────────────────── */

function PersonFields({ prefix, value, onChange, errors, cuitRequired = false }: {
  prefix: string; value: PersonDraft; onChange: (v: PersonDraft) => void; errors: Record<string, string>; cuitRequired?: boolean;
}) {
  const set = (field: keyof PersonDraft) => (e: React.ChangeEvent<HTMLInputElement>) => onChange({ ...value, [field]: e.target.value });
  return (
    <FieldGroup className="gap-4 md:grid md:grid-cols-2">
      <Field data-invalid={Boolean(errors[`${prefix}.nombre`]) || undefined} className="md:col-span-2">
        <FieldLabel htmlFor={`${prefix}-nombre`}>Nombre y apellido o razón social</FieldLabel>
        <Input id={`${prefix}-nombre`} className="h-11 md:h-9" value={value.nombre} onChange={set("nombre")} autoComplete="off" />
        {errors[`${prefix}.nombre`] && <FieldError>{errors[`${prefix}.nombre`]}</FieldError>}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${prefix}-dni`}>DNI</FieldLabel>
        <Input id={`${prefix}-dni`} className="h-11 md:h-9" inputMode="numeric" value={value.dni} onChange={set("dni")} />
      </Field>
      <Field data-invalid={Boolean(errors[`${prefix}.cuit`]) || undefined}>
        <FieldLabel htmlFor={`${prefix}-cuit`}>CUIT/CUIL{cuitRequired ? "" : " (opcional)"}</FieldLabel>
        <Input id={`${prefix}-cuit`} className="h-11 md:h-9" inputMode="numeric" placeholder="20-12345678-6" value={value.cuit} onChange={set("cuit")} />
        {errors[`${prefix}.cuit`] && <FieldError>{errors[`${prefix}.cuit`]}</FieldError>}
      </Field>
      <Field>
        <FieldLabel htmlFor={`${prefix}-telefono`}>Teléfono</FieldLabel>
        <Input id={`${prefix}-telefono`} className="h-11 md:h-9" type="tel" value={value.telefono} onChange={set("telefono")} />
      </Field>
      <Field data-invalid={Boolean(errors[`${prefix}.email`]) || undefined}>
        <FieldLabel htmlFor={`${prefix}-email`}>Email</FieldLabel>
        <Input id={`${prefix}-email`} className="h-11 md:h-9" type="email" value={value.email} onChange={set("email")} />
        {errors[`${prefix}.email`] && <FieldError>{errors[`${prefix}.email`]}</FieldError>}
      </Field>
    </FieldGroup>
  );
}

function PersonPicker({ id, kind, title, value, onPick, invalid }: {
  id: string; kind: OptionKind; title: string; value: Pick | null; onPick: (p: Pick | null) => void; invalid?: boolean;
}) {
  const remote = useRemoteOptions(kind);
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

function ReviewCard({ title, onChange, children }: { title: string; onChange: () => void; children: React.ReactNode }) {
  return (
    <Card className="min-w-0 gap-2">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <CardTitle>{title}</CardTitle>
        <Button type="button" variant="ghost" size="sm" className="-my-1 h-11 md:h-8" onClick={onChange}>Cambiar</Button>
      </CardHeader>
      <CardContent><ItemGroup>{children}</ItemGroup></CardContent>
    </Card>
  );
}

function ReviewRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Item size="sm" className="px-0 py-2 md:px-0">
      <ItemContent className="min-w-0">
        <ItemDescription>{label}</ItemDescription>
        <ItemTitle className="w-full font-normal break-words whitespace-normal">{children}</ItemTitle>
      </ItemContent>
    </Item>
  );
}

/* ── Asistente ──────────────────────────────────────────────────────── */

export function RentalWizard({ initialProperty }: { initialProperty?: Pick }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, startSubmit] = useTransition();
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const today = todayAR();

  // Paso 1
  const [propertyMode, setPropertyMode] = useState<"existente" | "nueva">("existente");
  const [property, setProperty] = useState<Pick | null>(initialProperty ?? null);
  const [info, setInfo] = useState<PropertyInfo | null>(null);
  const [infoLoading, setInfoLoading] = useState(Boolean(initialProperty));
  const [newProperty, setNewProperty] = useState({ titulo: "", direccion: "", tipo: "departamento", noPublicar: true });
  const [owners, setOwners] = useState<OwnerRow[]>([{ key: key(), existing: null, nueva: null, percentage: "100" }]);
  // Paso 2
  const [tenantMode, setTenantMode] = useState<"existente" | "nueva">("existente");
  const [tenant, setTenant] = useState<Pick | null>(null);
  const [newTenant, setNewTenant] = useState<PersonDraft>(emptyPerson());
  const [guarantors, setGuarantors] = useState<GuarantorRow[]>([]);
  const [payerMode, setPayerMode] = useState<"inquilino" | "otra">("inquilino");
  const [payerKind, setPayerKind] = useState<"existente" | "nueva">("existente");
  const [payer, setPayer] = useState<Pick | null>(null);
  const [newPayer, setNewPayer] = useState<PersonDraft>(emptyPerson());
  const [payerRelation, setPayerRelation] = useState("familiar");
  // Paso 3
  const [rent, setRent] = useState("");
  const [currency, setCurrency] = useState<"ARS" | "USD">("ARS");
  const [dueDay, setDueDay] = useState("10");
  const [deposit, setDeposit] = useState("");
  const [start, setStart] = useState<Date | undefined>(() => new Date(`${today.slice(0, 7)}-01T12:00:00`));
  const [months, setMonths] = useState("24");
  const [end, setEnd] = useState<Date | undefined>(undefined);
  const [endTouched, setEndTouched] = useState(false);
  const [method, setMethod] = useState("IPC");
  const [frequency, setFrequency] = useState("3");
  const [firstAdjustment, setFirstAdjustment] = useState("");
  const [fixedPercent, setFixedPercent] = useState("");
  const [commission, setCommission] = useState("");
  const [basis, setBasis] = useState("alquiler_cobrado");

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
  function pickProperty(p: Pick | null) {
    setProperty(p);
    setErrors({});
    setInfo(null);
    if (!p) return;
    setInfoLoading(true);
    const current = ++requestId.current;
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
    const d = new Date(start.getFullYear(), start.getMonth() + f, 1);
    return format(d, "yyyy-MM");
  }, [start, frequency]);
  const firstAdj = firstAdjustment || proposedFirst;

  const hasOwners = propertyMode === "existente" && Boolean(info?.owners.length);
  const ownerTotal = owners.reduce((sum, o) => sum + (Number(o.percentage.replace(",", ".")) || 0), 0);

  // Confirmación al salir con datos cargados.
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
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
        else if (info?.busy) e.property = "La propiedad ya tiene un alquiler vigente.";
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
      if (!Number.isInteger(day) || day < 1 || day > 28) e.dueDay = "Elegí un día entre 1 y 28.";
      if (!start) e.start = "Elegí la fecha de inicio.";
      if (!endDate) e.end = "Indicá la duración o la fecha de fin.";
      else if (start && endDate <= start) e.end = "La fecha de fin tiene que ser posterior al inicio.";
      else if (ymd(endDate) < today) e.end = "La fecha de fin ya pasó.";
      if (method !== "sin_actualizacion") {
        const f = Number(frequency);
        if (!Number.isInteger(f) || f < 1 || f > 36) e.frequency = "La frecuencia va de 1 a 36 meses.";
        if (!/^\d{4}-\d{2}$/.test(firstAdj)) e.firstAdjustment = "Elegí el mes del primer ajuste.";
        if (method === "fijo" && !(Number(fixedPercent.replace(",", ".")) > 0)) e.fixedPercent = "Ingresá el porcentaje de ajuste.";
      }
      const rate = Number(commission.replace(",", "."));
      if (commission.trim() === "" || Number.isNaN(rate) || rate < 0 || rate > 100) e.commission = "Ingresá la comisión, de 0 a 100 %.";
    }
    return e;
  }
  const currentErrors = validate(step);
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
        : { nueva_propiedad: { titulo: newProperty.titulo.trim(), direccion: newProperty.direccion.trim(), tipo: newProperty.tipo, publicar: !newProperty.noPublicar } }),
      ...(hasOwners && contact
        ? { owner_person_id: contact.person_id }
        : { titularidad: { effective_date: today, shares: owners.map((o, i) => ({
            ...(o.nueva ? { nueva: personPayload(o.nueva) } : { person_id: o.existing!.id }),
            percentage: Number(o.percentage.replace(",", ".")), capacity: "titular", contact: i === 0,
          })) } }),
      ...(tenantMode === "existente" ? { tenant_person_id: tenant!.id } : { nuevo_inquilino: personPayload(newTenant) }),
      guarantor_ids: guarantors.filter((g) => g.existing).map((g) => g.existing!.id),
      nuevos_garantes: guarantors.filter((g) => g.nueva).map((g) => personPayload(g.nueva!)),
      payer: payerMode === "inquilino" ? "inquilino"
        : payerKind === "existente" ? { person_id: payer!.id }
        : { nueva: personPayload(newPayer), relacion: payerRelation },
      start_date: ymd(start!), end_date: ymd(endDate!),
      monthly_rent: toDecimal(rent), currency, due_day: Number(dueDay),
      ...(deposit.trim() ? { deposito: toDecimal(deposit) } : {}),
      condiciones: {
        effective_period: format(start!, "yyyy-MM"),
        commission_rate: String(Number(commission.replace(",", "."))),
        commission_basis: basis,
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
  const propertyLabel = propertyMode === "existente" ? property?.label : newProperty.titulo || undefined;
  const ownerLabels = hasOwners
    ? info!.owners.map((o) => `${o.nombre ?? "—"} (${Number(o.percentage).toLocaleString("es-AR")} %)`)
    : owners.filter((o) => o.existing || o.nueva?.nombre.trim())
        .map((o) => `${o.existing?.label ?? o.nueva!.nombre} (${o.percentage || 0} %)`);
  const tenantLabel = tenantMode === "existente" ? tenant?.label : newTenant.nombre || undefined;
  const payerLabel = payerMode === "inquilino" ? "El inquilino" : payerKind === "existente" ? payer?.label : newPayer.nombre;
  const methodLabel = METHODS.find(([v]) => v === method)?.[1] ?? method;
  const amount = toDecimal(rent);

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
          <PropertyPicker value={property} onPick={pickProperty} invalid={Boolean(errors.property)} />
          {infoLoading && <FieldDescription className="flex items-center gap-2"><Spinner /> Leyendo la titularidad…</FieldDescription>}
          {errors.property && <FieldError>{errors.property}</FieldError>}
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
            <FieldLabel htmlFor="nueva-direccion">Dirección</FieldLabel>
            <Input id="nueva-direccion" className="h-11 md:h-9" value={newProperty.direccion}
              onChange={(e) => setNewProperty({ ...newProperty, direccion: e.target.value })} />
            {errors.direccion && <FieldError>{errors.direccion}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="nueva-tipo">Tipo</FieldLabel>
            <NativeSelect id="nueva-tipo" className="h-11 md:h-9" value={newProperty.tipo} onChange={(e) => setNewProperty({ ...newProperty, tipo: e.target.value })}>
              {TIPOS.map(([v, l]) => <NativeSelectOption key={v} value={v}>{l}</NativeSelectOption>)}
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
        <FieldLegend variant="label">Propietarios</FieldLegend>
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
          </>
        ) : (
          <div className="space-y-4">
            {owners.length > 1 && <FieldDescription>El primero es el interlocutor del contrato.</FieldDescription>}
            {owners.map((o, i) => (
              <Card key={o.key} className="gap-3 py-4">
                <CardContent className="space-y-4 px-4">
                  {o.nueva ? (
                    <PersonFields prefix={`owner${i}`} value={o.nueva} errors={errors}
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
                        <InputGroupInput id={`owner-pct-${o.key}`} inputMode="decimal" className="text-right tabular-nums" value={o.percentage}
                          onChange={(e) => setOwners(owners.map((x) => (x.key === o.key ? { ...x, percentage: e.target.value } : x)))} />
                        <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
                      </InputGroup>
                    </Field>
                    <Button type="button" variant="ghost" className="h-11 md:h-9"
                      onClick={() => setOwners(owners.map((x) => (x.key === o.key ? { ...x, nueva: x.nueva ? null : emptyPerson(), existing: null } : x)))}>
                      {o.nueva ? "Elegir una existente" : <><UserPlus /> Cargar persona nueva</>}
                    </Button>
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
        <FieldLegend variant="label">Inquilino</FieldLegend>
        {tenantMode === "existente" ? (
          <Field data-invalid={Boolean(errors.tenant) || undefined}>
            <FieldLabel htmlFor="wizard-inquilino" className="sr-only">Inquilino</FieldLabel>
            <PersonPicker id="wizard-inquilino" kind="inquilino" title="Elegí el inquilino" value={tenant} onPick={setTenant} invalid={Boolean(errors.tenant)} />
            {errors.tenant && <FieldError>{errors.tenant}</FieldError>}
          </Field>
        ) : (
          <PersonFields prefix="tenant" value={newTenant} onChange={setNewTenant} errors={errors} />
        )}
        <Button type="button" variant="ghost" className="h-11 w-fit md:h-9" onClick={() => { setTenantMode(tenantMode === "existente" ? "nueva" : "existente"); setErrors({}); }}>
          {tenantMode === "existente" ? <><UserPlus /> Cargar persona nueva</> : "Elegir una existente"}
        </Button>
      </FieldSet>

      <FieldSeparator />
      <FieldSet>
        <FieldLegend variant="label">Garantes</FieldLegend>
        {guarantors.length === 0 && <FieldDescription>Sin garantes. Podés agregar uno o más.</FieldDescription>}
        {guarantors.map((g, i) => (
          <Card key={g.key} className="gap-3 py-4">
            <CardContent className="space-y-3 px-4">
              {g.nueva ? (
                <PersonFields prefix={`guarantor${i}`} value={g.nueva} errors={errors}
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
                <Button type="button" variant="ghost" className="h-11 md:h-9"
                  onClick={() => setGuarantors(guarantors.map((x) => (x.key === g.key ? { ...x, nueva: x.nueva ? null : emptyPerson(), existing: null } : x)))}>
                  {g.nueva ? "Elegir una existente" : <><UserPlus /> Cargar persona nueva</>}
                </Button>
                <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={() => setGuarantors(guarantors.filter((x) => x.key !== g.key))}>
                  <Trash2 /> Quitar
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        <Button type="button" variant="outline" className="h-11 w-fit md:h-9" onClick={() => setGuarantors([...guarantors, { key: key(), existing: null, nueva: null }])}>
          <Plus /> Agregar garante
        </Button>
      </FieldSet>

      <FieldSeparator />
      <FieldSet>
        <FieldLegend variant="label">¿Quién paga el alquiler?</FieldLegend>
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
                <PersonFields prefix="payer" value={newPayer} onChange={setNewPayer} errors={errors} cuitRequired />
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
        <FieldLegend>Importe</FieldLegend>
        <div className="grid gap-4 md:grid-cols-2">
          <Field data-invalid={Boolean(errors.rent) || undefined}>
            <FieldLabel htmlFor="wizard-alquiler">Alquiler mensual</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupAddon className="pl-1">
                <NativeSelect aria-label="Moneda" value={currency} onChange={(e) => setCurrency(e.target.value as "ARS" | "USD")} className="h-8 border-0 shadow-none">
                  <NativeSelectOption value="ARS">ARS</NativeSelectOption>
                  <NativeSelectOption value="USD">USD</NativeSelectOption>
                </NativeSelect>
              </InputGroupAddon>
              <InputGroupInput id="wizard-alquiler" inputMode="decimal" placeholder="420.000,00" className="text-right tabular-nums" value={rent} onChange={(e) => setRent(e.target.value)} />
            </InputGroup>
            {errors.rent && <FieldError>{errors.rent}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(errors.dueDay) || undefined}>
            <FieldLabel htmlFor="wizard-vencimiento">Día de vencimiento</FieldLabel>
            <Input id="wizard-vencimiento" className="h-11 md:h-9" type="number" min={1} max={28} inputMode="numeric" value={dueDay} onChange={(e) => setDueDay(e.target.value)} />
            {errors.dueDay && <FieldError>{errors.dueDay}</FieldError>}
          </Field>
          <Field data-invalid={Boolean(errors.deposit) || undefined}>
            <FieldLabel htmlFor="wizard-deposito">Depósito (opcional)</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
              <InputGroupInput id="wizard-deposito" inputMode="decimal" placeholder="0,00" className="text-right tabular-nums" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
            </InputGroup>
            {errors.deposit && <FieldError>{errors.deposit}</FieldError>}
          </Field>
        </div>
      </FieldSet>
      <FieldSeparator />
      <FieldSet>
        <FieldLegend>Vigencia</FieldLegend>
        <div className="grid gap-4 md:grid-cols-3">
          <Field data-invalid={Boolean(errors.start) || undefined}>
            <FieldLabel htmlFor="wizard-inicio">Inicio</FieldLabel>
            <DatePicker id="wizard-inicio" value={start} onValueChange={setStart} />
            {errors.start && <FieldError>{errors.start}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="wizard-meses">Duración</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupInput id="wizard-meses" type="number" min={1} max={120} inputMode="numeric" value={months}
                onChange={(e) => { setMonths(e.target.value); setEndTouched(false); }} />
              <InputGroupAddon align="inline-end"><InputGroupText>meses</InputGroupText></InputGroupAddon>
            </InputGroup>
          </Field>
          <Field data-invalid={Boolean(errors.end) || undefined}>
            <FieldLabel htmlFor="wizard-fin">Fin</FieldLabel>
            <DatePicker id="wizard-fin" key={endTouched ? "manual" : `auto-${computedEnd?.toISOString()}`} value={endDate}
              onValueChange={(d) => { setEnd(d); setEndTouched(true); }} />
            <FieldDescription>Se calcula con la duración; la podés ajustar.</FieldDescription>
            {errors.end && <FieldError>{errors.end}</FieldError>}
          </Field>
        </div>
      </FieldSet>
      <FieldSeparator />
      <FieldSet>
        <FieldLegend>Actualización y comisión</FieldLegend>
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
                <InputGroupInput id="wizard-frecuencia" type="number" min={1} max={36} inputMode="numeric" value={frequency} onChange={(e) => setFrequency(e.target.value)} />
                <InputGroupAddon align="inline-end"><InputGroupText>meses</InputGroupText></InputGroupAddon>
              </InputGroup>
              {errors.frequency && <FieldError>{errors.frequency}</FieldError>}
            </Field>
          )}
          {method !== "sin_actualizacion" && (
            <Field data-invalid={Boolean(errors.firstAdjustment) || undefined}>
              <FieldLabel htmlFor="wizard-primer-ajuste">Primer ajuste</FieldLabel>
              <Input id="wizard-primer-ajuste" className="h-11 md:h-9" type="month" value={firstAdj} onChange={(e) => setFirstAdjustment(e.target.value)} />
              <FieldDescription>Propuesto según el inicio y la frecuencia.</FieldDescription>
              {errors.firstAdjustment && <FieldError>{errors.firstAdjustment}</FieldError>}
            </Field>
          )}
          {method === "fijo" && (
            <Field data-invalid={Boolean(errors.fixedPercent) || undefined}>
              <FieldLabel htmlFor="wizard-fijo">Ajuste fijo</FieldLabel>
              <InputGroup className="h-11 md:h-9">
                <InputGroupInput id="wizard-fijo" inputMode="decimal" className="text-right tabular-nums" value={fixedPercent} onChange={(e) => setFixedPercent(e.target.value)} />
                <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
              </InputGroup>
              {errors.fixedPercent && <FieldError>{errors.fixedPercent}</FieldError>}
            </Field>
          )}
          <Field data-invalid={Boolean(errors.commission) || undefined}>
            <FieldLabel htmlFor="wizard-comision">Comisión de administración</FieldLabel>
            <InputGroup className="h-11 md:h-9">
              <InputGroupInput id="wizard-comision" inputMode="decimal" className="text-right tabular-nums" value={commission}
                onChange={(e) => { setCommission(e.target.value); commissionTouchedRef.current = true; }} />
              <InputGroupAddon align="inline-end"><InputGroupText>%</InputGroupText></InputGroupAddon>
            </InputGroup>
            <FieldDescription>{info?.fee ? "Propuesta por la categoría de honorarios de la propiedad." : "La propiedad no tiene categoría de honorarios."}</FieldDescription>
            {errors.commission && <FieldError>{errors.commission}</FieldError>}
          </Field>
          <Field>
            <FieldLabel htmlFor="wizard-base">Base de la comisión</FieldLabel>
            <NativeSelect id="wizard-base" className="h-11 md:h-9" value={basis} onChange={(e) => setBasis(e.target.value)}>
              <NativeSelectOption value="alquiler_cobrado">Alquiler cobrado</NativeSelectOption>
              <NativeSelectOption value="alquiler_periodo">Alquiler del período</NativeSelectOption>
            </NativeSelect>
          </Field>
        </div>
      </FieldSet>
    </FieldGroup>
  );

  const review = (
    <div className="grid gap-4 lg:grid-cols-2">
      <ReviewCard title="Propiedad" onChange={() => setStep(0)}>
        <ReviewRow label="Propiedad">
          {propertyLabel ?? "—"}
          {propertyMode === "nueva" && <span className="text-muted-foreground"> · nueva{newProperty.noPublicar ? ", sin publicar" : ", para publicar"}</span>}
        </ReviewRow>
        <ItemSeparator />
        <ReviewRow label={ownerLabels.length > 1 ? "Propietarios" : "Propietario"}>{ownerLabels.join(", ")}</ReviewRow>
      </ReviewCard>
      <ReviewCard title="Personas" onChange={() => setStep(1)}>
        <ReviewRow label="Inquilino">{tenantLabel ?? "—"}{tenantMode === "nueva" && <span className="text-muted-foreground"> · nueva</span>}</ReviewRow>
        <ItemSeparator />
        <ReviewRow label="Garantes">{guarantors.length ? guarantors.map((g) => g.existing?.label ?? g.nueva?.nombre).join(", ") : "Sin garantes"}</ReviewRow>
        <ItemSeparator />
        <ReviewRow label="Quién paga">{payerLabel ?? "—"}</ReviewRow>
      </ReviewCard>
      <ReviewCard title="Condiciones" onChange={() => setStep(2)}>
        <ReviewRow label="Alquiler">{amount && amount !== "invalid" ? formatMoney(currency, amount) : "—"} · vence el día {dueDay}</ReviewRow>
        <ItemSeparator />
        <ReviewRow label="Vigencia">
          {start ? formatDay(ymd(start)) : "—"} al {endDate ? formatDay(ymd(endDate)) : "—"}
        </ReviewRow>
        <ItemSeparator />
        <ReviewRow label="Depósito">{deposit.trim() && toDecimal(deposit) !== "invalid" ? formatMoney(currency, toDecimal(deposit)) : "Sin depósito"}</ReviewRow>
        <ItemSeparator />
        <ReviewRow label="Actualización">
          {methodLabel}{method !== "sin_actualizacion" ? ` cada ${frequency} meses, primer ajuste ${firstAdj.split("-").reverse().join("/")}` : ""}
        </ReviewRow>
        <ItemSeparator />
        <ReviewRow label="Comisión">{commission || "—"} %</ReviewRow>
      </ReviewCard>
    </div>
  );

  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div data-wizard className="min-w-0 space-y-6">
      <div className="space-y-2">
        <p className="text-sm font-medium" aria-live="polite">Paso {step + 1} de {STEPS.length} · {STEPS[step]}</p>
        <Progress value={progress} aria-label={`Paso ${step + 1} de ${STEPS.length}`} />
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <form
          className="min-w-0"
          noValidate
          onSubmit={(event) => { event.preventDefault(); if (step < 3) next(); }}
        >
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{STEPS[step]}</CardTitle>
              <CardDescription>
                {[
                  "Elegí la propiedad o cargala en el momento, con sus propietarios.",
                  "Inquilino, garantes y quién paga el alquiler.",
                  "Importe, vigencia, actualización y comisión.",
                  "Revisá los datos antes de crear el alquiler.",
                ][step]}
              </CardDescription>
            </CardHeader>
            <CardContent>{[stepProperty, stepPeople, stepTerms, review][step]}</CardContent>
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
                <Button type="submit" aria-disabled={!canContinue} className="aria-disabled:opacity-60">Continuar</Button>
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
        <aside className="hidden lg:block">
          <Card className="sticky top-20 gap-2">
            <CardHeader><CardTitle>Resumen</CardTitle></CardHeader>
            <CardContent>
              <ItemGroup>
                <ReviewRow label="Propiedad">{propertyLabel ?? "Sin elegir"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow label="Propietarios">{ownerLabels.join(", ") || "Sin elegir"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow label="Inquilino">{tenantLabel ?? "Sin elegir"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow label="Alquiler">{amount && amount !== "invalid" ? formatMoney(currency, amount) : "—"}</ReviewRow>
                <ItemSeparator />
                <ReviewRow label="Vigencia">{start && endDate ? `${formatDay(ymd(start))} al ${formatDay(ymd(endDate))}` : "—"}</ReviewRow>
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
            <AlertDialogAction onClick={() => { const to = leaveTo; setLeaveTo(null); if (to) window.location.assign(to); }}>
              Salir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function PropertyPicker({ value, onPick, invalid }: { value: Pick | null; onPick: (p: Pick | null) => void; invalid?: boolean }) {
  const remote = useRemoteOptions("property");
  const options = value && !remote.options.some((o) => o.value === value.id)
    ? [{ value: value.id, label: value.label }, ...remote.options] : remote.options;
  return (
    <Combobox
      id="wizard-propiedad"
      title="Elegí la propiedad"
      placeholder="Buscá por título o dirección"
      searchPlaceholder="Escribí para buscar…"
      emptyMessage="No hay coincidencias. Podés cargar una propiedad nueva."
      options={options}
      value={value?.id ?? ""}
      loading={remote.loading}
      onSearchChange={remote.search}
      onValueChange={(v, o) => onPick(v && o ? { id: v, label: o.label } : null)}
      aria-invalid={invalid}
    />
  );
}

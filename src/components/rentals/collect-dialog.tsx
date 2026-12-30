"use client";

/**
 * «Registrar cobro» (plan de Alquileres §6.5): un solo diálogo (dialog en
 * escritorio, drawer en celular) que se abre desde Resumen, Contratos, la ficha
 * y Pagos.
 * 1. ¿De quién? (no aparece si se abre desde un contrato).
 * 2. Qué se cobra: períodos con saldo; vencidos y el del mes marcados.
 * 3. Datos precargados: importe total, hoy, último medio usado, pagador
 *    habitual; referencia y nota en «Más datos»; comprobante opcional.
 * 4. Guardar → toast y, en el mismo diálogo, Ver recibo, Ver en Pagos y Registrar otro.
 */

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { CheckCircle2, ChevronDown, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { collectInfo, recordCollection, searchCollectContracts, type CollectInfo } from "@/actions/pagos";
import { wizardOptions } from "@/actions/nuevo-alquiler";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemSeparator, ItemTitle } from "@/components/ui/item";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { PAYMENT_METHODS, formatDay, formatMoney, parseAmount, periodo, receiptUrl, todayAR, uploadReceipt } from "@/lib/rental-labels";
import { Combobox, type ComboboxOption } from "./combobox";
import { DatePicker } from "./date-picker";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
} from "./responsive-dialog";

const LAST_METHOD = "alquileres.ultimo-medio";
const readLastMethod = () => {
  try {
    const value = localStorage.getItem(LAST_METHOD);
    return PAYMENT_METHODS.some(([v]) => v === value) ? value! : "transferencia";
  } catch {
    return "transferencia";
  }
};
const amountText = (value: number) => new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

export function CollectDialog({
  contractId,
  chargeId,
  label = "Registrar cobro",
  variant = "default",
  size,
  defaultOpen = false,
  className,
}: {
  contractId?: string;
  chargeId?: string;
  label?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm";
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [session, setSession] = useState(0);
  const router = useRouter();
  const collected = useRef(false);
  /** La pantalla se actualiza al cerrar: si antes se fuera la fila que lo abrió, se llevaría el recibo. */
  function change(next: boolean) {
    setOpen(next);
    if (next || !collected.current) return;
    collected.current = false;
    router.refresh();
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={change}>
      <ResponsiveDialogTrigger asChild>
        <Button variant={variant} size={size} className={className}>{label}</Button>
      </ResponsiveDialogTrigger>
      <ResponsiveDialogContent>
        {open && (
          <CollectForm
            key={session}
            fixedContract={contractId}
            chargeId={chargeId}
            onAnother={() => setSession((n) => n + 1)}
            onCollected={() => { collected.current = true; }}
          />
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function CollectForm({ fixedContract, chargeId, onAnother, onCollected }: { fixedContract?: string; chargeId?: string; onAnother: () => void; onCollected: () => void }) {
  const today = todayAR();
  const [contract, setContract] = useState<string>(fixedContract ?? "");
  const [contractOptions, setContractOptions] = useState<ComboboxOption[]>([]);
  const [searching, setSearching] = useState(!fixedContract);
  const [info, setInfo] = useState<CollectInfo | null>(null);
  const [loading, setLoading] = useState(Boolean(fixedContract));
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [amount, setAmount] = useState("");
  const [amountTouched, setAmountTouched] = useState(false);
  const [paidAt, setPaidAt] = useState<Date | undefined>(() => new Date(`${today}T12:00:00`));
  const [method, setMethod] = useState(readLastMethod);
  const [otherPayer, setOtherPayer] = useState(false);
  const [payer, setPayer] = useState<{ id: string; label: string } | null>(null);
  const [payerOptions, setPayerOptions] = useState<ComboboxOption[]>([]);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ batchId: string; month: string; uploadError: string | null } | null>(null);
  const [pending, start] = useTransition();
  const key = useRef(crypto.randomUUID());
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // «¿De quién?»: primera página y búsqueda.
  const search = useCallback((q: string) => {
    clearTimeout(searchTimer.current);
    setSearching(true);
    searchTimer.current = setTimeout(async () => {
      setContractOptions(await searchCollectContracts(q));
      setSearching(false);
    }, q ? 300 : 0);
  }, []);
  useEffect(() => {
    if (fixedContract) return;
    let active = true;
    searchCollectContracts("").then((options) => { if (active) { setContractOptions(options); setSearching(false); } });
    return () => { active = false; };
  }, [fixedContract]);

  const applyInfo = useCallback((result: CollectInfo | { error: string }) => {
    setLoading(false);
    if ("error" in result) {
      toast.error(result.error);
      setInfo(null);
      return;
    }
    setInfo(result);
    const month = today.slice(0, 7);
    const preset = chargeId
      ? result.charges.filter((c) => c.id === chargeId)
      : result.charges.filter((c) => c.dueDate.slice(0, 10) < today || c.period.slice(0, 7) <= month);
    setSelected(new Set(preset.map((c) => c.id)));
  }, [chargeId, today]);
  const request = useRef(0);
  function loadContract(id: string) {
    setContract(id);
    setInfo(null);
    setSelected(new Set());
    setAmountTouched(false);
    if (!id) return;
    setLoading(true);
    const current = ++request.current;
    collectInfo(id).then((r) => current === request.current && applyInfo(r));
  }
  useEffect(() => {
    if (!fixedContract) return;
    const current = ++request.current;
    collectInfo(fixedContract).then((r) => current === request.current && applyInfo(r));
  }, [fixedContract, applyInfo]);

  useEffect(() => {
    if (!otherPayer || payerOptions.length) return;
    wizardOptions("client", "").then((r) => setPayerOptions(r.options));
  }, [otherPayer, payerOptions.length]);

  const total = useMemo(() => (info?.charges ?? []).filter((c) => selected.has(c.id)).reduce((sum, c) => sum + Number(c.balance), 0), [info, selected]);
  const shownAmount = amountTouched ? amount : total ? amountText(total) : "";
  const currency = info?.contract.currency ?? "ARS";

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    setSelected(next);
    setAmountTouched(false);
  }

  function submit() {
    const e: Record<string, string> = {};
    if (!contract) e.contract = "Elegí de quién es el cobro.";
    if (!selected.size) e.charges = "Marcá al menos un período.";
    const parsed = parseAmount(shownAmount);
    if (!parsed || parsed === "invalid" || Number(parsed) <= 0) e.amount = "Ingresá el importe, por ejemplo 420.000,00.";
    else if (Number(parsed) > total + 0.001) e.amount = `El importe supera el total marcado (${formatMoney(currency, total)}).`;
    if (!paidAt) e.paidAt = "Elegí la fecha del cobro.";
    if (otherPayer && !payer) e.payer = "Elegí quién pagó.";
    if (file && file.size > 10 * 1024 * 1024) e.file = "El comprobante puede tener hasta 10 MB.";
    setErrors(e);
    if (Object.keys(e).length) return;
    start(async () => {
      const result = await recordCollection({
        contractId: contract, chargeIds: [...selected], amount: shownAmount, paidAt: format(paidAt!, "yyyy-MM-dd"), method,
        payerPersonId: otherPayer ? payer?.id : undefined, reference, note, idempotencyKey: key.current,
      });
      if (result.error || !result.batchId) {
        toast.error(result.error ?? "No pudimos registrar el cobro.");
        return;
      }
      onCollected();
      try { localStorage.setItem(LAST_METHOD, method); } catch { /* preferencia opcional */ }
      const uploadError = file ? await uploadReceipt({ batchId: result.batchId }, file) : null;
      if (uploadError) toast.warning("Cobro registrado sin comprobante", { description: uploadError });
      else toast.success("Cobro registrado", { description: `${formatMoney(currency, Number(parseAmount(shownAmount)))}${file ? " · con comprobante" : ""}` });
      setDone({ batchId: result.batchId, month: format(paidAt!, "yyyy-MM"), uploadError });
    });
  }

  if (done) {
    return (
      <>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Cobro registrado</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{info?.contract.tenant} · {info?.contract.label}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><CheckCircle2 /></EmptyMedia>
              <EmptyTitle>{formatMoney(currency, Number(parseAmount(shownAmount)))}</EmptyTitle>
              <EmptyDescription>
                {done.uploadError ? `No se pudo adjuntar el comprobante: ${done.uploadError} Podés adjuntarlo desde Pagos.` : file ? "Con comprobante adjunto." : "Sin comprobante. Podés adjuntarlo desde Pagos."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={onAnother}>Registrar otro cobro</Button>
          <ResponsiveDialogClose asChild>
            <Button asChild variant="outline"><Link href={`/alquileres/pagos?mes=${done.month}&cobro=${done.batchId}`}>Ver en Pagos</Link></Button>
          </ResponsiveDialogClose>
          <Button asChild><a href={receiptUrl(done.batchId)} target="_blank" rel="noopener"><ReceiptText /> Ver recibo</a></Button>
        </ResponsiveDialogFooter>
      </>
    );
  }

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>Registrar cobro</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>
          {info ? `${info.contract.tenant} · ${info.contract.label}` : "Elegí el alquiler y los períodos que se cobran."}
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <form className="contents" noValidate onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <ResponsiveDialogBody>
          <FieldGroup>
            {!fixedContract && (
              <Field data-invalid={Boolean(errors.contract) || undefined}>
                <FieldLabel htmlFor="cobro-contrato">¿De quién?</FieldLabel>
                <Combobox id="cobro-contrato" title="Elegí el alquiler" placeholder="Inquilino, propiedad o dirección" searchPlaceholder="Escribí para buscar…"
                  emptyMessage="No hay alquileres con saldo que coincidan." options={contractOptions} loading={searching} onSearchChange={search}
                  value={contract} required onValueChange={(v) => loadContract(v)} aria-invalid={Boolean(errors.contract)} />
                {errors.contract && <FieldError>{errors.contract}</FieldError>}
              </Field>
            )}

            {loading && (
              <div className="space-y-2" aria-busy="true" aria-label="Cargando períodos">
                <Skeleton className="h-11 w-full" /><Skeleton className="h-11 w-full" />
              </div>
            )}

            {info && (
              <>
                <FieldSet data-invalid={Boolean(errors.charges) || undefined}>
                  <FieldLegend variant="label">Qué se cobra</FieldLegend>
                  {info.charges.length === 0 ? (
                    <FieldDescription>Este alquiler no tiene saldos pendientes.</FieldDescription>
                  ) : (
                    <ItemGroup className="rounded-lg border">
                      {info.charges.map((c, i) => {
                        const overdue = c.dueDate.slice(0, 10) < today;
                        return (
                          <div key={c.id}>
                            {i > 0 && <ItemSeparator />}
                            <Item size="sm" asChild>
                              <label htmlFor={`cargo-${c.id}`} className="min-h-11 cursor-pointer">
                                <Checkbox id={`cargo-${c.id}`} checked={selected.has(c.id)} onCheckedChange={(v) => toggle(c.id, v === true)} />
                                <ItemContent className="min-w-0">
                                  <ItemTitle className="truncate">{c.concept === "alquiler" ? "Alquiler" : c.concept} {periodo(c.period)}</ItemTitle>
                                  <ItemDescription className={overdue ? "text-destructive" : undefined}>
                                    {overdue ? "Venció" : "Vence"} el {formatDay(c.dueDate)}
                                  </ItemDescription>
                                </ItemContent>
                                <ItemActions className="text-sm tabular-nums">{formatMoney(currency, c.balance)}</ItemActions>
                              </label>
                            </Item>
                          </div>
                        );
                      })}
                    </ItemGroup>
                  )}
                  <p className="flex justify-between text-sm font-medium tabular-nums">
                    <span>Total marcado</span><span>{formatMoney(currency, total)}</span>
                  </p>
                  {errors.charges && <FieldError>{errors.charges}</FieldError>}
                </FieldSet>

                <div className="grid gap-4 md:grid-cols-2">
                  <Field data-invalid={Boolean(errors.amount) || undefined}>
                    <FieldLabel htmlFor="cobro-importe">Importe</FieldLabel>
                    <InputGroup className="h-11 md:h-9">
                      <InputGroupAddon><InputGroupText>{currency}</InputGroupText></InputGroupAddon>
                      <InputGroupInput id="cobro-importe" inputMode="decimal" className="text-right tabular-nums" value={shownAmount}
                        onChange={(e) => { setAmount(e.target.value); setAmountTouched(true); }} />
                    </InputGroup>
                    <FieldDescription>Si es menor, se aplica a los períodos más viejos y queda saldo.</FieldDescription>
                    {errors.amount && <FieldError>{errors.amount}</FieldError>}
                  </Field>
                  <Field data-invalid={Boolean(errors.paidAt) || undefined}>
                    <FieldLabel htmlFor="cobro-fecha">Fecha</FieldLabel>
                    <DatePicker id="cobro-fecha" value={paidAt} onValueChange={setPaidAt} />
                    {errors.paidAt && <FieldError>{errors.paidAt}</FieldError>}
                  </Field>
                </div>

                <FieldSet>
                  <FieldLegend variant="label">Medio</FieldLegend>
                  <RadioGroup value={method} onValueChange={setMethod} className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {PAYMENT_METHODS.map(([value, text]) => (
                      <Field key={value} orientation="horizontal">
                        <RadioGroupItem value={value} id={`medio-${value}`} />
                        <FieldLabel htmlFor={`medio-${value}`} className="font-normal">{text}</FieldLabel>
                      </Field>
                    ))}
                  </RadioGroup>
                </FieldSet>

                <Field data-invalid={Boolean(errors.payer) || undefined}>
                  <FieldLabel>Pagó</FieldLabel>
                  {otherPayer ? (
                    <Combobox id="cobro-pagador" title="¿Quién pagó?" placeholder="Buscá la persona" options={payer && !payerOptions.some((o) => o.value === payer.id) ? [{ value: payer.id, label: payer.label }, ...payerOptions] : payerOptions}
                      value={payer?.id ?? ""} onSearchChange={(q) => wizardOptions("client", q).then((r) => setPayerOptions(r.options))}
                      onValueChange={(v, o) => setPayer(v && o ? { id: v, label: o.label } : null)} aria-invalid={Boolean(errors.payer)} />
                  ) : (
                    <p className="text-sm">{info.contract.payer.isTenant ? `${info.contract.payer.nombre} (inquilino)` : info.contract.payer.nombre}</p>
                  )}
                  <Button type="button" variant="link" className="h-auto w-fit p-0" onClick={() => { setOtherPayer(!otherPayer); setPayer(null); }}>
                    {otherPayer ? "Pagó el pagador habitual" : "Pagó otra persona"}
                  </Button>
                  {errors.payer && <FieldError>{errors.payer}</FieldError>}
                </Field>

                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button type="button" variant="ghost" className="group h-11 w-full justify-between px-0 md:h-9">
                      Más datos <ChevronDown className="transition-transform group-data-[state=open]:rotate-180" />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="space-y-4 pt-2">
                    <Field>
                      <FieldLabel htmlFor="cobro-referencia">Referencia</FieldLabel>
                      <Input id="cobro-referencia" className="h-11 md:h-9" maxLength={160} placeholder="Número de operación" value={reference} onChange={(e) => setReference(e.target.value)} />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="cobro-nota">Nota</FieldLabel>
                      <Textarea id="cobro-nota" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
                    </Field>
                  </CollapsibleContent>
                </Collapsible>

                <Field data-invalid={Boolean(errors.file) || undefined}>
                  <FieldLabel htmlFor="cobro-comprobante">Comprobante (opcional)</FieldLabel>
                  <Input id="cobro-comprobante" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="h-11 md:h-9"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                  <FieldDescription>Lo que te mandó quien pagó: imagen o PDF de hasta 10 MB. El recibo se genera solo al guardar.</FieldDescription>
                  {errors.file && <FieldError>{errors.file}</FieldError>}
                </Field>
              </>
            )}
          </FieldGroup>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button type="button" variant="outline" disabled={pending}>Cancelar</Button>
          </ResponsiveDialogClose>
          <Button type="submit" disabled={pending || !info || info.charges.length === 0}>
            {pending && <Spinner />}
            {pending ? "Guardando…" : "Guardar cobro"}
          </Button>
        </ResponsiveDialogFooter>
      </form>
    </>
  );
}

"use client";

/**
 * Filtro por rango de fechas (plan 2 §3.3): `calendar` en modo rango dentro de
 * un `popover`. Escribe `desde` y `hasta` (aaaa-mm-dd) en la URL; se puede
 * elegir solo una de las dos. Muestra las fechas como dd/mm/aaaa.
 */

import { useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { es } from "react-day-picker/locale";
import type { DateRange } from "react-day-picker";
import { CalendarIcon, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";

const parse = (value: string | null) => (value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : undefined);
const iso = (date: Date) => format(date, "yyyy-MM-dd");
const show = (date: Date) => format(date, "dd/MM/yyyy");

export function DateRangeFilter({ label = "Fecha" }: { label?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const isMobile = useIsMobile();
  const [, start] = useTransition();
  const [open, setOpen] = useState(false);
  const from = parse(params.get("desde"));
  const to = parse(params.get("hasta"));
  const [range, setRange] = useState<DateRange | undefined>(from || to ? { from, to } : undefined);

  function apply(next: DateRange | undefined) {
    const query = new URLSearchParams(params);
    query.delete("page");
    if (next?.from) query.set("desde", iso(next.from)); else query.delete("desde");
    if (next?.to) query.set("hasta", iso(next.to)); else query.delete("hasta");
    start(() => router.push(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false }));
  }

  const text = from && to ? `${show(from)} al ${show(to)}` : from ? `Desde ${show(from)}` : to ? `Hasta ${show(to)}` : `${label}: cualquiera`;
  return (
    <Field className="md:w-auto">
      <FieldLabel htmlFor="filtro-fechas" className={isMobile ? undefined : "sr-only"}>{label}</FieldLabel>
      <div className="flex gap-1">
        <Popover open={open} onOpenChange={(next) => { setOpen(next); if (!next) apply(range); }}>
          <PopoverTrigger asChild>
            <Button id="filtro-fechas" variant="outline" className="h-11 flex-1 justify-start font-normal md:h-9 md:flex-none">
              <CalendarIcon />
              <span className="tabular-nums">{text}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar mode="range" locale={es} numberOfMonths={isMobile ? 1 : 2} selected={range} onSelect={setRange}
              defaultMonth={range?.from ?? range?.to} />
            <div className="flex justify-end gap-2 border-t p-2">
              <Button variant="ghost" size="sm" onClick={() => setRange(undefined)}>Limpiar</Button>
              <Button size="sm" onClick={() => { setOpen(false); apply(range); }}>Aplicar</Button>
            </div>
          </PopoverContent>
        </Popover>
        {(from || to) && (
          <Button variant="ghost" size="icon" className="size-11 md:size-9" aria-label="Quitar el rango de fechas"
            onClick={() => { setRange(undefined); apply(undefined); }}>
            <X />
          </Button>
        )}
      </div>
    </Field>
  );
}

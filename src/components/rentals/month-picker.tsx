"use client";

/**
 * Selector de mes (aaaa-mm) con `popover` y botones de shadcn, para no usar
 * `Input type="month"` (el nativo cambia según el navegador). `minMonth`
 * deshabilita los meses anteriores.
 */

import * as React from "react";
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];
const LONG = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });

/** "2027-02" → "febrero de 2027". */
export function formatMonth(value: string) {
  return /^\d{4}-\d{2}$/.test(value) ? LONG.format(new Date(`${value}-01T12:00:00Z`)) : value;
}

export function MonthPicker({ id, value, onValueChange, minMonth, maxMonth, placeholder = "Elegí un mes", className, ...aria }: {
  id?: string;
  value: string;
  onValueChange: (value: string) => void;
  minMonth?: string;
  maxMonth?: string;
  placeholder?: string;
  className?: string;
  "aria-invalid"?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const initialYear = Number((value || minMonth || "").slice(0, 4)) || new Date().getFullYear();
  const [year, setYear] = React.useState(initialYear);
  const minYear = minMonth ? Number(minMonth.slice(0, 4)) : undefined;

  return (
    <Popover open={open} onOpenChange={(next) => { if (next) setYear(initialYear); setOpen(next); }}>
      <PopoverTrigger asChild>
        <Button id={id} type="button" variant="outline" aria-invalid={aria["aria-invalid"]}
          className={cn("h-11 w-full justify-start px-3 font-normal md:h-9", !value && "text-muted-foreground", className)}>
          <CalendarIcon />
          <span className="first-letter:uppercase">{value ? formatMonth(value) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3" align="start">
        <div className="mb-2 flex items-center justify-between">
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Año anterior"
            disabled={minYear !== undefined && year <= minYear} onClick={() => setYear(year - 1)}>
            <ChevronLeft />
          </Button>
          <span className="text-sm font-medium tabular-nums">{year}</span>
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Año siguiente" disabled={!!maxMonth && year >= Number(maxMonth.slice(0, 4))} onClick={() => setYear(year + 1)}>
            <ChevronRight />
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {MONTHS.map((label, i) => {
            const month = `${year}-${String(i + 1).padStart(2, "0")}`;
            const selected = month === value;
            return (
              <Button key={month} type="button" size="sm" variant={selected ? "default" : "ghost"}
                disabled={(!!minMonth && month < minMonth) || (!!maxMonth && month > maxMonth)} aria-pressed={selected}
                onClick={() => { onValueChange(month); setOpen(false); }}>
                {label}
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

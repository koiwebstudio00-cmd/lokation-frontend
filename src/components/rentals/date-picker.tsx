"use client";

/**
 * Selector de fecha de Alquileres (plan §3.3, patrón Date Picker de shadcn):
 * `calendar` dentro de `popover`. Reemplaza a `Input type="date"`.
 *
 * Muestra la fecha como dd/mm/aaaa. El selector de año llega hasta 20 años
 * adelante (sin `endMonth`, el calendario corta en el año actual). `minDate`
 * deshabilita los días anteriores. Con `name`, agrega un
 * `<input type="hidden">` con el valor en formato aaaa-mm-dd para formularios.
 */

import * as React from "react";
import { format } from "date-fns";
import { es } from "react-day-picker/locale";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type DatePickerProps = {
  value?: Date;
  onValueChange?: (date: Date | undefined) => void;
  placeholder?: string;
  name?: string;
  id?: string;
  disabled?: boolean;
  /** Primer día elegible: los anteriores quedan deshabilitados. */
  minDate?: Date;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

function DatePicker({
  value,
  onValueChange,
  placeholder = "dd/mm/aaaa",
  name,
  id,
  disabled,
  minDate,
  className,
  ...aria
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [internal, setInternal] = React.useState<Date | undefined>(value);
  const current = value ?? internal;
  const thisYear = new Date().getFullYear();

  return (
    <>
      {name && (
        <input
          type="hidden"
          name={name}
          value={current ? format(current, "yyyy-MM-dd") : ""}
        />
      )}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-invalid={aria["aria-invalid"]}
            aria-describedby={aria["aria-describedby"]}
            className={cn(
              "h-11 w-full justify-start px-3 font-normal tabular-nums md:h-9",
              !current && "text-muted-foreground",
              className,
            )}
          >
            <CalendarIcon />
            {current ? format(current, "dd/MM/yyyy") : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            locale={es}
            selected={current}
            defaultMonth={current ?? minDate}
            captionLayout="dropdown"
            startMonth={minDate ?? new Date(thisYear - 100, 0)}
            endMonth={new Date(thisYear + 20, 11)}
            disabled={minDate ? { before: minDate } : undefined}
            formatters={{
              formatMonthDropdown: (date) =>
                date.toLocaleString("es-AR", { month: "short" }),
            }}
            onSelect={(date) => {
              setInternal(date);
              onValueChange?.(date);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </>
  );
}

export { DatePicker };

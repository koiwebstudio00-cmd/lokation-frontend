"use client";

/**
 * Selector de fecha de Alquileres (plan §3.3, patrón Date Picker de shadcn):
 * `calendar` dentro de `popover`. Reemplaza a `Input type="date"`.
 *
 * Muestra la fecha como dd/mm/aaaa. Con `name`, agrega un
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
  className,
  ...aria
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const [internal, setInternal] = React.useState<Date | undefined>(value);
  const current = value ?? internal;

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
            defaultMonth={current}
            captionLayout="dropdown"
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

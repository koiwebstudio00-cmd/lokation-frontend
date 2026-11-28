"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { format } from "date-fns";
import { Field, FieldLabel } from "@/components/ui/field";
import { DatePicker } from "./date-picker";

const toDate = (value: string | null) => (value ? new Date(`${value}T12:00:00`) : undefined);

/** Rango de fechas «Desde» y «Hasta» que se aplica al elegir (parámetros desde/hasta). */
export function ActivityDateRange() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, start] = useTransition();
  function apply(name: "desde" | "hasta", date: Date | undefined) {
    const query = new URLSearchParams(params);
    query.delete("page");
    if (date) query.set(name, format(date, "yyyy-MM-dd"));
    else query.delete(name);
    start(() => router.push(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false }));
  }
  return (
    <div className="grid grid-cols-2 gap-2 md:flex">
      {(["desde", "hasta"] as const).map((name) => (
        <Field key={name} className="md:w-44">
          <FieldLabel htmlFor={`actividad-${name}`} className="sr-only">
            {name === "desde" ? "Desde" : "Hasta"}
          </FieldLabel>
          <DatePicker
            id={`actividad-${name}`}
            key={params.get(name) ?? "vacio"}
            placeholder={name === "desde" ? "Desde" : "Hasta"}
            value={toDate(params.get(name))}
            onValueChange={(date) => apply(name, date)}
          />
        </Field>
      ))}
    </div>
  );
}

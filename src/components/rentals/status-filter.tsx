"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

import { toneSoft, type Tone } from "@/lib/rental-labels";

/** `tone` pinta el contador con el color del estado (plan 2 §3.2) cuando es mayor que cero. */
export type StatusOption = { value: string; label: string; count?: number; tone?: Tone };

/**
 * Filtro de estado o de vista como grupo de botones (plan §3.3 y §4.2). Se
 * aplica al tocar, cambiando un parámetro de la URL; vuelve a la página 1.
 * En celular desplaza en horizontal dentro de scroll-area.
 * `appearance="chips"`: píldoras separadas (bandejas tipo chat, como Solicitudes).
 */
export function StatusFilter({
  options,
  value,
  param,
  label,
  defaultValue,
  className,
  appearance = "segmented",
}: {
  options: StatusOption[];
  value: string;
  param: string;
  label: string;
  /** Valor que no se escribe en la URL (el que usa la pantalla por defecto). */
  defaultValue?: string;
  className?: string;
  appearance?: "segmented" | "chips";
}) {
  const chips = appearance === "chips";
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  return (
    <ScrollArea className={cn("w-full whitespace-nowrap", className)}>
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={chips ? 2 : 0}
        aria-label={label}
        value={value}
        data-pending={pending || undefined}
        className={cn("w-max data-[pending]:opacity-70", chips && "pb-1")}
        onValueChange={(next) => {
          if (!next || next === value) return;
          const query = new URLSearchParams(params);
          query.delete("page");
          if (next === defaultValue) query.delete(param);
          else query.set(param, next);
          start(() => router.push(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false }));
        }}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option.value} value={option.value}
            className={chips ? CHIP_CLASS : "h-11 px-3 md:h-9"}>
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  "tabular-nums",
                  option.tone && option.count ? cn("rounded px-1.5 text-xs font-medium", toneSoft[option.tone]) : "text-muted-foreground",
                )}
              >
                {option.count}
              </span>
            )}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}

/** Píldora seleccionable (filtros de estado y del diálogo de filtros). */
export const CHIP_CLASS =
  "h-11 rounded-full px-4 text-sm font-normal shadow-none md:h-8 data-[state=on]:border-primary/40 data-[state=on]:bg-primary/10 data-[state=on]:font-medium data-[state=on]:text-primary";

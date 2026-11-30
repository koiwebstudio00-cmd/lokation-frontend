"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Flag, SlidersHorizontal, Tag, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog";
import { CHIP_CLASS } from "./status-filter";

const ICONS = { tag: Tag, flag: Flag, user: UserRound };
// ToggleGroup no marca un ítem con valor vacío: "todos" usa este valor adentro.
const TODOS = "__todos";

export type FilterGroup = {
  /** Parámetro de la URL. */
  name: string;
  label: string;
  /** Por nombre: el grupo puede venir de un componente de servidor, que no pasa funciones. */
  icon?: keyof typeof ICONS;
  /** La opción con `value: ""` es "todos" (no escribe el parámetro). */
  options: { value: string; label: string }[];
};

/**
 * Botón «Filtros» que abre un diálogo con un grupo de chips por filtro (en el
 * celular, un panel desde abajo). Los cambios se aplican al tocar «Ver
 * resultados»; «Limpiar filtros» vuelve todo a "todos". El resto de los
 * parámetros de la URL (estado, búsqueda) se conserva.
 */
export function FiltersDialog({ groups, description = "Se aplican a la bandeja que estás viendo." }: {
  groups: FilterGroup[];
  description?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [, start] = useTransition();
  const [open, setOpen] = useState(false);
  const fromUrl = () => Object.fromEntries(groups.map((g) => [g.name, params.get(g.name) ?? ""]));
  const [draft, setDraft] = useState<Record<string, string>>(fromUrl);
  const active = groups.filter((g) => params.get(g.name)).length;

  function apply(values: Record<string, string>) {
    const query = new URLSearchParams(params);
    query.delete("page");
    for (const g of groups) {
      if (values[g.name]) query.set(g.name, values[g.name]!);
      else query.delete(g.name);
    }
    setOpen(false);
    start(() => router.push(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false }));
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        // Al abrir, el borrador arranca con lo que está aplicado.
        if (next) setDraft(fromUrl());
        setOpen(next);
      }}
    >
      <Button type="button" variant="ghost" className="h-11 shrink-0 gap-2 px-3 md:h-9" onClick={() => { setDraft(fromUrl()); setOpen(true); }}
        aria-label={active ? `Filtros, ${active} activos` : "Filtros"}>
        <SlidersHorizontal />
        Filtros
        {active > 0 && <Badge className="min-w-5 justify-center rounded-full px-1.5 tabular-nums">{active}</Badge>}
      </Button>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>Filtros</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{description}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="space-y-5">
          {groups.map((g) => {
            const Icon = g.icon ? ICONS[g.icon] : null;
            return (
            <section key={g.name} className="space-y-2">
              <h3 id={`filtro-${g.name}`} className="flex items-center gap-1.5 text-sm font-medium">
                {Icon && <Icon className="size-4 text-muted-foreground" />}
                {g.label}
              </h3>
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={2}
                aria-labelledby={`filtro-${g.name}`}
                value={draft[g.name] || TODOS}
                // Tocar la opción elegida la desmarca: vuelve a "todos".
                onValueChange={(value) => setDraft((d) => ({ ...d, [g.name]: value === TODOS ? "" : value }))}
                className="flex w-full flex-wrap justify-start"
              >
                {g.options.map((o) => (
                  <ToggleGroupItem key={o.value || TODOS} value={o.value || TODOS} className={CHIP_CLASS}>
                    {o.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </section>
            );
          })}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter className="sm:justify-between">
          <Button type="button" variant="ghost" className="h-11 md:h-9"
            onClick={() => apply(Object.fromEntries(groups.map((g) => [g.name, ""])))}>
            Limpiar filtros
          </Button>
          <Button type="button" className="h-11 md:h-9" onClick={() => apply(draft)}>Ver resultados</Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

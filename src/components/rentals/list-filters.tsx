"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

export type SelectFilter = {
  name: string;
  label: string;
  options: { value: string; label: string }[];
};

/**
 * Búsqueda y filtros secundarios (plan §4.2). Se aplican al cambiar, sin botón
 * «Filtrar». Celular: búsqueda a todo el ancho y los filtros en un drawer
 * «Filtros (n)». Escritorio: todo en una fila.
 */
export function ListFilters({
  search,
  selects = [],
  extra,
  extraParams = [],
  searchClassName,
  rounded,
}: {
  search?: { name?: string; placeholder: string; label: string };
  selects?: SelectFilter[];
  /** Filtros que no son un select (por ejemplo, el rango de fechas). Van en la fila o en el drawer. */
  extra?: React.ReactNode;
  /** Parámetros de la URL que usan esos filtros, para contar los activos. */
  extraParams?: string[];
  /** Clases del buscador (por defecto ocupa 20rem en escritorio). */
  searchClassName?: string;
  /** Buscador en forma de píldora (bandejas tipo chat). */
  rounded?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const isMobile = useIsMobile();
  const [, start] = useTransition();
  const searchName = search?.name ?? "q";
  const [text, setText] = useState(params.get(searchName) ?? "");
  const active = selects.filter((s) => params.get(s.name)).length + (extraParams.some((name) => params.get(name)) ? 1 : 0);

  function apply(name: string, value: string) {
    const query = new URLSearchParams(params);
    query.delete("page");
    if (value) query.set(name, value);
    else query.delete(name);
    start(() => router.push(`${pathname}${query.size ? `?${query}` : ""}`, { scroll: false }));
  }

  const selectFields = selects.map((filter) => (
    <Field key={filter.name} className="md:w-auto">
      <FieldLabel htmlFor={`filtro-${filter.name}`} className={isMobile ? undefined : "sr-only"}>
        {filter.label}
      </FieldLabel>
      <NativeSelect
        id={`filtro-${filter.name}`}
        aria-label={filter.label}
        value={params.get(filter.name) ?? ""}
        onChange={(event) => apply(filter.name, event.target.value)}
        className="h-11 md:h-9"
      >
        {filter.options.map((option) => (
          <NativeSelectOption key={option.value} value={option.value}>
            {option.label}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  ));

  return (
    <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
      {search && (
        <form
          role="search"
          className={searchClassName ?? "min-w-0 md:w-80"}
          onSubmit={(event) => {
            event.preventDefault();
            apply(searchName, text.trim());
          }}
        >
          <InputGroup className={cn("h-11 md:h-9", rounded && "rounded-full bg-muted/60 shadow-none")}>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              aria-label={search.label}
              placeholder={search.placeholder}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onBlur={() => text.trim() !== (params.get(searchName) ?? "") && apply(searchName, text.trim())}
            />
          </InputGroup>
        </form>
      )}
      {(selects.length > 0 || extra) &&
        (isMobile ? (
          <Drawer>
            <DrawerTrigger asChild>
              <Button variant="outline" className="h-11 w-full">
                <SlidersHorizontal />
                Filtros{active ? ` (${active})` : ""}
              </Button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>Filtros</DrawerTitle>
                <DrawerDescription>Se aplican al elegir una opción.</DrawerDescription>
              </DrawerHeader>
              <FieldGroup className="px-4">
                {extra}
                {selectFields}
              </FieldGroup>
              <DrawerFooter className="pb-[max(1rem,env(safe-area-inset-bottom))]">
                <DrawerClose asChild>
                  <Button className="h-11">Ver resultados</Button>
                </DrawerClose>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        ) : (
          <>
            {extra}
            {selectFields}
          </>
        ))}
    </div>
  );
}

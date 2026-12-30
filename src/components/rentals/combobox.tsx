"use client";

/**
 * Combobox de Alquileres (plan §3.2 y §3.3): buscador de propiedades,
 * personas y contratos.
 *
 * Compone solo piezas de `ui/`:
 * - Escritorio: `popover` + `command`.
 * - Celular (< 768 px, `useIsMobile`): `command` dentro de un `drawer`.
 *
 * Filtra en el navegador por defecto. Para buscar en el servidor, pasar
 * `onSearchChange` (recibe el texto) y `loading`; en ese caso `command` no
 * filtra y se muestran las opciones tal como llegan.
 *
 * Con `name`, agrega un `<input type="hidden">` para usarlo en formularios con
 * Server Actions.
 */

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";

export type ComboboxOption = {
  value: string;
  label: string;
  /** Línea secundaria: dirección, DNI, período… */
  description?: string;
  /** Texto extra para la búsqueda local (no se muestra). */
  keywords?: string[];
};

type ComboboxProps = {
  options: ComboboxOption[];
  value?: string;
  /** Valor inicial cuando el componente guarda la elección por su cuenta (con `name`). */
  defaultValue?: string;
  onValueChange?: (value: string, option?: ComboboxOption) => void;
  /** Título del drawer en celular y nombre accesible de la lista. */
  title: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  /** Búsqueda en el servidor. */
  onSearchChange?: (query: string) => void;
  loading?: boolean;
  /** Si es `true`, tocar la opción elegida no la deselecciona. */
  required?: boolean;
  name?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

function Combobox({
  options,
  value,
  defaultValue = "",
  onValueChange,
  title,
  placeholder = "Elegí una opción",
  searchPlaceholder = "Buscar…",
  emptyMessage = "No hay resultados.",
  onSearchChange,
  loading = false,
  required = false,
  name,
  id,
  disabled,
  className,
  ...aria
}: ComboboxProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = React.useState(false);
  const [internal, setInternal] = React.useState(value ?? defaultValue);
  const current = value ?? internal;

  // En búsqueda por servidor la opción elegida puede no venir en la próxima
  // página de resultados: se recuerda para seguir mostrando su nombre.
  const [remembered, setRemembered] = React.useState<ComboboxOption>();
  const selected =
    options.find((o) => o.value === current) ??
    (remembered?.value === current ? remembered : undefined);

  function choose(option: ComboboxOption) {
    const next = option.value === current && !required ? "" : option.value;
    const chosen = next ? option : undefined;
    setInternal(next);
    setRemembered(chosen);
    onValueChange?.(next, chosen);
    setOpen(false);
  }

  const trigger = (
    <Button
      id={id}
      type="button"
      variant="outline"
      role="combobox"
      aria-expanded={open}
      aria-invalid={aria["aria-invalid"]}
      aria-describedby={aria["aria-describedby"]}
      disabled={disabled}
      className={cn(
        "h-11 w-full min-w-0 justify-between px-3 font-normal md:h-9",
        !selected && "text-muted-foreground",
        className,
      )}
    >
      <span className="truncate">{selected?.label ?? placeholder}</span>
      <ChevronsUpDown className="opacity-50" />
    </Button>
  );

  const list = (
    <Command shouldFilter={!onSearchChange} label={title}>
      <CommandInput
        placeholder={searchPlaceholder}
        onValueChange={onSearchChange}
      />
      <CommandList className={cn(isMobile && "max-h-[50dvh]")}>
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
            <Spinner />
            Buscando…
          </div>
        ) : (
          <CommandEmpty>{emptyMessage}</CommandEmpty>
        )}
        {!loading && (
          <CommandGroup>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={option.value}
                keywords={[option.label, ...(option.keywords ?? [])]}
                onSelect={() => choose(option)}
                className={cn(isMobile && "min-h-11")}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate">{option.label}</div>
                  {option.description && (
                    <div className="truncate text-xs text-muted-foreground">
                      {option.description}
                    </div>
                  )}
                </div>
                <Check
                  className={cn(
                    "ml-auto",
                    option.value === current ? "opacity-100" : "opacity-0",
                  )}
                />
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );

  return (
    <>
      {name && <input type="hidden" name={name} value={current} />}
      {isMobile ? (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerTrigger asChild>{trigger}</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{title}</DrawerTitle>
              <DrawerDescription className="sr-only">
                Escribí para buscar y tocá una opción para elegirla.
              </DrawerDescription>
            </DrawerHeader>
            <div className="border-t pb-[env(safe-area-inset-bottom)]">
              {list}
            </div>
          </DrawerContent>
        </Drawer>
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent
            align="start"
            className="w-(--radix-popover-trigger-width) min-w-64 p-0"
          >
            {list}
          </PopoverContent>
        </Popover>
      )}
    </>
  );
}

export { Combobox };

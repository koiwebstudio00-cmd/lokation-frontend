"use client";

import { useState, useTransition } from "react";
import {
  searchRentalOptions,
  type RentalOption,
} from "@/actions/rental-options";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { DialogFooter } from "@/components/ui/dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export function RentalOptionPicker({
  name,
  title,
  kind,
  initial,
  optional = false,
  onSelect,
}: {
  name: string;
  title: string;
  kind:
    | "property"
    | "propietario"
    | "inquilino"
    | "garante"
    | "all-properties"
    | "managed"
    | "contrato"
    | "client";
  onSelect?: (id: string) => void;
  optional?: boolean;
  initial?: RentalOption;
}) {
  const [selected, setSelected] = useState(initial);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<{
    options: RentalOption[];
    more: boolean;
    error?: string;
  }>({ options: [], more: false });
  const [pending, start] = useTransition();
  function load(q: string, next: number) {
    start(async () => {
      const data = await searchRentalOptions(kind, q, next);
      setResult(data);
      setPage(next);
      setAppliedQuery(q);
    });
  }
  return (
    <Field>
      <FieldLabel htmlFor={`${name}-picker`}>{title}</FieldLabel>
      <Input type="hidden" name={name} value={selected?.id ?? ""} />
      <Button
        id={`${name}-picker`}
        type="button"
        variant="outline"
        className="h-auto min-h-11 w-full justify-start whitespace-normal text-left"
        onClick={() => {
          setOpen(true);
          load(query, 1);
        }}
      >
        {selected?.label ?? `Elegí ${title.toLowerCase()}`}
      </Button>
      {optional && selected && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setSelected(undefined)}
        >
          Quitar vínculo
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Seleccionar {title.toLowerCase()}</DialogTitle>
            <DialogDescription>
              Buscá registros de tu inmobiliaria. La selección se conserva al
              cambiar de página.
            </DialogDescription>
          </DialogHeader>
          <Field orientation="horizontal">
            <Input
              aria-label={`Buscar ${title.toLowerCase()}`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={160}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (!pending) load(query, 1);
                }
              }}
            />
            <Button
              type="button"
              disabled={pending}
              onClick={() => load(query, 1)}
            >
              Buscar
            </Button>
          </Field>
          {result.error && <FieldError>{result.error}</FieldError>}
          <FieldGroup
            className="max-h-72 gap-2 overflow-y-auto"
            aria-busy={pending}
          >
            {pending ? (
              <FieldDescription role="status">Cargando…</FieldDescription>
            ) : result.options.length ? (
              result.options.map((option) => (
                <Button
                  key={option.id}
                  type="button"
                  variant="outline"
                  className="h-auto w-full justify-start whitespace-normal text-left"
                  onClick={() => {
                    setSelected(option);
                    onSelect?.(option.id);
                    setOpen(false);
                  }}
                >
                  {option.label}
                </Button>
              ))
            ) : (
              <FieldDescription>No hay resultados.</FieldDescription>
            )}
          </FieldGroup>
          <DialogFooter className="items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={pending || page <= 1}
              onClick={() => load(appliedQuery, page - 1)}
            >
              Anterior
            </Button>
            <FieldDescription>Página {page}</FieldDescription>
            <Button
              type="button"
              variant="outline"
              disabled={pending || !result.more}
              onClick={() => load(appliedQuery, page + 1)}
            >
              Siguiente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Field>
  );
}

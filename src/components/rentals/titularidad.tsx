"use client";
import { useState } from "react";
import Form from "next/form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Sheet,
  SheetTrigger,
  SheetHeader,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldError,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { SearchPicker } from "@/components/rentals/search-picker";
import { cambiarFicha } from "@/actions/ficha-alquiler";
export function CambiarFicha({
  id,
  users,
}: {
  id: string;
  users?: { id: string; nombre: string }[];
}) {
  const [open, setOpen] = useState(false),
    [count, setCount] = useState(1),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    router = useRouter();
  const title = users ? "Cambiar responsable" : "Cambiar titularidad";
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline">{title}</Button>
      </SheetTrigger>
      <SheetContent className="overflow-y-auto p-5">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <Form
          action={async (d) => {
            setBusy(true);
            try {
              const body = users
                ? { user_id: d.get("usuario"), reason: d.get("motivo") }
                : {
                    effective_date: d.get("fecha"),
                    shares: Array.from({ length: count }, (_, i) => ({
                      person_id: d.get("persona" + i),
                      percentage: Number(d.get("porcentaje" + i)),
                      capacity: d.get("caracter" + i),
                      contact: i === Number(d.get("interlocutor")),
                    })),
                  };
              const r = await cambiarFicha(
                id,
                users ? "responsable" : "titularidad",
                body,
              );
              if (r.error) {
                setError(r.error);
                return;
              }
              toast.success("Ficha actualizada");
              setOpen(false);
              router.refresh();
            } finally {
              setBusy(false);
            }
          }}
        >
          <FieldGroup>
            {users ? (
              <>
                <Field>
                  <FieldLabel htmlFor="usuario">Responsable</FieldLabel>
                  <NativeSelect name="usuario" id="usuario">
                    {users.map((u) => (
                      <NativeSelectOption key={u.id} value={u.id}>
                        {u.nombre}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
                <Field>
                  <FieldLabel htmlFor="motivo">Motivo</FieldLabel>
                  <Input id="motivo" name="motivo" required minLength={3} />
                </Field>
              </>
            ) : (
              <>
                <Field>
                  <FieldLabel htmlFor="fecha">Vigente desde</FieldLabel>
                  <Input type="date" name="fecha" id="fecha" required />
                </Field>
                {Array.from({ length: count }, (_, i) => (
                  <FieldGroup key={i}>
                    <SearchPicker
                      kind="propietario"
                      name={"persona" + i}
                      title={"Titular " + (i + 1)}
                    />
                    <Input
                      aria-label="Porcentaje"
                      name={"porcentaje" + i}
                      type="number"
                      min=".01"
                      max="100"
                      step=".01"
                      defaultValue={i === 0 ? 100 : undefined}
                      required
                    />
                    <NativeSelect aria-label="Carácter" name={"caracter" + i}>
                      {["titular", "condómino", "apoderado", "heredero"].map(
                        (v) => (
                          <NativeSelectOption key={v}>{v}</NativeSelectOption>
                        ),
                      )}
                    </NativeSelect>
                  </FieldGroup>
                ))}
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => setCount(count + 1)}
                >
                  Agregar cotitular
                </Button>
                {count > 1 && (
                  <Button
                    variant="ghost"
                    type="button"
                    onClick={() => setCount(count - 1)}
                  >
                    Quitar último cotitular
                  </Button>
                )}
                <Field>
                  <FieldLabel htmlFor="interlocutor">Interlocutor</FieldLabel>
                  <NativeSelect name="interlocutor" id="interlocutor">
                    {Array.from({ length: count }, (_, i) => (
                      <NativeSelectOption key={i} value={i}>
                        Titular {i + 1}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                </Field>
              </>
            )}
            {error && <FieldError>{error}</FieldError>}
            <Button disabled={busy}>Guardar</Button>
          </FieldGroup>
        </Form>
      </SheetContent>
    </Sheet>
  );
}

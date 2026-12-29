"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type Heading = { visible: boolean; titulo: string; bajada: string };
export type Service = {
  titulo: string;
  descripcion: string;
  icono: "casa" | "llave" | "mensaje" | "edificio" | "tasacion" | "administracion";
  destino: "venta" | "alquiler" | "consulta" | "tasacion" | "administracion";
};
export type Branch = {
  clave: string;
  zona?: string;
  email?: string;
  telefono?: string;
  whatsapp?: string;
  enlace?: string;
  principal?: boolean;
  nombre: string;
  direccion: string;
  horarios: string;
};
export type HomeSection = Heading &
  (
    | { clave: "portada"; imagen_movil_url: string; encuadre: string; oscurecimiento: number }
    | { clave: "destacadas" }
    | {
        clave: "nosotros";
        historia: string;
        imagen_url: string;
        equipo: string;
        valores: string;
        matricula: string;
        desde: number | null;
      }
    | { clave: "servicios"; items: Service[] }
    | { clave: "tasaciones" }
    | { clave: "contacto"; horarios: string; sucursales: Branch[] }
  );

const labels = {
  portada: "Portada",
  destacadas: "Propiedades",
  nosotros: "Nosotros",
  servicios: "Servicios",
  tasaciones: "Tasaciones",
  contacto: "Contacto"
};
const icons = {
  casa: "Casa",
  llave: "Llave",
  edificio: "Edificio",
  mensaje: "Mensaje",
  tasacion: "Calculadora",
  administracion: "Planilla"
};
const destinations = {
  venta: "Catálogo de venta",
  alquiler: "Catálogo de alquiler",
  consulta: "Consulta general",
  tasacion: "Tasación",
  administracion: "Administración"
};
const positions = { left: "Izquierda", center: "Centro", right: "Derecha", top: "Arriba", bottom: "Abajo" };

function TextField({
  label,
  value,
  change,
  limit,
  placeholder,
  required = false
}: {
  label: string;
  value: string;
  change: (v: string) => void;
  limit: number;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <Label className="min-w-0 space-y-2">
      <span>{label}</span>
      {limit > 200 && limit !== 2048 ? (
        <Textarea
          rows={limit > 500 ? 5 : 2}
          value={value}
          maxLength={limit}
          placeholder={placeholder}
          onChange={(e) => change(e.target.value)}
        />
      ) : (
        <Input
          type={limit === 2048 ? "url" : "text"}
          value={value}
          maxLength={limit}
          placeholder={placeholder}
          required={required}
          onChange={(e) => change(e.target.value)}
        />
      )}
    </Label>
  );
}

function Choice<T extends string>({
  label,
  value,
  choices,
  change
}: {
  label: string;
  value: T;
  choices: Record<T, string>;
  change: (value: T) => void;
}) {
  return (
    <Label className="min-w-0 space-y-2">
      <span>{label}</span>
      <NativeSelect value={value} onChange={(e) => change(e.target.value as T)}>
        {Object.entries<string>(choices).map(([k, v]) => (
          <NativeSelectOption key={k} value={k}>
            {v}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Label>
  );
}

function SectionFields({ section: s, update }: { section: HomeSection; update: (s: HomeSection) => void }) {
  switch (s.clave) {
    case "portada":
      return (
        <>
          <TextField
            label="URL de portada para celular"
            limit={2048}
            value={s.imagen_movil_url}
            change={(v) => update({ ...s, imagen_movil_url: v })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice
              label="Encuadre"
              value={s.encuadre}
              choices={positions}
              change={(v) => update({ ...s, encuadre: v })}
            />
            <Label className="space-y-2">
              <span>Oscurecimiento · {s.oscurecimiento}%</span>
              <Input
                type="range"
                min={35}
                max={85}
                className="cursor-pointer px-0 accent-primary"
                value={s.oscurecimiento}
                onChange={(e) => update({ ...s, oscurecimiento: Number(e.target.value) })}
              />
            </Label>
          </div>
          <p className="text-xs text-muted-foreground">
            Si dejás los campos vacíos se usan el lema, la descripción y la imagen de portada de la identidad.
          </p>
        </>
      );
    case "destacadas":
      return (
        <p className="text-xs text-muted-foreground">
          Se muestran hasta cuatro propiedades disponibles. Primero las destacadas y luego las más recientes. Dejá
          el título vacío para ajustarlo a la selección.
        </p>
      );
    case "nosotros":
      return (
        <>
          <TextField
            label="Historia"
            limit={1200}
            value={s.historia}
            change={(v) => update({ ...s, historia: v })}
          />
          <TextField
            label="URL de la imagen del equipo"
            limit={2048}
            value={s.imagen_url}
            change={(v) => update({ ...s, imagen_url: v })}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Matrícula"
              limit={100}
              value={s.matricula}
              change={(v) => update({ ...s, matricula: v })}
            />
            <Label className="space-y-2">
              <span>Año de inicio de actividad</span>
              <Input
                type="number"
                min={1800}
                max={new Date().getFullYear()}
                value={s.desde ?? ""}
                onChange={(e) => update({ ...s, desde: e.target.value ? Number(e.target.value) : null })}
              />
            </Label>
            <TextField label="Equipo" limit={400} value={s.equipo} change={(v) => update({ ...s, equipo: v })} />
            <TextField
              label="Valores"
              limit={400}
              value={s.valores}
              change={(v) => update({ ...s, valores: v })}
            />
          </div>
        </>
      );
    case "servicios":
      return (
        <>
          <p className="text-xs text-muted-foreground">
            Si una operación no tiene propiedades, el enlace permite consultar al equipo.
          </p>
          {s.items.map((item, i) => {
            const edit = (patch: Partial<Service>) =>
              update({ ...s, items: s.items.map((v, j) => (i === j ? { ...v, ...patch } : v)) });
            return (
              <fieldset key={i} className="grid min-w-0 gap-3 rounded-lg border p-3">
                <legend className="px-1 text-sm font-medium">Servicio {i + 1}</legend>
                <TextField
                  label="Nombre del servicio"
                  required
                  limit={64}
                  value={item.titulo}
                  change={(titulo) => edit({ titulo })}
                />
                <TextField
                  label="Descripción"
                  limit={180}
                  value={item.descripcion}
                  change={(descripcion) => edit({ descripcion })}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Choice label="Ícono" choices={icons} value={item.icono} change={(icono) => edit({ icono })} />
                  <Choice
                    label="Destino"
                    choices={destinations}
                    value={item.destino}
                    change={(destino) => edit({ destino })}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="justify-self-end"
                  disabled={s.items.length === 1}
                  onClick={() => update({ ...s, items: s.items.filter((_, j) => j !== i) })}
                >
                  <Trash2 /> Quitar servicio
                </Button>
              </fieldset>
            );
          })}
          {s.items.length < 6 && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                update({
                  ...s,
                  items: [...s.items, { titulo: "", descripcion: "", icono: "mensaje", destino: "consulta" }]
                })
              }
            >
              <Plus /> Agregar servicio
            </Button>
          )}
        </>
      );
    case "contacto":
      return (
        <>
          <p className="text-xs text-muted-foreground">
            Para ocultar esta sección elegí Llamar o Enviar email como botón de contacto.
          </p>
          <TextField
            label="Horarios generales"
            limit={120}
            value={s.horarios}
            change={(v) => update({ ...s, horarios: v })}
          />
          {s.sucursales.map((item, i) => {
            const edit = (patch: Partial<Branch>) =>
              update({ ...s, sucursales: s.sucursales.map((v, j) => (i === j ? { ...v, ...patch } : v)) });
            return (
              <fieldset key={i} className="grid min-w-0 gap-3 rounded-lg border p-3">
                <legend className="px-1 text-sm font-medium">Sucursal {i + 1}</legend>
                <TextField
                  label="Nombre de la sucursal"
                  required
                  limit={64}
                  value={item.nombre}
                  change={(nombre) => edit({ nombre })}
                />
                <TextField
                  label="Dirección de la sucursal"
                  required
                  limit={200}
                  value={item.direccion}
                  change={(direccion) => edit({ direccion })}
                />
                <TextField label="Zona" limit={100} value={item.zona ?? ""} change={(zona) => edit({ zona })} />
                <TextField
                  label="Teléfono público"
                  limit={40}
                  value={item.telefono ?? ""}
                  change={(telefono) => edit({ telefono })}
                />
                <TextField
                  label="WhatsApp internacional sin espacios"
                  limit={16}
                  value={item.whatsapp ?? ""}
                  change={(whatsapp) => edit({ whatsapp })}
                />
                <TextField
                  label="Email de la sucursal"
                  limit={254}
                  value={item.email ?? ""}
                  change={(email) => edit({ email })}
                />
                <TextField
                  label="Enlace de la sucursal"
                  limit={2048}
                  value={item.enlace ?? ""}
                  change={(enlace) => edit({ enlace })}
                />
                <Label>
                  Principal{" "}
                  <Switch
                    checked={!!item.principal}
                    aria-label={"Sucursal principal " + item.nombre}
                    onCheckedChange={(checked) =>
                      update({
                        ...s,
                        sucursales: s.sucursales.map((b, j) => ({ ...b, principal: checked && j === i }))
                      })
                    }
                  />
                </Label>
                <TextField
                  label="Horario de la sucursal"
                  limit={120}
                  value={item.horarios}
                  change={(horarios) => edit({ horarios })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="justify-self-end"
                  onClick={() => update({ ...s, sucursales: s.sucursales.filter((_, j) => i !== j) })}
                >
                  <Trash2 /> Quitar sucursal
                </Button>
              </fieldset>
            );
          })}
          {s.sucursales.length < 6 && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                update({
                  ...s,
                  sucursales: [
                    ...s.sucursales,
                    { clave: crypto.randomUUID(), nombre: "", direccion: "", horarios: "" }
                  ]
                })
              }
            >
              <Plus /> Agregar sucursal
            </Button>
          )}
        </>
      );
    case "tasaciones":
      return (
        <p className="text-xs text-muted-foreground">
          El botón abre la consulta con un mensaje de tasación o usa el canal de contacto elegido si el formulario
          está oculto.
        </p>
      );
  }
}

export function HomeEditor({ initial, changed }: { initial: HomeSection[]; changed: () => void }) {
  const [sections, setSections] = useState(initial);
  function move(index: number, step: number) {
    const list = [...sections];
    const [item] = list.splice(index, 1);
    list.splice(index + step, 0, item);
    changed();
    setSections(list);
  }
  return (
    <section className="space-y-3 border-t pt-5 [&_[data-slot=native-select-wrapper]]:w-full">
      <h2 className="font-semibold">Secciones de inicio</h2>
      <p className="text-sm text-muted-foreground">
        Abrí cada sección para editarla. Usá las flechas para cambiar el orden y el interruptor para mostrarla u
        ocultarla.
      </p>
      <input type="hidden" name="inicio" value={JSON.stringify(sections)} />
      {sections.map((s, i) => {
        const title = labels[s.clave];
        const update = (item: HomeSection) => {
          changed();
          setSections(sections.map((v, j) => (i === j ? item : v)));
        };
        return (
          <div key={s.clave} className="relative rounded-lg border">
            <div className="absolute top-2 right-2 flex items-center gap-0.5">
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={"Subir " + title}
                disabled={i === 0}
                onClick={() => move(i, -1)}
              >
                <ArrowUp />
              </Button>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={"Bajar " + title}
                disabled={i === sections.length - 1}
                onClick={() => move(i, 1)}
              >
                <ArrowDown />
              </Button>
              <Switch
                className="mx-1"
                aria-label={"Mostrar " + title}
                checked={s.visible}
                onCheckedChange={(visible) => update({ ...s, visible })}
              />
            </div>
            <details className="group">
              <summary className="mr-28 flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 text-sm font-medium">
                <ChevronDown className="size-4 shrink-0 group-open:rotate-180" />
                <span className={s.visible ? "" : "text-muted-foreground"}>{title}</span>
              </summary>
              <div className="grid min-w-0 gap-4 border-t p-4">
                <TextField
                  label={"Título de " + title}
                  limit={100}
                  value={s.titulo}
                  change={(titulo) => update({ ...s, titulo })}
                />
                <TextField
                  label="Bajada"
                  limit={240}
                  value={s.bajada}
                  change={(bajada) => update({ ...s, bajada })}
                />
                <SectionFields section={s} update={update} />
              </div>
            </details>
          </div>
        );
      })}
    </section>
  );
}

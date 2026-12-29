"use client";

import { useEffect, useState, startTransition, useActionState } from "react";
import { saveSite, type SiteState } from "@/actions/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { HomeEditor, type HomeSection } from "./home-editor";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { Switch } from "@/components/ui/switch";
import { ImageField, SitePreview } from "./visual";
const sections = ["General", "Apariencia", "Inicio", "Catálogo", "Contacto", "Martina", "SEO"];

export interface SiteData {
  nombre: string;
  slug: string;
  logoUrl: string | null;
  sitePublished: boolean;
  configSitio: {
    descripcion?: string;
    telefono?: string;
    email?: string;
    direccion?: string;
    ciudad?: string;
    imagen_portada_url?: string;
    website_mode?: "managed" | "custom";
    lema?: string;
    color_primario?: string;
    logo_claro_url?: string;
    favicon_url?: string;
    tipografia?: string;
    mapas?: boolean;
    martina?: boolean;
    saludo?: string;
    whatsapp?: string;
    ubicacion?: string;
    seo_titulo?: string;
    seo_descripcion?: string;
    logo_alt?: string;
    portada_alt?: string;
    contacto?: string;
    plantilla?: string;
    mostrar_nosotros?: boolean;
  } | null;
}

export interface SiteEditor {
  config: NonNullable<SiteData["configSitio"]> & { nombre: string; logo_url: string; inicio: HomeSection[] };
  version: number;
  capabilities: { mapas: boolean; martina: boolean };
  metrics: { event: string; total: number }[];
  history: { action: string; version: number; createdAt: string }[];
  publicada: number | null;
}

export function SiteForm({
  site,
  custom = false,
  editor,
  base
}: {
  base?: string;
  site: SiteData;
  custom?: boolean;
  editor?: SiteEditor;
}) {
  const [dirty, setDirty] = useState<string[]>([]),
    [section, select] = useState("General"),
    [invalid, warn] = useState("");
  const [state, action, pending] = useActionState<SiteState, FormData>(async (prev, data) => {
    const result = await saveSite(prev, data);
    if (result.success) setDirty([]);
    return result;
  }, {});
  function mark(key: string) {
    setDirty((values) => (values.includes(key) ? values : [...values, key]));
    warn("");
  }
  useEffect(() => {
    if (!dirty.length) return;
    function leave(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    function navigate(e: MouseEvent) {
      const link = (e.target as Element).closest("a");
      if (link && link.target !== "_blank" && !confirm("Hay cambios sin guardar. ¿Querés salir?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", leave);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", leave);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty]);
  const config = editor?.config ?? site.configSitio ?? {};
  return (
    <form
      onChange={(e) => {
        const tab = (e.target as Element).closest<HTMLElement>("[data-section]")?.dataset.section;
        if (tab) mark(tab);
      }}
      onInvalidCapture={(e) => {
        e.preventDefault();
        const input = e.target as HTMLInputElement;
        const tab = input.closest<HTMLElement>("[data-section]")?.dataset.section;
        if (tab) select(tab);
        const details = input.closest("details");
        if (details) details.open = true;
        warn((tab ?? "Formulario") + " · " + input.validationMessage);
        requestAnimationFrame(() => input.focus());
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
        const intent = data.get("intent");
        if (
          (intent === "restore" || intent === "unpublish") &&
          dirty.length &&
          !confirm("Se perderán los cambios sin guardar. ¿Continuar?")
        )
          return;
        if (intent === "publish" && String(data.get("descripcion")).trim().length < 30) {
          select("General");
          warn("General · La descripción requiere 30 caracteres.");
          return;
        }
        warn("");
        startTransition(() => action(data));
      }}
      className="space-y-5 rounded-xl border bg-background p-5 [&_label]:block"
    >
      {editor && (
        <>
          <input type="hidden" name="version" value={editor.version} />
          <div className="space-y-1">
            <h2 className="font-semibold">Identidad del sitio</h2>
            <p className="text-sm text-muted-foreground">
              Los cambios se aplican solo a tu web cuando los publicás.
              {editor.publicada !== null &&
                editor.publicada !== editor.version &&
                " Hay un borrador sin publicar."}
            </p>
          </div>
        </>
      )}
      {editor && (
        <>
          <div className="flex flex-wrap gap-1 border-b pb-3">
            {sections.map((name) => (
              <Button
                key={name}
                type="button"
                variant={section === name ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={section === name}
                onClick={() => select(name)}
              >
                {name}
                {dirty.includes(name) ? " •" : ""}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {dirty.length
              ? "Sin guardar · " + dirty.join(", ")
              : "Revisión " +
                editor.version +
                " · " +
                (editor.publicada === null ? "Sin publicar" : "Publicada " + editor.publicada)}
          </p>
        </>
      )}
      <div key={editor?.version} className="space-y-4">
        <div data-section="General" hidden={!custom && section !== "General"} className="space-y-4">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="site-name">{custom ? "Nombre de la inmobiliaria" : "Nombre público"}</Label>
              <Input
                id="site-name"
                name="nombre"
                defaultValue={editor?.config.nombre ?? site.nombre}
                maxLength={120}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="site-city">Ciudad</Label>
              <Input id="site-city" name="ciudad" defaultValue={config.ciudad ?? ""} maxLength={100} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-description">Descripción pública</Label>
            <Textarea
              id="site-description"
              name="descripcion"
              defaultValue={config.descripcion ?? ""}
              minLength={custom ? 30 : undefined}
              maxLength={500}
              rows={4}
              required={custom}
              placeholder="Contá qué hace tu inmobiliaria y en qué zonas trabaja."
            />
            <p className="text-xs text-muted-foreground">
              Se necesitan al menos 30 caracteres para publicar. Aparece en la portada y en los buscadores.
            </p>
          </div>
        </div>
        <div data-section="Apariencia" hidden={!custom && section !== "Apariencia"} className="space-y-4">
          <div className="grid gap-5 md:grid-cols-[1fr_auto]">
            <div className="space-y-2">
              <Label htmlFor="site-tagline">Lema de portada</Label>
              <Input
                id="site-tagline"
                name="lema"
                defaultValue={config.lema ?? ""}
                maxLength={100}
                placeholder="Encontrá tu próximo lugar"
              />
              <p className="text-xs text-muted-foreground">Una frase breve que aparece sobre la presentación.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="site-color">Color principal</Label>
              <Input
                id="site-color"
                name="color_primario"
                type="color"
                defaultValue={config.color_primario ?? "#1b5148"}
                className="h-10 w-24 p-1"
              />
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="site-logo">URL del logo</Label>
              <Input
                id="site-logo"
                name="logo_url"
                type="url"
                defaultValue={editor?.config.logo_url ?? site.logoUrl ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="site-cover">URL de la imagen de portada</Label>
              <Input
                id="site-cover"
                name="imagen_portada_url"
                type="url"
                defaultValue={config.imagen_portada_url ?? ""}
              />
            </div>
          </div>
          {editor && (
            <div className="grid gap-5 md:grid-cols-2 [&_[data-slot=native-select-wrapper]]:w-full">
              <div className="space-y-2">
                <Label htmlFor="light-logo">URL del logo para fondos oscuros</Label>
                <Input id="light-logo" type="url" name="logo_claro_url" defaultValue={config.logo_claro_url} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="favicon">URL del ícono de la pestaña</Label>
                <Input id="favicon" type="url" name="favicon_url" defaultValue={config.favicon_url} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="template">Plantilla</Label>
                <NativeSelect id="template" name="plantilla" defaultValue={config.plantilla}>
                  <NativeSelectOption value="actual">Actual</NativeSelectOption>
                  <NativeSelectOption value="clasica">Clásica</NativeSelectOption>
                </NativeSelect>
              </div>
              <div className="space-y-2">
                <Label htmlFor="font">Tipografía de títulos</Label>
                <NativeSelect id="font" name="tipografia" defaultValue={config.tipografia}>
                  <NativeSelectOption value="geometrica">Space Grotesk</NativeSelectOption>
                  <NativeSelectOption value="inter">Inter</NativeSelectOption>
                </NativeSelect>
              </div>
            </div>
          )}
          {editor && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {(["logo_url", "imagen_portada_url", "logo_claro_url", "favicon_url"] as const).map((key) => (
                  <ImageField key={key} name={key} onUpload={() => mark("Apariencia")} />
                ))}
              </div>
              <Label>
                Texto alternativo del logo
                <Input name="logo_alt" maxLength={100} defaultValue={config.logo_alt} />
              </Label>
              <Label>
                Texto alternativo de portada
                <Input name="portada_alt" maxLength={150} defaultValue={config.portada_alt} />
              </Label>
            </>
          )}
        </div>
        <div data-section="Contacto" hidden={!custom && section !== "Contacto"} className="space-y-4">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="site-phone">Teléfono</Label>
              <Input id="site-phone" name="telefono" defaultValue={config.telefono ?? ""} maxLength={40} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="site-email">Email de contacto</Label>
              <Input id="site-email" name="email" type="email" defaultValue={config.email ?? ""} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="site-address">Dirección</Label>
            <Input id="site-address" name="direccion" defaultValue={config.direccion ?? ""} maxLength={200} />
          </div>
          {editor && (
            <div>
              {" "}
              <div className="space-y-2">
                <Label htmlFor="contact">Botón de contacto</Label>
                <NativeSelect id="contact" name="contacto" defaultValue={config.contacto}>
                  <NativeSelectOption value="formulario">Formulario</NativeSelectOption>
                  <NativeSelectOption value="telefono">Llamar</NativeSelectOption>
                  <NativeSelectOption value="email">Enviar email</NativeSelectOption>
                </NativeSelect>
              </div>
            </div>
          )}

          {editor && (
            <>
              <Label>
                WhatsApp público internacional
                <Input
                  name="whatsapp"
                  defaultValue={config.whatsapp}
                  placeholder="+549…"
                  pattern="[+]?[1-9][0-9]{7,14}"
                />
              </Label>
              <p className="text-sm">Las sucursales se editan en Inicio, dentro de Contacto.</p>
            </>
          )}
        </div>
        {editor && (
          <>
            <div data-section="Inicio" hidden={section !== "Inicio"}>
              <HomeEditor initial={editor.config.inicio} changed={() => mark("Inicio")} />
            </div>
            <div data-section="Catálogo" hidden={section !== "Catálogo"} className="space-y-4">
              <Label>
                Ubicación predeterminada
                <NativeSelect name="ubicacion" defaultValue={config.ubicacion}>
                  <NativeSelectOption value="exacta">Exacta</NativeSelectOption>
                  <NativeSelectOption value="aproximada">Aproximada</NativeSelectOption>
                  <NativeSelectOption value="oculta">Oculta</NativeSelectOption>
                </NativeSelect>
              </Label>
              <p className="text-sm">
                Las propiedades con una opción propia la conservan. Revisá direcciones y fotos antes de elegir la
                ubicación exacta. Los enlaces cambian al restringirla.
              </p>
              {editor.capabilities.mapas && (
                <Label>
                  <Switch name="mapas" defaultChecked={config.mapas} /> Habilitar mapas bajo demanda con
                  OpenStreetMap
                </Label>
              )}
            </div>
            <div data-section="Martina" hidden={section !== "Martina"} className="space-y-4">
              {editor.capabilities.martina ? (
                <Label>
                  <Switch name="martina" defaultChecked={config.martina} /> Mostrar el chat en el sitio
                </Label>
              ) : (
                <p>Conectá el canal web para habilitar el chat de Martina.</p>
              )}
              <Label>
                Saludo de bienvenida
                <Input name="saludo" maxLength={160} defaultValue={config.saludo} />
              </Label>
            </div>
            <div data-section="SEO" hidden={section !== "SEO"} className="space-y-4">
              <Label>
                Título en buscadores
                <Input name="seo_titulo" maxLength={70} defaultValue={config.seo_titulo} />
              </Label>
              <Label>
                Descripción en buscadores
                <Textarea name="seo_descripcion" maxLength={170} defaultValue={config.seo_descripcion} />
              </Label>
            </div>
          </>
        )}
      </div>
      {invalid && (
        <p className="text-destructive" role="alert">
          {invalid}
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-sm text-emerald-700">
          {state.success}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          variant={custom ? "default" : "outline"}
          type="submit"
          name="intent"
          value={custom ? "custom" : "save"}
          disabled={pending}
        >
          {custom ? "Guardar información" : "Guardar borrador"}
        </Button>
        {!custom && (
          <Button type="submit" name="intent" value="publish" disabled={pending}>
            {site.sitePublished ? "Publicar cambios" : "Publicar sitio"}
          </Button>
        )}
        {!custom && site.sitePublished && (
          <Button
            type="submit"
            name="intent"
            value="unpublish"
            variant="ghost"
            className="text-destructive sm:ml-auto"
            formNoValidate
            disabled={pending}
          >
            Retirar sitio
          </Button>
        )}
      </div>
      {editor && (
        <>
          <SitePreview
            base={base!}
            key={editor.version}
            version={editor.version}
            disabled={pending || dirty.length > 0}
          />
          {editor.history.length > 0 && (
            <details className="space-y-3 border-t pt-4">
              <summary className="cursor-pointer">Historial de revisiones</summary>
              <NativeSelect name="origen" aria-label="Revisión para restaurar">
                {editor.history.map((row) => (
                  <NativeSelectOption key={row.version} value={row.version}>
                    {row.version} · {row.action} · {new Date(row.createdAt).toLocaleDateString("es-AR")}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Button name="intent" value="restore" variant="outline" formNoValidate disabled={pending}>
                Restaurar como borrador
              </Button>
            </details>
          )}
          {!!editor.metrics.length && (
            <section>
              <h3>Últimos 30 días</h3>
              {editor.metrics.map((m) => (
                <p key={m.event}>
                  {m.event.replaceAll("_", " ")} · {m.total}
                </p>
              ))}
            </section>
          )}
        </>
      )}
    </form>
  );
}

"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { Building2, Camera, ImagePlus, LoaderCircle, Phone, Save, X } from "lucide-react";
import { saveAgency, type SiteState } from "@/actions/site";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SiteEditor } from "./site-form";
import { prepareSiteImage, SitePreview } from "./visual";

export type AgencyProfile = Pick<SiteEditor, "config" | "version" | "publicada"> & {
  images: { logo: string; cover: string };
};

function ProfileImage({ name, url, preview, onBusy, onChange }: {
  name: "logo_url" | "imagen_portada_url";
  url: string;
  preview: string;
  onBusy: (busy: boolean) => void;
  onChange: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState({ url, preview });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const logo = name === "logo_url";
  const label = logo ? "logo" : "portada";
  const Icon = logo ? Building2 : ImagePlus;
  async function upload(file: File) {
    setBusy(true);
    onBusy(true);
    setError("");
    try {
      setImage(await prepareSiteImage(file, name));
      onChange();
    } catch {
      setError("No se pudo subir la imagen. Probá con un JPG, PNG o WebP de hasta 8 MB.");
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }
  return (
    <div className="min-w-0">
      <input type="hidden" name={name} value={image.url} />
      <Input ref={fileInput} type="file" className="hidden" aria-label={"Subir " + label}
        accept="image/jpeg,image/png,image/webp" disabled={busy}
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file);
        }} />
      <div className="flex items-center gap-3">
        <Avatar className={logo ? "size-16 rounded-xl border bg-white" : "h-16 w-24 rounded-xl border @lg:w-28"}>
          {image.preview && <AvatarImage src={image.preview} alt={logo ? "Logo actual" : "Portada actual"}
            referrerPolicy="no-referrer" className={logo ? "object-contain p-1.5" : "object-cover"} />}
          <AvatarFallback className="rounded-none"><Icon className="size-6 text-muted-foreground" /></AvatarFallback>
        </Avatar>
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-medium">{logo ? "Logo" : "Foto de portada"}</p>
          <div className="flex flex-wrap items-center gap-1">
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => fileInput.current?.click()}
              aria-label={(image.url ? "Cambiar " : "Subir ") + label}>
              {busy ? <LoaderCircle className="animate-spin" /> : <Camera />}
              {busy ? "Subiendo…" : image.url ? "Cambiar" : "Subir"}
            </Button>
            {image.url && <Button type="button" size="icon-sm" variant="ghost" aria-label={"Quitar " + label}
              title={"Quitar " + label} disabled={busy} onClick={() => {
                setImage({ url: "", preview: "" });
                setError("");
                onChange();
              }}><X className="text-muted-foreground" /></Button>}
          </div>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}

export function AgencyForm({ config, version, publicada, images, base }: AgencyProfile & { base: string }) {
  const [dirty, setDirty] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [state, submit, pending] = useActionState<SiteState, FormData>(async (prev, form) => {
    const result = await saveAgency(prev, form);
    if (result.success) setDirty(false);
    return result;
  }, {});
  const changes = {
    onChange: () => setDirty(true),
    onBusy: (busy: boolean) => setUploads(n => n + (busy ? 1 : -1))
  };
  return (
    <form onSubmit={event => {
      event.preventDefault();
      if (!dirty || pending || uploads) return;
      const data = new FormData(event.currentTarget);
      startTransition(() => submit(data));
    }}>
      <input type="hidden" name="version" value={version} />
      <Card className="overflow-hidden">
        <fieldset key={version} disabled={pending} className="min-w-0">
          <div className="grid gap-4 border-b bg-muted/20 p-5 @xl:grid-cols-2 @3xl:gap-10">
            <ProfileImage name="logo_url" url={config.logo_url} preview={images.logo} {...changes} />
            <ProfileImage name="imagen_portada_url" url={config.imagen_portada_url ?? ""} preview={images.cover} {...changes} />
          </div>
          <div className="grid divide-y @3xl:grid-cols-2 @3xl:divide-x @3xl:divide-y-0 [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2"
            onChange={changes.onChange}>
            <section className="min-w-0">
              <CardHeader className="p-5">
                <CardTitle className="flex items-center gap-2"><Building2 className="size-5 text-primary" />Perfil público</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 px-5 pb-5">
                <Label><span>Nombre de la inmobiliaria</span>
                  <Input required name="nombre" defaultValue={config.nombre} minLength={2} maxLength={120} />
                </Label>
                <Label><span>Descripción</span>
                  <Textarea name="descripcion" defaultValue={config.descripcion} maxLength={500} rows={4}
                    className="min-h-24 resize-y leading-relaxed @3xl:min-h-28 md:text-sm"
                    placeholder="Contá en qué zonas trabajan y qué servicios ofrecen." />
                </Label>
              </CardContent>
            </section>
            <section className="min-w-0">
              <CardHeader className="p-5">
                <CardTitle className="flex items-center gap-2"><Phone className="size-5 text-primary" />Contacto y ubicación</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 px-5 pb-5 @md:grid-cols-2">
                <Label><span>Teléfono</span><Input name="telefono" type="tel" defaultValue={config.telefono} maxLength={40} /></Label>
                <Label><span>WhatsApp</span><Input name="whatsapp" type="tel" defaultValue={config.whatsapp} placeholder="+54 9 …" maxLength={30} /></Label>
                <Label className="@md:col-span-2"><span>Email</span><Input name="email" type="email" defaultValue={config.email} maxLength={254} /></Label>
                <Label><span>Dirección</span><Input name="direccion" defaultValue={config.direccion} maxLength={200} /></Label>
                <Label><span>Ciudad</span><Input name="ciudad" defaultValue={config.ciudad} maxLength={100} /></Label>
              </CardContent>
            </section>
          </div>
        </fieldset>
        <CardFooter className="flex flex-wrap items-center gap-2 border-t bg-muted/20 p-4">
          <p role="status" className="mr-auto w-full text-sm text-muted-foreground @xl:w-auto">
            {pending ? "Guardando…" : uploads ? "Procesando imágenes…" : state.error ?
              <span className="text-destructive">{state.error}</span> :
              dirty ? "Cambios sin guardar" : state.success ?? (publicada === version ? "Publicado" : "Borrador")}
          </p>
          <SitePreview base={base} version={version} disabled={dirty || pending || uploads > 0} compact />
          <Button type="submit" disabled={!dirty || pending || uploads > 0}><Save />Guardar datos</Button>
        </CardFooter>
      </Card>
    </form>
  );
}

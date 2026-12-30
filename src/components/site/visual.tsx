"use client";
import { useRef, useState, useEffect } from "react";
import { previewSite, uploadImage } from "@/actions/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export async function prepareSiteImage(file: File, name: string, crop = "center") {
  const cover = name === "imagen_portada_url";
  if (file.size > 8000000 || !["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw Error();
  const img = await createImageBitmap(file);
  if (img.width * img.height > 24000000 || Math.min(img.width, img.height) < 24) throw Error();
  const canvas = document.createElement("canvas");
  const ratio = cover ? 16 / 9 : name === "favicon_url" ? 1 : img.width / img.height;
  const w = Math.min(img.width, img.height * ratio),
    h = w / ratio;
  canvas.width = Math.min(w, name.startsWith("imagen_") ? 1600 : 640, ratio * 1200);
  canvas.height = canvas.width / ratio;
  const x = (img.width - w) * (crop === "left" ? 0 : crop === "right" ? 1 : 0.5),
    y = (img.height - h) * (crop === "top" ? 0 : crop === "bottom" ? 1 : 0.5);
  canvas.getContext("2d")!.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);
  img.close();
  const data = canvas.toDataURL("image/webp", 0.82).split(",")[1];
  if (data.length > 900000) throw Error();
  const result = await uploadImage(data);
  return { url: result.url, preview: "data:image/webp;base64," + data, width: canvas.width, height: canvas.height };
}

export function ImageField({ name, onUpload, onBusy }: {
  name: string;
  onUpload: () => void;
  onBusy?: (busy: boolean) => void;
}) {
  const [status, set] = useState(""),
    [crop, choose] = useState("center");
  const cover = name === "imagen_portada_url";
  const label = name === "imagen_movil_url" ? "portada móvil" : name === "imagen_equipo_url" ? "foto del equipo" : cover
    ? "portada"
    : name === "logo_url"
      ? "logo"
      : name === "logo_claro_url"
        ? "logo claro"
        : "ícono";
  return (
    <div className="space-y-2">
      {cover && (
        <NativeSelect aria-label="Recorte de portada" value={crop} onChange={(e) => choose(e.target.value)}>
          {["center", "top", "bottom", "left", "right"].map((v, i) => (
            <NativeSelectOption key={v} value={v}>
              Recorte · {["Centro", "Arriba", "Abajo", "Izquierda", "Derecha"][i]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
      <Label>
        Subir {label}
        <Input
          type="file"
          disabled={status === "Procesando…"}
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const file = e.target.files?.[0],
              form = e.target.form;
            if (!file || !form) return;
            set("Procesando…");
            onBusy?.(true);
            try {
              const result = await prepareSiteImage(file, name, crop);
              (form.elements.namedItem(name) as HTMLInputElement).value = result.url;
              onUpload();
              set("Lista para guardar · " + result.width + " × " + result.height + " px");
            } catch {
              set("Revisá el formato y el tamaño. Probá con una imagen más pequeña.");
            } finally {
              onBusy?.(false);
            }
          }}
        />
      </Label>
      <p className="text-xs text-muted-foreground" role="status">
        {status || "JPG, PNG o WebP · Hasta 8 MB y 24 MP"}
      </p>
    </div>
  );
}
export function SitePreview({ base, version, disabled, compact }: { base: string; version: number; disabled: boolean; compact?: boolean }) {
  const [open, toggle] = useState(false),
    [width, size] = useState(390),
    [status, set] = useState("");
  const ref = useRef<HTMLIFrameElement>(null);
  const origin = new URL(base).origin;
  useEffect(() => {
    if (!open) return;
    let active = true,
      timer: number;
    const receive = async (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || e.origin !== origin || e.data !== "cubiko:ready") return;
      try {
        const payload = await previewSite(version);
        if (!active) return;
        ref.current?.contentWindow?.postMessage({ type: "cubiko:preview", payload }, origin);
        set("");
        timer = window.setTimeout(() => toggle(false), Math.max(0, payload.expires - Date.now()));
      } catch {
        set("La sesión o revisión cambió. Volvé a cargar el editor.");
      }
    };
    window.addEventListener("message", receive);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [open, origin, version]);
  return (
    <div className="space-y-2">
      <Button
        variant="outline"
        type="button"
        disabled={disabled}
        onClick={() => {
          set("Cargando vista previa…");
          toggle(true);
        }}
      >
        Vista previa
      </Button>
      {disabled && !compact && <p className="text-xs">Guardá el borrador para ver la nueva versión.</p>}
      <Dialog open={open} onOpenChange={toggle}>
        <DialogContent className="max-h-[95dvh] sm:max-w-[96vw]">
          <DialogHeader>
            <DialogTitle>Vista previa · Revisión {version}</DialogTitle>
            <DialogDescription>Solo lectura durante cinco minutos.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {[390, 768, 1366].map((n, i) => (
              <Button
                key={n}
                type="button"
                variant={width === n ? "secondary" : "outline"}
                onClick={() => size(n)}
              >
                {["Móvil", "Tablet", "Escritorio"][i]}
              </Button>
            ))}
          </div>
          {status && <p role="status">{status}</p>}
          <div className="overflow-auto rounded-lg border">
            <iframe
              title="Vista previa del sitio"
              ref={ref}
              width={width}
              style={{ width, minWidth: width, height: "65dvh", margin: "auto" }}
              src={origin + "/vista-previa"}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

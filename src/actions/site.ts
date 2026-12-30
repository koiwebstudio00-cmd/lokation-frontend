"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { esAdmin } from "@/lib/permisos";

function revalidateSitePages() {
  revalidatePath("/mi-sitio");
  revalidatePath("/configuracion/inmobiliaria");
}

export type SiteState = { error?: string; success?: string };

const optional = (value: FormDataEntryValue | null) => {
  const text = typeof value === "string" ? value.trim() : "";
  return text || undefined;
};

const schema = z.object({
  nombre: z.string().trim().min(2).max(120),
  descripcion: z.string().trim().max(500),
  telefono: z.string().max(40).optional(),
  email: z.union([z.email().max(254), z.literal("")]),
  direccion: z.string().max(200).optional(),
  ciudad: z.string().max(100).optional(),
  imagen_portada_url: z.union([z.url(), z.literal("")]),
  logo_url: z.url().optional(),
  lema: z.string().trim().max(100),
  color_primario: z.string().regex(/^#[0-9a-fA-F]{6}$/)
});

export async function saveSite(_previous: SiteState, formData: FormData): Promise<SiteState> {
  const me = await getCurrentUser();
  if (!me || !esAdmin(me.rol)) return { error: "No tenés permiso para editar el sitio." };
  const intent = formData.get("intent");
  const version = Number(formData.get("version"));
  if (intent === "restore") {
    try {
      await apiFetch("/v1/tenants/current/site", {
        method: "PUT",
        body: { accion: "restaurar", version, origen: Number(formData.get("origen")) }
      });
      revalidateSitePages();
      return { success: "Revisión restaurada como borrador." };
    } catch (e) {
      return { error: e instanceof ApiError ? e.message : "No pudimos restaurar la revisión." };
    }
  }
  if (intent === "unpublish") {
    try {
      await apiFetch("/v1/tenants/current/site", { method: "PUT", body: { version, accion: "retirar" } });
      revalidateSitePages();
      return { success: "Sitio retirado de la web." };
    } catch (error) {
      return { error: error instanceof ApiError ? error.message : "No pudimos retirar el sitio." };
    }
  }
  const parsed = schema.safeParse({
    nombre: formData.get("nombre"),
    descripcion: formData.get("descripcion"),
    telefono: String(formData.get("telefono") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim(),
    direccion: String(formData.get("direccion") ?? "").trim(),
    ciudad: String(formData.get("ciudad") ?? "").trim(),
    imagen_portada_url: String(formData.get("imagen_portada_url") ?? "").trim(),
    logo_url: optional(formData.get("logo_url")),
    lema: String(formData.get("lema") ?? "").trim(),
    color_primario: formData.get("color_primario")
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { nombre, logo_url, ...fields } = parsed.data;
  try {
    if (intent === "custom") {
      if (fields.descripcion.length < 30) return { error: "La descripción necesita al menos 30 caracteres." };
      await apiFetch("/v1/tenants/current", {
        method: "PATCH",
        body: {
          nombre,
          logo_url: logo_url ?? null,
          config_sitio: fields
        }
      });
    } else {
      const accion = intent === "publish" ? "publicar" : "guardar";
      const config = {
        ...fields,
        nombre,
        logo_url: logo_url ?? "",
        logo_claro_url: formData.get("logo_claro_url"),
        favicon_url: formData.get("favicon_url"),
        tipografia: formData.get("tipografia"),
        plantilla: formData.get("plantilla"),
        contacto: formData.get("contacto"),
        ...Object.fromEntries(
          ["whatsapp", "ubicacion", "saludo", "logo_alt", "portada_alt", "seo_titulo", "seo_descripcion"].map(
            (k) => [k, formData.get(k) ?? ""]
          )
        ),
        mapas: formData.has("mapas"),
        martina: formData.has("martina"),
        inicio: JSON.parse(String(formData.get("inicio"))) as unknown
      };
      await apiFetch("/v1/tenants/current/site", { method: "PUT", body: { version, accion, config } });
    }
    revalidateSitePages();
    return {
      success:
        intent === "publish"
          ? "Sitio publicado."
          : intent === "custom"
            ? "Información guardada."
            : "Borrador guardado."
    };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos guardar el sitio." };
  }
}

export async function uploadImage(data: string) {
  return apiFetch<{ url: string }>("/v1/tenants/current/site/media", { method: "POST", body: { data } });
}
export async function previewSite(version: number) {
  return apiFetch<{ expires: number; version: number }>("/v1/tenants/current/site/preview", {
    query: { version }
  });
}

export async function chooseWebsiteMode(_previous: SiteState, formData: FormData): Promise<SiteState> {
  const me = await getCurrentUser();
  if (!me || !esAdmin(me.rol)) return { error: "No tenés permiso para configurar el sitio." };
  const mode = z.enum(["managed", "custom"]).safeParse(formData.get("mode"));
  if (!mode.success) return { error: "Elegí una opción válida." };
  try {
    await apiFetch("/v1/tenants/current", { method: "PATCH", body: { website_mode: mode.data } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos guardar tu elección." };
  }
  revalidatePath("/mi-sitio");
  redirect("/mi-sitio");
}

const profileFields = [
  "nombre", "descripcion", "email", "telefono", "whatsapp", "direccion", "ciudad",
  "logo_url", "imagen_portada_url"
];

export async function saveAgency(_previous: SiteState, data: FormData): Promise<SiteState> {
  const me = await getCurrentUser();
  if (!me || !esAdmin(me.rol)) return { error: "No tenés permiso para cambiar los datos de la inmobiliaria." };
  const perfil = Object.fromEntries(profileFields.map(key => [key, String(data.get(key) ?? "").trim()]));
  perfil.whatsapp = perfil.whatsapp.replace(/[ ()-]/g, "");
  if (perfil.whatsapp && !/^[+]?[1-9][0-9]{7,14}$/.test(perfil.whatsapp))
    return { error: "Ingresá el WhatsApp con código de país y entre 8 y 15 dígitos." };
  try {
    await apiFetch("/v1/tenants/current/site", {
      method: "PUT",
      body: { accion: "perfil", version: Number(data.get("version")), perfil }
    });
    revalidateSitePages();
    return { success: "Datos guardados como borrador." };
  } catch (e) {
    return { error: e instanceof ApiError ? e.message : "No pudimos guardar los datos de la inmobiliaria." };
  }
}

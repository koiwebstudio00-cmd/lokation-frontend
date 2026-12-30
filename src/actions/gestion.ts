"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiError } from "@/lib/api";
import type { Canales, Ejemplo, Reglas } from "@/lib/gestion";

function fallo(e: unknown) {
  if (!(e instanceof ApiError)) throw e;
  return { error: e.details[0]?.message ?? e.message };
}

export async function calcularEjemplo(body: Reglas) {
  try {
    return { ejemplo: await apiFetch<Ejemplo>("/v1/crm/gestion/ejemplo", { method: "POST", body }) };
  } catch (e) { return fallo(e); }
}

export async function guardarGestion(version: number, reglas: Reglas) {
  try {
    await apiFetch("/v1/crm/gestion", { method: "PUT", body: { version, reglas } });
    revalidatePath("/configuracion/gestion-comercial");
    revalidatePath("/consultas");
    return { ok: true };
  } catch (e) { return fallo(e); }
}

export async function guardarCanales(body: Canales, usuario?: string) {
  try {
    const ruta = usuario ? "equipo/" + encodeURIComponent(usuario) : "mios";
    await apiFetch("/v1/crm/avisos/" + ruta, { method: "PUT", body });
    revalidatePath(usuario ? "/equipo" : "/cuenta");
    return { ok: true };
  } catch (e) { return fallo(e); }
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api";

// Avisos push (PWA). El navegador arma la suscripción (pushManager.subscribe) y
// la manda acá; el navegador nunca habla directo con la API. Todas devuelven el
// mensaje de error o null.

const suscripcionSchema = z.object({
  endpoint: z.string().url().max(2000).startsWith("https://"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
  etiqueta: z.string().trim().max(60).nullable().optional(),
});
export type SuscripcionInput = z.infer<typeof suscripcionSchema>;

function mensaje(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

/** Registra este dispositivo; la API prende los avisos de la persona. */
export async function activarPushEnDispositivo(sub: SuscripcionInput): Promise<string | null> {
  const parsed = suscripcionSchema.safeParse(sub);
  if (!parsed.success) return "El navegador devolvió una suscripción inválida.";
  try {
    await apiFetch("/v1/push/dispositivos", { method: "POST", body: parsed.data });
  } catch (error) {
    return mensaje(error, "No pudimos activar los avisos. Probá de nuevo.");
  }
  revalidatePath("/perfil");
  return null;
}

export async function cambiarAvisosPush(push: boolean): Promise<string | null> {
  try {
    await apiFetch("/v1/push/preferencias", { method: "PATCH", body: { push } });
  } catch (error) {
    return mensaje(error, "No pudimos guardar el cambio.");
  }
  revalidatePath("/perfil");
  return null;
}

export async function quitarDispositivo(id: string): Promise<string | null> {
  if (!z.string().uuid().safeParse(id).success) return "Dispositivo inválido.";
  try {
    await apiFetch(`/v1/push/dispositivos/${id}`, { method: "DELETE" });
  } catch (error) {
    return mensaje(error, "No pudimos quitar el dispositivo.");
  }
  revalidatePath("/perfil");
  return null;
}

export async function enviarAvisoDePrueba(): Promise<string | null> {
  try {
    await apiFetch("/v1/push/prueba", { method: "POST", body: {} });
  } catch (error) {
    return mensaje(error, "No pudimos mandar el aviso de prueba.");
  }
  return null;
}

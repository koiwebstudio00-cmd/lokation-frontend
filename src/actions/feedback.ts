"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";
import type { FeedbackEstado, FeedbackTipo } from "@/lib/types";

/**
 * Acciones de Sugerencias y reportes (canal de soporte con Koi). El navegador
 * nunca habla con la API: pasa por estas Server Actions, que reenvían la
 * sesión. Los adjuntos usan el mismo flujo de 3 pasos que las fotos de
 * propiedad (presign → PUT directo al almacenamiento de la API → confirm).
 */

const BASE = "/sugerencias-y-reportes";

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function revalidar(id?: string) {
  revalidatePath(BASE);
  if (id) revalidatePath(`${BASE}/${id}`);
}

export interface PresignedUpload {
  storage_key: string;
  upload_url: string;
}

export async function crearFeedback(input: {
  tipo: FeedbackTipo;
  titulo: string;
  descripcion: string;
  url_contexto?: string;
  user_agent?: string;
}): Promise<{ id?: string; error?: string }> {
  try {
    const { item } = await apiFetch<{ item: { id: string } }>("/v1/feedback", {
      method: "POST",
      body: {
        tipo: input.tipo,
        titulo: input.titulo,
        descripcion: input.descripcion,
        ...(input.url_contexto ? { url_contexto: input.url_contexto } : {}),
        ...(input.user_agent ? { user_agent: input.user_agent } : {}),
      },
    });
    revalidar();
    return { id: item.id };
  } catch (error) {
    return { error: message(error, "No pudimos publicar. Probá de nuevo.") };
  }
}

/** Solo quien publicó, y solo para darla por resuelta. El resto lo cambia Koi. */
export async function marcarResuelta(id: string): Promise<string | null> {
  try {
    await apiFetch(`/v1/feedback/${id}`, { method: "PATCH", body: { estado: "resuelta" satisfies FeedbackEstado } });
  } catch (error) {
    return message(error, "No se pudo cambiar el estado.");
  }
  revalidar(id);
  return null;
}

export async function agregarComentario(id: string, cuerpo: string): Promise<string | null> {
  try {
    await apiFetch(`/v1/feedback/${id}/comentarios`, { method: "POST", body: { cuerpo } });
  } catch (error) {
    return message(error, "No se pudo enviar la respuesta.");
  }
  revalidar(id);
  return null;
}

export async function borrarComentario(comentarioId: string, feedbackId: string): Promise<string | null> {
  try {
    await apiFetch(`/v1/feedback/comentarios/${comentarioId}`, { method: "DELETE" });
  } catch (error) {
    return message(error, "No se pudo borrar la respuesta.");
  }
  revalidar(feedbackId);
  return null;
}

/** Pide `count` URLs firmadas para subir capturas. */
export async function presignAdjuntos(
  feedbackId: string,
  count: number
): Promise<{ uploads?: PresignedUpload[]; error?: string }> {
  try {
    const { uploads } = await apiFetch<{ uploads: PresignedUpload[] }>(
      `/v1/feedback/${feedbackId}/adjuntos/presign`,
      { method: "POST", body: { count } }
    );
    return { uploads };
  } catch (error) {
    return { error: message(error, "No pudimos preparar la subida de imágenes.") };
  }
}

/** Registra en la base las imágenes que ya se subieron. */
export async function confirmAdjuntos(
  feedbackId: string,
  keys: string[]
): Promise<{ ok: number; error?: string }> {
  if (keys.length === 0) return { ok: 0 };
  try {
    const { adjuntos } = await apiFetch<{ adjuntos: unknown[] }>(
      `/v1/feedback/${feedbackId}/adjuntos/confirm`,
      { method: "POST", body: { keys } }
    );
    revalidar(feedbackId);
    return { ok: adjuntos.length };
  } catch (error) {
    return { ok: 0, error: message(error, "No pudimos guardar las imágenes.") };
  }
}

export async function borrarAdjunto(adjuntoId: string, feedbackId: string): Promise<string | null> {
  try {
    await apiFetch(`/v1/feedback/adjuntos/${adjuntoId}`, { method: "DELETE" });
  } catch (error) {
    return message(error, "No se pudo eliminar la imagen.");
  }
  revalidar(feedbackId);
  return null;
}

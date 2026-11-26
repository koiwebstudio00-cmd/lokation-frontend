"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";

/**
 * Fotos de una propiedad.
 *
 * La subida es en tres pasos: pedimos URLs firmadas, el navegador manda el
 * archivo directo al endpoint /media/upload de la API (no pasa por Next) y
 * después confirmamos las que llegaron. La URL firmada autoriza la subida sin
 * cookies; el resto de la API sólo se usa a través de estas actions.
 */

export interface PresignedUpload {
  storage_key: string;
  upload_url: string;
}

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

/** Pide `count` URLs firmadas. Devuelve `error` si la API dijo que no. */
export async function presignPhotos(
  propertyId: string,
  count: number
): Promise<{ uploads?: PresignedUpload[]; error?: string }> {
  try {
    const { uploads } = await apiFetch<{ uploads: PresignedUpload[] }>(
      `/v1/properties/${propertyId}/images/presign`,
      { method: "POST", body: { count } }
    );
    return { uploads };
  } catch (error) {
    return { error: message(error, "No pudimos preparar la subida de fotos.") };
  }
}

/** Registra en la base las fotos que ya se subieron. */
export async function confirmPhotos(
  propertyId: string,
  keys: string[]
): Promise<{ ok: number; error?: string }> {
  if (keys.length === 0) return { ok: 0 };
  try {
    const { images } = await apiFetch<{ images: unknown[] }>(
      `/v1/properties/${propertyId}/images/confirm`,
      { method: "POST", body: { keys } }
    );
    revalidatePath("/propiedades");
    revalidatePath("/mis-propiedades");
    revalidatePath(`/propiedades/${propertyId}`);
    return { ok: images.length };
  } catch (error) {
    return { ok: 0, error: message(error, "No pudimos guardar las fotos subidas.") };
  }
}

/** Devuelve el mensaje de error, o null si salió bien. */
export async function setPortada(
  imageId: string,
  propertyId: string
): Promise<string | null> {
  try {
    await apiFetch(`/v1/images/${imageId}/portada`, { method: "PATCH", body: {} });
  } catch (error) {
    return message(error, "No se pudo cambiar la portada.");
  }
  revalidatePath("/propiedades");
  revalidatePath("/mis-propiedades");
  revalidatePath(`/propiedades/${propertyId}`);
  return null;
}

/** Guarda el orden completo de las fotos de una propiedad. */
export async function reorderPhotos(
  propertyId: string,
  ids: string[]
): Promise<string | null> {
  try {
    await apiFetch(`/v1/properties/${propertyId}/images/order`, {
      method: "PATCH",
      body: { ids },
    });
  } catch (error) {
    return message(error, "No se pudo guardar el orden de las fotos.");
  }
  revalidatePath("/propiedades");
  revalidatePath("/mis-propiedades");
  revalidatePath(`/propiedades/${propertyId}`);
  revalidatePath(`/propiedades/${propertyId}/editar`);
  return null;
}

/**
 * Borra la foto. La API borra también el archivo y, si era la portada,
 * promueve la siguiente.
 */
export async function deletePhoto(
  imageId: string,
  propertyId: string
): Promise<string | null> {
  try {
    await apiFetch(`/v1/images/${imageId}`, { method: "DELETE" });
  } catch (error) {
    return message(error, "No se pudo eliminar la foto.");
  }
  revalidatePath("/propiedades");
  revalidatePath("/mis-propiedades");
  revalidatePath(`/propiedades/${propertyId}`);
  return null;
}

"use client";

import { confirmPhotos, presignPhotos } from "@/actions/images";
import { resizeImage } from "@/lib/resize-image";

/**
 * Sube fotos al almacenamiento de la API con URLs firmadas.
 *
 * 1. Le pedimos a la API una URL firmada por foto.
 * 2. El navegador manda cada archivo directo a /media/upload. Es el único lugar
 *    donde el front habla con la API sin pasar por Next: la firma de la URL
 *    autoriza la subida, así que no hacen falta cookies.
 * 3. Confirmamos las que llegaron. La API asigna orden y portada.
 *
 * Si una foto falla, las demás siguen: se confirman solo las subidas.
 */

export async function uploadPropertyPhotos(
  propertyId: string,
  files: File[]
): Promise<{ ok: number; failed: number; error?: string }> {
  if (files.length === 0) return { ok: 0, failed: 0 };

  const { uploads, error } = await presignPhotos(propertyId, files.length);
  if (!uploads) return { ok: 0, failed: files.length, error };

  const subidas: string[] = [];
  let failed = 0;

  // En serie: son fotos grandes desde el celular y no queremos saturar la red.
  for (const [i, file] of files.entries()) {
    const slot = uploads[i];
    if (!slot) {
      failed++;
      continue;
    }
    try {
      const blob = await resizeImage(file);
      const res = await fetch(slot.upload_url, {
        method: "PUT",
        headers: { "Content-Type": "image/webp" },
        body: blob,
      });
      if (!res.ok) throw new Error(`La subida respondió ${res.status}`);
      subidas.push(slot.storage_key);
    } catch {
      failed++;
    }
  }

  const confirmed = await confirmPhotos(propertyId, subidas);
  if (confirmed.error) {
    return { ok: 0, failed: files.length, error: confirmed.error };
  }
  return { ok: confirmed.ok, failed };
}

"use client";

import { confirmAdjuntos, presignAdjuntos } from "@/actions/feedback";
import { resizeImage } from "@/lib/resize-image";

/**
 * Sube imágenes de un reporte de error con URLs firmadas. Mismo flujo que
 * `upload-photos.ts`: pedimos URLs, el navegador manda cada archivo directo a
 * /media/upload de la API, y confirmamos.
 */

export async function uploadAttachments(
  feedbackId: string,
  files: File[]
): Promise<{ ok: number; failed: number; error?: string }> {
  if (files.length === 0) return { ok: 0, failed: 0 };

  const { uploads, error } = await presignAdjuntos(feedbackId, files.length);
  if (!uploads) return { ok: 0, failed: files.length, error };

  const subidas: string[] = [];
  let failed = 0;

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

  const confirmed = await confirmAdjuntos(feedbackId, subidas);
  if (confirmed.error) {
    return { ok: 0, failed: files.length, error: confirmed.error };
  }
  return { ok: confirmed.ok, failed };
}

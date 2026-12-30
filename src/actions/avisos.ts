"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apiFetch } from "@/lib/api";

/** Cierra un aviso fijo de Cubiko para la persona de la sesión. Devuelve si se pudo. */
export async function cerrarAvisoFijo(id: string): Promise<boolean> {
  try {
    await apiFetch(`/v1/avisos-fijos/${z.string().uuid().parse(id)}/cerrar`, { method: "POST", body: {} });
  } catch {
    return false;
  }
  revalidatePath("/", "layout");
  return true;
}

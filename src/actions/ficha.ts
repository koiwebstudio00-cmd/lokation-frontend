"use server";

import { revalidatePath } from "next/cache";
import { apiFetch, ApiError } from "@/lib/api";
import type { ValorFicha } from "@/lib/queries";

export async function corregirFicha(id:string, body:{campo:string; valor:ValorFicha; version:number;
  motivo:string; busqueda_id:string|null; accion:"corregir"|"liberar"}) {
  try {
    await apiFetch(`/v1/leads/${encodeURIComponent(id)}/ficha`,{method:"PATCH",body});
  } catch (error) {
    return error instanceof ApiError ? error.message : "No se pudo guardar la corrección.";
  }
  revalidatePath("/consultas");
  revalidatePath(`/consultas/${id}`);
  revalidatePath(`/consultas/${id}/ficha`);
  return null;
}

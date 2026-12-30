"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api";

const uuid = z.string().uuid();
const message = (error: unknown, fallback: string) => error instanceof ApiError ? error.message : fallback;

/** Autorización para que el navegador suba el PDF directo al servidor. */
export async function prepareImport(info: { name: string; size: number }): Promise<{ url?: string; token?: string; error?: string }> {
  try { return await apiFetch<{ url: string; token: string }>("/v1/rental-imports/upload-ticket", { method: "POST", body: info }); }
  catch (error) { return { error: message(error, "No pudimos autorizar la carga.") }; }
}

async function change(id: string, path: string, method: "POST" | "DELETE", fallback: string, body?: object): Promise<{ error?: string }> {
  if (!uuid.safeParse(id).success) return { error: "El contrato no es válido." };
  try { await apiFetch(`/v1/rental-imports/${id}${path}`, { method, body }); }
  catch (error) { return { error: message(error, fallback) }; }
  revalidatePath("/alquileres", "layout");
  return {};
}
export async function retryImport(id: string) { return change(id, "/retry", "POST", "No pudimos volver a leerlo."); }
export async function discardImport(id: string) { return change(id, "", "DELETE", "No pudimos descartarlo."); }
/** Agrega el PDF a los documentos de un contrato que ya estaba registrado y abre su ficha. */
export async function attachImport(id: string, contractId: string): Promise<{ error?: string }> {
  if (!uuid.safeParse(contractId).success) return { error: "El contrato no es válido." };
  const result = await change(id, "/attach", "POST", "No pudimos agregar el PDF al contrato.", { contract_id: contractId });
  if (result.error) return result;
  redirect(`/alquileres/contratos/${contractId}?tab=documentos`);
}

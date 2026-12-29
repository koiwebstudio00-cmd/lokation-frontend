"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";

export async function pedirDatos(): Promise<{ error?: string }> {
  try { await apiFetch("/v1/cuenta/datos", { method: "POST" }); }
  catch (error) { return { error: error instanceof ApiError ? error.message : "No pudimos registrar el pedido. Probá de nuevo." }; }
  revalidatePath("/cuenta");
  return {};
}

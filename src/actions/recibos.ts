"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";

export type ReceiptSettingsState = { error?: string; saved?: boolean };

/** Razón social y CUIT que salen en los recibos de alquiler. */
export async function saveReceiptSettings(_prev: ReceiptSettingsState, form: FormData): Promise<ReceiptSettingsState> {
  try {
    await apiFetch("/v1/rental-receipt-settings", { method: "PUT",
      body: { razon_social: String(form.get("razon_social") ?? ""), cuit: String(form.get("cuit") ?? "") } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.details?.[0]?.message ?? error.message : "No pudimos guardar los datos." };
  }
  revalidatePath("/configuracion/recibos");
  return { saved: true };
}

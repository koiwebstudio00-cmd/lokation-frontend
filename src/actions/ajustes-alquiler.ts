"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api";

const items = z.array(z.object({
  contract_id: z.string().uuid(), period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  amount: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/),
})).min(1).max(100);
export type AdjustmentResult = { contract_id: string; ok: boolean; issued?: number; error?: string };

/** Confirma uno o varios ajustes. Cada contrato informa si se guardó o qué lo impidió. */
export async function confirmAdjustments(input: z.infer<typeof items>): Promise<{ results?: AdjustmentResult[]; error?: string }> {
  const parsed = items.safeParse(input);
  if (!parsed.success) return { error: "Revisá los importes." };
  try {
    const { results } = await apiFetch<{ results: AdjustmentResult[] }>("/v1/rental-adjustments/confirm", { method: "POST", body: { items: parsed.data } });
    revalidatePath("/alquileres", "layout");
    return { results };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos confirmar los ajustes." };
  }
}

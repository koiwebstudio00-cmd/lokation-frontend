"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api";

export type ChargeState = { error?: string; success?: string };
const uuid = z.string().uuid();
const amount = z.string().regex(/^\d{1,12}(\.\d{1,2})?$/);

export async function createRentalCharge(contractId: string, _previous: ChargeState, data: FormData): Promise<ChargeState> {
  if (!uuid.safeParse(contractId).success) return { error: "Contrato inválido." };
  const parsed = z.object({ concept:z.string().trim().min(1).max(80), amount, period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }).safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: "Completá el concepto, el período y el importe." };
  try {
    const result = await apiFetch<{ created: boolean }>(`/v1/rental-contracts/${contractId}/charges`, {
      method: "POST", body: parsed.data
    });
    revalidatePath(`/alquileres/contratos/${contractId}`);
    return { success: result.created ? "Cargo generado." : "El cargo de ese período ya existía." };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos generar el cargo." };
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";

async function pedir(ruta: string, body?: object): Promise<{ error?: string }> {
  try { await apiFetch(ruta, { method: "POST", body }); }
  catch (error) { return { error: error instanceof ApiError ? error.message : "No pudimos registrar el pedido. Probá de nuevo." }; }
  revalidatePath("/", "layout");
  return {};
}
export const darSoporte = async (horas: number) => pedir("/v1/cuenta/soporte", { horas });
export const cortarSoporte = async () => pedir("/v1/cuenta/soporte/cortar");
export const pedirDatos = async () => pedir("/v1/cuenta/datos");
export const pedirPlan = async (id: string) => pedir("/v1/cuenta/pedido-plan", { plan_id: id });

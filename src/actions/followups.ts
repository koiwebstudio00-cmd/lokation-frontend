"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { esAdmin } from "@/lib/permisos";

export type FollowupSettingsState = {
  error?: string;
  success?: string;
};

async function onlyAdmin() {
  const me = await getCurrentUser();
  return Boolean(me && esAdmin(me.rol));
}

const messageSchema = z
  .string()
  .trim()
  .min(1, "Los mensajes no pueden quedar vacíos.")
  .max(1000, "Cada mensaje puede tener hasta 1000 caracteres.");

export async function saveFollowupSettings(
  _previous: FollowupSettingsState,
  formData: FormData
): Promise<FollowupSettingsState> {
  if (!(await onlyAdmin())) return { error: "No tenés permiso para hacer esto." };

  const parsed = z
    .object({
      firstMessage: messageSchema,
      secondMessage: messageSchema
    })
    .safeParse({
      firstMessage: formData.get("first_message"),
      secondMessage: formData.get("second_message")
    });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  try {
    await apiFetch("/v1/tenants/current", {
      method: "PATCH",
      body: {
        seguimiento_activo: formData.get("enabled") === "on",
        seguimiento_mensaje_1: parsed.data.firstMessage,
        seguimiento_mensaje_2: parsed.data.secondMessage
      }
    });
    revalidatePath("/whatsapp/ajustes-agente");
    return { success: "Configuración de seguimiento guardada." };
  } catch (error) {
    return {
      error: error instanceof ApiError
        ? error.message
        : "No pudimos guardar la configuración. Intentá de nuevo."
    };
  }
}

export async function setAgentEnabled(enabled: boolean): Promise<string | null> {
  if (!(await onlyAdmin())) return "No tenés permiso para hacer esto.";
  try {
    await apiFetch("/v1/tenants/current", {
      method: "PATCH",
      body: { agente_activo: enabled }
    });
    revalidatePath("/whatsapp/ajustes-agente");
    return null;
  } catch (error) {
    return error instanceof ApiError
      ? error.message
      : "No pudimos cambiar el estado del agente. Intentá de nuevo.";
  }
}

export async function saveAgentConfig(
  _previous: FollowupSettingsState,
  formData: FormData
): Promise<FollowupSettingsState> {
  if (!(await onlyAdmin())) return { error: "No tenés permiso para hacer esto." };
  const texto = (max: number) => z.string().trim().max(max, `Usá hasta ${max} caracteres.`).optional();
  const parsed = z.object({
    nombre: texto(40), presentacion: texto(160), quien_atiende: texto(60), ciudad: texto(100), tono: texto(300),
    faq: texto(4000), reglas_catalogo: texto(2000), instructions: texto(6000),
    model: z.string().trim().regex(/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/, "Ingresá un identificador de modelo OpenAI válido.").optional(),
    plantilla_novedades: z.string().regex(/^[a-z0-9_]{1,128}$/, "Nombre de plantilla inválido.").optional(),
    idioma_plantilla: z.string().regex(/^[a-z]{2,3}(?:_[A-Z]{2})?$/, "Código de idioma inválido.").optional()
  }).safeParse(Object.fromEntries([...formData].filter(([, valor]) => typeof valor === "string" && valor.trim())));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  try {
    await apiFetch("/v1/tenants/current", {
      method: "PATCH", body: { agent_config: parsed.data }
    });
    revalidatePath("/whatsapp/ajustes-agente");
    return { success: "Configuración del agente guardada." };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos guardar la configuración." };
  }
}

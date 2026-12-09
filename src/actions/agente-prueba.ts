"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";
export interface RespuestaAgente {
  mensajes?: string[];
  error?: string;
}

export type TurnoPrueba = { rol: "lead" | "agente" | "sistema"; texto: string };

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

export async function enviarMensajeAgente(input:{sessionId:string;mensaje:string;operacion:string}):Promise<RespuestaAgente>{
  try {
    const res=await apiFetch<RespuestaAgente>("/v1/martina/simulaciones/"+encodeURIComponent(input.sessionId),{
      method:"POST",body:{texto:input.mensaje,operacion:input.operacion}});
    revalidatePath("/probar-agente");
    return res;
  } catch(error){return {error:message(error,"No se pudo completar la simulación.")};}
}

/** Carga el historial de una conversación de prueba (por el lead). */
export async function cargarConversacionPrueba(
  leadId: string
): Promise<{ turnos: TurnoPrueba[]; error?: string }> {
  try {
    return await apiFetch<{turnos:TurnoPrueba[]}>("/v1/martina/simulaciones/"+encodeURIComponent(leadId));
  } catch (error) {
    return { turnos: [], error: message(error, "No pudimos cargar la conversación.") };
  }
}

/** Borra una conversación de prueba (reusa el delete de leads; solo admin). */
export async function borrarConversacionPrueba(leadId: string): Promise<string | null> {
  try {
    await apiFetch("/v1/martina/simulaciones/"+encodeURIComponent(leadId), { method: "DELETE" });
  } catch (error) {
    return message(error, "No se pudo borrar la conversación.");
  }
  revalidatePath("/probar-agente");
  return null;
}

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";
import type { PlantillaChat, Usos } from "@/lib/plantillas";

const PATH = "/whatsapp/plantillas";
const mensaje = (error: unknown, otro: string) => error instanceof ApiError ? error.details[0]?.message ?? error.message : otro;
type Contenido = { texto: string; ejemplos: Record<string, string>; botones: string[] };

export async function crearPlantilla(datos: Contenido & { nombre: string; idioma: string; categoria: string }): Promise<{ error: string }> {
  let id: string;
  try { ({ id } = await apiFetch<{ id: string }>("/v1/whatsapp-templates", { method: "POST", body: datos })); }
  catch (error) { return { error: mensaje(error, "No pudimos enviarla a Meta. Actualizá la lista antes de repetir.") }; }
  revalidatePath(PATH);
  redirect(`${PATH}/${id}`);
}
async function cambiar(id: string, method: "PATCH" | "DELETE", body?: Contenido): Promise<{ error?: string }> {
  try { await apiFetch(`/v1/whatsapp-templates/${encodeURIComponent(id)}`, { method, body }); }
  catch (error) { return { error: mensaje(error, "No pudimos guardar el cambio en Meta. Actualizá antes de repetir.") }; }
  revalidatePath(PATH, "layout");
  return {};
}
export async function editarPlantilla(id: string, datos: Contenido) { return cambiar(id, "PATCH", datos); }
export async function eliminarPlantilla(id: string): Promise<{ error?: string }> {
  const resultado = await cambiar(id, "DELETE");
  if (resultado.error) return resultado;
  redirect(PATH);
}
export async function guardarUsos(usos: Usos): Promise<{ error?: string }> {
  try { await apiFetch("/v1/whatsapp-templates/usos", { method: "PUT", body: usos }); }
  catch (error) { return { error: mensaje(error, "No pudimos guardar los envíos automáticos.") }; }
  revalidatePath(PATH, "layout");
  return {};
}
export async function plantillasDelChat(chat: string): Promise<{ data?: PlantillaChat[]; error?: string }> {
  try { return await apiFetch<{ data: PlantillaChat[] }>(`/v1/conversations/${encodeURIComponent(chat)}/templates`); }
  catch (error) { return { error: mensaje(error, "No pudimos cargar las plantillas.") }; }
}
export async function enviarPlantilla(chat: string, lead: string, envio: { plantilla_id: string; valores: Record<string, string>; operacion_id: string; asignacion_id: string | null }): Promise<string | null> {
  try { await apiFetch(`/v1/conversations/${encodeURIComponent(chat)}/templates`, { method: "POST", body: envio }); }
  catch (error) { return mensaje(error, "No pudimos confirmar el envío. Podés volver a intentar."); }
  revalidatePath(`/consultas/${lead}`);
  revalidatePath("/consultas");
  return null;
}

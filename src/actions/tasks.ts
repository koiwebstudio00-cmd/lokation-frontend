"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";
import type { EstadoTarea } from "@/lib/tareas";

const mensaje = (error: unknown, otro: string) => error instanceof ApiError ? error.details[0]?.message ?? error.message : otro;
// Las tareas se ven en el menú, en Inicio, en las consultas y en las propiedades.
const actualizar = () => revalidatePath("/", "layout");

export async function saveTask(id: string | null, form: FormData): Promise<{ error?: string }> {
  const body = {
    ...(form.has("leadId") && { leadId: form.get("leadId") || null }),
    title: form.get("title"), description: form.get("description") ?? "", assignedToId: form.get("assignedToId"),
    priority: form.get("priority"), dueDate: form.get("dueDate") || null, propertyId: form.get("propertyId") || null
  };
  try { await apiFetch(id ? `/v1/tasks/${encodeURIComponent(id)}` : "/v1/tasks", { method: id ? "PATCH" : "POST", body }); }
  catch (error) { return { error: mensaje(error, "No pudimos guardar la tarea.") }; }
  actualizar();
  return {};
}
export async function changeTaskStatus(id: string, status: EstadoTarea): Promise<{ error?: string }> {
  try { await apiFetch(`/v1/tasks/${encodeURIComponent(id)}`, { method: "PATCH", body: { status } }); }
  catch (error) { return { error: mensaje(error, "No pudimos actualizar la tarea.") }; }
  actualizar();
  return {};
}
/** Deja registrado a quién se le pasó. El mensaje lo manda la persona desde su WhatsApp. */
export async function registrarEnvio(id: string, contacto: { nombre: string; telefono: string | null }): Promise<{ error?: string }> {
  try { await apiFetch(`/v1/tasks/${encodeURIComponent(id)}/compartir`, { method: "POST", body: contacto }); }
  catch (error) { return { error: mensaje(error, "No pudimos registrar a quién se la pasaste.") }; }
  actualizar();
  return {};
}

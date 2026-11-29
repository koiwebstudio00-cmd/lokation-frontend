"use server";

import { revalidatePath } from "next/cache";
import { clientRoles } from "@/lib/clients";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api";

export type RentalPersonState = { error?: string; success?: string };

const schema = z.object({
  nombre: z.string().trim().min(1, "Ingresá un nombre.").max(200),
  email: z.union([z.literal(""), z.string().trim().email("Email inválido.").max(320)]),
  telefono: z.string().trim().max(50),
  roles: z.array(z.enum(clientRoles))
    .min(1, "Elegí al menos un rol.")
});

export async function saveRentalPerson(id: string | null, _previous: RentalPersonState, formData: FormData): Promise<RentalPersonState> {
  const parsed = schema.safeParse({
    nombre: formData.get("nombre"), email: formData.get("email"),
    telefono: formData.get("telefono"), roles: formData.getAll("roles")
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (id && !z.string().uuid().safeParse(id).success) return { error: "La persona no es válida." };
  try {
    await apiFetch(id ? `/v1/clients/${id}` : "/v1/clients", {
      method: id ? "PATCH" : "POST", body: parsed.data
    });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos guardar la persona." };
  }
  revalidatePath("/clientes");
  if (id) revalidatePath(`/clientes/${id}`);
  revalidatePath("/alquileres/personas");
  if (id) revalidatePath(`/alquileres/personas/${id}`);
  return { success: id ? "Datos actualizados." : "Cliente agregado." };
}

/** CUIT/CUIL con dígito verificador (misma regla que el backend). */
function validCuit(digits: string) {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false;
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const check = 11 - (weights.reduce((sum, w, i) => sum + w * Number(digits[i]), 0) % 11);
  return (check === 11 ? 0 : check) === Number(digits[10]);
}

const newPersonSchema = z.object({
  nombre: z.string().trim().min(1, "Ingresá el nombre.").max(200),
  dni: z.string().trim().max(20),
  cuit: z.string().trim().max(20),
  email: z.union([z.literal(""), z.string().trim().email("Revisá el email.").max(320)]),
  telefono: z.string().trim().max(50),
  roles: z.array(z.enum(["inquilino", "propietario", "garante"])).min(1, "Elegí al menos un rol."),
});
export type NewPersonErrors = Partial<Record<"nombre" | "dni" | "cuit" | "email" | "telefono" | "roles" | "form", string>>;

/**
 * Nueva persona desde Alquileres → Personas (plan §6.8): alta con nombre,
 * contacto y rol, y DNI/CUIT en su ficha administrativa.
 */
export async function createPersona(input: z.input<typeof newPersonSchema>): Promise<{ id?: string; errors?: NewPersonErrors }> {
  const parsed = newPersonSchema.safeParse(input);
  if (!parsed.success) {
    const errors: NewPersonErrors = {};
    for (const issue of parsed.error.issues) errors[(issue.path[0] as keyof NewPersonErrors) ?? "form"] ??= issue.message;
    return { errors };
  }
  const data = parsed.data;
  const dni = data.dni.replace(/\D/g, "");
  const cuit = data.cuit.replace(/\D/g, "");
  if (data.dni && !/^\d{7,8}$/.test(dni)) return { errors: { dni: "El DNI tiene 7 u 8 dígitos." } };
  if (data.cuit && !validCuit(cuit)) return { errors: { cuit: "CUIT/CUIL inválido. Revisá los 11 dígitos y el dígito verificador." } };
  let id: string;
  try {
    ({ person: { id } } = await apiFetch<{ person: { id: string } }>("/v1/clients", { method: "POST",
      body: { nombre: data.nombre, email: data.email, telefono: data.telefono, roles: data.roles } }));
  } catch (error) {
    return { errors: { form: error instanceof ApiError ? error.message : "No pudimos crear la persona." } };
  }
  if (dni || cuit) {
    try {
      await apiFetch(`/v1/fichas/clientes/${id}`, { method: "PUT", body: { dni: dni || null, cuit: cuit || null, whatsapp: null,
        same_phone: false, modalidad: null, entidad: null, titular: null, cuenta: null } });
    } catch {
      // La persona ya existe: se completa el DNI/CUIT desde su ficha.
      revalidatePath("/alquileres/personas");
      return { id, errors: { form: "La persona se creó, pero no pudimos guardar el DNI/CUIT. Completalos en la pestaña Datos." } };
    }
  }
  revalidatePath("/alquileres/personas");
  revalidatePath("/clientes");
  return { id };
}

/** Supresión de datos personales (plan §8.2, solo Admin). */
export async function suppressPersona(id: string, reason: string): Promise<{ error?: string }> {
  if (!z.string().uuid().safeParse(id).success) return { error: "La persona no es válida." };
  if (reason.trim().length < 5) return { error: "Contá el motivo en al menos 5 caracteres." };
  try {
    await apiFetch(`/v1/clients/${id}/suppress`, { method: "POST", body: { reason: reason.trim(), confirm: true } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos suprimir los datos." };
  }
  revalidatePath("/alquileres/personas");
  revalidatePath("/clientes");
  return {};
}

/* ── Eliminar, restaurar y borrar definitivamente (plan 2 §2.2) ───── */

const uuid = z.string().uuid();
const reasonOf = (reason: string) => (reason.trim().length < 5 ? "Contá el motivo en al menos 5 caracteres." : null);
function revalidatePeople(id: string) {
  revalidatePath("/alquileres/personas");
  revalidatePath(`/alquileres/personas/${id}`);
  revalidatePath("/clientes");
}

export async function deletePersona(id: string, reason: string): Promise<{ error?: string }> {
  if (!uuid.safeParse(id).success) return { error: "La persona no es válida." };
  const invalid = reasonOf(reason);
  if (invalid) return { error: invalid };
  try {
    await apiFetch(`/v1/rental-people/${id}`, { method: "DELETE", body: { reason: reason.trim() } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos eliminar a la persona." };
  }
  revalidatePeople(id);
  return {};
}

export async function restorePersona(id: string): Promise<{ error?: string }> {
  if (!uuid.safeParse(id).success) return { error: "La persona no es válida." };
  try {
    await apiFetch(`/v1/rental-people/${id}/restore`, { method: "POST" });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos restaurar a la persona." };
  }
  revalidatePeople(id);
  return {};
}

export async function purgePersona(id: string, reason: string): Promise<{ error?: string }> {
  if (!uuid.safeParse(id).success) return { error: "La persona no es válida." };
  const invalid = reasonOf(reason);
  if (invalid) return { error: invalid };
  try {
    await apiFetch(`/v1/rental-people/${id}/permanent`, { method: "DELETE", body: { reason: reason.trim() } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos borrar a la persona." };
  }
  revalidatePeople(id);
  return {};
}

/* ── Notas internas (plan 2 §3.5) ───────────────────────────────── */

export type PersonNote = { id: string; body: string; createdAt: string; updatedAt: string; authorId: string; author: string };

export async function addPersonNote(personId: string, body: string): Promise<{ error?: string }> {
  if (!uuid.safeParse(personId).success) return { error: "La persona no es válida." };
  if (!body.trim()) return { error: "Escribí la nota." };
  try {
    await apiFetch(`/v1/rental-people/${personId}/notes`, { method: "POST", body: { body: body.trim() } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos guardar la nota." };
  }
  revalidatePath(`/alquileres/personas/${personId}`);
  return {};
}

export async function editPersonNote(personId: string, id: string, body: string): Promise<{ error?: string }> {
  if (!uuid.safeParse(id).success) return { error: "La nota no es válida." };
  if (!body.trim()) return { error: "Escribí la nota." };
  try {
    await apiFetch(`/v1/rental-person-notes/${id}`, { method: "PATCH", body: { body: body.trim() } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos guardar la nota." };
  }
  revalidatePath(`/alquileres/personas/${personId}`);
  return {};
}

export async function deletePersonNote(personId: string, id: string): Promise<{ error?: string }> {
  if (!uuid.safeParse(id).success) return { error: "La nota no es válida." };
  try {
    await apiFetch(`/v1/rental-person-notes/${id}`, { method: "DELETE" });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos eliminar la nota." };
  }
  revalidatePath(`/alquileres/personas/${personId}`);
  return {};
}

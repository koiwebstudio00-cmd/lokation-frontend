"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ApiError, apiFetch } from "@/lib/api";
import { parseAmount } from "@/lib/rental-labels";

export type ContractFormState = { error?: string };

const formSchema = z.object({
  property_id: z.string().uuid("Elegí una propiedad."),
  owner_person_id: z.string().uuid("Elegí un propietario."),
  tenant_person_id: z.string().uuid("Elegí un inquilino."),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresá la fecha de inicio."),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ingresá la fecha de fin."),
  monthly_rent: z.string().regex(/^\d{1,12}(\.\d{1,2})?$/, "Ingresá un importe válido."),
  currency: z.enum(["ARS", "USD"]),
  due_day: z.coerce.number().int().min(1).max(30)
}).refine((input) => input.end_date > input.start_date, {
  message: "La fecha de fin debe ser posterior al inicio."
}).refine((input) => input.owner_person_id !== input.tenant_person_id, {
  message: "Propietario e inquilino deben ser personas distintas."
});

export async function updateRentalContract(id: string, _previous: ContractFormState, formData: FormData): Promise<ContractFormState> {
  if (!z.string().uuid().safeParse(id).success) return { error: "El contrato no es válido." };
  const parsed = formSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    await apiFetch(`/v1/rental-contracts/${id}`, { method: "PATCH", body: parsed.data });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos actualizar el borrador." };
  }
  revalidatePath("/alquileres/contratos");
  revalidatePath(`/alquileres/contratos/${id}`);
  redirect(`/alquileres/contratos/${id}`);
}

export async function transitionRentalContract(id: string, transition: "activate" | "finish",
  _previous: ContractFormState, formData: FormData): Promise<ContractFormState> {
  if (!z.string().uuid().safeParse(id).success) return { error: "El contrato no es válido." };
  const note = z.string().trim().min(5, "Escribí una nota de al menos 5 caracteres.").max(1000)
    .safeParse(formData.get("note"));
  if (!note.success) return { error: note.error.issues[0].message };
  try {
    await apiFetch(`/v1/rental-contracts/${id}/${transition}`, { method: "POST", body: { note: note.data, ...(transition==="finish"?{effective_date:formData.get("effective_date")}:formData.has("situacion")?{situacion:JSON.parse(String(formData.get("situacion")))}:{}) } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos cambiar el estado del contrato." };
  }
  revalidatePath("/alquileres/contratos");
  revalidatePath(`/alquileres/contratos/${id}`);
  if(transition==="finish")redirect("/alquileres/contratos/"+id+"?publicar=1");
  return {};
}

export async function republicarPropiedad(id:string):Promise<ContractFormState>{
  try {await apiFetch("/v1/rental-contracts/"+z.uuid().parse(id)+"/republicar",{method:"POST"});}
  catch(e){return {error:e instanceof Error?e.message:"No se pudo publicar la propiedad."};}
  revalidatePath("/propiedades");
  redirect("/alquileres/contratos/"+id);
}

export async function renewRentalContract(id: string, _previous: ContractFormState, form: FormData): Promise<ContractFormState> {
  let renewedId: string;
  try {
    const result = await apiFetch<{ contract: { id: string } }>(`/v1/rental-contracts/${id}/renovar`, {
      method: "POST", body: { start_date: form.get("inicio"), end_date: form.get("fin") }
    });
    renewedId = result.contract.id;
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos renovar el contrato." };
  }
  revalidatePath("/alquileres/contratos");
  redirect(`/alquileres/contratos/${renewedId}`);
}

/* ── Plan de Alquileres B-1 y B-2: rescindir, eliminar y restaurar. ── */
export type ClosureState = { error?: string; fields?: Record<string, string>; ok?: boolean };

const rescindForm = z.object({
  effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elegí la fecha de la rescisión."),
  terminated_by: z.enum(["inquilino", "propietario", "mutuo"], { message: "Elegí quién rescinde." }),
  reason: z.string().trim().min(5, "Contá el motivo en al menos 5 caracteres.").max(1000),
  penalty_amount: z.string().transform(parseAmount)
    .refine((v) => v !== "invalid", "Ingresá un importe válido, por ejemplo 50.000,00.")
    .optional(),
});

export async function rescindRentalContract(id: string, _previous: ClosureState, form: FormData): Promise<ClosureState> {
  if (!z.string().uuid().safeParse(id).success) return { error: "El contrato no es válido." };
  const parsed = rescindForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, fields: { [String(issue.path[0])]: issue.message } };
  }
  const { penalty_amount, ...body } = parsed.data;
  try {
    await apiFetch(`/v1/rental-contracts/${id}/rescind`, {
      method: "POST",
      body: { ...body, ...(penalty_amount && Number(penalty_amount) > 0 ? { penalty_amount } : {}) },
    });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos rescindir el contrato." };
  }
  revalidatePath("/alquileres", "layout");
  redirect(`/alquileres/contratos/${id}?publicar=1`);
}

export async function deleteRentalDraft(id: string, _previous: ClosureState, form: FormData): Promise<ClosureState> {
  if (!z.string().uuid().safeParse(id).success) return { error: "El contrato no es válido." };
  const reason = z.string().trim().min(5, "Contá el motivo en al menos 5 caracteres.").max(1000).safeParse(form.get("reason"));
  if (!reason.success) return { error: reason.error.issues[0].message, fields: { reason: reason.error.issues[0].message } };
  try {
    await apiFetch(`/v1/rental-contracts/${id}`, { method: "DELETE", body: { reason: reason.data } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos eliminar el borrador." };
  }
  revalidatePath("/alquileres", "layout");
  return { ok: true };
}

/** Plan 2 §2.2: borrado definitivo de un borrador eliminado. Solo Admin. */
export async function purgeRentalDraft(id: string, _previous: ClosureState, form: FormData): Promise<ClosureState> {
  if (!z.string().uuid().safeParse(id).success) return { error: "El contrato no es válido." };
  const reason = z.string().trim().min(5, "Contá el motivo en al menos 5 caracteres.").max(1000).safeParse(form.get("reason"));
  if (!reason.success) return { error: reason.error.issues[0].message, fields: { reason: reason.error.issues[0].message } };
  try {
    await apiFetch(`/v1/rental-contracts/${id}/permanent`, { method: "DELETE", body: { reason: reason.data } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos borrar el borrador." };
  }
  revalidatePath("/alquileres", "layout");
  return { ok: true };
}

export async function restoreRentalDraft(id: string): Promise<ClosureState> {
  if (!z.string().uuid().safeParse(id).success) return { error: "El contrato no es válido." };
  try {
    await apiFetch(`/v1/rental-contracts/${id}/restore`, { method: "POST" });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos restaurar el borrador." };
  }
  revalidatePath("/alquileres", "layout");
  return { ok: true };
}

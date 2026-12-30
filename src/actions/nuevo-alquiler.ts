"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import { searchRentalOptions } from "./rental-options";

export type WizardOption = { value: string; label: string; description?: string };
export type OptionKind = "property" | "all-properties" | "propietario" | "inquilino" | "garante" | "client";

/** Opciones de los combobox del asistente (búsqueda en el servidor). */
export async function wizardOptions(kind: OptionKind, q: string): Promise<{ options: WizardOption[]; error?: string }> {
  const result = await searchRentalOptions(kind, q, 1);
  return {
    error: result.error,
    options: result.options.map((o) => {
      const [label, ...rest] = o.label.split(" · ");
      return { value: o.id, label, description: rest.join(" · ") || undefined };
    }),
  };
}

export type WizardProperty = {
  id: string; titulo: string; direccion: string | null; zona: string | null; ciudad: string | null;
  tipo: string; portada: string | null; administrationOnly: boolean;
};

/** Propiedades elegibles para un alquiler, con portada y ubicación (lista del asistente). */
export type WizardPropertyPage = {
  items: WizardProperty[];
  meta: { total: number; page: number; limit: number };
};
export async function wizardProperties(q: string, page = 1): Promise<WizardPropertyPage | { error: string }> {
  try {
    const result = await apiFetch<{ data: WizardProperty[]; meta: { total: number; page: number; limit: number } }>("/v1/rental-properties",
      { query: { q: q.trim().slice(0, 160), page, scope: "eligible" } });
    return { items: result.data.map(({ id, titulo, direccion, zona, ciudad, tipo, portada, administrationOnly }) =>
      ({ id, titulo, direccion, zona, ciudad, tipo, portada, administrationOnly })),
      meta: result.meta };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos cargar las propiedades." };
  }
}

export type PropertyInfo = {
  owners: { person_id: string; nombre: string | null; percentage: string; contact: boolean }[];
  fee: string | null;
  activeContractId: string | null;
};

/** Titularidad vigente y comisión de la categoría de una propiedad existente. */
export async function propertyInfo(id: string): Promise<PropertyInfo | { error: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "La propiedad no es válida." };
  try {
    const data = await apiFetch<{ owners: PropertyInfo["owners"]; fee: string | null; contracts: { id: string; status: string }[] }>(
      `/v1/rental-properties/${id}/rental`);
    const active = data.contracts.find((c) => ["vigente", "por_comenzar", "por_vencer"].includes(c.status));
    return { owners: data.owners, fee: data.fee, activeContractId: active?.id ?? null };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos leer la propiedad." };
  }
}

export type PersonMatch = { id: string; nombre: string; roles: string[]; dni: string | null; cuit: string | null; telefono: string | null; email: string | null;
  reason: "documento" | "telefono" | "nombre" };
export type PropertyMatch = WizardProperty & { exact: boolean; ocupada: boolean; elegible: boolean;
  contrato: { id: string; inicio: string; fin: string; alquiler: string; moneda: string; inquilino: string | null } | null };
/** Fichas y propiedades ya cargadas que coinciden. Si falla, no avisa: el alta igual rechaza duplicados. */
export async function findMatches(query: { personas?: { nombre?: string; dni?: string; cuit?: string; telefono?: string }[]; direccion?: string; ciudad?: string }) {
  try {
    return await apiFetch<{ personas: PersonMatch[][]; propiedades: PropertyMatch[] }>("/v1/rental-matches", { method: "POST", body: query });
  } catch {
    return { personas: [], propiedades: [] };
  }
}

/** Crea el alquiler en una sola operación (borrador o activo) y abre su ficha. */
export async function createRental(payload: Record<string, unknown>): Promise<{ error?: string }> {
  let id: string;
  try {
    const result = await apiFetch<{ contract: { id: string } }>("/v1/rental-contracts", { method: "POST", body: payload });
    id = result.contract.id;
  } catch (error) {
    if (error instanceof ApiError) {
      const detail = error.details?.[0]?.message;
      return { error: detail && error.status === 400 ? detail : error.message };
    }
    return { error: "No pudimos crear el alquiler. Probá de nuevo." };
  }
  revalidatePath("/alquileres", "layout");
  redirect(`/alquileres/contratos/${id}?creado=1`);
}

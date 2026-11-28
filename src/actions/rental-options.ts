"use server";
import { apiFetch, ApiError } from "@/lib/api";
export type RentalOption = { id: string; label: string };
export async function searchRentalOptions(kind: "property" | "propietario" | "inquilino" | "garante" | "all-properties" | "managed" | "contrato" | "client", q: string, page: number): Promise<{ options: RentalOption[]; more: boolean; error?: string }> {
  try {
    if (kind === "contrato") {
      const result = await apiFetch<{data:{id:string;startDate:string;property:{titulo:string}}[];more:boolean}>("/v1/fichas/contratos",{query:{q,page}});
      return {options:result.data.map(c=>({id:c.id,label:c.property.titulo+" · "+c.startDate.slice(0,10)})),more:result.more};
    }
    if (kind === "property" || kind === "managed" || kind === "all-properties") {
      const result = await apiFetch<{ data: { id: string; titulo: string; direccion: string | null; administrationOnly: boolean }[]; meta: { total: number; limit: number } }>("/v1/rental-properties", { query: { q, page, scope: kind === "property" ? "eligible" : kind === "managed" ? "managed" : "all" } });
      return { options: result.data.map(p => ({ id: p.id, label: `${p.titulo}${p.direccion ? ` · ${p.direccion}` : ""}${p.administrationOnly ? " · Administración privada" : ""}` })), more: page * result.meta.limit < result.meta.total };
    }
    const result = await apiFetch<{ data: { id: string; nombre: string; email: string | null }[]; meta: { total: number; limit: number } }>("/v1/clients", { query: { ...(q ? { q: q.slice(0,100) } : {}), page, ...(kind === "client" ? {} : {role: kind}) } });
    return { options: result.data.map(p => ({ id: p.id, label: `${p.nombre}${p.email ? ` · ${p.email}` : ""}` })), more: page * result.meta.limit < result.meta.total };
  } catch (error) { return { options: [], more: false, error: error instanceof ApiError ? error.message : "No pudimos cargar las opciones." }; }
}

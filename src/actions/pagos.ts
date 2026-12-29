"use server";

import { revalidatePath } from "next/cache";
import { ApiError, apiFetch } from "@/lib/api";
import { parseAmount } from "@/lib/rental-labels";

/**
 * Cobros (plan de Alquileres §6.5 y §6.6): búsqueda del contrato, períodos con
 * saldo, registro del cobro en un lote (B-5) y reverso del lote.
 */

export type CollectContract = { value: string; label: string; description?: string };
export type CollectCharge = { id: string; period: string; concept: string; dueDate: string; balance: string };
export type CollectInfo = {
  contract: { id: string; label: string; tenant: string; currency: string; payer: { id: string | null; nombre: string; isTenant: boolean } };
  charges: CollectCharge[];
};

type ListRow = { id: string; property: { titulo: string; direccion: string | null }; tenantPerson: { nombre: string } };

/** Contratos para «¿De quién?»: vigentes y cerrados con deuda, por inquilino, propiedad o dirección. */
export async function searchCollectContracts(q: string): Promise<CollectContract[]> {
  try {
    const [active, owing] = await Promise.all([
      apiFetch<{ data: ListRow[] }>("/v1/rental-contracts", { query: { status: "vigente", q: q || undefined, limit: 30 } }),
      apiFetch<{ data: ListRow[] }>("/v1/rental-contracts", { query: { status: "todos", deuda: "true", q: q || undefined, limit: 30 } }),
    ]);
    const seen = new Set<string>();
    return [...active.data, ...owing.data].filter((c) => !seen.has(c.id) && seen.add(c.id)).map((c) => ({
      value: c.id, label: c.tenantPerson.nombre, description: [c.property.titulo, c.property.direccion].filter(Boolean).join(" · "),
    }));
  } catch {
    return [];
  }
}

/** Períodos con saldo del contrato y pagador habitual. */
export async function collectInfo(contractId: string): Promise<CollectInfo | { error: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(contractId)) return { error: "El contrato no es válido." };
  try {
    const [{ contract }, first] = await Promise.all([
      apiFetch<{ contract: { id: string; currency: string; property: { titulo: string }; tenantPerson: { nombre: string };
        payer: { person_id: string | null; nombre: string; isTenant?: boolean } | null } }>(`/v1/rental-contracts/${contractId}`),
      apiFetch<{ data: CollectCharge[]; meta: { total: number; limit: number } }>(`/v1/rental-contracts/${contractId}/charges`, { query: { page: 1 } }),
    ]);
    const all = [...first.data];
    const pages = Math.ceil(first.meta.total / first.meta.limit);
    for (let page = 2; page <= Math.min(pages, 10); page++) {
      all.push(...(await apiFetch<{ data: CollectCharge[] }>(`/v1/rental-contracts/${contractId}/charges`, { query: { page } })).data);
    }
    return {
      contract: { id: contract.id, label: contract.property.titulo, tenant: contract.tenantPerson.nombre, currency: contract.currency,
        payer: { id: contract.payer?.person_id ?? null, nombre: contract.payer?.nombre ?? contract.tenantPerson.nombre, isTenant: Boolean(contract.payer?.isTenant ?? true) } },
      charges: all.filter((c) => Number(c.balance) > 0)
        .map((c) => ({ id: c.id, period: c.period, concept: c.concept, dueDate: c.dueDate, balance: c.balance }))
        .sort((x, y) => x.period.localeCompare(y.period) || x.dueDate.localeCompare(y.dueDate)),
    };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos leer el contrato." };
  }
}

export type CollectInput = {
  contractId: string; chargeIds: string[]; amount: string; paidAt: string; method: string;
  payerPersonId?: string; reference?: string; note?: string; idempotencyKey: string;
};

export async function recordCollection(input: CollectInput): Promise<{ batchId?: string; error?: string }> {
  const amount = parseAmount(input.amount);
  if (!amount || amount === "invalid") return { error: "Ingresá un importe válido, por ejemplo 420.000,00." };
  try {
    const result = await apiFetch<{ batch: { id: string } }>(`/v1/rental-contracts/${input.contractId}/payments`, {
      method: "POST",
      body: {
        charge_ids: input.chargeIds, amount, paid_at: input.paidAt, method: input.method, idempotency_key: input.idempotencyKey,
        ...(input.payerPersonId ? { payer_person_id: input.payerPersonId } : {}),
        ...(input.reference?.trim() ? { reference: input.reference.trim() } : {}),
        ...(input.note?.trim() ? { note: input.note.trim() } : {}),
      },
    });
    // La pantalla la actualiza el diálogo al cerrarse.
    return { batchId: result.batch.id };
  } catch (error) {
    if (error instanceof ApiError) return { error: error.details?.[0]?.message ?? error.message };
    return { error: "No pudimos registrar el cobro." };
  }
}

export async function voidCollection(batchId: string, reason: string): Promise<{ error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(batchId)) return { error: "El cobro no es válido." };
  if (reason.trim().length < 5) return { error: "Contá el motivo en al menos 5 caracteres." };
  try {
    await apiFetch(`/v1/rental-payment-batches/${batchId}/void`, { method: "POST", body: { reason: reason.trim() } });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos revertir el cobro." };
  }
  revalidatePath("/alquileres", "layout");
  return {};
}

export async function removeAttachment(id: string): Promise<{ error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "El comprobante no es válido." };
  try {
    await apiFetch(`/v1/rental-payment-attachments/${id}`, { method: "DELETE" });
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos quitar el comprobante." };
  }
  revalidatePath("/alquileres", "layout");
  return {};
}

/** Detalle de un cobro para el modal de Pagos (plan 2 §3.3). */
export async function loadCollection(batchId: string): Promise<{ batch?: import("@/components/rentals/payment-detail").Received; error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(batchId)) return { error: "El cobro no es válido." };
  try {
    const { batch } = await apiFetch<{ batch: import("@/components/rentals/payment-detail").Received }>(`/v1/rental-payment-batches/${batchId}`);
    return { batch };
  } catch (error) {
    return { error: error instanceof ApiError ? error.message : "No pudimos leer el cobro." };
  }
}

export type EditCollectionInput = { paidAt: string; method: string; reference: string; note: string; payerPersonId: string | null };

/**
 * Editar un cobro (plan 2 §3.3): fecha, medio, referencia, nota y quién pagó.
 * El importe y los períodos se corrigen revirtiendo. Queda en la actividad.
 */
export async function editCollection(batchId: string, input: EditCollectionInput): Promise<{ error?: string }> {
  if (!/^[0-9a-f-]{36}$/i.test(batchId)) return { error: "El cobro no es válido." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.paidAt)) return { error: "Elegí la fecha del cobro." };
  try {
    await apiFetch(`/v1/rental-payment-batches/${batchId}`, {
      method: "PATCH",
      body: { paid_at: input.paidAt, method: input.method, reference: input.reference.trim() || null, note: input.note.trim() || null,
        payer_person_id: input.payerPersonId },
    });
  } catch (error) {
    if (error instanceof ApiError) return { error: error.details?.[0]?.message ?? error.message };
    return { error: "No pudimos guardar los cambios." };
  }
  revalidatePath("/alquileres", "layout");
  return {};
}

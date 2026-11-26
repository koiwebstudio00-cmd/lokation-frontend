"use server";
import { z } from "zod";
import { apiFetch } from "@/lib/api";
import type { RentalCharge } from "@/components/rentals/charges";
import type { TermsOverview } from "@/components/rentals/contract-terms";
import type { RentalSettlement } from "@/components/rentals/financials";
import type { RentalContract } from "@/lib/rental-contracts";
export async function cuentaParaOperacion(id: string) {
  z.string().uuid().parse(id);
  const base = "/v1/rental-contracts/" + id;
  const [charges, terms, settlements, contract] = await Promise.all([
    apiFetch<{ data: RentalCharge[]; meta: { total: number; limit: number } }>(
      base + "/charges",
    ),
    apiFetch<TermsOverview>(base + "/terms"),
    apiFetch<{ data: RentalSettlement[] }>(base + "/settlements"),
    apiFetch<{ contract: RentalContract }>(base),
  ]);
  const data = [...charges.data];
  for (
    let page = 2;
    page <= Math.ceil(charges.meta.total / charges.meta.limit);
    page++
  )
    data.push(
      ...(
        await apiFetch<{ data: RentalCharge[] }>(base + "/charges", {
          query: { page },
        })
      ).data,
    );
  return {
    charges: data,
    terms,
    settlements: settlements.data,
    contract: contract.contract,
  };
}

import { apiFetch } from "@/lib/api";
import type { Resultado, PeriodoCartera } from "@/lib/cartera";
import { Listado, Paginas } from "@/components/rentals/listado";
import { Estado } from "@/components/rentals/estado";
import { Cobrar } from "@/components/rentals/cobrar";
import { periodo } from "@/lib/rental-labels";
import { contractAmount, contractDate } from "@/lib/rental-contracts";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const q = await searchParams;
  const result = await apiFetch<Resultado<PeriodoCartera>>(
    "/v1/rental-charges",
    { query: q },
  );
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Cartera de cobros</h1>
      <Listado
        columns={[
          "Propiedad",
          "Período",
          "Concepto",
          "Vencimiento",
          "Saldo",
          "Estado",
          "",
        ]}
        empty="Sin cobros para este filtro."
        rows={result.data.map((b) => ({
          id: b.id,
          cells: [
            b.titulo,
            periodo(b.period),
            b.concept,
            contractDate(b.due_date),
            b.currency + " " + contractAmount(b.balance),
            <Estado key="e" value={b.status} />,
            Number(b.balance) > 0 ? (
              <Cobrar key="p" initial={b.contract_id} cargo={b.id} />
            ) : null,
          ],
        }))}
      />
      <Paginas query={q} meta={result.meta} />
    </section>
  );
}

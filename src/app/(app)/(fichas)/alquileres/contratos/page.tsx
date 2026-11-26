import { apiFetch } from "@/lib/api";
import { Listado, Paginas, Ver } from "@/components/rentals/listado";
import { Estado } from "@/components/rentals/estado";
import Form from "next/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import type { Resultado } from "@/lib/cartera";
import { contractDate } from "@/lib/rental-contracts";
import Link from "next/link";
import type { RentalContract } from "@/lib/rental-contracts";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const q = await searchParams,
    filter = q.filtro ?? q.status ?? "";
  const result = await apiFetch<
    Resultado<
      RentalContract & {
        display_status: string;
        days_to_end: number;
        payment_status: string | null;
      }
    >
  >("/v1/rental-contracts", {
    query: {
      page: q.page,
      q: q.q,
      status: filter === "deuda" ? undefined : filter,
      deuda: filter === "deuda" ? "true" : q.deuda,
      vence_en_dias: q.vence_en_dias,
      renovar: q.renovar,
      property_id: q.propiedad,
    },
  });
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Contratos de alquiler</h1>
          <p className="text-sm text-muted-foreground">
            {result.meta.total} contratos
          </p>
        </div>
        <Button asChild>
          <Link href="/alquileres/contratos/nuevo">Nuevo contrato</Link>
        </Button>
      </header>
      <Form action="/alquileres/contratos" className="flex flex-wrap gap-2">
        <Input
          aria-label="Buscar contratos"
          name="q"
          defaultValue={q.q}
          placeholder="Propiedad, propietario o inquilino"
          className="max-w-xs"
        />
        <NativeSelect
          name="filtro"
          aria-label="Estado del contrato"
          defaultValue={filter}
        >
          {Object.entries({
            "": "Todos",
            vigente: "Vigentes",
            por_comenzar: "Por comenzar",
            por_vencer: "Por vencer",
            sin_activar: "Sin activar",
            finalizado: "Finalizados",
            deuda: "Con deuda",
          }).map(([k, v]) => (
            <NativeSelectOption key={k} value={k}>
              {v}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button>Filtrar</Button>
      </Form>
      <Listado
        columns={[
          "Propiedad",
          "Inquilino",
          "Propietario",
          "Fin",
          "Estado",
          "Pago del mes",
          "",
        ]}
        empty="No hay contratos con estos filtros."
        rows={result.data.map((c) => ({
          id: c.id,
          cells: [
            c.property.titulo,
            c.tenantPerson.nombre,
            c.owner.nombre,
            contractDate(c.endDate) +
              (c.days_to_end >= 0 && c.days_to_end <= 90
                ? " · faltan " + c.days_to_end + " días"
                : ""),
            <Estado key="estado" value={c.display_status} />,
            <Estado key="pago" value={c.payment_status} />,
            <Ver key="ver" href={"/alquileres/contratos/" + c.id} />,
          ],
        }))}
      />
      <Paginas meta={result.meta} query={q} />
    </section>
  );
}

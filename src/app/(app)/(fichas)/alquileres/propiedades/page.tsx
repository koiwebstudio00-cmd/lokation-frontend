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
import { contractDate, contractAmount } from "@/lib/rental-contracts";
import type { ResumenPropiedad } from "@/lib/cartera";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const q = await searchParams;
  const filtro =
    q.filtro ??
    q.ocupacion ??
    (q.deuda ? "deuda" : q.solicitudes ? "solicitudes" : "");
  const result = await apiFetch<Resultado<ResumenPropiedad>>(
    "/v1/cartera-alquileres/propiedades",
    {
      query: {
        q: q.q,
        page: q.page,
        ocupacion: ["libre", "alquilada", "por_vencer"].includes(filtro)
          ? filtro
          : undefined,
        deuda: filtro === "deuda" ? "true" : undefined,
        solicitudes: filtro === "solicitudes" ? "true" : undefined,
      },
    },
  );
  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">
          Propiedades en administración
        </h1>
        <p className="text-sm text-muted-foreground">
          Las propiedades aparecen acá cuando tienen un contrato.
        </p>
      </header>
      <Form action="/alquileres/propiedades" className="flex flex-wrap gap-2">
        <Input
          aria-label="Buscar propiedad"
          name="q"
          placeholder="Nombre, dirección o persona"
          defaultValue={q.q}
          className="max-w-xs"
        />
        <NativeSelect
          name="filtro"
          aria-label="Filtrar propiedades"
          defaultValue={filtro}
        >
          {Object.entries({
            "": "Todas",
            alquilada: "Alquiladas",
            libre: "Libres",
            por_vencer: "Por vencer",
            deuda: "Con deuda",
            solicitudes: "Con solicitudes",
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
          "Propietario",
          "Inquilino",
          "Contrato",
          "Pago del mes",
          "Solicitudes",
          "",
        ]}
        empty="No hay propiedades con contrato para estos filtros."
        rows={result.data.map((p) => ({
          id: p.id,
          cells: [
            <section key="direccion">
              {p.titulo}
              <p className="text-xs text-muted-foreground">{p.direccion}</p>
            </section>,
            p.owner_name ?? "Sin titularidad",
            p.tenant_name ?? "Libre",
            <section key="contrato">
              <Estado value={p.occupancy} />
              {p.end_date && " " + contractDate(p.end_date)}
            </section>,
            <section key="pago">
              <Estado
                value={
                  p.balance === null
                    ? null
                    : Number(p.balance) === 0
                      ? "pagado"
                      : p.overdue
                        ? "vencido"
                        : "pendiente"
                }
              />
              {p.overdue && " " + p.currency + " " + contractAmount(p.balance!)}
            </section>,
            p.requests,
            <Ver key="ver" href={"/alquileres/propiedades/" + p.id} />,
          ],
        }))}
      />
      <Paginas meta={result.meta} query={q} />
    </section>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetch, ApiError, getCurrentUser } from "@/lib/api";
import type { FichaAlquiler } from "@/lib/cartera";
import { contractDate, contractAmount } from "@/lib/rental-contracts";
import { periodo } from "@/lib/rental-labels";
import {
  Card,
  CardTitle,
  CardHeader,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageTabs } from "@/components/ui/page-tabs";
import { Honorarios } from "@/components/rentals/honorarios";
import { Estado } from "@/components/rentals/estado";
import { Lista } from "@/components/rentals/solicitudes";
import { Listado, Ver } from "@/components/rentals/listado";
import { CambiarFicha } from "@/components/rentals/titularidad";
import { SubirDocumento } from "@/components/rentals/documents";
import type { TermsOverview } from "@/components/rentals/contract-terms";
import { ServiceAccounts } from "@/components/rentals/service-account-form";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params,
    me = await getCurrentUser();
  let f: FichaAlquiler;
  try {
    f = await apiFetch<FichaAlquiler>(
      "/v1/rental-properties/" + id + "/rental",
    );
  } catch (e) {
    if (e instanceof ApiError && [400, 404].includes(e.status)) notFound();
    throw e;
  }
  const base = "/alquileres/propiedades/" + id,
    tabs = {
      resumen: "Resumen",
      propietarios: "Propietarios",
      pagos: "Pagos",
      solicitudes: "Solicitudes",
      servicios: "Servicios",
      documentos: "Documentos",
      historial: "Contratos anteriores",
    };
  const search = await searchParams,
    tab = Object.hasOwn(tabs, search.tab ?? "") ? search.tab! : "resumen";
  const current =
    f.contracts.find((c) => c.id===f.summary?.contract_id) ??
    f.contracts.filter((c) => c.status === "por_comenzar").at(-1);
  const admin = me?.rol === "admin",
    team = admin
      ? (
          await apiFetch<{
            data: { id: string; nombre: string; rol: string }[];
          }>("/v1/users", { query: { estado: "activo" } })
        ).data.filter((u) => ["admin", "agente"].includes(u.rol))
      : [];
  const terms =
    current && tab === "resumen"
      ? await apiFetch<TermsOverview>(
          "/v1/rental-contracts/" + current.id + "/terms",
        )
      : null;
  const fees = admin
    ? (
        await apiFetch<{
          data: {
            id: string;
            name: string;
            percentage: string;
            active: boolean;
          }[];
        }>("/v1/honorarios-alquiler")
      ).data.filter((c) => c.active)
    : [];
  const ultimosMeses=new Set([...new Set(f.periods.map(p=>p.period.slice(0,7)))].slice(0,6));
  const payments = (all: boolean) => (
    <Listado
      columns={["Período", "Concepto", "Importe", "Saldo", "Estado"]}
      empty="Todavía no hay cargos."
      rows={(all ? f.periods : f.periods.filter(p=>ultimosMeses.has(p.period.slice(0,7)))).map((p) => ({
        id: p.id,
        cells: [
          periodo(p.period),
          p.concept,
          p.currency + " " + contractAmount(p.amount),
          p.currency + " " + contractAmount(p.balance),
          <Estado key="estado" value={p.status} />,
        ],
      }))}
    />
  );
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <section>
          <h1 className="text-2xl font-semibold">{f.property.titulo}</h1>
          <p>{f.property.direccion}</p>
          <Estado value={f.summary?.occupancy ?? "libre"} />
          <p className="text-sm">
            Responsable · {f.assignment[0]?.nombre ?? "Pendiente de asignación"}
          </p>
        </section>
        <Button asChild>
          <Link
            href={
              current
                ? "/alquileres/contratos/" + current.id
                : "/alquileres/contratos/nuevo?propiedad=" + id
            }
          >
            {current ? "Ver contrato" : "Alquilar esta propiedad"}
          </Link>
        </Button>
      </header>
      <section className="flex flex-wrap gap-2">
        <Ver href={"/propiedades/" + id} label="Ver publicación" />
        {admin && (
          <>
            <CambiarFicha id={id} users={team} />
            <Honorarios
              id={id}
              actual={f.summary?.rental_fee_category_id}
              categorias={fees}
            />
          </>
        )}
      </section>
      <PageTabs
        label="Ficha de alquiler"
        active={base + "?tab=" + tab}
        tabs={Object.entries(tabs).map(([key, label]) => ({
          label,
          href: base + "?tab=" + key,
        }))}
      />
      {tab === "resumen" && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{current ? "Contrato" : "Propiedad libre"}</CardTitle>
              {current && (
                <CardDescription>
                  {contractDate(current.start_date)} al{" "}
                  {contractDate(current.end_date)}
                </CardDescription>
              )}
            </CardHeader>
            {current && (
              <CardContent>
                {current.currency}{" "}
                {contractAmount(f.currentRent ?? current.monthly_rent)} ·
                Inquilino: {current.renter} · Propietario contractual:{" "}
                {current.owner} · Garantes:{" "}
                {f.guarantors.map((g) => g.nombre).join(", ") || "Sin garantes"}{" "}
                · Quién paga: {f.payer ?? current.renter} · Próxima
                actualización:{" "}
                {terms?.nextAdjustmentPeriod
                  ? periodo(terms.nextAdjustmentPeriod)
                  : "Sin fecha prevista"}
              </CardContent>
            )}
          </Card>
          {payments(false)}
        </>
      )}
      {tab === "propietarios" && (
        <>
          <CambiarFicha id={id} />
          <Listado
            columns={[
              "Propietario",
              "Porcentaje",
              "Carácter",
              "Interlocutor",
              "Liquidación",
            ]}
            empty="Todavía no se registró la titularidad del inmueble."
            rows={f.owners.map((o) => ({
              id: o.person_id,
              cells: [
                o.nombre,
                o.percentage + " %",
                o.capacity,
                o.contact ? "Sí" : "—",
                o.modalidad ?? "Pendiente",
              ],
            }))}
          />
        </>
      )}
      {tab === "pagos" && (
        <>
          {payments(true)}
          <Listado
            columns={["Período", "Pago al propietario", "Estado"]}
            empty="Sin pagos al propietario."
            rows={f.payouts.map((s) => ({
              id: s.id,
              cells: [
                periodo(s.charge.period),
                s.currency + " " + contractAmount(s.net),
                s.status === "pagada"
                  ? "Pagado"
                  : s.status === "preparada"
                    ? "Por pagar"
                    : "Cancelado",
              ],
            }))}
          />
        </>
      )}
      {tab === "solicitudes" && (
        <Lista propertyId={id} params={{ estado: "" }} />
      )}
      {tab === "servicios" && (
        <ServiceAccounts
          propertyId={id}
          contractId={current?.id ?? ""}
          accounts={f.services}
        />
      )}
      {tab === "documentos" && (
        <>
          {admin && current && <SubirDocumento contractId={current.id} />}
          <Listado
            columns={["Documento", "Tipo", "Persona","Quién lo ve", "Fecha"]}
            empty="Sin documentos visibles."
            rows={f.documents.map((d) => ({
              id: d.id,
              cells: [d.title, d.kind, d.subject??"—", d.visibility, contractDate(d.createdAt)],
            }))}
          />
          {admin && current && (
            <Ver
              href={"/alquileres/contratos/" + current.id + "?tab=documentos"}
              label="Ver documentos del contrato"
            />
          )}
        </>
      )}
      {tab === "historial" && (
        <Listado
          columns={["Inicio", "Fin", "Inquilino", "Estado", ""]}
          empty="Sin contratos anteriores."
          rows={f.contracts
            .filter((c) => c.id !== current?.id)
            .map((c) => ({
              id: c.id,
              cells: [
                contractDate(c.start_date),
                contractDate(c.end_date),
                c.renter,
                <Estado key="e" value={c.status} />,
                <Ver key="ver" href={"/alquileres/contratos/" + c.id} />,
              ],
            }))}
        />
      )}
    </section>
  );
}

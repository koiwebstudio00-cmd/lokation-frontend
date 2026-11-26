import { apiFetch } from "@/lib/api";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Cobrar } from "@/components/rentals/cobrar";
import { Paginas, Ver } from "@/components/rentals/listado";
import type { Resultado } from "@/lib/cartera";
import { contractAmount, contractDate } from "@/lib/rental-contracts";
type Pendiente = {
  id: string;
  type: string;
  property: string;
  person: string | null;
  since: string;
  contract_id: string | null;
  amount: string | null;
  currency: string | null;
};
const labels: Record<string, string> = {
  cobro_vencido: "Cobro vencido",
  solicitud_urgente: "Solicitud urgente",
  solicitud_sin_responder: "Solicitud sin responder",
  ajuste_pendiente: "Ajuste pendiente",
  pago_propietario_pendiente: "Pago al propietario",
  contrato_sin_activar: "Contrato sin activar",
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const q = await searchParams;
  const [overview, attention, next] = await Promise.all([
    apiFetch<{
      occupancy: { managed: number; rented: number };
      month_collections: { currency: string; paid: string; expected: string }[];
    }>("/v1/rental-overview"),
    apiFetch<Resultado<Pendiente>>("/v1/rental-attention", {
      query: { page: q.page },
    }),
    apiFetch<Record<string, number>>("/v1/rental-upcoming"),
  ]);
  const { rented, managed } = overview.occupancy,
    ratio = managed ? Math.round((100 * rented) / managed) : 0;
  return (
    <section className="space-y-6">
      <header className="flex flex-wrap justify-between gap-3">
        <section>
          <h1 className="text-2xl font-semibold">Alquileres</h1>
          <p className="text-sm text-muted-foreground">
            Ocupación, cobros y tareas de tu cartera.
          </p>
        </section>
        <Cobrar />
      </header>
      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Ocupación</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <strong className="text-3xl">{ratio} %</strong>
            <CardDescription>
              {rented} de {managed} propiedades administradas están alquiladas.
            </CardDescription>
            <Progress value={ratio} aria-label="Ocupación" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Cobros del mes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {overview.month_collections.length ? (
              overview.month_collections.map((c) => (
                <section key={c.currency}>
                  <p>
                    Cobrado {c.currency} {contractAmount(c.paid)} de{" "}
                    {c.currency} {contractAmount(c.expected)}
                  </p>
                  <Progress
                    value={
                      Number(c.expected)
                        ? (Number(c.paid) * 100) / Number(c.expected)
                        : 0
                    }
                    aria-label={"Cobros en " + c.currency}
                  />
                </section>
              ))
            ) : (
              <CardDescription>Sin vencimientos este mes.</CardDescription>
            )}
            <Ver
              href="/alquileres/cobros?estado=adeudado"
              label="Ver cobros pendientes"
            />
          </CardContent>
        </Card>
      </section>
      <section className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Para atender, por urgencia</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {!attention.data.length && (
              <CardDescription>
                No hay nada pendiente. Buen trabajo.
              </CardDescription>
            )}
            {attention.data.map((p) => (
              <section
                key={p.type + p.id}
                className={
                  "flex flex-wrap items-center justify-between gap-3 border-l-4 pl-3 " +
                  (p.type === "cobro_vencido" || p.type === "solicitud_urgente"
                    ? "border-destructive"
                    : "border-[var(--status-warning-fg)]")
                }
              >
                <section>
                  <p className="text-sm font-medium">
                    {labels[p.type]} · {p.property}
                  </p>
                  <CardDescription>
                    {p.person} {p.currency}{" "}
                    {p.amount && contractAmount(p.amount)} ·{" "}
                    {contractDate(p.since)}
                  </CardDescription>
                </section>
                <Cobrar initial={p.contract_id} cargo={p.id} tipo={p.type} />
              </section>
            ))}
            <Paginas meta={attention.meta} query={q} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Próximos 30 días</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {[
              [
                "charges",
                "Cobros que vencen en 7 días",
                "/alquileres/cobros?vence=7",
              ],
              [
                "expiring",
                "Contratos que terminan en 30 días",
                "/alquileres/contratos?vence_en_dias=30",
              ],
              [
                "renewal",
                "Renovaciones a 90 días",
                "/alquileres/contratos?vence_en_dias=90&renovar=true",
              ],
              [
                "free",
                "Propiedades libres",
                "/alquileres/propiedades?ocupacion=libre",
              ],
            ].map(([k, label, href]) => (
              <Ver key={k} href={href} label={label + " · " + next[k]} />
            ))}
          </CardContent>
        </Card>
      </section>
    </section>
  );
}

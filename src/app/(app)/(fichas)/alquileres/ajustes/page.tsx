import { CheckCircle2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { AdjustmentsList, type PendingAdjustment } from "@/components/rentals/adjustments-list";
import { RentalPageHeader } from "@/components/rentals/page-header";

export const metadata = { title: "Ajustes de alquiler — Cubiko AI" };

export default async function AdjustmentsPage() {
  const { data } = await apiFetch<{ data: PendingAdjustment[] }>("/v1/rental-adjustments");
  return (
    <section className="min-w-0 space-y-6">
      <RentalPageHeader title="Ajustes de alquiler"
        description="Los de este mes y el próximo, con el importe ya calculado. Al confirmarlos, el mes se cobra con el alquiler nuevo." />
      {data.length ? <AdjustmentsList items={data} /> : (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><CheckCircle2 /></EmptyMedia>
            <EmptyTitle>No hay ajustes por confirmar</EmptyTitle>
            <EmptyDescription>Cuando un contrato tenga que actualizarse, lo vas a ver acá y te vamos a avisar.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </section>
  );
}

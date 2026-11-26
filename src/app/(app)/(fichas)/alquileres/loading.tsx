import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <section
      aria-label="Cargando alquileres"
      aria-busy="true"
      className="space-y-4"
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-48 w-full" />
    </section>
  );
}

import { Lista, type Filtros } from "@/components/rentals/solicitudes";

export const metadata = { title: "Solicitudes" };

export default async function Page({ searchParams }: { searchParams: Promise<Filtros> }) {
  return <Lista params={await searchParams} />;
}

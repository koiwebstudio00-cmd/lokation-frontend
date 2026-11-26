import { Lista, type Filtros } from "@/components/rentals/solicitudes";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Filtros>;
}) {
  return <Lista params={await searchParams} />;
}

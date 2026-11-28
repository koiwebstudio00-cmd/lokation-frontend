import { Lista, type Filtros } from "@/components/rentals/solicitudes";
export const metadata = { title: "Solicitudes — Cubiko AI" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Filtros>;
}) {
  return <Lista params={await searchParams} />;
}

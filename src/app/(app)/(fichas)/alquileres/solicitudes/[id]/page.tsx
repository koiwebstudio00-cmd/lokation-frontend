import { Conversacion } from "@/components/rentals/solicitudes";
export const metadata = { title: "Solicitud — Cubiko AI" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <Conversacion {...await params} />;
}

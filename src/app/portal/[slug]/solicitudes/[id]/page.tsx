import { Conversacion } from "@/components/rentals/solicitudes";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string; slug: string }>;
}) {
  return <Conversacion {...await params} />;
}

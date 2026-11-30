import { RequestDetail } from "@/components/rentals/request-detail";

export const metadata = { title: "Solicitud" };

export default async function Page({ params }: { params: Promise<{ id: string; slug: string }> }) {
  return <RequestDetail {...await params} />;
}

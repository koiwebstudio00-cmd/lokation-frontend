import { RequestChat } from "@/components/rentals/request-inbox";

/** Solicitud en el portal del inquilino (plan 2 §3.4): el mismo chat, sin notas internas ni panel. */
export default async function Page({ params }: { params: Promise<{ id: string; slug: string }> }) {
  const { id, slug } = await params;
  return (
    <section className="flex h-[calc(100dvh-9rem)] min-h-[26rem] min-w-0 overflow-hidden rounded-xl border bg-card">
      <RequestChat id={id} slug={slug} />
    </section>
  );
}

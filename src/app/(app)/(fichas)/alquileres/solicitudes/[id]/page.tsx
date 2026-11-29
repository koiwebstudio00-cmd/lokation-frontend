import { inboxUsers, RequestChat, RequestInbox, type InboxParams } from "@/components/rentals/request-inbox";

export const metadata = { title: "Solicitud — Cubiko AI" };

/**
 * Solicitud (plan 2 §3.4). Escritorio amplio: bandeja, chat y panel. Entre
 * 1024 y 1279 px: chat y panel. Celular y tableta: el chat a pantalla completa
 * y el panel en un drawer.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<InboxParams>;
}) {
  const [{ id }, query, users] = await Promise.all([params, searchParams, inboxUsers()]);
  return (
    <section className="flex h-[calc(100dvh-9rem)] min-h-[26rem] min-w-0 overflow-hidden rounded-xl border bg-card md:h-[calc(100dvh-6.5rem)]">
      <div className="hidden w-80 shrink-0 flex-col border-r xl:flex">
        <RequestInbox params={query} selectedId={id} users={users} />
      </div>
      <RequestChat id={id} params={query} />
    </section>
  );
}

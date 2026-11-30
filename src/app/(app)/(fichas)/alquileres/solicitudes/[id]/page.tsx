import { inboxUsers, RequestChat, RequestInbox, type InboxParams } from "@/components/rentals/request-inbox";
import { RequestsFrame } from "@/components/rentals/requests-frame";

export const metadata = { title: "Solicitud — Cubiko AI" };

/**
 * Solicitud (plan 2 §3.4), con el mismo marco que la lista. Desde 1280 px:
 * bandeja, chat y panel de datos. Entre 1024 y 1279 px: bandeja y chat, y el
 * panel desde el botón de info. Celular y tableta: el chat a pantalla completa
 * y el panel en un drawer.
 */
export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<InboxParams>;
}) {
  const [{ id }, query, users] = await Promise.all([params, searchParams, inboxUsers()]);
  return (
    <RequestsFrame selected inbox={<RequestInbox params={query} selectedId={id} users={users} />}>
      <RequestChat id={id} params={query} />
    </RequestsFrame>
  );
}

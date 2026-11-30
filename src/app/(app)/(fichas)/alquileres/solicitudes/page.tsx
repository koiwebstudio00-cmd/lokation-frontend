import { InboxPlaceholder, inboxUsers, RequestInbox, type InboxParams } from "@/components/rentals/request-inbox";
import { RequestsFrame } from "@/components/rentals/requests-frame";

export const metadata = { title: "Solicitudes — Cubiko AI" };

/** Solicitudes (plan 2 §3.4): bandeja de conversaciones con inquilinos. */
export default async function Page({ searchParams }: { searchParams: Promise<InboxParams> }) {
  const [params, users] = await Promise.all([searchParams, inboxUsers()]);
  return (
    <RequestsFrame inbox={<RequestInbox params={params} users={users} />}>
      <InboxPlaceholder />
    </RequestsFrame>
  );
}

import { RentalPageHeader } from "@/components/rentals/page-header";
import { InboxPlaceholder, inboxUsers, RequestInbox, type InboxParams } from "@/components/rentals/request-inbox";
import { EditorSolicitud } from "@/components/rentals/solicitud-editor";

export const metadata = { title: "Solicitudes — Cubiko AI" };

/** Solicitudes (plan 2 §3.4): bandeja de conversaciones con inquilinos. */
export default async function Page({ searchParams }: { searchParams: Promise<InboxParams> }) {
  const [params, users] = await Promise.all([searchParams, inboxUsers()]);
  return (
    <section className="min-w-0 space-y-4">
      <RentalPageHeader title="Solicitudes" description="Consultas, mantenimientos y reclamos de los inquilinos" primary={<EditorSolicitud />} />
      <div className="flex h-[calc(100dvh-17rem)] min-h-[28rem] overflow-hidden rounded-xl border bg-card md:h-[calc(100dvh-12rem)]">
        <div className="flex w-full min-w-0 flex-col lg:w-96 lg:shrink-0 lg:border-r">
          <RequestInbox params={params} users={users} />
        </div>
        <div className="hidden min-w-0 flex-1 lg:flex">
          <InboxPlaceholder />
        </div>
      </div>
    </section>
  );
}

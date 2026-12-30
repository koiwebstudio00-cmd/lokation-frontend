import { Suspense } from "react";
import { MessagesSquare } from "lucide-react";
import { AutoRefresh } from "@/components/auto-refresh";
import { FeedbackFeed } from "@/components/feedback/feedback-feed";
import { FeedbackFilters } from "@/components/feedback/feedback-filters";
import { SupportContact } from "@/components/soporte/support-contact";
import { NuevaPublicacion } from "@/components/feedback/nueva-publicacion";
import { Pagination } from "@/components/pagination";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { getCurrentUser } from "@/lib/api";
import { getFeedbackList, getSoporte } from "@/lib/queries";
import { TIPOS_FEEDBACK, type FeedbackTipo } from "@/lib/types";

export const metadata = { title: "Feedback — Cubiko AI" };

type SearchParams = Promise<Record<string, string | undefined>>;

export default async function SugerenciasPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const me = await getCurrentUser(), soporte = me && ["admin", "agente"].includes(me.rol) ? await getSoporte() : null;
  const { items, count, page } = await getFeedbackList({
    tipo: params.tipo,
    estado: params.estado,
    q: params.q,
    pagina: Math.max(1, Math.floor(Number(params.pagina) || 1)),
  });
  const filtrando = Boolean(params.tipo || params.estado || params.q);
  // `?publicar=sugerencia` abre la caja con ese tipo (accesos del menú).
  const publicar = TIPOS_FEEDBACK.find((t) => t.value === params.publicar)?.value as FeedbackTipo | undefined;

  return (
    <div className="w-full min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Feedback</h1>
          <p className="text-sm text-muted-foreground">
            Errores, problemas e ideas para el equipo de soporte. Lo ve tu inmobiliaria y soporte te responde acá.
          </p>
        </div>
        <Suspense>
          <NuevaPublicacion key={publicar ?? "cerrada"} inicial={publicar} />
        </Suspense>
      </div>
      {soporte && <SupportContact {...soporte.contacto} />}

      <Suspense>
        <FeedbackFilters />
      </Suspense>

      {items.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessagesSquare />
            </EmptyMedia>
            <EmptyTitle>{filtrando ? "No hay nada con esos filtros" : "Todavía no hay publicaciones"}</EmptyTitle>
            <EmptyDescription>
              {filtrando
                ? "Probá con otro filtro o limpiá la búsqueda."
                : "Si algo no anda o se te ocurre una mejora, tocá «Nueva publicación»."}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <FeedbackFeed items={items} now={new Date()} />
      )}

      <Pagination page={page} count={count} basePath="/feedback" searchParams={params} />
      <AutoRefresh />
    </div>
  );
}

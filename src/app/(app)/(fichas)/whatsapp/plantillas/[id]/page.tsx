import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { AccionesPlantilla } from "@/components/whatsapp/template-detail";
import { EstadoPlantilla, VistaPrevia } from "@/components/whatsapp/template-preview";
import { ApiError, apiFetch, getCurrentUser } from "@/lib/api";
import { CATEGORIAS, estadoDe, IDIOMAS, motivoDe, titulo, USOS, type EventoPlantilla, type Plantilla, type Uso } from "@/lib/plantillas";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Plantilla de WhatsApp — Cubiko AI" };

function evento({ accion, detalle, autor }: EventoPlantilla) {
  const quien = autor ?? "Meta";
  switch (accion) {
    case "creada": return `${quien} la creó y la envió a revisión`;
    case "importada": return "Ya estaba en Meta y se sumó a Cubiko";
    case "editada": return `${quien} cambió el mensaje y lo envió a revisión`;
    case "estado": return `Meta la marcó como ${estadoDe(detalle ?? "").label.toLowerCase()}`;
    case "categoria": return `Meta cambió la categoría a ${(CATEGORIAS[detalle ?? ""] ?? detalle ?? "").toLowerCase()}`;
    case "en_uso": return `${autor ?? "Cubiko"} la eligió para: ${USOS[detalle as Uso].toLowerCase()}`;
    case "sin_uso": return `${autor ?? "Cubiko"} dejó de usarla para: ${USOS[detalle as Uso].toLowerCase()}`;
    default: return accion;
  }
}

export default async function PlantillaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [datos, user] = await Promise.all([
    apiFetch<{ plantilla: Plantilla; historial: EventoPlantilla[] }>(`/v1/whatsapp-templates/${encodeURIComponent(id)}`)
      .catch((error) => { if (error instanceof ApiError && [400, 404].includes(error.status)) notFound(); throw error; }),
    getCurrentUser()
  ]);
  const { plantilla: p, historial } = datos;
  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-5">
      <Link href="/whatsapp/plantillas" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline"><ChevronLeft className="size-4" /> Plantillas</Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold break-words">{titulo(p.nombre)}</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <EstadoPlantilla estado={p.estado} /><Badge variant="neutral">{CATEGORIAS[p.categoria] ?? p.categoria}</Badge>
          {p.en_uso.map((uso) => <Badge key={uso} variant="info">{USOS[uso]}</Badge>)}<span>{IDIOMAS[p.idioma] ?? p.idioma}</span>
        </div>
      </div>
      {p.estado === "REJECTED" && <Alert variant="destructive"><AlertTitle>Por qué la rechazó Meta</AlertTitle><AlertDescription>{motivoDe(p.motivo)}</AlertDescription></Alert>}
      {p.estado === "PENDING" && <Alert><AlertDescription>Meta la está revisando. Puede tardar hasta un día y te avisamos cuando responda.</AlertDescription></Alert>}
      {!p.enviable && <Alert><AlertDescription>Tiene partes que Cubiko no envía, como imágenes o enlaces que cambian. Administrala desde Meta.</AlertDescription></Alert>}
      <AccionesPlantilla plantilla={p} inmobiliaria={user?.tenant?.nombre ?? "tu inmobiliaria"}>
        <VistaPrevia texto={p.texto} encabezado={p.encabezado} pie={p.pie} botones={p.botones} />
        {p.envios.enviados > 0 && (
          <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            {([["Enviados", p.envios.enviados], ["Entregados", p.envios.entregados], ["Leídos", p.envios.leidos], ["Sin entregar", p.envios.fallidos]] as const).map(([label, n]) => (
              <div key={label} className="rounded-lg bg-muted p-3"><dt className="text-xs text-muted-foreground">{label}, 30 días</dt><dd className="text-lg font-semibold tabular-nums">{n}</dd></div>
            ))}
          </dl>
        )}
      </AccionesPlantilla>
      <section className="space-y-2" aria-labelledby="historial">
        <h2 id="historial" className="font-semibold">Historial</h2>
        <ul className="divide-y rounded-xl border bg-card text-sm">
          {historial.map((e, i) => <li key={i} className="flex flex-wrap justify-between gap-x-4 gap-y-1 px-4 py-3"><span className="min-w-0 break-words">{evento(e)}</span><time dateTime={e.fecha} className="text-muted-foreground">{formatDateTime(e.fecha)}</time></li>)}
        </ul>
      </section>
    </div>
  );
}

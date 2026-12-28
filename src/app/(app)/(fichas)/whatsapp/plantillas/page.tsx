import Link from "next/link";
import { MessageSquareText, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { EstadoPlantilla } from "@/components/whatsapp/template-preview";
import { UsosPlantillas } from "@/components/whatsapp/template-uses";
import { apiFetch, getCurrentUser } from "@/lib/api";
import { esAdmin } from "@/lib/permisos";
import { CATEGORIAS, titulo, USOS, type ListaPlantillas } from "@/lib/plantillas";

export const metadata = { title: "Plantillas de WhatsApp — Cubiko AI" };

export default async function PlantillasPage() {
  const [{ cuenta, actualizada, usos, seguimientos_activos, data }, user] = await Promise.all([apiFetch<ListaPlantillas>("/v1/whatsapp-templates"), getCurrentUser()]);
  const admin = Boolean(user && esAdmin(user.rol));
  const nueva = <Button asChild className="h-11 md:h-9"><Link href="/whatsapp/plantillas/nueva"><Plus />Nueva plantilla</Link></Button>;
  return (
    <div className="mx-auto w-full max-w-5xl min-w-0 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72 space-y-1">
          <h1 className="text-2xl font-semibold">Plantillas de WhatsApp</h1>
          <p className="text-sm text-muted-foreground">Mensajes aprobados por Meta para escribirle a una persona cuando pasaron más de 24 horas de su último mensaje.{cuenta?.telefono && ` Número: ${cuenta.telefono}.`}</p>
        </div>
        {cuenta && data.length > 0 && nueva}
      </div>
      {cuenta && !actualizada && <Alert><AlertDescription>No pudimos consultar a Meta. Mostramos lo último que sabemos.</AlertDescription></Alert>}
      {!cuenta ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquareText /></EmptyMedia>
            <EmptyTitle>Falta conectar WhatsApp</EmptyTitle>
            <EmptyDescription>Las plantillas pertenecen al número de la inmobiliaria. {admin ? "Conectalo para crear la primera." : "Pedile a un administrador que lo conecte."}</EmptyDescription>
          </EmptyHeader>
          {admin && <EmptyContent><Button asChild className="h-11 md:h-9"><Link href="/whatsapp/conectar?canal=whatsapp">Conectar WhatsApp</Link></Button></EmptyContent>}
        </Empty>
      ) : data.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquareText /></EmptyMedia>
            <EmptyTitle>Todavía no hay plantillas</EmptyTitle>
            <EmptyDescription>Podés empezar con un modelo y adaptarlo. Meta la revisa antes de que se pueda usar.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>{nueva}</EmptyContent>
        </Empty>
      ) : (
        <>
          <ul className="grid gap-3 md:grid-cols-2">
            {data.map((p) => (
              <li key={p.id} className="min-w-0">
                <Link href={`/whatsapp/plantillas/${p.id}`} className="flex h-full min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 text-sm transition-colors hover:bg-muted/50">
                  <span className="flex min-w-0 items-start justify-between gap-2"><span className="min-w-0 font-semibold break-words">{titulo(p.nombre)}</span><EstadoPlantilla estado={p.estado} /></span>
                  <span className="line-clamp-3 break-words text-muted-foreground">{p.texto}</span>
                  <span className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="neutral">{CATEGORIAS[p.categoria] ?? p.categoria}</Badge>
                    {p.en_uso.map((uso) => <Badge key={uso} variant="info">{USOS[uso]}</Badge>)}
                    {p.envios.enviados > 0 && <span>{p.envios.enviados} {p.envios.enviados === 1 ? "enviado" : "enviados"} en 30 días{p.envios.fallidos > 0 && `, ${p.envios.fallidos} sin entregar`}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {admin && <UsosPlantillas key={JSON.stringify(usos)} usos={usos} activos={seguimientos_activos} plantillas={data} />}
        </>
      )}
    </div>
  );
}

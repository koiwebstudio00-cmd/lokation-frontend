import Link from "next/link";
import { cambiarChatWeb } from "@/actions/channels";
import { Button } from "@/components/ui/button";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { AccionesCuenta, BotonConectar, ChannelManager, EstadoBadge } from "@/components/whatsapp/channel-manager";
import { getChannels } from "@/lib/queries";

export const metadata = { title: "Canales de Martina — Cubiko AI" };

/**
 * `?error=` lo escribe la pantalla de callback cuando Zernio no pudo confirmar
 * la conexión, para que el mensaje se vea acá y no en una pantalla intermedia
 * que el usuario ya dejó atrás.
 */
export default async function ConectarWhatsappPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; conectado?: string; canal?: string }>;
}) {
  const [cuentas, params] = await Promise.all([getChannels(), searchParams]);

  const channel = params.canal === "instagram" || params.canal === "whatsapp" ? params.canal : null;
  const web = cuentas.find(c=>c.canal==="web" && c.estado==="activa");
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Button asChild variant="outline" size="sm">
        <Link href="/configuracion"><ArrowLeft /> Integraciones</Link>
      </Button>
      <div>
        <h1 className="text-2xl font-semibold">
          {channel === "instagram" ? "Instagram" : channel === "whatsapp" ? "WhatsApp" : "Canales de Martina"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {channel ? "Administrá la conexión de tu cuenta con Martina." : "Elegí los canales por los que la inmobiliaria recibe consultas."}
        </p>
      </div>

      {params.error && (
        <div className="rounded-xl flex items-start gap-2 border border-destructive/30 bg-destructive/5 p-3">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />
          <p className="text-sm">{params.error}</p>
        </div>
      )}

      {params.conectado && !params.error && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
          La cuenta quedó conectada correctamente.
        </div>
      )}

      {channel !== "instagram" && <ChannelManager cuentas={cuentas.filter(c => c.canal === "whatsapp")} />}
      {channel !== "whatsapp" && (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">{channel ? "Cuentas de Instagram" : "Instagram"}</h2>
          {cuentas.filter(c => c.canal === "instagram").map(c => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex flex-wrap items-center gap-2">{c.display_name ?? "Cuenta de Instagram"}<EstadoBadge estado={c.estado} /></span>
              <AccionesCuenta cuenta={c} />
            </div>
          ))}
          {!cuentas.some(c => c.canal === "instagram" && c.estado === "activa") && <BotonConectar canal="instagram" />}
        </section>
      )}
      {!channel && (
        <section className="space-y-2 rounded-xl border bg-card p-4">
          <h2 className="font-semibold">Chat del sitio</h2>
          {web?.url_chat && <a className="block underline" href={web.url_chat}>Abrir enlace público para compartir</a>}
          <form action={cambiarChatWeb}>
            <Button name="activar" value={web ? "no" : "si"} variant="outline">
              {web ? "Desactivar chat web" : "Activar chat web"}
            </Button>
          </form>
        </section>
      )}
      {channel !== "instagram" && (
        <p className="text-xs text-muted-foreground">
          Al conectar WhatsApp, Meta te pedirá que elijas tu cuenta de WhatsApp Business y el número.
          Podés usar «Verificar» para comprobar la conexión.
        </p>
      )}
    </div>
  );
}

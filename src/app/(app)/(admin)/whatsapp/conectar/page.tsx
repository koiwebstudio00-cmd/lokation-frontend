import { cambiarChatWeb } from "@/actions/channels";
import { Button } from "@/components/ui/button";
import { TriangleAlert } from "lucide-react";
import { AccionesCuenta, BotonConectar, ChannelManager } from "@/components/whatsapp/channel-manager";
import { getChannels } from "@/lib/queries";

export const metadata = { title: "Conectar número — Cubiko AI" };

/**
 * `?error=` lo escribe la pantalla de callback cuando Zernio no pudo confirmar
 * la conexión, para que el mensaje se vea acá y no en una pantalla intermedia
 * que el usuario ya dejó atrás.
 */
export default async function ConectarWhatsappPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; conectado?: string }>;
}) {
  const [cuentas, params] = await Promise.all([getChannels(), searchParams]);

  const web = cuentas.find(c=>c.canal==="web" && c.estado==="activa");
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Canales de Martina</h1>
        <p className="text-sm text-muted-foreground">
          Elegí los canales por los que la inmobiliaria recibe consultas.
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
          Listo, el número quedó conectado. El agente ya recibe los mensajes que
          lleguen ahí.
        </div>
      )}

      <ChannelManager cuentas={cuentas.filter(c=>c.canal==="whatsapp")} />
      <section className="space-y-2 rounded-lg border p-4"><h2 className="font-semibold">Instagram</h2>
        {cuentas.filter(c=>c.canal==="instagram").map(c=><div key={c.id} className="flex items-center justify-between"><span>{c.display_name ?? "Cuenta de Instagram"} · {c.estado}</span><AccionesCuenta cuenta={c}/></div>)}
        {!cuentas.some(c=>c.canal==="instagram" && c.estado==="activa") && <BotonConectar canal="instagram"/>}
      </section>

      <section className="space-y-2 rounded-lg border p-4"><h2 className="font-semibold">Chat del sitio</h2>
        {web?.url_chat && <a className="block underline" href={web.url_chat}>Abrir enlace público para compartir</a>}
        <form action={cambiarChatWeb}><Button name="activar" value={web?"no":"si"} variant="outline">{web?"Desactivar chat web":"Activar chat web"}</Button></form>
      </section>
      <div className="space-y-2 text-xs text-muted-foreground">
        <p>
          Al tocar «Conectar WhatsApp» se abre la autorización de Meta: ahí se
          elige la cuenta de WhatsApp Business y el número. Meta puede pedir
          antes la verificación del negocio, un trámite suyo que tarda algunos
          días y que no depende de este panel.
        </p>
        <p>
          «Verificar» le pregunta a Zernio si el número sigue respondiendo — sirve
          para saber si el agente dejó de contestar porque se cayó la conexión o por
          otro motivo. Para probar al agente sin usar WhatsApp, está{" "}
          <strong>Probar agente</strong>, acá al lado en el menú.
        </p>
      </div>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Instagram, KeyRound } from "lucide-react";
import { WhatsappIcon } from "@/components/icons/whatsapp-icon";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription } from "@/components/ui/card";
import { getChannels } from "@/lib/queries";
import type { ChannelAccount } from "@/lib/types";

const integrations = [
  { name: "WhatsApp", channel: "whatsapp", description: "Gestioná el número de WhatsApp Business que recibe las consultas.", href: "/whatsapp/conectar?canal=whatsapp" },
  { name: "Instagram", channel: "instagram", description: "Vinculá tu cuenta profesional para recibir mensajes directos.", href: "/whatsapp/conectar?canal=instagram" },
  { name: "TikTok", description: "Contenido en video para mostrar tus propiedades en TikTok." },
  { name: "Tokko Broker", description: "Sincronización de tu cartera de propiedades con Tokko Broker." },
  { name: "Mercado Libre", description: "Publicación de inmuebles en Mercado Libre." },
  { name: "Argenprop", description: "Publicación de propiedades en Argenprop." },
  { name: "Zonaprop", description: "Publicación de propiedades en Zonaprop." },
  { name: "Personalizada", description: "Creá y administrá API keys para tu sitio web o sistema propio.", href: "/configuracion/personalizada" },
] as const;

type Integration = (typeof integrations)[number];

function IntegrationLogo({ name }: { name: Integration["name"] }) {
  switch (name) {
    case "WhatsApp":
      return <span className="grid size-11 place-items-center rounded-xl bg-[#20bc5b] text-white"><WhatsappIcon className="size-7" /></span>;
    case "Instagram":
      return <span className="grid size-11 place-items-center rounded-xl bg-linear-to-tr from-[#ffb530] via-[#ed1769] to-[#8234db] text-white"><Instagram className="size-8" /></span>;
    case "TikTok":
      return (
        <span className="grid size-11 place-items-center rounded-xl bg-black text-white">
          <svg viewBox="0 0 24 24" className="size-7 drop-shadow-[-1.5px_-1px_0_#25f4ee] drop-shadow-[1.5px_1px_0_#fe2c55]" fill="currentColor">
            <path d="M14 2h3a5.5 5.5 0 0 0 5 5v3.5a9 9 0 0 1-5-1.7v7a6.8 6.8 0 1 1-8-6.7v3.6a3.3 3.3 0 1 0 4.5 3.1V2Z" />
          </svg>
        </span>
      );
    case "Personalizada":
      return <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><KeyRound className="size-6" /></span>;
    case "Tokko Broker":
      return <Image src="/integraciones/tokko.png" alt="" width={72} height={44} className="h-11 w-auto object-contain dark:rounded-md dark:bg-white dark:p-1" />;
    case "Argenprop":
      return <Image src="/integraciones/argenprop.png" alt="" width={48} height={48} className="size-12" />;
    case "Mercado Libre":
      return (
        <span className="relative size-11 overflow-hidden rounded-xl bg-white">
          <Image src="/integraciones/mercado-libre.png" alt="" width={882} height={431} className="absolute h-auto max-w-none -left-1 -top-2 w-[119px]" />
        </span>
      );
    case "Zonaprop":
      return (
        <span className="relative size-11 overflow-hidden rounded-xl bg-white">
          <Image src="/integraciones/zonaprop.png" alt="" width={918} height={421} className="absolute h-auto max-w-none -left-1.5 -top-[15px] w-[190px] [clip-path:inset(0_80%_0_0)]" />
        </span>
      );
  }
}

function ConnectionStatus({ accounts }: { accounts: ChannelAccount[] }) {
  if (accounts.some(account => account.estado === "activa")) {
    return <Badge variant="outline" className="border-emerald-600/30 text-emerald-700 dark:text-emerald-400">Conectado</Badge>;
  }
  if (accounts.some(account => account.estado === "error")) {
    return <Badge variant="outline" className="text-destructive">Con problemas</Badge>;
  }
  return <Badge variant="outline" className="text-muted-foreground">Sin conectar</Badge>;
}

export async function Integrations() {
  const accounts = await getChannels();
  return (
    <section aria-label="Integraciones" className="grid gap-4 @lg:grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4">
      {integrations.map(item => (
        <Card key={item.name} className="relative flex min-w-0 flex-col gap-3 p-5 transition-colors has-[a:hover]:border-primary/60 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div aria-hidden className="flex h-12 items-center"><IntegrationLogo name={item.name} /></div>
            {"channel" in item && <ConnectionStatus accounts={accounts.filter(account => account.canal === item.channel)} />}
            {!("href" in item) && <Badge variant="secondary" className="font-normal">Próximamente</Badge>}
          </div>
          <div className="flex-1 space-y-1">
            <h2 className="font-semibold">{item.name}</h2>
            <CardDescription>{item.description}</CardDescription>
          </div>
          {"href" in item && (
            <Link href={item.href} prefetch={false} aria-label={"Configurar " + item.name}
              className="flex items-center gap-1.5 text-sm font-medium text-primary outline-none after:absolute after:inset-0 after:rounded-xl">
              Configurar <ArrowRight aria-hidden className="size-4" />
            </Link>
          )}
        </Card>
      ))}
    </section>
  );
}

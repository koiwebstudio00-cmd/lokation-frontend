import Link from "next/link";
import { Building2, Mail, MapPin, Pencil, Phone, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Cuenta } from "@/lib/cuenta";
import { CoverCard } from "./cover-card";
import { DataCopy } from "./data-copy";

const EDITAR = "/configuracion/inmobiliaria", FISCALES = "/configuracion/recibos";
type Inmobiliaria = Cuenta["inmobiliaria"];

function Contact({ icon: Icon, nombre, valor }: { icon: LucideIcon; nombre: string; valor?: string | null }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
      <div className="min-w-0 text-sm">
        <dt className="text-muted-foreground">{nombre}</dt>
        <dd className="font-medium break-words">{valor || <Link href={EDITAR} prefetch={false} className="text-primary underline-offset-4 hover:underline">Agregar</Link>}</dd>
      </div>
    </div>
  );
}

/** El membrete tal como sale en el PDF. Es papel: se ve claro también en modo oscuro. */
function ReceiptPreview({ i }: { i: Inmobiliaria }) {
  const falta = (texto: string) => <span className="rounded bg-amber-100 px-1 text-amber-900">{texto}</span>;
  return (
    <div aria-hidden className="relative flex min-h-56 flex-1 overflow-hidden rounded-xl bg-muted px-5 pt-5">
      <div className="mx-auto w-full max-w-sm rounded-t-md bg-white p-4 text-[0.6875rem] leading-relaxed text-neutral-600 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- puede ser una imagen embebida */}
            {i.logo ? <img src={i.logo} alt="" className="size-9 shrink-0 object-contain" /> : <Logo className="size-9" />}
            <div className="min-w-0">
              <p className="text-sm leading-snug font-semibold text-neutral-900">{i.nombre}</p>
              <p>{i.razon_social || falta("Razón social")}</p>
              <p className="whitespace-nowrap">{i.cuit ? `CUIT ${cuit(i.cuit)}` : falta("CUIT")}</p>
              <p className="truncate">{[i.direccion, i.ciudad].filter(Boolean).join(", ")}</p>
            </div>
          </div>
          <p className="w-min shrink-0 text-right font-medium text-neutral-900 @md:w-auto">Recibo 000124</p>
        </div>
        <div className="mt-4 space-y-2 border-t border-neutral-200 pt-4">
          {["w-3/5", "w-4/5", "w-2/5"].map((ancho) => <div key={ancho} className={`h-2 rounded-full bg-neutral-200 ${ancho}`} />)}
          <div className="ml-auto h-5 w-24 rounded bg-neutral-200" />
        </div>
      </div>
    </div>
  );
}
const cuit = (valor: string) => valor.replace(/^(\d{2})(\d{8})(\d)$/, "$1-$2-$3");

/** Datos de la inmobiliaria y dónde se usan. Se editan en Configuración. */
export function AgencySummary({ cuenta: { inmobiliaria: i, solicitud } }: { cuenta: Cuenta }) {
  const editar = (href: string, texto: string) => <Button asChild variant="outline" className="h-11 md:h-9"><Link href={href} prefetch={false}><Pencil />{texto}</Link></Button>;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 @4xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <CoverCard title={i.nombre} description={i.ciudad} media={
          <Avatar className="size-20 rounded-xl">
            {i.logo && <AvatarImage src={i.logo} alt="" className="rounded-xl object-contain" />}
            <AvatarFallback className="rounded-xl bg-primary/10 text-primary"><Building2 className="size-9" /></AvatarFallback>
          </Avatar>
        }>
          <dl className="mt-6 grid gap-5 @lg:grid-cols-2">
            <Contact icon={Phone} nombre="Teléfono" valor={i.telefono} />
            <Contact icon={Mail} nombre="Email" valor={i.email} />
            <Contact icon={MapPin} nombre="Dirección" valor={i.direccion} />
          </dl>
          <div className="mt-6">{editar(EDITAR, "Editar datos")}</div>
        </CoverCard>
        <Card className="flex flex-col rounded-2xl">
          <CardHeader><CardTitle className="text-lg">Así salís en los recibos</CardTitle><CardDescription>{i.razon_social && i.cuit ? "Cada cobro de alquiler genera su PDF con estos datos." : "Completá los datos fiscales para que salgan en cada recibo."}</CardDescription></CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            <ReceiptPreview i={i} />
            <div>{editar(FISCALES, "Editar datos fiscales")}</div>
          </CardContent>
        </Card>
      </div>
      <DataCopy solicitud={solicitud} />
    </div>
  );
}

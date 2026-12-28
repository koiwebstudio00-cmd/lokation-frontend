import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Building2, FolderLock, ListTodo, Plug, ReceiptText, SlidersHorizontal, Sparkles, Users } from "lucide-react";
import { Integrations } from "@/components/settings/integrations";
import { Card, CardDescription } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/api";
import { esAdmin } from "@/lib/permisos";
import { getPropertyCopyUsage } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata = { title: "Configuración — Cubiko AI" };

const sections = [
  { agency: false, title: "Integraciones", href: "/configuracion", icon: Plug },
  { agency: true, title: "Mi inmobiliaria", href: "/configuracion?seccion=mi-inmobiliaria", icon: Building2 },
];

const tools = [
  { title: "Gestión comercial", href: "/configuracion/gestion-comercial", icon: SlidersHorizontal,
    color: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
    description: "Definí horarios, plazos y avisos del tablero de consultas.", adminOnly: true },
  { title: "Recibos de alquiler", href: "/configuracion/recibos", icon: ReceiptText,
    color: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
    description: "Cargá la razón social y el CUIT que salen en los recibos.", adminOnly: true },
  { title: "Equipo", href: "/equipo", icon: Users, color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    description: "Invitá personas y administrá sus roles y permisos.", adminOnly: true },
  { title: "Archivos", href: "/archivos", icon: FolderLock, color: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    description: "Consultá las carpetas y los documentos compartidos." },
  { title: "Tareas", href: "/tareas", icon: ListTodo, color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    description: "Revisá pendientes, responsables y vencimientos." },
];

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ seccion?: string }>;
}) {
  const [me, params] = await Promise.all([getCurrentUser(), searchParams]);
  if (!me) redirect("/ingresar");
  const admin = esAdmin(me.rol);
  const agency = !admin || params.seccion === "mi-inmobiliaria";

  return (
    <div className="@container space-y-6">
      <h1 className="text-2xl font-semibold">Configuración</h1>
      {admin ? (
        <nav aria-label="Configuración" className="flex gap-4 border-b sm:gap-6">
          {sections.map(({ agency: forAgency, title, href, icon: Icon }) => {
            const active = agency === forAgency;
            return (
              <Link key={href} href={href} prefetch={false} aria-current={active ? "page" : undefined}
                className={cn("flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors",
                  active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
                <Icon aria-hidden className="hidden size-4 @sm:block" />
                {title}
              </Link>
            );
          })}
        </nav>
      ) : <h2 className="text-lg font-semibold">Mi inmobiliaria</h2>}
      {agency ? (
        <>
          <div className="grid gap-4 @lg:grid-cols-2 @5xl:grid-cols-3">
            {tools.filter(tool => admin || !tool.adminOnly).map(({ title, href, icon: Icon, color, description }) => (
              <Link key={href} href={href} prefetch={false} className="group rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
                <Card className="h-full space-y-3 p-5 transition-colors group-hover:border-primary/60">
                  <div className="flex items-center justify-between">
                    <span className={cn("grid size-11 place-items-center rounded-xl", color)}>
                      <Icon aria-hidden className="size-6" />
                    </span>
                    <ArrowUpRight aria-hidden className="size-4 text-muted-foreground group-hover:text-primary" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-semibold">{title}</h3>
                    <CardDescription>{description}</CardDescription>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          {admin && <CopyUsage />}
        </>
      ) : <Integrations />}
    </div>
  );
}

async function CopyUsage() {
  const copyUsage = await getPropertyCopyUsage();
  return (
    <section className="rounded-xl border bg-background" aria-labelledby="copy-usage-title">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-3">
        <Sparkles className="size-5 text-primary" />
        <h2 id="copy-usage-title" className="font-semibold">IA para fichas · últimos 30 días</h2>
      </div>
      {copyUsage ? (
        <>
          <div className="grid gap-4 p-4 text-sm sm:grid-cols-3">
            <div><p className="text-muted-foreground">Borradores generados</p><p className="text-xl font-semibold">{copyUsage.generations.toLocaleString("es-AR")}</p></div>
            <div><p className="text-muted-foreground">Tokens de entrada</p><p className="text-xl font-semibold">{copyUsage.input_tokens.toLocaleString("es-AR")}</p></div>
            <div><p className="text-muted-foreground">Tokens de salida</p><p className="text-xl font-semibold">{copyUsage.output_tokens.toLocaleString("es-AR")}</p></div>
          </div>
          <p className="px-4 pb-4 text-xs text-muted-foreground">Incluye sólo borradores de títulos y descripciones. Los tokens se suman cuando el proveedor informa su consumo; no representa un importe facturado.</p>
        </>
      ) : (
        <p className="p-4 text-sm text-muted-foreground">No pudimos cargar el consumo de IA. Intentá actualizar la página.</p>
      )}
    </section>
  );
}

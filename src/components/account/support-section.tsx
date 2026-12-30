import Link from "next/link";
import { Eye, Headset, MessagesSquare } from "lucide-react";
import { SupportContact } from "@/components/soporte/support-contact";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AccesoSoporte, Contacto } from "@/lib/cuenta";
import { formatDateTime } from "@/lib/utils";
import { SupportAccess } from "./support-access";

const Icono = ({ icon: Icon }: { icon: typeof Eye }) => <span aria-hidden className="mb-2 grid size-11 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>;
/** Pedir ayuda y, si hace falta, dejar que soporte vea el panel. */
export function SupportSection({ contacto, accesos, mirando }: { contacto: Contacto; accesos: AccesoSoporte[]; mirando: boolean }) {
  const abierto = accesos.find((a) => !a.cortadoAt && new Date(a.hasta) > new Date());
  return (
    <div className="grid grid-cols-1 items-start gap-5 @4xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <Card className="rounded-2xl">
        <CardHeader><Icono icon={Eye} /><CardTitle className="text-lg">{abierto ? "Soporte puede ver tu panel" : "Dejá que soporte vea tu panel"}</CardTitle>
          <CardDescription>{abierto ? `Ve lo mismo que ${abierto.administrador.nombre}, sin poder guardar cambios. Hasta el ${formatDateTime(abierto.hasta)}` : "Para encontrar un problema junto a vos. Ve lo mismo que ves, pero no puede guardar, borrar ni mandar nada. Lo cortás cuando quieras."}</CardDescription></CardHeader>
        <CardContent className="space-y-6">
          {!mirando && <SupportAccess abierto={Boolean(abierto)} />}
          {accesos.length > 0 && <div className="space-y-3 border-t pt-5"><h3 className="text-sm font-medium">Últimos accesos</h3>
            <ul className="space-y-3 text-sm">{accesos.map((a) => (
              <li key={a.id} className="space-y-1"><p>{a.administrador.nombre} lo dio del {formatDateTime(a.createdAt)} al {formatDateTime(a.cortadoAt ?? a.hasta)}</p>
                {a.entradas.length ? a.entradas.map((e) => <p key={e.id} className="text-muted-foreground">{e.operador} entró el {formatDateTime(e.createdAt)}</p>) : <p className="text-muted-foreground">No entró nadie.</p>}</li>
            ))}</ul></div>}
        </CardContent>
      </Card>
      <Card className="rounded-2xl">
        <CardHeader><Icono icon={Headset} /><CardTitle className="text-lg">Hablá con soporte</CardTitle><CardDescription>Contanos qué pasó. En Feedback queda el seguimiento y lo ve tu equipo.</CardDescription></CardHeader>
        <CardContent className="space-y-3"><SupportContact {...contacto} /><Button asChild variant="outline" className="h-11 md:h-9"><Link href="/feedback" prefetch={false}><MessagesSquare />Ir a Feedback</Link></Button></CardContent>
      </Card>
    </div>
  );
}

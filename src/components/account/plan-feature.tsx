import Link from "next/link";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { getCurrentUser } from "@/lib/api";
import { FUNCIONES, type Funcion } from "@/lib/cuenta";
import { esAdmin } from "@/lib/permisos";

/** Muestra la sección solo si el plan la incluye. La garantía es la API: responde 403. */
export async function PlanFeature({ funcion, children }: { funcion: Funcion; children: React.ReactNode }) {
  const me = await getCurrentUser();
  if (me?.funciones.includes(funcion)) return children;
  return (
    <Empty className="min-h-[60dvh]">
      <EmptyHeader><EmptyMedia variant="icon"><Lock /></EmptyMedia><EmptyTitle>Tu plan no incluye {FUNCIONES[funcion]}</EmptyTitle>
        <EmptyDescription>Lo que ya cargaste sigue guardado y vuelve a aparecer cuando se incluya. {!me || !esAdmin(me.rol) ? "El cambio de plan lo pide el administrador de la inmobiliaria." : ""}</EmptyDescription></EmptyHeader>
      {me && esAdmin(me.rol) && <EmptyContent><Button asChild className="h-11 md:h-9"><Link href="/cuenta#planes">Ver planes</Link></Button></EmptyContent>}
    </Empty>
  );
}

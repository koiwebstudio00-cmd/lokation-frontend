import { AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { CupoPropiedades } from "@/lib/queries";

/** Avisa cuando queda un 10 % del límite de propiedades, o nada. */
export function AvisoCupo({ cupo }: { cupo: CupoPropiedades | null }) {
  if (cupo?.limite == null) return null;
  const quedan = cupo.limite - cupo.usadas;
  if (quedan > cupo.limite / 10) return null;
  return (
    <Alert variant={quedan > 0 ? "default" : "destructive"}>
      <AlertTriangle aria-hidden />
      <AlertTitle>
        {quedan > 0
          ? `${quedan === 1 ? "Queda lugar para 1 propiedad" : `Queda lugar para ${quedan} propiedades`} más`
          : `Llegaste al límite de ${cupo.limite} propiedades`}
      </AlertTitle>
      <AlertDescription>
        {quedan > 0
          ? `La inmobiliaria tiene ${cupo.usadas} de ${cupo.limite}, contando borradores, privadas y las de Alquileres.`
          : "Para cargar otra, eliminá una que ya no uses o pedí que amplíen el límite. Las que ya están se pueden seguir editando."}
      </AlertDescription>
    </Alert>
  );
}

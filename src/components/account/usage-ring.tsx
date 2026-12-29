import type { LucideIcon } from "lucide-react";
import { usoDe } from "@/lib/cuenta";

/** Anillo que se llena con lo usado. Cambia a ámbar cuando se completa. */
export function UsageRing({ nombre, icon: Icon, usado, limite }: { nombre: string; icon: LucideIcon; usado: number; limite: number | null | undefined }) {
  const { porcentaje, resto, completo } = usoDe(usado, limite), numero = (n: number) => n.toLocaleString("es-AR");
  return (
    <div className="flex items-center gap-4 @md:flex-col @md:gap-3 @md:text-center">
      <div aria-hidden className="relative grid size-20 shrink-0 place-items-center">
        <svg viewBox="0 0 80 80" fill="none" strokeWidth="7" className="absolute inset-0 -rotate-90">
          <circle cx="40" cy="40" r="35" className="stroke-muted" strokeDasharray={limite == null ? "3 5" : undefined} pathLength={limite == null ? 120 : undefined} />
          {porcentaje > 0 && <circle cx="40" cy="40" r="35" pathLength="100" strokeDasharray={`${porcentaje} 100`} strokeLinecap="round" className={completo ? "stroke-status-warning-solid" : "stroke-primary"} />}
        </svg>
        <Icon className={completo ? "size-6 text-status-warning-fg" : "size-6 text-primary"} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{nombre}</p>
        <p className="tabular-nums"><span className="text-2xl font-semibold tracking-tight">{numero(usado)}</span>{limite != null && <span className="text-muted-foreground"> de {numero(limite)}</span>}</p>
        <p className={completo ? "text-sm font-medium text-status-warning-fg" : "text-sm text-muted-foreground"}>{resto}</p>
      </div>
    </div>
  );
}

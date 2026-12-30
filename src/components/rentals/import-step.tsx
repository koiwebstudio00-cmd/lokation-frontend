import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Bloque de la carga de un contrato en PDF: tarjeta con ícono de color y título numerado. */
export function ImportStep({ icon: Icon, tone, title, children }: { icon: LucideIcon; tone: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="grid min-w-0 gap-4 rounded-xl border bg-card p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <Icon className={cn("size-8 shrink-0 rounded-lg p-1.5", tone)} aria-hidden />
        {title}
      </h2>
      {children}
    </section>
  );
}

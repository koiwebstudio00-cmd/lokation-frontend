import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { toneSoft, type Tone } from "@/lib/rental-labels";

const progressTone: Record<Tone, string> = {
  success: "[&>[data-slot=progress-indicator]]:bg-status-success-solid",
  warning: "[&>[data-slot=progress-indicator]]:bg-status-warning-solid",
  danger: "[&>[data-slot=progress-indicator]]:bg-status-danger-solid",
  info: "[&>[data-slot=progress-indicator]]:bg-status-info-solid",
  neutral: "[&>[data-slot=progress-indicator]]:bg-status-neutral-solid",
};

/**
 * Tarjeta de indicador (plan 2 §2.1): ícono en un fondo suave del color del
 * indicador, número grande y una línea de contexto. Si tiene `href`, toda la
 * tarjeta lleva a la lista filtrada. `progress` (0 a 100) dibuja una barra
 * del mismo color.
 */
export function StatCard({ href, icon: Icon, tone, title, value, progress, children }: {
  href?: string;
  icon: LucideIcon;
  tone: Tone;
  title: string;
  value: React.ReactNode;
  progress?: number;
  children?: React.ReactNode;
}) {
  const card = (
    <Card className={cn("h-full gap-3 py-4", href && "transition-colors group-hover:bg-accent/40")}>
      {/* Celular: ícono arriba para que entren dos tarjetas por fila. */}
      <CardHeader className="flex flex-col-reverse gap-2 px-3 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-4">
        <div className="min-w-0 space-y-1.5">
          <CardDescription>{title}</CardDescription>
          <CardTitle className="text-lg tabular-nums sm:text-xl sm:whitespace-nowrap 2xl:text-2xl">{value}</CardTitle>
        </div>
        <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg sm:size-10", toneSoft[tone])} aria-hidden="true">
          <Icon className="size-4 sm:size-5" />
        </span>
      </CardHeader>
      {(children || progress !== undefined) && (
        <CardContent className="space-y-2 px-3 text-xs text-muted-foreground sm:px-4">
          {progress !== undefined && (
            <Progress value={progress} className={cn("h-1.5 bg-muted", progressTone[tone])} />
          )}
          {children}
        </CardContent>
      )}
    </Card>
  );
  if (!href) return card;
  return (
    <Link href={href} className="group rounded-xl focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
      {card}
    </Link>
  );
}

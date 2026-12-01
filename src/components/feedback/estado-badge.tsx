import { Bug, CircleHelp, Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { FeedbackEstado, FeedbackTipo } from "@/lib/types";

// Variantes de estado del sistema de diseño (claro y oscuro).
const ESTADO_VARIANT: Record<FeedbackEstado, "info" | "warning" | "secondary" | "success" | "neutral"> = {
  nuevo: "info",
  en_revision: "warning",
  planificada: "secondary",
  resuelta: "success",
  descartada: "neutral",
};

const ESTADO_LABELS: Record<FeedbackEstado, string> = {
  nuevo: "Nuevo",
  en_revision: "En revisión",
  planificada: "Planificada",
  resuelta: "Resuelta",
  descartada: "Descartada",
};

export function FeedbackEstadoBadge({ estado, className }: { estado: FeedbackEstado; className?: string }) {
  return (
    <Badge variant={ESTADO_VARIANT[estado]} className={className}>
      {ESTADO_LABELS[estado]}
    </Badge>
  );
}

const TIPO_LABELS: Record<FeedbackTipo, string> = {
  error: "Error",
  problema: "Problema",
  sugerencia: "Sugerencia",
};

const TIPO_ICONS: Record<FeedbackTipo, typeof Bug> = {
  error: Bug,
  problema: CircleHelp,
  sugerencia: Lightbulb,
};

const TIPO_COLOR: Record<FeedbackTipo, string> = {
  error: "text-red-600",
  problema: "text-amber-600",
  sugerencia: "text-violet-600",
};

export function FeedbackTipoBadge({ tipo }: { tipo: FeedbackTipo }) {
  const Icon = TIPO_ICONS[tipo];
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <Icon className={cn("size-3.5 shrink-0", TIPO_COLOR[tipo])} />
      {TIPO_LABELS[tipo]}
    </Badge>
  );
}

/**
 * Badge de shadcn/ui con personalizaciones permitidas por el plan de Alquileres
 * (docs/PLAN_UX_ALQUILERES.md §3.1):
 * - Variantes `destructive`, `success`, `warning`, `info` y `neutral`. Los tonos salen de
 *   los tokens `--status-*` de globals.css, que tienen valor en :root y .dark.
 * - `secondary` en modo oscuro usa el tono neutro: el token --secondary del tema
 *   oscuro es casi blanco y el badge quedaba encendido sobre fondo oscuro.
 * - `EstadoBadge` (estado de propiedad) es anterior al plan y se conserva; suma
 *   `borrador` con los tonos de advertencia.
 * - Se renderiza como `span` (igual que el original de shadcn) para poder ir
 *   dentro de un texto (`p`) sin romper el HTML.
 */
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { EstadoPropiedad } from "@/lib/types";

const badgeVariants = cva(
  "inline-flex rounded-md items-center px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-secondary text-secondary-foreground border dark:border-transparent dark:bg-status-neutral-bg dark:text-status-neutral-fg",
        outline: "border text-foreground",
        destructive: "bg-status-danger-bg text-status-danger-fg",
        success: "bg-status-success-bg text-status-success-fg",
        warning: "bg-status-warning-bg text-status-warning-fg",
        info: "bg-status-info-bg text-status-info-fg",
        neutral: "bg-status-neutral-bg text-status-neutral-fg",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

// Badge de estado de propiedad (design-system.md §3):
// verde disponible · amarillo reservado/proximamente · gris pausado · azul
// vendida/alquilada · oscuro privado (no se publica)
const ESTADO_STYLES: Record<EstadoPropiedad, string> = {
  disponible: "bg-[var(--estado-disponible-bg)] text-[var(--estado-disponible-fg)]",
  reservado: "bg-[var(--estado-reservada-bg)] text-[var(--estado-reservada-fg)]",
  proximamente: "bg-[var(--estado-reservada-bg)] text-[var(--estado-reservada-fg)]",
  pausado: "bg-muted text-muted-foreground",
  vendida: "bg-[var(--estado-vendida-bg)] text-[var(--estado-vendida-fg)]",
  alquilada: "bg-[var(--estado-vendida-bg)] text-[var(--estado-vendida-fg)]",
  privado: "bg-foreground text-background",
  // Incompleta: borde punteado para que no se confunda con una publicada.
  borrador: "border border-dashed border-status-warning-fg/50 bg-status-warning-bg text-status-warning-fg",
};

const ESTADO_LABELS: Record<EstadoPropiedad, string> = {
  disponible: "Disponible",
  reservado: "Reservado",
  proximamente: "Próximamente",
  pausado: "Pausado",
  vendida: "Vendida",
  alquilada: "Alquilada",
  privado: "Privado",
  borrador: "Borrador",
};

function EstadoBadge({
  estado,
  className,
  children,
}: {
  estado: EstadoPropiedad;
  className?: string;
  /** Texto en lugar de la etiqueta del estado (ej. "Borrador · faltan 3 datos"). */
  children?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-md items-center px-2.5 py-0.5 text-xs font-medium",
        ESTADO_STYLES[estado],
        className
      )}
    >
      {children ?? ESTADO_LABELS[estado]}
    </span>
  );
}

export { Badge, badgeVariants, EstadoBadge };

/**
 * Acción principal de una pantalla de Alquileres (plan §4.2).
 *
 * - Celular (< 768 px): barra fija abajo, a todo el ancho, con botones de
 *   44 px. Si la navegación inferior del panel está visible, se apoya encima
 *   de ella; si no, respeta la zona segura del equipo (variables
 *   `--mobile-action-*` de globals.css). globals.css también reserva su alto al
 *   final de la página para que no tape el último contenido.
 * - Tableta y escritorio: los mismos botones quedan en línea donde se ubique
 *   el componente (normalmente, a la derecha del título).
 *
 * Los botones se renderizan una sola vez, así que diálogos y estados abiertos
 * desde ellos no se duplican.
 */

import { cn } from "@/lib/utils";

function PrimaryActionBar({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="primary-action-bar"
      className={cn(
        "fixed inset-x-0 bottom-(--mobile-action-offset) z-30 flex gap-2 border-t bg-background/95 px-4 pt-3 pb-[calc(0.75rem+var(--mobile-action-safe-area))] backdrop-blur-lg *:h-11 *:flex-1 print:hidden",
        "md:static md:z-auto md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none md:*:h-9 md:*:flex-none",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export { PrimaryActionBar };

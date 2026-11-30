import { cn } from "@/lib/utils";
import { RentalPageHeader } from "./page-header";
import { EditorSolicitud } from "./solicitud-editor";

/**
 * Marco único de Solicitudes (lista y detalle): mismo encabezado, mismo
 * recuadro y la bandeja siempre del mismo ancho. A la derecha cambia solo el
 * contenido (el mensaje vacío o el chat), así elegir una conversación no hace
 * saltar la pantalla.
 *
 * - Escritorio (≥1024 px): bandeja de 24rem + contenido.
 * - Celular y tableta: la lista a pantalla completa; con una solicitud
 *   elegida, solo el chat, sin el encabezado de la página para darle alto.
 */
export function RequestsFrame({ inbox, children, selected = false }: {
  inbox: React.ReactNode;
  children: React.ReactNode;
  /** Hay una solicitud abierta (página del detalle). */
  selected?: boolean;
}) {
  return (
    <section className="min-w-0 space-y-4">
      <div className={cn(selected && "max-lg:hidden")}>
        <RentalPageHeader title="Solicitudes" description="Consultas, mantenimientos y reclamos de los inquilinos" primary={<EditorSolicitud />} />
      </div>
      <div className={cn(
        "flex min-h-[26rem] overflow-hidden rounded-xl border bg-card lg:h-[calc(100dvh-12rem)]",
        selected ? "h-[calc(100dvh-9rem)] md:h-[calc(100dvh-6.5rem)]" : "h-[calc(100dvh-17rem)] md:h-[calc(100dvh-12rem)]",
      )}>
        <div className={cn("w-full min-w-0 flex-col lg:flex lg:w-96 lg:shrink-0 lg:border-r", selected ? "hidden" : "flex")}>
          {inbox}
        </div>
        <div className={cn("min-w-0 flex-1", selected ? "flex" : "hidden lg:flex")}>{children}</div>
      </div>
    </section>
  );
}

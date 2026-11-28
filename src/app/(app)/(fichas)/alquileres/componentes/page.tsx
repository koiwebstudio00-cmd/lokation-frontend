import { notFound } from "next/navigation";
import { ComponentShowcase } from "./showcase";

/**
 * Pantalla de prueba de la Etapa 0 del plan de Alquileres
 * (docs/PLAN_UX_ALQUILERES.md §9): muestra cada pieza de la base de
 * componentes para revisarla en 360, 390, 768 y 1280 px, claro y oscuro.
 *
 * Solo existe en desarrollo; en producción responde 404.
 */
export default function ComponentesPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ComponentShowcase />;
}

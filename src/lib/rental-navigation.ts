/**
 * Menú del grupo «Alquileres» (plan §5.1). Es la única navegación del módulo:
 * no hay barra de pestañas superior.
 *
 * Personas sigue abriendo la vista de alquiler de Clientes hasta que la
 * pantalla propia llegue en la Etapa 4.
 */
export const rentalNavigation = [
  { href: "/alquileres", label: "Resumen", incluye: ["/alquileres/actividad"] },
  {
    href: "/alquileres/contratos",
    label: "Contratos",
    incluye: ["/alquileres/contratos/", "/alquileres/propiedades"],
  },
  { href: "/alquileres/pagos", label: "Pagos", incluye: ["/alquileres/pagos/"] },
  {
    href: "/alquileres/solicitudes",
    label: "Solicitudes",
    incluye: ["/alquileres/solicitudes/"],
  },
  { href: "/clientes?role=alquiler", label: "Personas", incluye: ["/alquileres/personas"] },
];

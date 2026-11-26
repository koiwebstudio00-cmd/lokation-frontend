export const rentalNavigation = [
  { href: "/alquileres", label: "Panel" },
  {
    href: "/alquileres/propiedades",
    label: "Propiedades",
    incluye: ["/alquileres/propiedades/"],
  },
  {
    href: "/alquileres/contratos",
    label: "Contratos",
    incluye: ["/alquileres/contratos/"],
  },
  {
    href: "/alquileres/solicitudes",
    label: "Solicitudes",
    incluye: ["/alquileres/solicitudes/"],
  },
  {
    href: "/clientes?role=alquiler",
    label: "Personas",
    incluye: ["/clientes"],
  },
];

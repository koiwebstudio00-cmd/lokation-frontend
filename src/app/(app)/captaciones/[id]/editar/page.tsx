import { redirect } from "next/navigation";

// Las captaciones se retiraron: en Cubiko las propiedades se cargan solo desde
// Propiedades (formulario único, con borrador). Las existentes quedan como
// historial de solo lectura en /captaciones.
export default function Page() {
  redirect("/propiedades/nueva");
}

import { redirect } from "next/navigation";

// Se publica desde la caja de la lista; este acceso la abre con el tipo elegido.
export default function NuevoReportePage() {
  redirect("/sugerencias-y-reportes?publicar=error");
}

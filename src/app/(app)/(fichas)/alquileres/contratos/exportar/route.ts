import { dia, importe } from "@/lib/csv";
import { exportarLista } from "@/lib/exportar";
import { estadoContratoBadge, pagoDelMesBadge } from "@/lib/rental-labels";

type Row = {
  property: { titulo: string; direccion: string | null };
  tenantPerson: { nombre: string };
  owners: string[];
  currentRent: string;
  currency: string;
  startDate: string;
  endDate: string;
  terminationDate: string | null;
  display_status: string;
  payment_status: string | null;
};

/** Descarga de Contratos (plan §6.2), con los mismos filtros de la pantalla. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  return exportarLista<Row>("alquileres", "/v1/rental-contracts", {
    status: params.get("status") ?? "vigente",
    q: params.get("q"),
    pago_del_mes: params.get("pago"),
    vence_en_dias: params.get("vence"),
    responsable: params.get("responsable"),
    property_id: params.get("propiedad"),
  }, {
    Propiedad: (r) => r.property.titulo, Dirección: (r) => r.property.direccion, Inquilino: (r) => r.tenantPerson.nombre, Propietarios: (r) => r.owners.join(", "),
    Moneda: (r) => r.currency, "Alquiler vigente": (r) => importe(r.currentRent), Inicio: (r) => dia(r.startDate), Fin: (r) => dia(r.terminationDate ?? r.endDate),
    Estado: (r) => estadoContratoBadge[r.display_status]?.[0] ?? r.display_status,
    "Pago del mes": (r) => r.payment_status && (pagoDelMesBadge[r.payment_status]?.[0] ?? r.payment_status),
  });
}

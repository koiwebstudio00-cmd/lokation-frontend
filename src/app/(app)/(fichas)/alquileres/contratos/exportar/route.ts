import { ApiError, apiFetch } from "@/lib/api";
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

const cell = (value: string) => (/[";\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
const day = (value: string) => value.slice(0, 10).split("-").reverse().join("/");
const amount = (value: string) =>
  new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value));

/** Exportar CSV de Contratos (plan §6.2), con los mismos filtros de la pantalla. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = {
    status: params.get("status") ?? "vigente",
    q: params.get("q") ?? undefined,
    pago_del_mes: params.get("pago") ?? undefined,
    vence_en_dias: params.get("vence") ?? undefined,
    responsable: params.get("responsable") ?? undefined,
    property_id: params.get("propiedad") ?? undefined,
    limit: 100,
  };
  const rows: Row[] = [];
  try {
    for (let page = 1; page <= 50; page++) {
      const result = await apiFetch<{ data: Row[]; meta: { total: number } }>("/v1/rental-contracts", { query: { ...query, page } });
      rows.push(...result.data);
      if (rows.length >= result.meta.total || !result.data.length) break;
    }
  } catch (error) {
    return new Response(null, { status: error instanceof ApiError ? error.status : 502 });
  }
  const header = ["Propiedad", "Dirección", "Inquilino", "Propietarios", "Moneda", "Alquiler vigente", "Inicio", "Fin", "Estado", "Pago del mes"];
  const lines = rows.map((r) =>
    [r.property.titulo, r.property.direccion ?? "", r.tenantPerson.nombre, r.owners.join(", "), r.currency, amount(r.currentRent),
      day(r.startDate), day(r.terminationDate ?? r.endDate), estadoContratoBadge[r.display_status]?.[0] ?? r.display_status,
      r.payment_status ? (pagoDelMesBadge[r.payment_status]?.[0] ?? r.payment_status) : ""].map(cell).join(";"),
  );
  return new Response("﻿" + [header.join(";"), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="alquileres.csv"',
      "Cache-Control": "no-store",
    },
  });
}

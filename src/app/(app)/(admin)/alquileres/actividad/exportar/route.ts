import { apiBinary, ApiError } from "@/lib/api";

/** Exportar CSV de Actividad (plan §8.3), con los filtros de la pantalla. Solo Admin (lo valida la API). */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const map: Record<string, string> = {
    tipo: "tipo", usuario: "actor_id", contrato: "contract_id", persona: "person_id",
    propiedad: "property_id", desde: "desde", hasta: "hasta",
  };
  const query = new URLSearchParams({ formato: "csv" });
  for (const [from, to] of Object.entries(map)) {
    const value = params.get(from);
    if (value && !(from === "tipo" && value === "todos")) query.set(to, value);
  }
  try {
    const response = await apiBinary(`/v1/rental-activity?${query}`);
    return new Response(await response.arrayBuffer(), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="actividad-alquileres.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return new Response(null, { status: error instanceof ApiError ? error.status : 502 });
  }
}

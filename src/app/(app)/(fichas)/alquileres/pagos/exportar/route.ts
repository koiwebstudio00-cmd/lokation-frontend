import { ApiError, apiBinary } from "@/lib/api";

/** Exportar CSV de Pagos → Recibidos (plan 2 §3.3), con los filtros de la pantalla. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = new URLSearchParams({ formato: "csv" });
  for (const name of ["q", "desde", "hasta", "medio", "estado"]) {
    const value = params.get(name);
    if (value) query.set(name, value);
  }
  try {
    const response = await apiBinary(`/v1/rental-received?${query}`);
    return new Response(await response.arrayBuffer(), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="pagos-recibidos.csv"', "Cache-Control": "no-store" },
    });
  } catch (error) {
    return new Response(null, { status: error instanceof ApiError ? error.status : 502 });
  }
}

import { ApiError, apiBinary } from "@/lib/api";

/** Exportar CSV de Pagos → Recibidos (plan §6.6), con los filtros de la pantalla. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = new URLSearchParams({ formato: "csv" });
  for (const name of ["mes", "medio", "comprobante", "q", "revertidos"]) {
    const value = params.get(name);
    if (value) query.set(name, value);
  }
  try {
    const response = await apiBinary(`/v1/rental-payments?${query}`);
    return new Response(await response.arrayBuffer(), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="pagos-recibidos.csv"', "Cache-Control": "no-store" },
    });
  } catch (error) {
    return new Response(null, { status: error instanceof ApiError ? error.status : 502 });
  }
}

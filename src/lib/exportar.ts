import { ApiError, apiFetch, type ApiInit } from "@/lib/api";
import { csv } from "@/lib/csv";

/** Descarga la lista completa, con los filtros de la pantalla: una columna por entrada. */
export async function exportarLista<T>(archivo: string, ruta: string, query: ApiInit["query"], columnas: Record<string, (fila: T) => unknown>, limit = 100) {
  const filas: T[] = [];
  try {
    for (let page = 1; ; page++) {
      const { data, meta } = await apiFetch<{ data: T[]; meta: { total: number } }>(ruta, { query: { ...query, page, limit } });
      filas.push(...data);
      if (!data.length || filas.length >= meta.total) break;
    }
  } catch (error) {
    return new Response(null, { status: error instanceof ApiError ? error.status : 502 });
  }
  return new Response(csv(Object.keys(columnas), filas.map((fila) => Object.values(columnas).map((valor) => valor(fila)))), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${archivo}.csv"`, "Cache-Control": "no-store" },
  });
}

import { ApiError, apiBinary } from "@/lib/api";

/** Comprobante de un pago a Cubiko. La API lo entrega solo al administrador de esa inmobiliaria. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  try {
    const response = await apiBinary(`/v1/cuenta/pagos/${id}/comprobante`);
    return new Response(response.body, { headers: { "Content-Type": response.headers.get("content-type") ?? "application/octet-stream", "X-Content-Type-Options": "nosniff",
      "Content-Disposition": response.headers.get("content-disposition") ?? "attachment", "Cache-Control": "private, no-store" } });
  } catch (error) {
    return new Response(error instanceof ApiError ? error.message : "No pudimos abrir el comprobante. Probá de nuevo.",
      { status: error instanceof ApiError ? error.status : 502, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}

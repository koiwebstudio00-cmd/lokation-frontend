import { ApiError, apiBinary } from "@/lib/api";

/** Recibo en PDF de un cobro: se ve en el navegador o se descarga (?descargar=1). */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const download = new URL(request.url).searchParams.get("descargar") === "1";
  try {
    const response = await apiBinary(`/v1/rental-payment-batches/${id}/receipt${download ? "" : "?preview=1"}`);
    return new Response(response.body, { headers: { "Content-Type": "application/pdf",
      "Content-Disposition": response.headers.get("content-disposition") ?? "inline", "Cache-Control": "private, no-store" } });
  } catch (error) {
    return new Response(error instanceof ApiError ? error.message : "No pudimos generar el recibo. Probá de nuevo.",
      { status: error instanceof ApiError ? error.status : 502, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
}

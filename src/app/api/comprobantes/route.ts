import { ApiError, apiBinary } from "@/lib/api";

/**
 * Sube un comprobante (plan de Alquileres B-6) a la API: ?lote=<id> para un
 * cobro o ?liquidacion=<id>&tipo=factura|comprobante para un pago al
 * propietario. El cuerpo es el archivo (imagen o PDF, hasta 10 MB).
 */
export async function POST(request: Request) {
  const params = new URL(request.url).searchParams;
  const batch = params.get("lote");
  const settlement = params.get("liquidacion");
  const name = (params.get("nombre") ?? "comprobante").slice(0, 200);
  const kind = params.get("tipo") === "factura" ? "factura" : "comprobante";
  const id = batch ?? settlement;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return Response.json({ error: "Comprobante sin destino." }, { status: 400 });
  const body = new Uint8Array(await request.arrayBuffer());
  if (body.byteLength > 10 * 1024 * 1024) return Response.json({ error: "El archivo supera los 10 MB." }, { status: 413 });
  const path = batch
    ? `/v1/rental-payment-batches/${id}/attachments?name=${encodeURIComponent(name)}`
    : `/v1/rental-settlements/${id}/attachments?name=${encodeURIComponent(name)}&kind=${kind}`;
  try {
    const response = await apiBinary(path, { method: "POST", body, contentType: "application/octet-stream" });
    return new Response(await response.text(), { status: response.status, headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return Response.json({ error: error instanceof ApiError ? error.message : "No pudimos subir el comprobante." },
      { status: error instanceof ApiError ? error.status : 502 });
  }
}

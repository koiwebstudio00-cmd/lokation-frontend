import { ApiError, apiBinary } from "@/lib/api";

/** Descarga o vista previa (?preview=1) de un comprobante, con la sesión del usuario. */
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const preview = new URL(request.url).searchParams.get("preview") === "1";
  try {
    const response = await apiBinary(`/v1/rental-payment-attachments/${id}${preview ? "?preview=1" : ""}`);
    return new Response(response.body, {
      headers: {
        "Content-Type": response.headers.get("content-type") ?? "application/octet-stream",
        "Content-Disposition": response.headers.get("content-disposition") ?? "attachment",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return new Response(null, { status: error instanceof ApiError ? error.status : 502 });
  }
}

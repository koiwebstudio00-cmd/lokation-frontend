import { apiBinary, ApiError } from "@/lib/api";
import { z } from "zod";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string; documento: string }> },
) {
  const { id, documento } = await params;
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(documento).success)
    return new Response(null, { status: 404 });
  try {
    const r = await apiBinary(
      `/v1/fichas/clientes/${id}/documentos/${documento}`,
    );
    return new Response(r.body, {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition":
          r.headers.get("content-disposition") ?? "attachment",
        "Content-Type":
          r.headers.get("content-type") ?? "application/octet-stream",
      },
    });
  } catch (e) {
    return new Response(null, {
      status: e instanceof ApiError ? e.status : 502,
    });
  }
}

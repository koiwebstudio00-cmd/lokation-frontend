import { ApiError, apiBinary } from "@/lib/api";

/** El PDF de un contrato por importar, para verlo mientras se revisan los datos. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  try {
    const response = await apiBinary(`/v1/rental-imports/${id}/file`);
    return new Response(response.body, { headers: { "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="contrato.pdf"', "Cache-Control": "private, no-store" } });
  } catch (error) {
    return new Response(null, { status: error instanceof ApiError ? error.status : 502 });
  }
}

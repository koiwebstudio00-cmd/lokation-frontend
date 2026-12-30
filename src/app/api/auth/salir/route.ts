import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/api";
import { SESSION_COOKIES } from "@/lib/session-cookies";

/**
 * Cuando la sesión dejó de servir pero sus cookies siguen en el navegador. Una
 * página no puede borrarlas, y con ellas /ingresar vuelve a mandar al inicio.
 */
export async function GET() {
  const sigue = await getCurrentUser();
  if (!sigue) { const store = await cookies(); for (const nombre of SESSION_COOKIES) store.delete(nombre); }
  return new Response(null, { status: 303, headers: { Location: sigue ? "/" : "/ingresar", "Cache-Control": "no-store" } });
}

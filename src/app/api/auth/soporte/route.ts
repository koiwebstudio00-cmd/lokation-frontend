import { persistLoginResponse } from "@/lib/api";
import { API_URL } from "@/lib/session-cookies";

/** Soporte entra a mirar el panel con el código que le dio superadmin. Sirve una vez y por un minuto. */
export async function GET(request: Request) {
  const codigo = new URL(request.url).searchParams.get("codigo") ?? "";
  const respuesta = await fetch(`${API_URL}/v1/auth/soporte`, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ codigo }) }).catch(() => null);
  if (respuesta?.ok) await persistLoginResponse(respuesta);
  return new Response(null, { status: 303, headers: { Location: respuesta?.ok ? "/" : "/ingresar?soporte=vencido", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

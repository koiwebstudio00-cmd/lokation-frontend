"use server";

import { z } from "zod";
import { apiFetch } from "@/lib/api";
import { portalRequest } from "@/lib/rental-portal";

type Contexto = { slug?: string };
type Resultado = { error?: string; id?: string };
const idValido = z.string().uuid();
async function enviar<T>(
  ctx: Contexto,
  path: string,
  method: "GET" | "POST" | "PATCH",
  body?: unknown,
) {
  if (ctx.slug) {
    if (method === "PATCH") throw Error("Acción reservada al equipo.");
    return portalRequest<T>(ctx.slug, "/solicitudes" + path, {
      method,
      body,
      authenticated: true,
    });
  }
  return apiFetch<T>("/v1/rental-requests" + path, { method, body });
}
export async function guardarSolicitud(
  ctx: Contexto,
  id: string | null,
  operacion: "mensaje" | "datos" | "entrada",
  body: Record<string, unknown>,
): Promise<Resultado> {
  try {
    if (id) idValido.parse(id);
    if (!id) {
      const result = await enviar<{ item: { id: string } }>(
        ctx,
        "",
        "POST",
        body,
      );
      return { id: result.item.id };
    }
    await enviar(
      ctx,
      "/" + id + (operacion === "datos" ? "" : operacion === "entrada" ? "/entries" : "/messages"),
      operacion === "datos" ? "PATCH" : "POST",
      body,
    );
    return { id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo guardar." };
  }
}
export async function ticketSolicitud(
  ctx: Contexto,
  meta: { nombre: string; size: number; tipo?: "audio" },
) {
  return enviar<{ token: string; url: string }>(
    ctx,
    "/archivos/ticket",
    "POST",
    meta,
  );
}
/** `chat`: el archivo llegó por WhatsApp o Instagram, no por una solicitud. */
export async function descargarAdjunto(ctx: Contexto & { chat?: boolean }, id: string) {
  idValido.parse(id);
  if (ctx.chat) return apiFetch<{ url: string }>("/v1/conversations/archivos/" + id + "/ticket");
  return enviar<{ url: string }>(ctx, "/archivos/" + id + "/ticket", "GET");
}

/** El usuario del equipo leyó la solicitud (no leídos de la bandeja). */
export async function marcarLeida(id: string) {
  if (!idValido.safeParse(id).success) return;
  await apiFetch("/v1/rental-requests/" + id + "/read", { method: "POST" }).catch(() => undefined);
}

export async function participantesSolicitud(id: string) {
  idValido.parse(id);
  type Person = {id:string; nombre:string};
  const {contract} = await apiFetch<{contract:{owner:Person; tenantPerson:Person}}>("/v1/rental-contracts/"+id);
  return [contract.tenantPerson, contract.owner];
}

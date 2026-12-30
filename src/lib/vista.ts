import { cookies } from "next/headers";

/**
 * Consultas conserva su vista por separado de Propiedades. El enlace
 * explícito tiene prioridad sobre la preferencia del navegador.
 */
export async function getVistaConsultas(vista?: string) {
  const valor = vista ?? (await cookies()).get("vista_consultas")?.value;
  return valor === "pipeline" || esVista(valor) ? valor : "tabla";
}

export type Vista = "tabla" | "cards";

export const VISTA_COOKIE = "vista";
export const VISTA_POR_DEFECTO: Vista = "tabla";

export function esVista(valor: string | undefined): valor is Vista {
  return valor === "tabla" || valor === "cards";
}

/** Lee la preferencia en un Server Component. */
export async function getVista(): Promise<Vista> {
  const cookieStore = await cookies();
  const valor = cookieStore.get(VISTA_COOKIE)?.value;
  return esVista(valor) ? valor : VISTA_POR_DEFECTO;
}

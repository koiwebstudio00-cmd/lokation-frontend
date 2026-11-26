"use server";
import { apiFetch } from "@/lib/api";
import { revalidatePath } from "next/cache";
import { z } from "zod";
export async function datosInmueble(id: string) {
  z.string().uuid().parse(id);
  return apiFetch<{
    owners: { person_id: string; nombre: string; contact: boolean }[];
    fee?: string | null;
  }>("/v1/rental-properties/" + id + "/rental");
}
export async function cambiarFicha(
  id: string,
  operacion: "responsable" | "titularidad" | "pagador",
  body: unknown,
) {
  try {
    z.string().uuid().parse(id);
    const path =
      operacion === "pagador"
        ? "/v1/rental-contracts/" + id + "/pagador"
        : "/v1/rental-properties/" +
          id +
          "/" +
          z.enum(["responsable", "titularidad"]).parse(operacion);
    await apiFetch(path, {
      method: operacion === "pagador" ? "PUT" : "POST",
      body,
    });
    revalidatePath(
      operacion === "pagador"
        ? "/alquileres/contratos/" + id
        : "/alquileres/propiedades/" + id,
    );
    return {};
  } catch (e) {
    return { error: e instanceof Error ? e.message : "No se pudo guardar." };
  }
}

export async function guardarHonorarios(id: string, form: FormData) {
  try {
    z.uuid().parse(id);
    const name = String(form.get("nombre") ?? "").trim();
    if (name)
      await apiFetch("/v1/honorarios-alquiler", {
        method: "POST",
        body: {
          name,
          percentage: z.coerce
            .number()
            .min(0)
            .max(100)
            .parse(form.get("porcentaje")),
        },
      });
    else
      await apiFetch("/v1/rental-properties/" + id + "/honorarios", {
        method: "POST",
        body: { category_id: form.get("categoria") || null },
      });
    revalidatePath("/alquileres/propiedades/" + id);
    return { success: true };
  } catch (e) {
    return {
      error:
        e instanceof Error
          ? e.message
          : "No se pudieron guardar los honorarios.",
    };
  }
}

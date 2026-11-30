"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { apiFetch, apiBinary, ApiError } from "@/lib/api";

export async function guardarFicha(
  id: string,
  operation: "datos" | "inmueble" | "documento",
  form: FormData,
) {
  if (!z.uuid().safeParse(id).success) return "Cliente inválido.";
  const path = "/v1/fichas/clientes/" + id;
  try {
    if (operation === "datos") {
      const fields = Object.fromEntries(
        [
          "dni",
          "cuit",
          "whatsapp",
          "modalidad",
          "entidad",
          "titular",
          "cuenta",
        ].map((k) => [k, form.get(k) || null]),
      );
      if (fields.modalidad === "pendiente") fields.modalidad = null;
      await apiFetch(path, {
        method: "PUT",
        body: { ...fields, same_phone: form.has("same_phone") },
      });
    } else if (operation === "inmueble") {
      await apiFetch(path + "/inmuebles", {
        method: "POST",
        body: {
          inmueble: form.get("inmueble"),
          caracter: form.get("caracter"),
        },
      });
    } else {
      const file = form.get("archivo");
      if (!(file instanceof File) || !file.size || file.size > 4 * 1024 * 1024)
        return "Seleccioná un archivo de hasta 4 MB.";
      const query = new URLSearchParams({
        nombre: file.name,
        tipo: String(form.get("tipo")),
      });
      if (form.get("relacion") && form.get("relacion") !== "persona")
        query.set("relacion", String(form.get("relacion")));
      await apiBinary(path + "/documentos?" + query, {
        method: "POST",
        body: new Uint8Array(await file.arrayBuffer()),
        contentType: "application/octet-stream",
      });
    }
    revalidatePath("/alquileres/personas/" + id);
    return "";
  } catch (e) {
    return e instanceof ApiError
      ? e.message
      : "No pudimos guardar los cambios.";
  }
}
export async function actualizarPagadores(id: string, form: FormData) {
  if (!z.uuid().safeParse(id).success) return "Contrato inválido.";
  const link = form.get("vinculo");
  if (link && !z.uuid().safeParse(link).success) return "Vínculo inválido.";
  try {
    await apiFetch(
      "/v1/fichas/contratos/" +
        id +
        "/pagadores" +
        (link ? "/" + link + "/finalizar" : ""),
      {
        method: "POST",
        body: link
          ? { motivo: form.get("motivo") }
          : { persona: form.get("persona") },
      },
    );
    revalidatePath("/alquileres/contratos/" + id);
    revalidatePath("/alquileres/contratos/" + id + "/pagadores");
    revalidatePath("/alquileres/personas/[id]", "page");
    return "";
  } catch (e) {
    return e instanceof ApiError
      ? e.message
      : "No pudimos actualizar el vínculo.";
  }
}

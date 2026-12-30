"use server";
import { apiFetch, ApiError } from "@/lib/api";
import { revalidatePath } from "next/cache";

export async function guardarSeguimiento(lead: string, datos: FormData) {
  const valor = (k: string) => String(datos.get(k) ?? "").trim();
  const lista = (v: string) =>
    v
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  const ruta = "/v1/leads/" + encodeURIComponent(lead) + "/busquedas";
  const accion = valor("accion"),
    id = encodeURIComponent(valor("id"));
  try {
    if (accion === "hito") {
      await apiFetch(ruta + "/avances", {
        method: "POST",
        body: {
          id: valor("operacion_id"),
          etapa: valor("etapa"),
          nota: valor("nota") || undefined,
          oportunidad_id: valor("oferta") || null,
        },
      });
    } else if (accion === "crear") {
      const criterios: Record<string, unknown> = { operacion: valor("operacion") };
      for (const k of ["moneda", "ciudad"]) if (valor(k)) criterios[k] = valor(k);
      for (const k of ["zonas", "requisitos", "preferencias", "tipo_propiedad"])
        if (valor(k)) criterios[k] = lista(valor(k));
      for (const k of ["dormitorios_min", "presupuesto_max"]) if (valor(k)) criterios[k] = Number(valor(k));
      await apiFetch(ruta, { method: "POST", body: { nombre: valor("nombre"), criterios } });
    } else if (accion === "enviar" || accion === "descartar") {
      await apiFetch(ruta + "/ofertas/" + id + "/" + accion, { method: "POST" });
    } else if (["pausar", "activar", "avance"].includes(accion)) {
      await apiFetch(ruta + "/" + id, {
        method: "PATCH",
        body:
          accion === "avance"
            ? { siguiente_paso: valor("paso") || null, fecha_paso: valor("fecha") || null }
            : { activa: accion === "activar" },
      });
    } else return "Acción desconocida.";
    revalidatePath("/consultas");
    revalidatePath(`/consultas/${lead}`);
    revalidatePath(`/consultas/${lead}/ficha`);
    return null;
  } catch (e) {
    return e instanceof ApiError ? e.message : "No se pudo guardar el cambio.";
  }
}

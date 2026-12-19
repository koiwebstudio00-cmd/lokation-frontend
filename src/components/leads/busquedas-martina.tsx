"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { guardarSeguimiento } from "@/actions/busquedas-martina";
import { moverConsulta } from "@/actions/leads";
import { ETAPAS, type Etapa } from "@/lib/types";
import type { FichaRapida, SeguimientoMartina } from "@/lib/queries";

export function BusquedasMartina({ lead, datos, ficha }: { lead: string; datos: SeguimientoMartina; ficha:FichaRapida }) {
  const [operacion, setOperacion] = useState("");
  const [propuesta, proponer] = useState<Etapa|null>(null);
  async function confirmar(destino:Etapa) {
    setOcupado(true);
    try {
      const error = await moverConsulta(lead,destino,{version:ficha.etapa_version,operacion_id:crypto.randomUUID()});
      setMensaje(error ?? "Etapa actualizada.");
      proponer(null);
    } finally { setOcupado(false); }
  }
  const [mensaje, setMensaje] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function guardar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (ocupado) return;
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(form, submitter);
    if (data.get("accion") === "hito") {
      const id = operacion || crypto.randomUUID();
      setOperacion(id);
      data.set("operacion_id", id);
    }
    setOcupado(true);
    try {
      const error = await guardarSeguimiento(lead, data);
      setMensaje(
        error ??
          (data.get("accion") === "enviar"
            ? "Respuesta en cola. Podés ver el estado en el chat."
            : "Cambio guardado."),
      );
      if (!error && data.get("accion")==="hito" && ficha.puede_mover) {
        const paso = data.get("etapa");
        const destino = paso==="reserva" ? "negociacion" : paso==="contacto" ? "en_seguimiento" : "visita";
        const orden:Etapa[]=["para_contactar","en_seguimiento","visita","negociacion"];
        proponer(orden.includes(ficha.etapa) && orden.indexOf(destino)>orden.indexOf(ficha.etapa) ? destino : null);
      }
      if (!error && ["hito", "crear"].includes(String(data.get("accion")))) {
        form.reset();
        setOperacion("");
      }
    } finally {
      setOcupado(false);
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Búsquedas y oportunidades</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <p>
          {datos.permiso
            ? "El contacto autorizó avisos de propiedades."
            : "Para recibir novedades, el contacto puede escribir AVISARME en su chat."}{" "}
          Puede retirar el permiso con BAJA.
        </p>
        {datos.busquedas.map((b) => (
          <section key={b.id} className="space-y-2 rounded-md border p-3">
            <h3 className="font-semibold">
              {b.nombre} · {b.activa ? "Activa" : "Pausada"}
            </h3>
            <p className="text-sm text-muted-foreground">
              {Object.entries(b.criterios)
                .map(([k, v]) => k.replaceAll("_", " ") + ": " + (Array.isArray(v) ? v.join(", ") : v))
                .join(" · ")}
            </p>
            {datos.abierta && (
              <form onSubmit={guardar} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={b.id} />
                <label>
                  Próximo paso
                  <Input name="paso" defaultValue={b.siguiente_paso ?? ""} maxLength={300} />
                </label>
                <label>
                  Fecha
                  <Input type="date" name="fecha" defaultValue={b.fecha_paso ?? ""} />
                </label>
                <Button size="sm" name="accion" value="avance" disabled={ocupado}>
                  Guardar avance
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  name="accion"
                  value={b.activa ? "pausar" : "activar"}
                  disabled={ocupado}
                >
                  {b.activa ? "Pausar" : "Activar"}
                </Button>
              </form>
            )}
            {datos.oportunidades
              .filter((o) => o.busqueda_id === b.id)
              .map((o) => (
                <form
                  key={o.id}
                  onSubmit={guardar}
                  className="flex flex-wrap items-center gap-2 border-t pt-2"
                >
                  <input type="hidden" name="id" value={o.id} />
                  <p className="grow">
                    {o.titulo} · {o.moneda} {Number(o.importe).toLocaleString("es-AR")} ·{" "}
                    {[o.zona, o.ciudad].filter(Boolean).join(", ")}
                    {o.afinidades?.length ? " · Coincide también en " + o.afinidades.join(", ") : ""}
                  </p>
                  {datos.responsable && datos.permiso && (
                    <Button size="sm" name="accion" value="enviar" disabled={ocupado}>
                      Enviar al lead
                    </Button>
                  )}
                  <Button size="sm" variant="outline" name="accion" value="descartar" disabled={ocupado}>
                    Descartar opción
                  </Button>
                </form>
              ))}
          </section>
        ))}
        {datos.abierta && (
          <details>
            <summary className="cursor-pointer font-medium">Agregar otra búsqueda</summary>
            <form onSubmit={guardar} className="mt-3 grid gap-3 sm:grid-cols-2">
              <label>
                Nombre de la búsqueda
                <Input name="nombre" required maxLength={120} />
              </label>
              <label>
                Operación
                <NativeSelect name="operacion">
                  <NativeSelectOption value="comprar">Comprar</NativeSelectOption>
                  <NativeSelectOption value="alquilar">Alquilar</NativeSelectOption>
                </NativeSelect>
              </label>
              <label>
                Tipo
                <NativeSelect name="tipo_propiedad">
                  <NativeSelectOption value="">Cualquiera</NativeSelectOption>
                  {[
                    "casa",
                    "departamento",
                    "monoambiente",
                    "duplex",
                    "quinta",
                    "local_comercial",
                    "oficina",
                    "galpon",
                    "estacionamiento",
                    "terreno",
                    "otro",
                  ].map((t) => (
                    <NativeSelectOption key={t} value={t}>
                      {t.replaceAll("_", " ")}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <label>
                Ciudad
                <Input name="ciudad" />
              </label>
              <label>
                Zonas, separadas por comas
                <Input name="zonas" />
              </label>
              <label>
                Dormitorios mínimos
                <Input name="dormitorios_min" type="number" min={0} max={20} />
              </label>
              <label>
                Moneda
                <NativeSelect name="moneda">
                  <NativeSelectOption value="">Sin definir</NativeSelectOption>
                  <NativeSelectOption>USD</NativeSelectOption>
                  <NativeSelectOption>ARS</NativeSelectOption>
                </NativeSelect>
              </label>
              <label>
                Presupuesto máximo
                <Input name="presupuesto_max" type="number" min={0} step="0.01" />
              </label>
              <label>
                Requisitos, separados por comas
                <Input name="requisitos" />
              </label>
              <label>
                Preferencias, separadas por comas
                <Input name="preferencias" />
              </label>
              <Button className="self-end" name="accion" value="crear" disabled={ocupado}>
                Crear búsqueda
              </Button>
            </form>
          </details>
        )}
        {datos.tomada && datos.responsable && (
          <form onSubmit={guardar} className="grid gap-2 sm:grid-cols-2">
            <label>
              Avance comercial
              <NativeSelect name="etapa">
                {["contacto", "visita_agendada", "visita_realizada", "reserva"].map((v) => (
                  <NativeSelectOption key={v} value={v}>
                    {v.replaceAll("_", " ")}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <label>
              Propiedad de la novedad
              <NativeSelect name="oferta">
                <NativeSelectOption value="">Sin vincular</NativeSelectOption>
                {datos.ofertas_enviadas.map((o) => (
                  <NativeSelectOption key={o.id} value={o.id}>
                    {o.titulo}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <label>
              Nota
              <Input name="nota" maxLength={500} />
            </label>
            <Button name="accion" value="hito" disabled={ocupado}>
              Registrar avance
            </Button>
          </form>
        )}
        {propuesta && propuesta!==ficha.etapa && <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted p-3 text-sm">
          <span>¿Mover la consulta a {ETAPAS[propuesta]}?</span>
          <Button size="sm" disabled={ocupado} onClick={()=>confirmar(propuesta)}>Mover consulta</Button>
          <Button size="sm" variant="ghost" onClick={()=>proponer(null)}>Mantener etapa</Button>
        </div>}
        {datos.avances?.length > 0 && (
          <section>
            <h3 className="font-semibold">Historial de avances</h3>
            <ul>
              {datos.avances.map((a) => (
                <li key={a.id}>
                  {a.etapa.replaceAll("_", " ")} · {a.autor} ·{" "}
                  {new Date(a.creado_at).toLocaleDateString("es-AR")}
                  {a.nota && " · " + a.nota}
                </li>
              ))}
            </ul>
          </section>
        )}
        {mensaje && (
          <p role="status" className="text-sm">
            {mensaje}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

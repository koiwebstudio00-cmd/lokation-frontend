import { getCurrentUser } from "@/lib/api";
import { clientRoleLabels, filtrosPersonas } from "@/lib/clients";
import { dia, importe, telefono } from "@/lib/csv";
import { exportarLista } from "@/lib/exportar";
import { filtrosConsulta, filtrosPropiedad } from "@/lib/queries";
import { ESTADOS_TAREA, filtrosTareas, PRIORIDADES, propiedadDe, type Tarea } from "@/lib/tareas";
import { CANALES, CLASIFICACIONES, ESTADOS, ESTADOS_LEAD, ETAPAS, OPERACIONES, tipoConDormitorios, type Etapa, type Lead, type Property } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import type { RentalPersonRow } from "../../(fichas)/alquileres/personas/page";

type Consulta = Pick<Lead, "nombre" | "email" | "telefono" | "mensaje" | "canal" | "estado" | "clasificacion"> & {
  etapa?: Etapa; createdAt: string; property?: { titulo: string } | null; assignee?: { nombre: string } | null;
};
type Propiedad = Pick<Property, "titulo" | "operacion" | "tipo" | "estado" | "moneda" | "direccion" | "zona" | "ciudad" | "ambientes" | "dormitorios" | "banios" | "expensas"> & {
  precio: string; precioAlquiler: string | null; monedaAlquiler: string | null; supCubierta: string | null; supTotal: string | null;
  createdAt: string; linkPublico?: string | null; user?: { nombre: string } | null;
};
const etiqueta = (opciones: { value: string; label: string }[], valor: string | null | undefined) => opciones.find((o) => o.value === valor)?.label ?? valor;
const precio = (moneda: string | null, valor: string | null) => Number(valor) ? `${moneda} ${importe(valor!)}` : "";

/** Descarga de consultas, personas, propiedades y tareas, con los filtros de cada pantalla. Solo el administrador. */
export async function GET(request: Request, { params }: { params: Promise<{ lista: string }> }) {
  const [me, { lista }] = await Promise.all([getCurrentUser(), params]);
  if (me?.rol !== "admin") return new Response(null, { status: 403 });
  const filtros = Object.fromEntries(new URL(request.url).searchParams);

  if (lista === "consultas") return exportarLista<Consulta>("consultas", "/v1/leads", filtrosConsulta(filtros), {
    Fecha: (c) => formatDate(c.createdAt), Nombre: (c) => c.nombre, Teléfono: (c) => telefono(c.telefono), Email: (c) => c.email,
    Canal: (c) => etiqueta(CANALES, c.canal), Etapa: (c) => c.etapa ? ETAPAS[c.etapa] : etiqueta(ESTADOS_LEAD, c.estado),
    Clasificación: (c) => etiqueta(CLASIFICACIONES, c.clasificacion), Responsable: (c) => c.assignee?.nombre, Propiedad: (c) => c.property?.titulo, Mensaje: (c) => c.mensaje,
  });
  if (lista === "personas") return exportarLista<RentalPersonRow>("personas", "/v1/rental-people", filtrosPersonas(filtros), {
    Nombre: (p) => p.nombre, Roles: (p) => p.roles.map((r) => clientRoleLabels[r]).join(", "), DNI: (p) => p.dni, CUIT: (p) => p.cuit,
    Teléfono: (p) => telefono(p.telefono), Email: (p) => p.email, "Contratos vigentes": (p) => p.vigentes,
    "Saldo pendiente": (p) => p.saldo.map((s) => precio(s.currency, s.amount)).join(" + "),
  });
  if (lista === "propiedades") return exportarLista<Propiedad>("propiedades", "/v1/properties", filtrosPropiedad(filtros), {
    Título: (p) => p.titulo, Operación: (p) => etiqueta(OPERACIONES, p.operacion), Tipo: (p) => tipoConDormitorios(p.tipo, p.dormitorios), Estado: (p) => etiqueta(ESTADOS, p.estado),
    "Precio de venta": (p) => p.operacion === "alquiler" ? "" : precio(p.moneda, p.precio),
    "Precio de alquiler": (p) => p.operacion === "alquiler" ? precio(p.moneda, p.precio) : precio(p.monedaAlquiler, p.precioAlquiler),
    Expensas: (p) => p.expensas, Dirección: (p) => p.direccion, Zona: (p) => p.zona, Ciudad: (p) => p.ciudad, Ambientes: (p) => p.ambientes, Dormitorios: (p) => p.dormitorios, Baños: (p) => p.banios,
    "Superficie cubierta (m²)": (p) => p.supCubierta?.replace(".", ","), "Superficie total (m²)": (p) => p.supTotal?.replace(".", ","),
    Responsable: (p) => p.user?.nombre, "Enlace público": (p) => p.linkPublico, Cargada: (p) => formatDate(p.createdAt),
  });
  if (lista === "tareas") return exportarLista<Tarea>("tareas", "/v1/tasks", filtrosTareas(filtros, "admin"), {
    Tarea: (t) => t.title, Detalle: (t) => t.description, Prioridad: (t) => PRIORIDADES[t.priority].label, Estado: (t) => ESTADOS_TAREA[t.status].label,
    "Para cuándo": (t) => dia(t.dueDate), Propiedad: (t) => { const p = propiedadDe(t); return p?.direccion ?? p?.titulo; }, Consulta: (t) => t.consulta?.lead.nombre,
    Responsable: (t) => t.assignedTo.nombre, "Pasada a": (t) => t.sharedName, Creada: (t) => formatDate(t.createdAt),
  }, 50);
  return new Response(null, { status: 404 });
}

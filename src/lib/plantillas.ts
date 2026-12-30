/** Plantillas de WhatsApp: mensajes que Meta aprueba y se pueden mandar pasadas las 24 horas. */
export type Uso = "seguimientos" | "novedades";
export type Plantilla = {
  id: string; nombre: string; idioma: string; categoria: string; estado: string; motivo: string | null;
  /** Con las variables por su nombre: «Hola {cliente}». */
  texto: string; ejemplos: Record<string, string>; encabezado: string | null; pie: string | null; botones: string[];
  variables: { nombre: string; automatica: boolean }[];
  editable: boolean; enviable: boolean; usos_posibles: Uso[]; en_uso: Uso[];
  envios: { enviados: number; entregados: number; leidos: number; fallidos: number };
  creada_at: string; actualizada_at: string;
};
export type Usos = { seguimientos: { plantilla_id: string | null; dias: number }; novedades: { plantilla_id: string | null } };
export type ListaPlantillas = { cuenta: { telefono: string | null; nombre: string | null } | null; actualizada: boolean; usos: Usos; seguimientos_activos: boolean; data: Plantilla[] };
export type EventoPlantilla = { accion: string; detalle: string | null; fecha: string; autor: string | null };
/** Una plantilla lista para un chat, con lo que Cubiko ya sabe de esa persona. */
export type PlantillaChat = { id: string; nombre: string; texto: string; botones: string[]; valores: { nombre: string; valor: string }[] };

type Tono = "success" | "warning" | "destructive" | "neutral" | "info";
export const ESTADOS: Record<string, { label: string; tono: Tono }> = {
  APPROVED: { label: "Aprobada", tono: "success" }, PENDING: { label: "En revisión", tono: "warning" }, IN_APPEAL: { label: "En apelación", tono: "warning" },
  REJECTED: { label: "Rechazada", tono: "destructive" }, PAUSED: { label: "Pausada por Meta", tono: "destructive" }, DISABLED: { label: "Desactivada por Meta", tono: "neutral" }
};
export const estadoDe = (estado: string) => ESTADOS[estado] ?? { label: estado, tono: "neutral" as const };
export const CATEGORIAS: Record<string, string> = { MARKETING: "Promoción", UTILITY: "Aviso", AUTHENTICATION: "Código de acceso" };
export const IDIOMAS: Record<string, string> = { es_AR: "Español (Argentina)", es: "Español", en_US: "Inglés (Estados Unidos)", pt_BR: "Portugués (Brasil)" };
export const USOS: Record<Uso, string> = { seguimientos: "Recordatorio", novedades: "Propiedad nueva" };

const MOTIVOS: Record<string, string> = {
  INVALID_FORMAT: "El formato no es válido. Suele ser por las variables: que estén muy juntas o sin un ejemplo claro.",
  ABUSIVE_CONTENT: "Meta interpretó que el contenido es abusivo o amenazante.",
  PROMOTIONAL: "Tiene contenido promocional y se envió como aviso. Creala de nuevo como promoción.",
  TAG_CONTENT_MISMATCH: "El contenido no corresponde al idioma o a la categoría elegida.",
  INCORRECT_CATEGORY: "La categoría no corresponde al contenido. Creala de nuevo con la otra categoría.",
  SCAM: "Meta interpretó que el mensaje puede ser engañoso."
};
export const motivoDe = (motivo: string | null) => (motivo && (MOTIVOS[motivo] ?? motivo)) || "Meta no informó el motivo. Revisá que el texto sea claro y que no parezca una promoción si la enviaste como aviso.";

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);
/** En Meta se guarda sin espacios ni mayúsculas. */
export const titulo = (nombre: string) => mayuscula(nombre.replaceAll("_", " "));

/** Las que completa Cubiko, con un ejemplo para la vista previa. */
export const VARIABLES: { nombre: string; label: string; ejemplo: string }[] = [
  { nombre: "cliente", label: "Nombre del cliente", ejemplo: "María" }, { nombre: "inmobiliaria", label: "Inmobiliaria", ejemplo: "tu inmobiliaria" },
  { nombre: "responsable", label: "Quién atiende", ejemplo: "Laura" }, { nombre: "propiedad", label: "Propiedad", ejemplo: "Departamento de 2 dormitorios" },
  { nombre: "enlace", label: "Enlace a la propiedad", ejemplo: "https://ejemplo.com/propiedades/departamento" }
];
export const etiqueta = (variable: string) => VARIABLES.find((v) => v.nombre === variable)?.label ?? mayuscula(variable);
const TOKEN = /\{([^{}\n]{1,40})\}/g;
const normal = (nombre: string) => nombre.trim().toLowerCase().replace(/\s+/g, " ");
/** Variables escritas en el texto que se completan a mano al enviar. */
export const propias = (texto: string) => [...new Set([...texto.matchAll(TOKEN)].map((m) => normal(m[1])).filter((n) => n && !VARIABLES.some((v) => v.nombre === n)))];
export const completar = (texto: string, valores: Record<string, string>) => texto.replace(TOKEN, (entera, nombre: string) => valores[normal(nombre)]?.trim() || entera);

export type Borrador = { nombre: string; categoria: string; texto: string; botones: string[]; ejemplos: Record<string, string> };
/** Puntos de partida para las situaciones más comunes. */
export const MODELOS: { label: string; borrador: Borrador }[] = [
  { label: "Retomar una consulta", borrador: { nombre: "Retomar consulta", categoria: "MARKETING", ejemplos: {}, botones: ["Sí, sigo buscando", "No, gracias"],
    texto: "Hola {cliente}, te escribimos de {inmobiliaria}. Hace unos días nos consultaste por una propiedad. ¿Seguís buscando?" } },
  { label: "Avisar una propiedad nueva", borrador: { nombre: "Propiedad nueva", categoria: "MARKETING", ejemplos: {}, botones: [],
    texto: "Hola {cliente}, entró una propiedad que coincide con tu búsqueda: {propiedad}. Podés verla en {enlace} y, si te interesa, respondé este mensaje." } },
  { label: "Confirmar una visita", borrador: { nombre: "Confirmar visita", categoria: "UTILITY", ejemplos: { "día y hora": "el lunes 10 a las 18" }, botones: ["Confirmo", "No puedo ir"],
    texto: "Hola {cliente}, soy {responsable}. Te confirmo la visita que coordinamos para {día y hora}. ¿Podés asistir?" } },
  { label: "Responder más tarde", borrador: { nombre: "Continuar consulta", categoria: "UTILITY", ejemplos: {}, botones: [],
    texto: "Hola {cliente}, soy {responsable} de {inmobiliaria}. Vi tu consulta y ya tengo la respuesta. ¿Seguimos por acá?" } }
];

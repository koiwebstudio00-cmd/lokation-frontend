export const avisos = {
  nueva: "Nueva consulta", asignacion: "Consulta asignada", derivacion: "Derivación sin reemplazo",
  avance: "Recordatorio de avance", silencio: "Sugerencia de pausa",
  sin_respuesta: "Recontacto vencido", respuesta: "Respuesta recibida",
} as const;
export type Canales = Record<keyof typeof avisos, { push: boolean; email: boolean }>;
export type Regla = { activa: boolean; plazo: number; dias: number[]; desde: number; hasta: number };
export type Tipo = Exclude<keyof typeof avisos, "nueva" | "derivacion">;
export type Reglas = Record<Tipo, Regla> & {
  diasCierres: number; avisos: boolean; automatizaciones: boolean;
};
export type Ejemplo = { desde: string } & Record<Exclude<Tipo, "respuesta">, string | null>;
export type Gestion = {
  version: number; escritura: boolean; reglas: Reglas; ejemplo: Ejemplo; zona: number;
  historial: { nombre: string; fecha: string; version: number }[];
};

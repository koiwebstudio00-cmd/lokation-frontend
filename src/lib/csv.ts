// Archivos para Excel: punto y coma, por la coma decimal, y BOM, por los acentos.

/** Un texto que empieza como fórmula se guarda como texto: Excel la ejecutaría al abrir el archivo. */
const celda = (valor: unknown) => {
  const texto = valor == null ? "" : String(valor);
  const seguro = /^[=+\-@\t\r]/.test(texto) && !/^-?[\d.,]+$/.test(texto) ? `'${texto}` : texto;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
};
export const csv = (encabezado: string[], filas: unknown[][]) =>
  "\uFEFF" + [encabezado, ...filas].map((fila) => fila.map(celda).join(";")).join("\r\n");

export const dia = (fecha: string | null | undefined) => fecha?.slice(0, 10).split("-").reverse().join("/") ?? "";
export const importe = (valor: string | number) =>
  new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(valor));
/** Con espacios: Excel toma un número largo como cifra y lo muestra redondeado. */
export const telefono = (valor: string | null | undefined) =>
  valor?.replace(/^\+/, "").replace(/^(\d*?)(\d{1,6})(\d{4})$/, "$1 $2 $3").trim() ?? "";

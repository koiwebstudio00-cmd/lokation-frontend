import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * La API ya devuelve la URL absoluta de la foto (servida por la API en
 * /media). Queda como identidad para no tocar los componentes que la llaman.
 *
 * OJO: `npx shadcn add` reescribe este archivo con su versión por defecto y se
 * lleva puestas todas estas funciones. Si después de correr el CLI el build
 * falla con "Export formatDateTime doesn't exist", es esto.
 */
export function imageUrl(path: string) {
  return path;
}

/** "$ 120.000" en pesos, "USD 85.000" en dólares. */
export function formatPrice(precio: number, moneda: string) {
  const simbolo = moneda === "ARS" ? "$" : moneda;
  return `${simbolo} ${new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
  }).format(precio)}`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Tucuman",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

/**
 * Link `wa.me` para abrir un chat de WhatsApp con el teléfono del lead.
 *
 * Kapso guarda los números argentinos sin el `9` de celular (ej.
 * `543815773949`), pero WhatsApp lo necesita para celulares. Si el número
 * empieza en `54` y no tiene el `9` justo después, se lo inserta. Números de
 * otros países quedan tal cual (solo se limpian los no-dígitos).
 */
export function waLink(telefono: string, texto?: string) {
  const numero = numeroWhatsapp(telefono) ?? telefono.replace(/\D/g, "");
  return `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

/** Número con país para WhatsApp. Un celular argentino vale sin prefijo: 381 555-1234 o 0381 15 555-1234. */
export function numeroWhatsapp(telefono: string): string | null {
  let d = telefono.replace(/\D/g, "").replace(/^00/, "");
  if (!/^\s*(\+|00)/.test(telefono) && !d.startsWith("54")) {
    const local = d.replace(/^0/, "").replace(/^(\d{2,4})15(\d{6,8})$/, (todo, area: string, resto: string) => area.length + resto.length === 10 ? area + resto : todo);
    if (local.length === 10) d = "54" + local;
  }
  if (d.startsWith("54") && d[2] !== "9") d = "549" + d.slice(2);
  return /^\d{8,15}$/.test(d) ? d : null;
}

export function formatDateTime(iso: string) {
  // El espacio de "a. m." cambia entre el servidor y el navegador: se unifica.
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Tucuman",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso)).replace(/\s/g, " ");
}

/** "hace 5 min", "hace 3 h", "ayer" y, después, la fecha. */
export function formatRelative(iso: string, now: Date = new Date()) {
  const min = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  const horas = Math.floor(min / 60);
  if (horas < 24) return `hace ${horas} h`;
  if (horas < 48) return "ayer";
  return formatDate(iso);
}

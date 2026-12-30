import type { PersonMatch, PropertyMatch } from "@/actions/nuevo-alquiler";

/** Lo que se leyó de un contrato en PDF. Lo que no figura o no se lee llega en null. */
export type ReadContract = {
  propiedad: { direccion: string | null; unidad: string | null; localidad: string | null; barrio: string | null; tipo: string | null };
  personas: { rol: "propietario" | "inquilino" | "garante" | "apoderado"; nombre: string; dni: string | null; cuit: string | null;
    telefono: string | null; email: string | null; porcentaje: number | null; representa: string | null }[];
  inicio: string | null; fin: string | null;
  alquiler: { importe: number | null; moneda: "ARS" | "USD" | null };
  primer_mes: number | null; vencimiento_dia: number | null;
  deposito: { importe: number | null; moneda: "ARS" | "USD" | null };
  actualizacion: { metodo: string | null; frecuencia_meses: number | null; porcentaje: number | null; primer_ajuste: string | null };
  adendas: { fecha: string | null; cambio: string }[];
  avisos: string[];
};
export type ImportDetail = {
  import: { id: string; name: string; status: "pendiente" | "leyendo" | "listo" | "sin_leer" | "cargado"; problem: string | null; contractId: string | null };
  reading: ReadContract | null;
  matches: { people: PersonMatch[][]; properties: PropertyMatch[] } | null;
  estimate: { amount: string; adjustments: number; since: string } | null;
};

export const PARTY_ROLES = { propietario: "Propietario", inquilino: "Inquilino", garante: "Garante" } as const;
export type PartyRole = keyof typeof PARTY_ROLES;
/** `choice`: "" sin elegir, "nuevo", "omitir" o el id de una ficha. */
export type Party = {
  key: string; rol: PartyRole; nombre: string; dni: string; cuit: string; telefono: string; email: string; percentage: string;
  choice: string; matches: PersonMatch[];
  /** Nombre de una ficha buscada a mano. */
  picked: string;
  /** Con una ficha parecida, quien revisa confirma si es la misma persona u otra. */
  confirmed: boolean;
};
export type ImportForm = {
  propertyId: string; direccion: string; ciudad: string; zona: string; tipo: string;
  start: string; end: string; dueDay: string; rent: string; currency: "ARS" | "USD"; firstAmount: string; partialMonths: "proporcional" | "completo";
  deposit: string; depositCurrency: "ARS" | "USD"; method: string; frequency: string; firstAdjustment: string; fixedPercent: string;
  people: Party[];
};

export const NEW_PROPERTY = "nueva";
const written = (value: number | null) => value === null ? "" : value.toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const emptyParty = (rol: PartyRole): Omit<Party, "key"> =>
  ({ rol, nombre: "", dni: "", cuit: "", telefono: "", email: "", percentage: "", choice: "nuevo", matches: [], picked: "", confirmed: false });

/** Reparte el 100 % en partes iguales; el primero completa la diferencia. */
export function evenShares(count: number) {
  const even = Math.floor(10000 / count) / 100;
  return Array.from({ length: count }, (_, i) => String(i ? even : Math.round((100 - even * (count - 1)) * 100) / 100).replace(".", ","));
}

/** Datos con los que arranca la revisión: los del PDF, y nada inventado para lo que no figura. */
export function initialImport({ reading: r, matches, estimate }: ImportDetail, today: string): ImportForm {
  const base: ImportForm = { propertyId: "", direccion: "", ciudad: "", zona: "", tipo: "", start: "", end: "", dueDay: "", rent: "", currency: "ARS", firstAmount: "",
    partialMonths: "proporcional", deposit: "", depositCurrency: "ARS", method: "", frequency: "", firstAdjustment: "", fixedPercent: "", people: [] };
  const withKeys = (people: Omit<Party, "key">[]) => people.map((p, i) => ({ ...p, key: `parte-${i}` }));
  if (!r) return { ...base, propertyId: NEW_PROPERTY, people: withKeys([emptyParty("propietario"), emptyParty("inquilino")]) };

  const properties = matches?.properties ?? [];
  const exact = properties.length === 1 && properties[0]!.exact && properties[0]!.elegible && !properties[0]!.ocupada ? properties[0]! : null;
  const people = r.personas.flatMap((p, i) => {
    if (p.rol === "apoderado") return [];
    const found = matches?.people[i] ?? [];
    const same = found.find((m) => m.reason === "documento");
    // Con fichas parecidas elige una persona; con el mismo documento, ya está resuelto.
    return [{ rol: p.rol, nombre: p.nombre, dni: p.dni ?? "", cuit: p.cuit ?? "", telefono: p.telefono ?? "", email: p.email ?? "",
      percentage: p.porcentaje === null ? "" : p.porcentaje.toLocaleString("es-AR"), choice: same ? same.id : found.length ? "" : "nuevo", matches: found, picked: "", confirmed: false }];
  });
  // El contrato lleva un inquilino: si firman varios, quedan a la vista para decidir.
  people.filter((p) => p.rol === "inquilino").slice(1).forEach((p) => { p.choice = "omitir"; });
  for (const rol of ["propietario", "inquilino"] as const) if (!people.some((p) => p.rol === rol)) people.push(emptyParty(rol));
  const owners = people.filter((p) => p.rol === "propietario");
  const shares = r.personas.filter((p) => p.rol === "propietario").map((p) => p.porcentaje);
  const complete = shares.length === owners.length && shares.every((v) => v !== null) && Math.round(shares.reduce<number>((sum, v) => sum + v!, 0) * 100) === 10000;
  if (!complete) evenShares(owners.length).forEach((share, i) => { owners[i]!.percentage = share; });

  // En un contrato en curso el PDF trae el importe inicial: se propone el de hoy, estimado con los ajustes que pasaron.
  const inProgress = Boolean(r.inicio) && r.inicio!.slice(0, 7) < today.slice(0, 7);
  return { ...base,
    propertyId: exact ? exact.id : properties.length ? "" : NEW_PROPERTY,
    direccion: [r.propiedad.direccion, r.propiedad.unidad].filter(Boolean).join(", "), ciudad: r.propiedad.localidad ?? "", zona: r.propiedad.barrio ?? "", tipo: r.propiedad.tipo ?? "",
    start: r.inicio ?? "", end: r.fin ?? "", dueDay: String(r.vencimiento_dia ?? ""),
    rent: inProgress && estimate ? written(Number(estimate.amount)) : written(r.alquiler.importe), currency: r.alquiler.moneda ?? "ARS",
    firstAmount: inProgress ? "" : written(r.primer_mes),
    deposit: written(r.deposito.importe), depositCurrency: r.deposito.moneda ?? r.alquiler.moneda ?? "ARS",
    method: r.actualizacion.metodo ?? "", frequency: String(r.actualizacion.frecuencia_meses ?? ""), firstAdjustment: r.actualizacion.primer_ajuste ?? "",
    fixedPercent: r.actualizacion.porcentaje === null ? "" : r.actualizacion.porcentaje.toLocaleString("es-AR"),
    people: withKeys(people) };
}

/** Lo que conviene mirar antes de confirmar: lo que avisó la lectura y lo que se resolvió por defecto. */
export function readingNotes({ reading: r }: ImportDetail) {
  if (!r) return [];
  const notes = [...r.avisos];
  const owners = r.personas.filter((p) => p.rol === "propietario");
  if (owners.length > 1 && owners.some((p) => p.porcentaje === null)) notes.push("El contrato no dice qué porcentaje tiene cada propietario. Lo repartimos en partes iguales.");
  if (r.personas.filter((p) => p.rol === "inquilino").length > 1) notes.push("Firman varios inquilinos y el alquiler lleva uno. Elegimos el primero: podés cambiarlo en el paso 4.");
  for (const p of r.personas.filter((x) => x.rol === "apoderado")) notes.push(`${p.nombre} firma como apoderado${p.representa ? ` de ${p.representa}` : ""}.`);
  return notes;
}

import assert from "node:assert/strict";
import test from "node:test";
import { evenShares, initialImport, readingNotes } from "../src/lib/importar-contrato.ts";

const persona = (rol, nombre, extra = {}) => ({ rol, nombre, dni: null, cuit: null, telefono: null, email: null, porcentaje: null, representa: null, ...extra });
const detalle = (reading = {}, extra = {}) => ({
  import: { id: "i", name: "contrato.pdf", status: "listo", problem: null, contractId: null },
  reading: { propiedad: { direccion: "San Martín 1250", unidad: "3 B", localidad: "Tucumán", barrio: null, tipo: "departamento" },
    personas: [persona("propietario", "Ana"), persona("inquilino", "Dani", { dni: "30111222" })],
    inicio: "2027-02-01", fin: "2029-01-31", alquiler: { importe: 420000.5, moneda: "ARS" }, primer_mes: null, vencimiento_dia: null,
    deposito: { importe: null, moneda: null }, actualizacion: { metodo: "IPC", frecuencia_meses: 3, porcentaje: null, primer_ajuste: null }, adendas: [], avisos: [], ...reading },
  matches: { people: [[], []], properties: [] }, estimate: null, ...extra,
});
const hoy = "2026-12-28";
const cliente = (id, reason) => ({ id, nombre: id, roles: [], dni: null, cuit: null, telefono: null, email: null, reason });

test("completa lo que leyó y deja vacío lo que no figura", () => {
  const f = initialImport(detalle(), hoy);
  assert.deepEqual([f.propertyId, f.direccion, f.ciudad, f.tipo], ["nueva", "San Martín 1250, 3 B", "Tucumán", "departamento"]);
  assert.deepEqual([f.rent, f.currency, f.method, f.frequency], ["420.000,50", "ARS", "IPC", "3"]);
  assert.deepEqual([f.dueDay, f.deposit, f.firstAdjustment], ["", "", ""]);
  assert.deepEqual(f.people.map((p) => [p.rol, p.nombre, p.choice]), [["propietario", "Ana", "nuevo"], ["inquilino", "Dani", "nuevo"]]);
});

test("en un contrato en curso propone el alquiler de hoy estimado, y si no se puede, el del PDF", () => {
  const enCurso = { inicio: "2026-04-01", fin: "2028-03-31" };
  assert.equal(initialImport(detalle(enCurso, { estimate: { amount: "600000.00", adjustments: 2, since: "2026-10" } }), hoy).rent, "600.000,00");
  assert.equal(initialImport(detalle(enCurso), hoy).rent, "420.000,50");
});

test("vincula solo la ficha con el mismo documento; las parecidas las decide una persona", () => {
  const f = initialImport(detalle({}, { matches: { people: [[cliente("ana", "nombre")], [cliente("dani", "documento")]], properties: [] } }), hoy);
  assert.deepEqual(f.people.map((p) => p.choice), ["", "dani"]);
});

test("elige la propiedad solo si es la misma unidad y está libre", () => {
  const p = { id: "p", titulo: "Depto", direccion: "San Martín 1250, 3 B", exact: true, elegible: true, ocupada: false };
  const con = (...properties) => initialImport(detalle({}, { matches: { people: [[], []], properties } }), hoy).propertyId;
  assert.equal(con(p), "p");
  assert.equal(con({ ...p, ocupada: true }), "");
  assert.equal(con({ ...p, exact: false }), "");
  assert.equal(con(p, { ...p, id: "q", exact: false }), "");
});

test("reparte la titularidad sin inventar porcentajes y deja un solo inquilino", () => {
  const tres = [persona("propietario", "Ana"), persona("propietario", "Beto"), persona("propietario", "Caro"), persona("inquilino", "Dani"), persona("inquilino", "Eva"), persona("apoderado", "Fede", { representa: "Ana" })];
  const d = detalle({ personas: tres }, { matches: { people: tres.map(() => []), properties: [] } });
  const f = initialImport(d, hoy);
  assert.deepEqual(f.people.map((p) => p.percentage), ["33,34", "33,33", "33,33", "", ""]);
  assert.deepEqual(f.people.map((p) => p.choice), ["nuevo", "nuevo", "nuevo", "nuevo", "omitir"]);
  const notas = readingNotes(d).join(" ");
  for (const parte of ["partes iguales", "varios inquilinos", "Fede firma como apoderado de Ana"]) assert.ok(notas.includes(parte), parte);
  const escritos = [persona("propietario", "Ana", { porcentaje: 70 }), persona("propietario", "Beto", { porcentaje: 30 }), persona("inquilino", "Dani")];
  assert.deepEqual(initialImport(detalle({ personas: escritos }), hoy).people.map((p) => p.percentage), ["70", "30", ""]);
  assert.deepEqual(evenShares(2), ["50", "50"]);
});

test("sin lectura arranca vacío, con las dos partes que siempre van", () => {
  const f = initialImport({ ...detalle(), reading: null, matches: null }, hoy);
  assert.deepEqual([f.propertyId, f.rent, f.start], ["nueva", "", ""]);
  assert.deepEqual(f.people.map((p) => p.rol), ["propietario", "inquilino"]);
  assert.deepEqual(readingNotes({ ...detalle(), reading: null }), []);
});

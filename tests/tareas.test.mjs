import assert from "node:assert/strict";
import test from "node:test";
import { mensajeTarea, vencimiento } from "../src/lib/tareas.ts";
import { numeroWhatsapp, waLink } from "../src/lib/utils.ts";

const tarea = (extra) => ({ title: "Arreglar la canilla", description: "", dueDate: null, property: null, consulta: null, ...extra });

test("el mensaje lleva la propiedad y la fecha", () => {
  assert.equal(mensajeTarea(tarea({ description: "Pierde agua.", dueDate: "2027-01-05T00:00:00.000Z", property: { id: "1", titulo: "Belgrano", direccion: "Belgrano 100", ciudad: "Yerba Buena" } })),
    "*Arreglar la canilla*\n\nPierde agua.\n\nPropiedad: Belgrano, Belgrano 100, Yerba Buena\nPara el 05/01/2027");
  assert.equal(mensajeTarea(tarea()), "*Arreglar la canilla*");
});
test("no repite la propiedad que ya anotó Martina", () => {
  const description = "Ana (inquilino)\nBelgrano · Belgrano 100\nTeléfono: 5493815551234\n\nPierde agua.";
  assert.equal(mensajeTarea(tarea({ description, property: { id: "1", titulo: "Belgrano", direccion: "Belgrano 100" } })), "*Arreglar la canilla*\n\n" + description);
});
test("una visita lleva el contacto de la consulta", () => {
  assert.equal(mensajeTarea(tarea({ title: "Coordinar visita", consulta: { leadId: "1", lead: { assignedTo: null, nombre: "Ana Paz", telefono: "381 555 1234", property: { titulo: "Depto Centro", direccion: null } } } })),
    "*Coordinar visita*\n\nPropiedad: Depto Centro\nContacto: Ana Paz, 381 555 1234");
});
test("dice cuándo vence", () => {
  assert.deepEqual(["2026-12-28", "2026-12-29", "2026-12-27", "2026-12-20", "2027-01-05"].map((f) => vencimiento(f, "2026-12-28")),
    [{ vencida: false, texto: "Hoy" }, { vencida: false, texto: "Mañana" }, { vencida: true, texto: "Venció ayer" }, { vencida: true, texto: "Venció el 20/12/2026" }, { vencida: false, texto: "05/01/2027" }]);
  assert.equal(vencimiento(null, "2026-12-28"), null);
});
test("entiende los teléfonos como se escriben acá", () => {
  for (const t of ["381 555-1234", "0381 15 555-1234", "381155551234", "+54 9 381 555 1234", "543815551234", "0054 9 381 5551234"]) assert.equal(numeroWhatsapp(t), "5493815551234", t);
  assert.equal(numeroWhatsapp("11 15 5555 1234"), "5491155551234");
  assert.equal(numeroWhatsapp("+1 305 555 1234"), "13055551234");
  assert.equal(numeroWhatsapp("555"), null);
  assert.equal(waLink("", "Hola ¿venís?"), "https://wa.me/?text=Hola%20%C2%BFven%C3%ADs%3F");
});

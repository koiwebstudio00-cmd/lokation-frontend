import assert from "node:assert/strict";
import test from "node:test";
import { diaDe, fechaCorta, fechaLarga, mesDe, periodoDe, usoDe } from "../src/lib/cuenta.ts";

test("dice cuánto falta y cuánto pasó del período", () => {
  const p = (estado, desde, vence) => periodoDe({ estado, desde, vence }, "2027-01-10");
  assert.equal(p("sin_vencimiento", "2027-01-01", null), null);
  assert.deepEqual(p("al_dia", "2027-01-05", "2027-01-25"), { texto: "Faltan 15 días para el próximo pago", avance: 25 });
  assert.equal(p("al_dia", "2026-12-11", "2027-01-11").texto, "Falta 1 día para el próximo pago");
  assert.deepEqual(p("al_dia", "2026-12-10", "2027-01-10"), { texto: "El plan vence hoy", avance: 100 });
  assert.equal(p("prueba", "2026-12-28", "2027-01-23").texto, "Te quedan 13 días de prueba");
  assert.equal(p("prueba", "2027-01-10", "2027-01-10").avance, 100);
  assert.deepEqual(p("vencida", "2026-12-08", "2027-01-07"), { texto: "El plan venció hace 3 días", avance: 100 });
});
test("dice cuánto queda de cada límite", () => {
  assert.deepEqual(usoDe(28, 34), { porcentaje: (28 / 34) * 100, resto: "Quedan 6", completo: false });
  assert.deepEqual(usoDe(1, 1), { porcentaje: 100, resto: "Completo", completo: true });
  assert.deepEqual(usoDe(40, 34), { porcentaje: 100, resto: "Completo", completo: true });
  assert.deepEqual(usoDe(0, 0), { porcentaje: 0, resto: "No incluido", completo: false });
  assert.deepEqual(usoDe(5, null), { porcentaje: 0, resto: "Sin límite", completo: false });
});
test("las fechas no se corren de día", () => {
  assert.equal(fechaCorta("2027-02-10T00:00:00.000Z"), "10 feb 2027");
  assert.equal(fechaLarga("2027-02-10"), "10 de febrero de 2027");
  assert.equal(diaDe("2026-12-29T01:30:00.000Z"), "2026-12-28");
  assert.deepEqual([mesDe("2026-12-31"), mesDe("2026-12-31", 1)], ["diciembre", "enero"]);
});

test("los textos agotados dejan disponible el cupo independiente de plantillas", () => {
  const uso = { seguimientos: 50, seguimientos_plantilla: 0 };
  assert.equal(usoDe(uso.seguimientos, 50).completo, true);
  assert.equal(usoDe(uso.seguimientos_plantilla, 50).resto, "Quedan 50");
  assert.equal(usoDe(50, 50).resto, "Completo");
});

import { dineroCuenta, estadoCuota } from "../src/lib/cuenta.ts";
test("Mi cuenta distingue pagos parciales, cuotas vencidas y canceladas sin redondear centavos", () => {
  const q = { vencimiento:"2027-01-15", importe:"245.00", saldo:"55.09" };
  assert.equal(dineroCuenta(q.saldo,"USD"), "USD 55,09");
  assert.equal(estadoCuota(q,"2027-01-14"),"Pago parcial");
  assert.equal(estadoCuota(q,"2027-01-15"),"Vence hoy");
  assert.equal(estadoCuota(q,"2027-01-16"),"Vencida");
  assert.equal(estadoCuota({...q,saldo:"0.00"},"2027-01-16"),"Pagada");
});

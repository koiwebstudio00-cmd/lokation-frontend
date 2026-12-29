import assert from "node:assert/strict";
import test from "node:test";
import { csv, dia, importe, telefono } from "../src/lib/csv.ts";

test("arma un archivo que Excel abre con acentos y columnas", () => {
  assert.equal(csv(["Nombre", "Detalle"], [["Ana Paz", 'Dijo "sí"; llama\nmañana'], ["José", null]]),
    '\uFEFFNombre;Detalle\r\nAna Paz;"Dijo ""sí""; llama\nmañana"\r\nJosé;');
});
test("un mensaje que empieza como fórmula queda como texto", () => {
  assert.equal(csv(["Mensaje"], [['=HYPERLINK("http://x")'], ["@algo"], ["-3 grados"], ["-1.234,50"]]),
    `\uFEFFMensaje\r\n"'=HYPERLINK(""http://x"")"\r\n'@algo\r\n'-3 grados\r\n-1.234,50`);
});
test("los teléfonos largos no se redondean ni pierden el cero", () => {
  assert.deepEqual(["5493815551234", "+5493815551234", "3815551234", "0381 15 555-1234", "+54 9 381 555 1234", null].map(telefono),
    ["549 381555 1234", "549 381555 1234", "381555 1234", "0381 15 555-1234", "54 9 381 555 1234", ""]);
});
test("fechas e importes en el formato de acá", () => {
  assert.equal(dia("2027-01-05T00:00:00.000Z"), "05/01/2027");
  assert.equal(dia(null), "");
  assert.equal(importe("1234567.5"), "1.234.567,50");
});

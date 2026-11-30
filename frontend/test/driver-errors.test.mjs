import assert from "node:assert/strict";
import test from "node:test";
import { driverErrorMessage } from "../src/features/driver-linking/errors.ts";

test("preserva orientacoes de validacao e conflito enviadas pela API", () => {
  for (const status of [400, 409, 422]) {
    assert.equal(driverErrorMessage(status, " Informe um CPF valido. "), "Informe um CPF valido.");
  }
});
test("oculta detalhes internos de erros do servidor", () => {
  for (const status of [500, 502, 503]) {
    const message = driverErrorMessage(status, "SQL: motorista constraint password=SEGREDO");
    assert.match(message, /Tente novamente/);
    assert.doesNotMatch(message, /SQL|constraint|SEGREDO|password/);
  }
});
test("orienta o usuario quando a resposta nao contem mensagem utilizavel", () => {
  for (const detail of [undefined, null, "", " ", {sql: "segredo"}]) {
    assert.match(driverErrorMessage(401, detail), /gestor/);
    assert.match(driverErrorMessage(403, detail), /Entre novamente/);
    assert.match(driverErrorMessage(409, detail), /CPF e CNH/);
  }
  assert.match(driverErrorMessage(0), /conexão/);
  assert.match(driverErrorMessage(413), /1 MB/);
});

import { strict as assert } from "node:assert";
import { test } from "node:test";
import { formatarCep, formatarCnpj, formatarCpf, formatarTelefone } from "../src/components/ui/formInputFormat.ts";

test("formata documentos e CEP na digitação e na colagem", () => {
  assert.equal(formatarCpf("1151609"), "115.160.9");
  assert.equal(formatarCpf("11516095077"), "115.160.950-77");
  assert.equal(formatarCpf("115.160.950-77"), "115.160.950-77");
  assert.equal(formatarCep("600000"), "60000-0");
  assert.equal(formatarCep("60000000"), "60000-000");
  assert.equal(formatarCnpj("12345678000190"), "12.345.678/0001-90");
});

test("formata telefones nacionais e preserva números internacionais com prefixo", () => {
  assert.equal(formatarTelefone("8534567890"), "(85) 3456-7890");
  assert.equal(formatarTelefone("85999990000"), "(85) 99999-0000");
  assert.equal(formatarTelefone("+55 (85) 99999-0000"), "+5585999990000");
});

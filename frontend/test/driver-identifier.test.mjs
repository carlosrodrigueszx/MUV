import assert from "node:assert/strict";
import test from "node:test";
import { normalizeDriverIdentifier } from "../src/features/driver-linking/identifier.ts";

test("formata CPF apenas ao preparar a busca, aceitando tambem a mascara completa", () => {
  assert.equal(normalizeDriverIdentifier("12345678909"), "123.456.789-09");
  assert.equal(normalizeDriverIdentifier(" 123.456.789-09 "), "123.456.789-09");
});

test("preserva e-mails que comecam com numeros, inclusive mais de 11 digitos", () => {
  for (const email of ["123motorista@example.com", "123456789012@example.com", "123.456@example.com", "123-456@example.com", "MOTORISTA+equipe@example.com"]) {
    assert.equal(normalizeDriverIdentifier(email), email);
  }
  assert.equal(normalizeDriverIdentifier(" 123motorista@example.com "), "123motorista@example.com");
});

test("rejeita CPF incompleto, excessivo ou malformado sem truncar o identificador", () => {
  for (const value of ["123", "1234567890", "123456789012", "123.456.789-0", "123..45678909", "abc12345678909"]) {
    assert.equal(normalizeDriverIdentifier(value), null, value);
  }
});

test("rejeita entrada nao reconhecida ou e-mail invalido", () => {
  for (const value of ["", " ", "motorista", "motorista@", "@example.com", "a@@example.com", "a b@example.com", "a@example..com", "a@-example.com"]) {
    assert.equal(normalizeDriverIdentifier(value), null, value);
  }
});

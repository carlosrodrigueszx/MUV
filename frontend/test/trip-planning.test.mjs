import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_PARADAS, tripDetails, validateTrip, validarPlanejamentoEncomenda } from "../src/features/trip-planning/criteria.ts";

import { enderecoApi, formatarResumoEndereco } from "../src/features/trip-planning/endereco.ts";
import { encomendaApi } from "../src/features/trip-planning/encomenda.ts";
const now = new Date(2030, 5, 1, 8);

function tripForm(overrides = {}) {
  const form = new FormData();
  for (const [field, value] of Object.entries({
    embarque: " Fortaleza ",
    destino: "Natal",
    dataIda: "2030-06-02",
    horaIda: "08:00",
    passageiros: "6",
    ...overrides,
  })) {
    if (value !== undefined) form.set(field, value);
  }
  return form;
}

function assertInvalid(form, field, roundTrip = false) {
  const result = validateTrip(form, roundTrip, now);
  assert.equal(result.field, field);
  assert.ok(result.error);
  assert.equal(result.trip, undefined);
}

test("aceita ida sem condições e ignora o retorno quando a modalidade é ida", () => {
  const form = tripForm({ dataRetorno: "2030-06-03", horaRetorno: "17:00" });
  assert.deepEqual(validateTrip(form, false, now), {
    trip: {
      origin: "Fortaleza",
      destination: "Natal",
      stops: [],
      departure: "2030-06-02T08:00",
      passengers: 6,
    },
  });
});

test("mantém retorno, paradas ordenadas e condições sem valor", () => {
  const form = tripForm({
    dataRetorno: "2030-06-03", horaRetorno: "17:00",
    condicoes: " Inclui pedágios ",
  });
  form.append("parada", " Aracati ");
  form.append("parada", "Mossoró");
  const { trip } = validateTrip(form, true, now);
  assert.equal(trip.returnAt, "2030-06-03T17:00");
  assert.deepEqual(trip.stops, ["Aracati", "Mossoró"]);
  assert.equal(trip.details, "Inclui pedágios");
});

test("rejeita origem, destino ou parada em branco", () => {
  for (const field of ["embarque", "destino", "parada"]) {
    assertInvalid(tripForm({ [field]: "   " }), field);
  }
});

test("rejeita partida ausente, passada ou igual ao instante atual", () => {
  for (const date of [undefined, "2030-05-31", "2030-06-01"]) {
    assertInvalid(tripForm({ dataIda: date }), "dataIda");
  }
});

test("exige retorno estritamente posterior à partida em ida e volta", () => {
  assertInvalid(tripForm(), "dataRetorno", true);
  for (const time of ["07:59", "08:00"]) {
    assertInvalid(tripForm({ dataRetorno: "2030-06-02", horaRetorno: time }), "dataRetorno", true);
  }
});

test("exige quantidade inteira, positiva e representável no backend", () => {
  for (const value of [undefined, "0", "-1", "1.5", "2147483648"]) {
    assertInvalid(tripForm({ passageiros: value }), "passageiros");
  }
});

test("ignora valor legado e trata condições em branco como ausentes", () => {
  const { trip } = validateTrip(tripForm({ valor: "250", condicoes: "  " }), false, now);
  assert.equal(trip.details, undefined);
  assert.equal(trip.offer, undefined);
  assert.equal(tripDetails({ offer: { amount: "250", terms: " Bagagem extra " } }), "Bagagem extra");
  assertInvalid(tripForm({ condicoes: "a".repeat(4001) }), "condicoes");
});

function preencherEnderecos(form) {
  for (const prefix of ["origem", "destino"]) {
    for (const [key, value] of Object.entries({
      cep: "60000-000", numero: " 123 ", logradouro: "Rua das Flores", complemento: " Bloco B ",
      bairro: "Centro", cidade: " Fortaleza ", uf: "ce",
    })) form.set(`${prefix}.${key}`, value);
  }
}

test("normaliza os endereços e mantém campos de encomenda fora dos critérios de passageiros", () => {
  const form = tripForm({ descricao: "Livros", pesoKg: "12", quantidade: "2" });
  preencherEnderecos(form);
  const { trip } = validateTrip(form, false, now);
  assert.deepEqual(trip.origin, {
    cep: "60000000", numero: "123", logradouro: "Rua das Flores", complemento: "Bloco B",
    bairro: "Centro", cidade: "Fortaleza", uf: "CE",
  });
  assert.deepEqual(trip.destination, trip.origin);
  assert.equal(trip.dadosEncomenda, undefined);
  form.set("destino.cidade", "  ");
  assertInvalid(form, "destino.cidade");
});

test("monta a encomenda sem dados de passageiros e adapta o envio ao contrato atual", () => {
  const form = tripForm({
    partida: "2030-06-02", horaColeta: "08:00", quantidade: "2", descricao: " Livros ", pesoKg: "12.50",
    alturaCm: "30", larguraCm: "40", profundidadeCm: "50",
    "coleta.nome": "Ana", "coleta.telefone": "85999990000", observacaoColeta: " Manter na vertical ",
    "entrega.nome": "Bia", "entrega.telefone": "85999990001", observacaoEntrega: " Deixar na portaria ",
  });
  preencherEnderecos(form);
  const { encomenda } = validarPlanejamentoEncomenda(form, now);
  assert.equal(encomenda.passengers, undefined);
  assert.equal(encomenda.departure, "2030-06-02T08:00");
  assert.equal(encomendaApi(encomenda.dadosEncomenda).descricaoVolumes, "2 vol. — Livros");
  assert.equal(encomendaApi(encomenda.dadosEncomenda).coleta.instrucoes, "Manter na vertical");
  assert.equal(encomendaApi(encomenda.dadosEncomenda).entrega.instrucoes, "Deixar na portaria");
  assert.deepEqual(enderecoApi(encomenda.origin), {
    cep: "60000000", numero: "123", logradouro: "Rua das Flores", bairro: "Centro", cidade: "Fortaleza", estado: "CE",
  });
  form.set("pesoKg", "0");
  assert.equal(validarPlanejamentoEncomenda(form, now).field, "pesoKg");
  form.delete("horaColeta");
  assert.equal(validarPlanejamentoEncomenda(form, now).field, "partida");
});

test("mantém a ordem das paradas estruturadas e identifica a parada inválida", () => {
  const form = tripForm();
  preencherEnderecos(form);
  for (const [prefix, cidade] of [["parada-5", "Aracati"], ["parada-2", "Mossoró"]]) {
    form.append("paradaEndereco", prefix);
    for (const key of ["cep", "logradouro", "numero", "bairro", "cidade", "uf"]) {
      form.set(`${prefix}.${key}`, key === "cidade" ? cidade : form.get(`origem.${key}`));
    }
  }
  assert.deepEqual(validateTrip(form, false, now).trip.stops.map(stop => stop.cidade), ["Aracati", "Mossoró"]);
  form.set("parada-5.cidade", "  ");
  assertInvalid(form, "parada-5.cidade");
});

test("resume endereços completos e parciais sem separadores soltos", () => {
  const form = tripForm();
  preencherEnderecos(form);
  const { origin } = validateTrip(form, false, now).trip;
  assert.equal(formatarResumoEndereco(origin), "Rua das Flores, 123 · Fortaleza");
  assert.equal(formatarResumoEndereco({ ...origin, logradouro: "", numero: "" }), "Fortaleza · Centro");
  assert.equal(formatarResumoEndereco(undefined), "");
});

test("aceita 10 paradas e orienta a remover as excedentes", () => {
  const form = tripForm();
  for (let index = 1; index <= MAX_PARADAS; index++) form.append("parada", `Parada ${index}`);
  assert.equal(validateTrip(form, false, now).trip?.stops.length, 10);
  form.append("parada", "Parada excedente");
  assertInvalid(form, "adicionarParada");
});

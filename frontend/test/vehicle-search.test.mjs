import assert from "node:assert/strict";
import test from "node:test";
import { bestForGroup, filterResults, sortResults, vehicleResults } from "../src/features/vehicle-search/results.ts";

const trip = { origin: " Boa Viágem - ce ", destination: "Fortaleza/CE", stops: [], passengers: 6 };
const municipalities = [
  { cidade: "Boa Viagem", estado: "CE", latitude: -5.13, longitude: -39.73 },
  { cidade: "Madalena", estado: "CE", latitude: -4.86, longitude: -39.57 },
  { cidade: "Fortaleza", estado: "CE", latitude: -3.72, longitude: -38.53 },
];

function provider(id, cidade, valorEstimado, nota, capacidadePassageiros = 6, comodidades = []) {
  return {
    id,
    regioesAtendidas: [{ cidade, estado: "CE" }],
    veiculosDisponiveis: [{
      id, modalidade: "PESSOA", capacidadePassageiros, valorEstimado, comodidades,
      motorista: { nome: "Teste", nota },
    }],
  };
}

const keys = results => results.map(result => result.id);
const results = vehicleResults([
  provider(1, "Fortaleza", 500, 5, 6, ["ar"]),
  provider(2, "Madalena", 700, 4.9, 8, ["ar"]),
  provider(3, "Boa Viagem", 800, 4.8),
  provider(4, "Município sem coordenadas", undefined, undefined),
  provider(5, "Fortaleza", 400, 4.7, 4),
], municipalities, trip, undefined);
const eligible = filterResults(results, { features: [] });

test("prioriza embarque, municípios próximos e distância conhecida, com fallback municipal", () => {
  assert.deepEqual(keys(sortResults(eligible, "recommended")), ["3-3", "2-2", "1-1", "4-4"]);
  assert.deepEqual(keys(sortResults(eligible, "distance")), ["3-3", "2-2", "1-1", "4-4"]);
  assert.equal(results.find(result => result.id === "3-3").location.distance, 0);
  assert.equal(results.find(result => result.id === "4-4").location.distance, undefined);
});

test("aplica distância, preço, avaliação e comodidades antes de destacar o menor preço", () => {
  const filtered = filterResults(results, { maxDistance: 50, features: ["ar"], minRating: 4.8, minPrice: 600, maxPrice: 750 });
  assert.deepEqual(keys(filtered), ["2-2"]);
  assert.deepEqual(keys(sortResults(eligible, "price")), ["1-1", "2-2", "3-3", "4-4"]);
  assert.deepEqual(keys(sortResults(eligible, "rating")), ["1-1", "2-2", "3-3", "4-4"]);
  assert.equal(bestForGroup(sortResults(eligible, "distance")), "1-1");
  assert.equal(bestForGroup(filtered), "2-2");
  assert.equal(bestForGroup(eligible.filter(result => result.price == null)), undefined);
});

test("usa a estimativa do roteiro quando o veículo não tem cotação própria", () => {
  const [result] = vehicleResults([provider(4, "Madalena")], [], trip, 680);
  assert.equal(result.price, 680);
  assert.equal(result.location.distance, undefined);
});

test("filtra pelo raio de embarque e mantém a capacidade mínima do roteiro", () => {
  assert.deepEqual(keys(filterResults(results, { features: [], maxDistance: 10 })), ["3-3"]);
  assert.deepEqual(keys(filterResults(results, { features: [], maxDistance: 50 })), ["2-2", "3-3"]);
  assert.deepEqual(keys(filterResults(results, { features: [] })), ["1-1", "2-2", "3-3", "4-4"]);
});

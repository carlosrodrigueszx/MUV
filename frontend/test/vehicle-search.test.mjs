import assert from "node:assert/strict";
import test from "node:test";
import { bestForGroup, filterResults, sortResults, vehicleResults } from "../src/features/vehicle-search/results.ts";

const trip = { origin: " Boa Viágem - ce ", destination: "Fortaleza/CE", stops: [], passengers: 6 };
const municipalities = [
  { cidade: "Boa Viagem", estado: "CE", latitude: -5.13, longitude: -39.73 },
  { cidade: "Madalena", estado: "CE", latitude: -4.86, longitude: -39.57 },
  { cidade: "Fortaleza", estado: "CE", latitude: -3.72, longitude: -38.53 },
];

function provider(id, cidade, consumoKmLitro, nota, capacidadePassageiros = 6, comodidades = []) {
  return {
    id,
    regioesAtendidas: [{ cidade, estado: "CE" }],
    veiculosDisponiveis: [{
      id, modalidade: "PESSOA", capacidadePassageiros, consumoKmLitro, tipoCombustivel: "diesel", comodidades,
      motorista: { nome: "Teste", nota },
    }],
  };
}

const keys = results => results.map(result => result.id);
const itinerary = { percurso: { distanciaKm: 1000 }, precosCombustivelPorLitro: { diesel: 7 } };
const results = vehicleResults([
  provider(1, "Fortaleza", 14, 5, 6, ["ar"]),
  provider(2, "Madalena", 10, 4.9, 8, ["ar"]),
  provider(3, "Boa Viagem", 8.75, 4.8),
  provider(4, "Município sem coordenadas", undefined, undefined),
  provider(5, "Fortaleza", 17.5, 4.7, 4),
], municipalities, trip, itinerary);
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

test("calcula com a cotação do combustível de cada veículo", () => {
  const diesel = provider(1, "Fortaleza", 10);
  const gasolina = provider(2, "Fortaleza", 10);
  gasolina.veiculosDisponiveis[0].tipoCombustivel = "gasolina";
  const quotes = { percurso: { distanciaKm: 100 }, precosCombustivelPorLitro: { diesel: 7.23, gasolina: 6.88 } };

  assert.deepEqual(vehicleResults([diesel, gasolina], [], trip, quotes).map(result => result.price), [72.3, 68.8]);
});

test("deixa a estimativa indisponível sem consumo, cotação ou trajeto", () => {
  const [withoutConsumption] = vehicleResults([provider(4, "Madalena")], [], trip, itinerary);
  const vehicles = [provider(4, "Madalena", 10)];
  const [withoutQuote] = vehicleResults(vehicles, [], trip, { ...itinerary, precosCombustivelPorLitro: { gasolina: 6 } });
  const [withoutRoute] = vehicleResults(vehicles, [], trip);
  assert.equal(withoutConsumption.price, undefined);
  assert.equal(withoutQuote.price, undefined);
  assert.equal(withoutRoute.price, undefined);
  assert.equal(withoutConsumption.location.distance, undefined);
});

test("filtra pelo raio de embarque e mantém a capacidade mínima do roteiro", () => {
  assert.deepEqual(keys(filterResults(results, { features: [], maxDistance: 10 })), ["3-3"]);
  assert.deepEqual(keys(filterResults(results, { features: [], maxDistance: 50 })), ["2-2", "3-3"]);
  assert.deepEqual(keys(filterResults(results, { features: [] })), ["1-1", "2-2", "3-3", "4-4"]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { ConsultaItinerarioHttpAdapter } from "../src/features/vehicle-search/itinerary.ts";
import { bestForGroup, filterResults, prepararResultadosVeiculos, sortResults, vehicleResults } from "../src/features/vehicle-search/results.ts";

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

test("filtra permissão para fumar junto das outras características selecionadas", () => {
  const matches = vehicleResults([
    provider(1, "Fortaleza", 10, 5, 6, ["pets", "fumar", "wifi"]),
    provider(2, "Fortaleza", 10, 5, 6, ["pets"]),
    provider(3, "Fortaleza", 10, 5, 6, ["fumar", "wifi"]),
  ], [], trip, itinerary);

  assert.deepEqual(keys(filterResults(matches, { features: ["pets", "fumar", "wifi"] })), ["1-1"]);
});

test("calcula com a cotação do combustível de cada veículo", () => {
  const diesel = provider(1, "Fortaleza", 10);
  const gasolina = provider(2, "Fortaleza", 10);
  gasolina.veiculosDisponiveis[0].tipoCombustivel = "gasolina";
  const quotes = { percurso: { distanciaKm: 100 }, precosCombustivelPorLitro: { diesel: 7.23, gasolina: 6.88 } };

  assert.deepEqual(vehicleResults([diesel, gasolina], [], trip, quotes).map(result => result.price), [72.3, 68.8]);
});

test("calcula a recarga em kWh sem depender de cotação por litro", () => {
  const electric = provider(1, "Fortaleza", null);
  Object.assign(electric.veiculosDisponiveis[0], { tipoCombustivel: "eletrico", consumoKmKwh: 6 });
  const route = { percurso: { distanciaKm: 100 } };
  const [withQuote] = vehicleResults([electric], [], trip, { ...route, precoEnergiaPorKwh: 1 });
  const [withoutQuote] = vehicleResults([electric], [], trip, route);
  assert.equal(withQuote.price, 16.67);
  assert.equal(withoutQuote.price, undefined);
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

test("prepara a página filtrada e mantém o detalhe selecionado na lista completa", () => {
  const consulta = prepararResultadosVeiculos({
    providers: [provider(1, "Fortaleza", 14, 5), provider(2, "Madalena", 10, 4.9, 8, ["ar"]),
      provider(3, "Boa Viagem", 8.75, 4.8, 6, ["ar"])],
    municipalities, trip, itinerary, filters: { features: ["ar"] },
    sort: "distance", visibleCount: 1, selectedId: "1-1",
  });

  assert.deepEqual(keys(consulta.results), ["1-1", "2-2", "3-3"]);
  assert.deepEqual(keys(consulta.visible), ["3-3"]);
  assert.equal(consulta.filteredCount, 2);
  assert.equal(consulta.best, "2-2");
  assert.equal(consulta.selected.id, "1-1");
});

test("desempata custos iguais pela recomendação sem alterar a lista original", () => {
  const tied = eligible.slice(0, 2).map(result => ({ ...result, price: 700 }));
  assert.deepEqual(keys(sortResults(tied, "price")), ["2-2", "1-1"]);
  assert.deepEqual(keys(tied), ["1-1", "2-2"]);
});

test("adapta os endereços para a API e encaminha CSRF e sinal de cancelamento", async t => {
  const address = { cep: "60000000", numero: "10", logradouro: "Rua A", bairro: "Centro" };
  const origin = { ...address, cidade: "Madalena", uf: "CE", complemento: "Sala 1" };
  const stops = [{ ...origin, cidade: "Boa Viagem" }];
  const destination = { ...origin, cidade: "Fortaleza" };
  const fetchMock = t.mock.method(globalThis, "fetch", async url =>
    Response.json(url === "/api/auth/csrf" ? { headerName: "X-CSRF-TOKEN", token: "teste" } : itinerary));
  const { signal } = new AbortController();
  const adapter = new ConsultaItinerarioHttpAdapter();

  assert.deepEqual(await adapter.consultar({ ...trip, origin, stops, destination }, signal), itinerary);
  assert.deepEqual(fetchMock.mock.calls[0].arguments, ["/api/auth/csrf", { cache: "no-store", signal }]);
  const [url, request] = fetchMock.mock.calls[1].arguments;
  assert.equal(url, "/api/cliente/solicitacoes?estimativa&percurso");
  assert.equal(request.method, "POST");
  assert.equal(request.signal, signal);
  assert.equal(request.headers["X-CSRF-TOKEN"], "teste");
  assert.deepEqual(JSON.parse(request.body), {
    origem: { ...address, cidade: "Madalena", estado: "CE" },
    destino: { ...address, cidade: "Fortaleza", estado: "CE" },
    paradas: [{ ...address, cidade: "Boa Viagem", estado: "CE" }],
  });

  assert.equal(await adapter.consultar(trip, signal), undefined);
  assert.equal(fetchMock.mock.callCount(), 2);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buscarCep, buscarCidades, buscarRuas } from "../src/features/trip-planning/consultasEndereco.ts";
import { ajustarPassageiros, MAX_PASSAGEIROS, MIN_PASSAGEIROS } from "../src/features/trip-planning/passageirosLimites.ts";

test("reutiliza a consulta do IBGE e encontra cidades com ou sem acentos", async ({ mock }) => {
  const municipios = [{ "municipio-nome": "São Luís", "UF-sigla": "MA" }];
  const fetch = mock.method(globalThis, "fetch", async () => Response.json(municipios));
  assert.deepEqual(await buscarCidades("SAO LUIS"), municipios);
  assert.deepEqual(await buscarCidades("Fortaleza"), []);
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(fetch.mock.calls[0].arguments[0],
    "https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado");
});

test("evita buscas reversas incompletas e limita a 10 sugestões", async ({ mock }) => {
  const fetch = mock.method(globalThis, "fetch", async () => Response.json(Array.from({ length: 50 }, (_, id) => ({ id }))));
  const { signal } = new AbortController();
  assert.deepEqual(await buscarRuas("", "São Luís", "Rua das Flores", signal), []);
  assert.deepEqual(await buscarRuas("MA", "Sã", "Rua das Flores", signal), []);
  assert.deepEqual(await buscarRuas("MA", "São Luís", "Ru", signal), []);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal((await buscarRuas("MA", "São Luís", "Rua das Flores", signal)).length, 10);
  const [url, opcoes] = fetch.mock.calls[0].arguments;
  assert.equal(url, "https://viacep.com.br/ws/MA/S%C3%A3o%20Lu%C3%ADs/Rua%20das%20Flores/json/");
  const controller = new AbortController();
  await buscarRuas("MA", "São Luís", "Rua das Flores", controller.signal);
  controller.abort();
  assert.ok(fetch.mock.calls[1].arguments[1].signal.aborted);
  assert.equal(opcoes.signal.aborted, false);
});

test("consulta CEP numérico e distingue CEP inexistente de falha HTTP", async ({ mock }) => {
  const endereco = { cep: "01001-000", logradouro: "Praça da Sé" };
  const fetch = mock.method(globalThis, "fetch", async url => {
    if (url.includes("01001000")) return Response.json(endereco);
    if (url.includes("99999999")) return Response.json({ erro: true });
    return new Response(null, { status: 503 });
  });
  const { signal } = new AbortController();
  assert.deepEqual(await buscarCep("01001000", signal), endereco);
  assert.deepEqual(await buscarCep("99999999", signal), { erro: true });
  await assert.rejects(buscarCep("12345678", signal));
  assert.equal(fetch.mock.calls[0].arguments[0], "https://viacep.com.br/ws/01001000/json/");
});

test("ajusta passageiros por unidade e respeita os limites do planejamento", () => {
  assert.equal(ajustarPassageiros(MIN_PASSAGEIROS, -1), MIN_PASSAGEIROS);
  assert.equal(ajustarPassageiros(MIN_PASSAGEIROS, 1), MIN_PASSAGEIROS + 1);
  assert.equal(ajustarPassageiros(MAX_PASSAGEIROS, 1), MAX_PASSAGEIROS);
  assert.equal(ajustarPassageiros(MAX_PASSAGEIROS, -1), MAX_PASSAGEIROS - 1);
  assert.equal(ajustarPassageiros(0, 1), MIN_PASSAGEIROS);
});

test("renderiza cada endereço com rótulos próprios e propriedades de preenchimento", async () => {
  const { createElement, renderToStaticMarkup, servidor } = await renderizador();
  try {
    const { CamposEndereco } = await servidor.ssrLoadModule("/src/features/trip-planning/CamposEndereco.tsx");
    const html = renderToStaticMarkup(createElement("form", null,
      createElement(CamposEndereco, { prefix: "origem", titulo: "Endereço de embarque" }),
      createElement(CamposEndereco, { prefix: "destino", titulo: "Endereço de destino" }),
    ));
    assert.match(html, /<legend[^>]*>Endereço de embarque<\/legend>/);
    assert.match(html, /<legend[^>]*>Endereço de destino<\/legend>/);
    assert.equal((html.match(/role="combobox"/g) ?? []).length, 4);
    assert.equal((html.match(/autoComplete="postal-code"/g) ?? []).length, 2);
    assert.equal((html.match(/name="(?:origem|destino)\.cidade"[^>]* value=""/g) ?? []).length, 2);
    assert.equal((html.match(/<option value="" selected="">Selecione<\/option>/g) ?? []).length, 2);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, para] of html.matchAll(/ for="([^"]+)"/g)) assert.ok(ids.includes(para));
    for (const [, lista] of html.matchAll(/ aria-controls="([^"]+)"/g)) assert.ok(ids.includes(lista));
  } finally {
    await servidor.close();
  }
});

test("renderiza os botões do stepper vinculados ao input e desabilitados no limite", async () => {
  const { createElement, renderToStaticMarkup, servidor } = await renderizador();
  try {
    const { Passageiros } = await servidor.ssrLoadModule("/src/features/trip-planning/Passageiros.tsx");
    for (const [inicial, rotulo] of [[MIN_PASSAGEIROS, "Diminuir passageiros"], [MAX_PASSAGEIROS, "Aumentar passageiros"]]) {
      const html = renderToStaticMarkup(createElement(Passageiros, { inicial, anunciar() {} }));
      const id = html.match(/<input id="([^"]+)"/)?.[1];
      assert.ok(id);
      assert.match(html, /Quantas pessoas vão na viagem\?/);
      assert.equal((html.match(/aria-controls="/g) ?? []).length, 2);
      assert.equal(html.split(`aria-controls="${id}"`).length, 3);
      assert.match(html, new RegExp(`aria-label="${rotulo}"[^>]* disabled=""`));
      assert.match(html, new RegExp(`type="number"[^>]* min="${MIN_PASSAGEIROS}" max="${MAX_PASSAGEIROS}"`));
    }
  } finally {
    await servidor.close();
  }
});

async function renderizador() {
  const { createServer } = await import("vite");
  const { createElement } = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const servidor = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    server: { middlewareMode: true, ws: false, watch: null, hmr: false },
  });
  return { createElement, renderToStaticMarkup, servidor };
}

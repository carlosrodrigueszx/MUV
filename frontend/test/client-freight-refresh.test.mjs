import assert from "node:assert/strict";
import { test } from "node:test";
import { iniciarAtualizacao } from "../src/features/contratacao/clientFreightRefresh.ts";

test("consulta a cada 30 s, pausa oculta e cancela o trabalho ao sair", async (t) => {
  const pagina = new EventTarget();
  pagina.visibilityState = "visible";
  const navegador = new EventTarget();
  let intervalo;
  let limpo = false;
  navegador.setInterval = (callback, periodo) => {
    assert.equal(periodo, 30_000);
    intervalo = callback;
    return 1;
  };
  navegador.clearInterval = id => { limpo = id === 1; };
  const originais = Object.getOwnPropertyDescriptors(globalThis);
  Object.defineProperties(globalThis, {
    document: { configurable: true, value: pagina },
    window: { configurable: true, value: navegador },
  });
  t.after(() => {
    for (const nome of ["document", "window"]) {
      if (originais[nome]) Object.defineProperty(globalThis, nome, originais[nome]);
      else delete globalThis[nome];
    }
  });

  const consultas = [];
  const erros = [];
  const sair = iniciarAtualizacao(signal => new Promise((resolve, reject) => {
    consultas.push({ resolve, reject, signal });
  }), erro => erros.push(erro.message));

  assert.equal(consultas.length, 1);
  await intervalo();
  assert.equal(consultas.length, 1);
  pagina.visibilityState = "hidden";
  pagina.dispatchEvent(new Event("visibilitychange"));
  await intervalo();
  assert.equal(consultas.length, 1);

  pagina.visibilityState = "visible";
  pagina.dispatchEvent(new Event("visibilitychange"));
  consultas[0].reject(new Error("Falha temporária"));
  await Promise.resolve();
  assert.deepEqual(erros, ["Falha temporária"]);
  assert.equal(consultas.length, 2);

  consultas[1].resolve();
  await Promise.resolve();
  const restauracao = new Event("pageshow");
  Object.defineProperty(restauracao, "persisted", { value: true });
  navegador.dispatchEvent(restauracao);
  assert.equal(consultas.length, 3);

  sair();
  assert.equal(limpo, true);
  assert.equal(consultas[2].signal.aborted, true);
  consultas[2].reject(new Error("Consulta cancelada"));
  await Promise.resolve();
  pagina.dispatchEvent(new Event("visibilitychange"));
  navegador.dispatchEvent(restauracao);
  await intervalo();
  assert.equal(consultas.length, 3);
  assert.deepEqual(erros, ["Falha temporária"]);
});

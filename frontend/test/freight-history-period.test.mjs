import assert from "node:assert/strict";
import { test } from "node:test";
import { resolvePeriodRange } from "../src/features/freight-history/period.ts";
import { createFreightHistoryService } from "../src/features/freight-history/services/freightHistoryService.ts";

const baseFilters = {
  profile: "cliente",
  modality: "todas",
  status: "todas",
  periodStart: "",
  periodEnd: "",
};

test("calcula os atalhos de período considerando o mês atual", () => {
  const now = new Date(2026, 11, 6);
  assert.deepEqual(resolvePeriodRange({ ...baseFilters, periodPreset: "current-month" }, now),
    { start: "2026-12", end: "2026-12" });
  assert.deepEqual(resolvePeriodRange({ ...baseFilters, periodPreset: "last-3-months" }, now),
    { start: "2026-10", end: "2026-12" });
  assert.deepEqual(resolvePeriodRange({ ...baseFilters, periodPreset: "last-6-months" }, now),
    { start: "2026-07", end: "2026-12" });
  assert.deepEqual(resolvePeriodRange({ ...baseFilters, periodPreset: "current-year" }, now),
    { start: "2026-01", end: "2026-12" });
});

test("envia um período personalizado inclusivo para a API", async (t) => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const service = createFreightHistoryService({ baseUrl: "" });
  await service.list({ ...baseFilters, periodPreset: "custom", periodStart: "2024-03", periodEnd: "2024-08" });

  assert.equal(requestedUrl, "/api/historico-fretes?perfil=CLIENTE&periodoInicio=2024-03&periodoFim=2024-08");
});

test("consulta todos os períodos quando nenhum mês é selecionado", async (t) => {
  const originalFetch = globalThis.fetch;
  let requestedUrl = "";
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  t.after(() => { globalThis.fetch = originalFetch; });

  const service = createFreightHistoryService({ baseUrl: "" });
  await service.list({ ...baseFilters, periodPreset: "all" });

  assert.equal(requestedUrl, "/api/historico-fretes?perfil=CLIENTE");
});

test("rejeita intervalo personalizado invertido", () => {
  assert.throws(
    () => resolvePeriodRange({ periodPreset: "custom", periodStart: "2026-12", periodEnd: "2026-01" }),
    /período inicial/,
  );
});

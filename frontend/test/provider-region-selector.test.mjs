import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const selector = readFileSync(new URL("../src/features/provider-authorization/RegionSelector.tsx", import.meta.url), "utf8");
const profiles = readFileSync(new URL("../src/features/provider-authorization/AccountProfilesPage.tsx", import.meta.url), "utf8");

test("cadastro de prestador escolhe municípios e preserva múltiplas regiões", () => {
  assert.match(selector, /buscarCidades/);
  assert.match(selector, /ComboboxEndereco/);
  assert.match(selector, /Regiões selecionadas/);
  assert.match(selector, /type="hidden" name=\{name\}/);
  assert.match(selector, /Remover \$\{region\.cidade\}/);
  assert.doesNotMatch(profiles, /Informe Cidade\/UF e separe regiões por ponto e vírgula/);
  assert.match(profiles, /<RegionSelector name="regioes" initialRegions=\{profile\.regioes\}/);
  assert.match(profiles, /if \(canRequest\) \{[\s\S]*requestAuthorization\(\{ tipo: profile\.tipo, regioes, modalidades \}\)[\s\S]*updateRegions\(regioes\)/);
});

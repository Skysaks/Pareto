import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const racine = new URL("../", import.meta.url);

test("README, RESULTATS.md et exemples : chaque chiffre vient de resultats.json", () => {
  const r = spawnSync(process.execPath, ["simulation/publier.ts", "--check"], { cwd: racine, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("les résultats sont annoncés comme des simulations partout où ils apparaissent", () => {
  assert.match(readFileSync(new URL("README.md", racine), "utf8"), /Simulations, pas de vraies négociations/);
  assert.match(readFileSync(new URL("docs/METHODE.md", racine), "utf8"), /Simulations, pas de vraies négociations/);
  assert.match(readFileSync(new URL("docs/METHOD.en.md", racine), "utf8"), /Simulations, not real negotiations/);
  assert.match(readFileSync(new URL("README.en.md", racine), "utf8"), /Simulations, not real negotiations/);
  assert.match(readFileSync(new URL("simulation/RESULTATS.md", racine), "utf8"), /Simulations, pas de vraies négociations/);
});

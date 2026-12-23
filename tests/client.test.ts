import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EXEMPLES } from "../src/exemples.ts";
import { MOI, versNego, type Projet } from "../src/projet.ts";
import * as M from "../src/moteur/index.ts";

const projet = (k: string): Projet => structuredClone(EXEMPLES[k].projet);

function offres(p: Projet) {
  const n = versNego(p);
  const e = M.espace(n, MOI, Object.fromEntries(p.enjeux.map((x) => [x.id, x.pas])));
  return M.genererOffres(e, M.deduire(M.hypotheses(e.n), []), p).offres.map((o) => M.termesDe(e, o));
}
const page = (p: Projet, o: M.Termes[]) => {
  const n = versNego(p);
  return M.pageClient(M.ficheClient(p.titre, n.enjeux, M.ordreNeutre(n.enjeux, o).map((i) => o[i])));
};

test("non-fuite : changer réserve, priorités, cible, écart ou courbe ne change pas un octet du fichier client", () => {
  for (const k of Object.keys(EXEMPLES)) {
    const p = projet(k);
    const o = offres(p);
    const ref = page(p, o);
    const q = projet(k);
    q.reserve = 71; q.cible = 93; q.ecart = 1;
    q.enjeux.forEach((e, i) => { e.priorite = 10 - 2 * i; e.courbe = "fin"; });
    q.tours = [{ offres: o, preferee: 1 }];
    assert.equal(page(q, o), ref);
    // L'ordre dans lequel le moteur a rendu les offres ne se voit pas non plus.
    assert.equal(page(p, [o[2], o[0], o[1]]), ref);
  }
});

test("non-fuite : aucun mot du vocabulaire privé dans la page", () => {
  const p = projet("saas");
  const h = page(p, offres(p)).toLowerCase();
  for (const mot of ["réserve", "reserve", "priorit", "poids", "utilit", "nego/1", "cible", "limite", "idéal", "pareto", "équivalent", "<script"]) assert.ok(!h.includes(mot), mot);
});

test("le module client n'importe que des types", () => {
  const src = readFileSync(new URL("../src/moteur/client.ts", import.meta.url), "utf8");
  for (const l of src.split("\n").filter((x) => x.startsWith("import"))) assert.match(l, /^import type \{ Enjeu, Termes, Valeur \}/);
});

test("page client : le texte saisi est échappé", () => {
  const p = projet("prestation");
  p.titre = `<img src=x onerror=alert(1)> & "co"`;
  p.enjeux[0].libelle = "<b>Prix</b>";
  const h = page(p, offres(p));
  assert.ok(!h.includes("<img") && !h.includes("<b>"));
});

test("accroches : trois formules distinctes, déduites des seuls termes", () => {
  for (const k of Object.keys(EXEMPLES)) {
    const p = projet(k);
    const n = versNego(p);
    const a = M.accroches(n.enjeux, offres(p));
    assert.equal(new Set(a).size, 3, `${k} : ${a}`);
  }
});

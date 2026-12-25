import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
  for (const mot of ["réserve", "reserve", "priorit", "poids", "utilit", "nego/1", "cible", "limite", "idéal", "pareto", "équivalent", "se valent", "http:", "https:", "fetch", "xmlhttp", "localstorage", "<img", "@import"]) assert.ok(!h.includes(mot), mot);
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

test("page client : elle ne peut joindre aucune adresse, et son programme est exactement celui déclaré", () => {
  const p = projet("saas"), h = page(p, offres(p));
  assert.equal(M.EMPREINTE, `sha256-${createHash("sha256").update(M.SCRIPT_CLIENT).digest("base64")}`, "programme modifié : recalculer EMPREINTE");
  assert.match(h, /default-src 'none'; style-src 'unsafe-inline'; script-src 'sha256-/);
  assert.equal(h.split("<script").length, 2);
  assert.ok(!/ on[a-z]+=/.test(h));
});

test("référence : stable pour les mêmes offres, différente dès qu'une valeur change, sans rien dire de plus que les offres", () => {
  const p = projet("saas"), n = versNego(p), o = offres(p), r = M.reference(n.enjeux, o);
  assert.match(r, /^[2-9A-Z]{4}$/);
  assert.equal(M.reference(n.enjeux, structuredClone(o)), r);
  const autre = structuredClone(o);
  autre[0][n.enjeux[0].id] = n.enjeux[0].domaine[0];
  assert.notEqual(M.reference(n.enjeux, autre), r);
});

test("lecture de la réponse : complète, citée, en anglais, sans choix, ou absente", () => {
  assert.deepEqual(M.lireReponse("Bonjour,\n- Je préfère la formule B.\n\n[réf. X7K2 B>A ?2,3]\n-- \nEnvoyé de mon téléphone"), { reference: "X7K2", preferee: 1, ecartee: 0, points: [1, 2] });
  assert.deepEqual(M.lireReponse("> > [ref. x7k2 c\n> ?1]"), { reference: "X7K2", preferee: 2, points: [0] });
  assert.deepEqual(M.lireReponse("[réf. X7K2 0]"), { reference: "X7K2", aucune: true, points: [] });
  assert.deepEqual(M.lireReponse("[réf. X7K2 -]"), { reference: "X7K2", points: [] });
  assert.deepEqual(M.lireReponse("[réf. X7K2 A>A]"), { reference: "X7K2", preferee: 0, points: [] }); // se contredit : on garde la préférence
  assert.equal(M.lireReponse("Je préfère la B, merci."), null);
});

test("page client : le mot, le nom et l'adresse saisis sont échappés, une date absurde est ignorée", () => {
  const p = projet("saas"), n = versNego(p), h = M.pageClient(M.ficheClient(p.titre, n.enjeux, offres(p), "fr", { de: "<b>Moi</b>", courriel: `a@example.com" onfocus="x`, mot: "<script>alert(1)</script>", jusquau: "demain" }));
  assert.ok(!h.includes("<b>Moi") && !h.includes(`" onfocus="`) && h.split("<script").length === 2 && !h.includes("Valable jusqu"));
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { classer, comparatifCsv, comparer, demandes, lireOffres, milieu, pageComparatif, type OffreRecue } from "../src/comparatif.ts";
import { ecrireDossier, lireDossier } from "../src/dossier.ts";
import { MODELES_METIER } from "../src/modeles.ts";
import { espace } from "../src/moteur/index.ts";
import { MOI, versNego, type Projet } from "../src/projet.ts";

const achat = MODELES_METIER.achat.projet; // prix 18→23 poids 9, volume 5000→12000 poids 4, paiement 60→30 poids 5, délai 7→21 poids 6, garantie 36→12 poids 3
const e = espace(versNego(achat), MOI, Object.fromEntries(achat.enjeux.map((j) => [j.id, j.pas])));
const noter = (o: OffreRecue[]) => comparer(e.nego, MOI, e.enjeux, o);
const A: OffreRecue = { nom: "A", valeurs: { prix: 18, volume: 12000, paiement: 30, delai: 21, garantie: 12 } };
const B: OffreRecue = { nom: "B", valeurs: { prix: 20.5, volume: 5000, paiement: 60, delai: 7, garantie: 36 } };

test("la note est celle qu'on pose à la main", () => {
  const [a, b] = noter([A, B]);
  assert.ok(Math.abs(a.bas - 100 * 9 / 27) < 0.05, String(a.bas)); // seul le prix est à l'objectif
  assert.ok(Math.abs(b.bas - 100 * (4.5 + 4 + 5 + 6 + 3) / 27) < 0.05, String(b.bas));
  assert.equal(a.bas, a.haut); assert.deepEqual(classer([a, b]), [1, 0]);
});
test("dépasser l'objectif ne rapporte rien, dépasser la limite écarte", () => {
  const [a, mieux, pire] = noter([A, { nom: "x", valeurs: { ...A.valeurs, prix: 12 } }, { nom: "y", valeurs: { ...B.valeurs, prix: 23.01 } }]);
  assert.equal(mieux.bas, a.bas); assert.ok(mieux.recevable);
  assert.deepEqual(pire.hors, ["prix"]); assert.ok(!pire.recevable); assert.equal(pire.tete, 0);
  assert.equal(classer([pire, a])[0], 1, "une offre écartée passe après, même mieux notée");
});
test("une contrepartie oubliée écarte l'offre complète", () => {
  // « si volume ≥ 9 000, alors prix ≤ 21 »
  const [n] = noter([{ nom: "z", valeurs: { ...B.valeurs, volume: 9000, prix: 22 } }]);
  assert.ok(!n.contreparties && !n.recevable);
});
test("ce qui manque donne une fourchette, jamais une valeur inventée", () => {
  const [n, b] = noter([{ nom: "z", valeurs: { ...B.valeurs, prix: null } }, B]);
  assert.deepEqual(n.manque, ["prix"]); assert.ok(Math.abs(n.haut - n.bas - 100 * 9 / 27) < 0.05); assert.ok(n.bas < b.bas && b.bas < n.haut);
  const [v] = noter([{ nom: "vide", valeurs: {} }]);
  assert.deepEqual([v.bas, Math.round(v.haut)], [0, 100]);
});
test("les parts de première place font 1, et suivent l'écart", () => {
  const n = noter([A, B, { nom: "C", valeurs: { ...B.valeurs, garantie: 24 } }]);
  assert.ok(Math.abs(n.reduce((s, x) => s + x.tete, 0) - 1) < 1e-9);
  assert.equal(Math.round(n[1].tete * 1000), 1000, "B domine C sur tout : elle gagne toujours");
  assert.deepEqual(noter([A, B]), noter([A, B]), "même saisie, même résultat");
});
test("chaque geste proposé suffit vraiment, et aucun plus petit ne suffit", () => {
  const offres = [A, B], notes = noter(offres), but = milieu(notes[1]) + 0.5;
  const C: OffreRecue = { nom: "C", valeurs: { prix: 20.5, volume: 5000, paiement: 45, delai: 7, garantie: 36 } }, l = [...offres, C], n = noter(l);
  const { suffisent } = demandes(e.nego, MOI, e.enjeux, e.niveaux, l, n, 2, but);
  assert.ok(suffisent.length > 0);
  for (const d of suffisent) {
    const i = e.enjeux.indexOf(d.enjeu), apres = (v: unknown) => noter([{ nom: "C", valeurs: { ...C.valeurs, [d.enjeu.id]: v as number } }])[0].bas;
    assert.ok(apres(d.a) >= but - 1e-6, d.enjeu.id);
    const moindres = e.niveaux[i].filter((v) => apres(v) < apres(d.a) - 1e-9);
    assert.ok(moindres.every((v) => apres(v) < but), d.enjeu.id);
  }
});
test("tableau collé : noms, ordre libre, accents, unités, lignes inconnues", () => {
  const { offres, ignores } = lireOffres("\tAtelier Nord\tMécanor\nDelai de livraison\t10 jours\t12\nPRIX UNITAIRE\t19,50 €\t\nCouleur\tbleu\trouge", e.enjeux, {});
  assert.deepEqual(offres, [{ nom: "Atelier Nord", valeurs: { delai: 10, prix: 19.5 } }, { nom: "Mécanor", valeurs: { delai: 12, prix: null } }]);
  assert.deepEqual(ignores, ["Couleur"]);
  assert.throws(() => lireOffres("a;b\nCouleur;bleu", e.enjeux, {}), /Aucune ligne/); assert.throws(() => lireOffres("", e.enjeux, {}), /vide/);
});
test("exports : texte échappé, formules désamorcées, dossier fidèle", () => {
  const o = [{ nom: "=1+1<img src=x>", valeurs: A.valeurs }], n = noter(o);
  assert.match(comparatifCsv(e.enjeux, o, n), /'=1\+1/);
  const h = pageComparatif({ titre: "t", date: "d", verdict: "v", enjeux: e.enjeux, poids: [1, 1, 1, 1, 1], vise: ["", "", "", "", ""], limite: ["", "", "", "", ""], offres: o, notes: n });
  assert.ok(!h.includes("<img") && !/<script|https?:/.test(h));
  const projet: Projet = { ...structuredClone(achat), recues: [{ nom: "A", valeurs: { ...A.valeurs, garantie: null } }] };
  assert.deepEqual(lireDossier(JSON.parse(ecrireDossier({ projet, lot: [], reaction: {} }))).projet.recues, projet.recues);
});

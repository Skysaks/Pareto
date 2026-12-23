import { test } from "node:test";
import assert from "node:assert/strict";
import { EXEMPLES } from "../src/exemples.ts";
import { AUTRE, MOI, defaut, depuisNego, versNego, type Projet } from "../src/projet.ts";
import * as M from "../src/moteur/index.ts";

const noms = Object.keys(EXEMPLES);
const projet = (k: string): Projet => structuredClone(EXEMPLES[k].projet);

test("nego/1 : clés exactes du format commun, rien de plus", () => {
  for (const k of noms) {
    const p = projet(k);
    const o = [{ prix: 1 }, { prix: 2 }, { prix: 3 }] as M.Termes[];
    p.tours = [{ offres: o, ecartee: 1, preferee: 0 }];
    const n = versNego(p);
    assert.deepEqual(M.verifier(JSON.parse(JSON.stringify(n))), []);
    const cles = (x: object) => Object.keys(x).sort();
    assert.deepEqual(cles(n), ["contreparties", "coups", "devise", "enjeux", "parties", "positions", "schema"]);
    n.parties.forEach((x) => assert.deepEqual(cles(x), ["id", "role"]));
    n.enjeux.forEach((x) => assert.deepEqual(cles(x), ["domaine", "id", "libelle", "type", "unite"]));
    n.coups.forEach((x) => assert.deepEqual(cles(x), ["citation", "n", "partie", "termes", "type"]));
    n.contreparties.forEach((x) => assert.deepEqual(cles(x), ["alors", "si"]));
    for (const q of Object.values(n.positions)) {
      assert.deepEqual(cles(q), ["limites", "poids", "reserve", "source", "utilites"]);
      assert.equal(Object.values(q.poids).reduce((a, b) => a + Math.round(b * 1e4), 0), 1e4);
    }
    assert.equal(n.positions[MOI].source, "declare");
    assert.equal(n.positions[AUTRE].source, "estime");
  }
});

test("journal : trois offres puis le refus ; une préférence n'est jamais écrite comme une acceptation", () => {
  const p = projet("saas");
  p.tours = [{ offres: [{ prix: 50 }, { prix: 55 }, { prix: 60 }], preferee: 0, ecartee: 2 }];
  const c = versNego(p).coups;
  assert.deepEqual(c.map((x) => [x.n, x.partie, x.type]), [[1, MOI, "offre"], [2, MOI, "offre"], [3, MOI, "offre"], [4, AUTRE, "refus"]]);
  assert.deepEqual(c[3].termes, { prix: 60 });
  assert.ok(c.every((x) => x.citation === ""));
});

test("aller-retour : exporter puis importer redonne les mêmes calculs", () => {
  for (const k of noms) {
    const p = projet(k);
    p.enjeux[0].courbe = "debut";
    p.enjeux[1].autreVeut = "pareil";
    const n = versNego(p);
    const q = depuisNego(JSON.stringify(n));
    const m = versNego(q);
    assert.deepEqual(m.enjeux, n.enjeux);
    assert.deepEqual(m.positions[MOI].utilites, n.positions[MOI].utilites);
    assert.deepEqual(m.positions[MOI].limites, n.positions[MOI].limites);
    assert.deepEqual(m.positions[AUTRE].utilites, n.positions[AUTRE].utilites);
    for (const e of n.enjeux) assert.ok(Math.abs(m.positions[MOI].poids[e.id] - n.positions[MOI].poids[e.id]) < 0.005);
  }
});

test("export : les nombres deviennent des listes fermées, sous le plafond de 250 000 combinaisons de MANDAT", () => {
  for (const k of noms) {
    const p = projet(k);
    const e = M.espace(versNego(p), MOI, Object.fromEntries(p.enjeux.map((x) => [x.id, x.pas])));
    const n = versNego(p, { niveaux: e.niveaux });
    assert.deepEqual(M.verifier(JSON.parse(JSON.stringify(n))), []);
    // Même règle que MANDAT : une liste se parcourt telle quelle, un intervalle en vingt pas.
    const total = n.enjeux.reduce((s, x) => s * (x.type === "nombre" && x.domaine.length === 2 ? 21 : x.domaine.length), 1);
    assert.ok(total <= 250_000, `${k} : ${total}`);
    // Réimporté, il redonne exactement les mêmes accords.
    const q = depuisNego(JSON.stringify(n));
    const f = M.espace(versNego(q), MOI);
    assert.deepEqual(f.niveaux, e.niveaux);
    assert.equal(f.nb, e.nb);
  }
});

test("import : un mandat qui ne décrit que sa propre partie, avec des listes irrégulières", () => {
  const n = JSON.parse(JSON.stringify(versNego(projet("saas"))));
  delete n.positions.autre;
  n.enjeux[2].domaine = [12, 24, 36, 60];
  n.positions.moi.utilites.duree = [[12, 0], [60, 100]];
  const p = depuisNego(JSON.stringify(n));
  assert.equal(p.enjeux[2].autreVeut, "inverse");
  assert.deepEqual(M.espace(versNego(p), MOI).niveaux[2], [12, 24, 36, 60]);
  delete n.positions.moi;
  assert.ok(M.verifier(n).length > 0);
});

test("option refusée : gardée au domaine, sans utilité, donc jamais proposée ; conservée à la réimportation", () => {
  const p = projet("saas");
  p.contreparties = [];
  p.enjeux[3].options[2].exclue = true;
  const n = versNego(p);
  assert.deepEqual(n.enjeux[3].domaine, ["Annuel d'avance", "Trimestriel", "Mensuel"]);
  assert.deepEqual(n.positions[MOI].utilites.paiement.map(([v]) => v), ["Annuel d'avance", "Trimestriel"]);
  assert.deepEqual(M.espace(n, MOI).niveaux[3], ["Annuel d'avance", "Trimestriel"]);
  const q = depuisNego(JSON.stringify(n));
  assert.deepEqual(q.enjeux[3].options.map((o) => o.exclue), [false, false, true]);
});

test("import : les fichiers abîmés ou hostiles sont refusés avec un message", () => {
  const n = () => JSON.parse(JSON.stringify(versNego(projet("saas"))));
  const cas: [string, (x: any) => void][] = [
    ["schéma", (x) => { x.schema = "nego/2"; }],
    ["poids", (x) => { x.positions.moi.poids.prix = 0.9; }],
    ["poids négatif", (x) => { x.positions.moi.poids.prix -= 1; x.positions.moi.poids.duree += 1; }],
    ["réserve", (x) => { x.positions.moi.reserve = 140; }],
    ["utilité absente", (x) => { delete x.positions.moi.utilites.prix; }],
    ["utilité hors bornes", (x) => { x.positions.moi.utilites.prix[0][1] = -4; }],
    ["id interdit", (x) => { x.enjeux[0].id = "constructor"; }],
    ["doublon", (x) => { x.enjeux[1].id = "prix"; }],
    ["contrepartie", (x) => { x.contreparties = [{ si: { inconnu: 1 }, alors: {} }]; }],
    ["coup", (x) => { x.coups = [{ n: 1, partie: "x", type: "offre", termes: {}, citation: "" }]; }],
    ["option inconnue", (x) => { x.positions.moi.utilites.paiement.push(["Jamais", 5]); }],
    ["trop long", (x) => { x.coups = Array(5000).fill({}); }],
  ];
  for (const [nom, f] of cas) { const x = n(); f(x); assert.ok(M.verifier(x).length > 0, nom); }
  assert.throws(() => M.lire("{"), /JSON/);
  for (const v of [null, [], 3, "x"]) assert.ok(M.verifier(v).length > 0);
});

test("saisie incomplète : un message clair plutôt qu'un calcul faux", () => {
  const p = projet("saas");
  assert.equal(defaut(p), null);
  p.enjeux[0].ideal = NaN;
  assert.match(defaut(p)!, /Prix/);
  assert.match(defaut({ ...projet("saas"), enjeux: [] })!, /Ajoutez/);
});

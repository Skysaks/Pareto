import { test } from "node:test";
import assert from "node:assert/strict";
import { EXEMPLES } from "../src/exemples.ts";
import { MOI, versNego, type Projet } from "../src/projet.ts";
import * as M from "../src/moteur/index.ts";

const noms = Object.keys(EXEMPLES);
const projet = (k: string): Projet => structuredClone(EXEMPLES[k].projet);
const pas = (p: Projet) => Object.fromEntries(p.enjeux.map((e) => [e.id, e.pas]));
const espace = (p: Projet) => M.espace(versNego(p), MOI, pas(p));
const H = M.hypotheses(5);
const vues = (e: M.Espace, l: number[]) => l.map((o) => Array.from(e.ua.subarray(o * e.n, (o + 1) * e.n)));

test("interpolation linéaire entre les points, extrémités conservées au-delà", () => {
  const e: M.Enjeu = { id: "p", libelle: "Prix", type: "nombre", unite: "€", domaine: [0, 100] };
  const pts: [number, number][] = [[100, 100], [0, 0], [50, 75]]; // volontairement en désordre
  assert.equal(M.utilite(e, pts, 25), 37.5);
  assert.equal(M.utilite(e, pts, 75), 87.5);
  assert.equal(M.utilite(e, pts, 50), 75);
  assert.equal(M.utilite(e, pts, -10), 0);
  assert.equal(M.utilite(e, pts, 999), 100);
});

test("contreparties : si A alors B, sans effet quand A est faux", () => {
  const c = [{ si: { paiement: "Mensuel" }, alors: { duree: { min: 24 } } }];
  assert.equal(M.contrepartiesRespectees(c, { paiement: "Mensuel", duree: 12 }), false);
  assert.equal(M.contrepartiesRespectees(c, { paiement: "Mensuel", duree: 24 }), true);
  assert.equal(M.contrepartiesRespectees(c, { paiement: "Annuel", duree: 12 }), true);
});

test("tous les accords énumérés respectent limites et contreparties, avec la bonne valeur", () => {
  for (const k of noms) {
    const p = projet(k);
    const e = espace(p);
    const pos = e.nego.positions[MOI];
    assert.ok(e.nb <= M.MAX_ACCORDS);
    for (let i = 0; i < e.nb; i += 7) {
      const t = M.termesDe(e, i);
      assert.ok(M.dansLesLimites(e.enjeux, pos, t));
      assert.ok(M.contrepartiesRespectees(e.nego.contreparties, t));
      assert.ok(Math.abs(M.valeurTotale(e.enjeux, pos, t) - e.x[i]) < 1e-6);
    }
  }
});

test("frontière : identique à la comparaison de toutes les paires, égalités comprises", () => {
  const h = M.alea(1);
  for (let essai = 0; essai < 60; essai++) {
    const n = 1 + Math.floor(h() * 120);
    // Valeurs arrondies exprès, pour provoquer des ex æquo.
    const x = Array.from({ length: n }, () => Math.round(h() * 12));
    const y = Array.from({ length: n }, () => Math.round(h() * 12));
    const ordre = x.map((_, i) => i).sort((a, b) => x[b] - x[a]);
    const domine = (a: number, b: number) => x[a] >= x[b] && y[a] >= y[b] && (x[a] > x[b] || y[a] > y[b]);
    const brut = x.map((_, i) => i).filter((i) => !x.some((_, j) => domine(j, i)));
    assert.deepEqual(M.frontiere(x, y, ordre).sort((a, b) => a - b), brut);
  }
});

test("générateur : trois offres, égales pour moi, au-dessus de la réserve, vraiment différentes", () => {
  for (const k of noms) for (const ecart of [1, 2, 4, 8]) for (const cible of [40, 55, 70, 85]) {
    const p = projet(k);
    const e = espace(p);
    const l = M.genererOffres(e, M.deduire(H, []), { cible, ecart });
    assert.equal(l.offres.length, 3, `${k} cible ${cible} écart ${ecart}`);
    assert.equal(l.manque, undefined);
    const v = l.offres.map((o) => e.x[o]);
    assert.ok(Math.max(...v) - Math.min(...v) <= ecart + 1e-6);
    assert.ok(Math.min(...v) >= p.reserve - 1e-9);
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) assert.ok(M.enjeuxDifferents(e, l.offres[a], l.offres[b]) >= 2);
  }
});

test("générateur : chaque offre est quasi optimale pour au moins une hypothèse plausible", () => {
  for (const k of noms) {
    const p = projet(k);
    const e = espace(p);
    const c = M.deduire(H, []);
    const l = M.genererOffres(e, c, p);
    const manque = l.offres.map(() => Infinity);
    for (const w of M.tirages(c, 96)) {
      const y = M.valeursAutre(e, w);
      l.offres.forEach((o, i) => {
        let mieux = 0;
        for (let j = 0; j < e.nb; j++) if (e.x[j] >= e.x[o] - 1e-9) mieux = Math.max(mieux, y[j]);
        manque[i] = Math.min(manque[i], mieux - y[o]);
      });
    }
    // Tolérance du générateur, plus ce qu'une bande de `ecart` points peut coûter.
    assert.ok(Math.max(...manque) <= M.TOLERANCE + p.ecart, `${k} : ${manque}`);
  }
});

test("générateur : ne repropose pas une offre exclue et respecte la réserve quand la cible passe dessous", () => {
  const p = projet("saas");
  const e = espace(p);
  const c = M.deduire(H, []);
  const l1 = M.genererOffres(e, c, p);
  const l2 = M.genererOffres(e, c, { ...p, exclus: new Set(l1.offres) });
  assert.ok(l2.offres.every((o) => !l1.offres.includes(o)));
  const bas = M.genererOffres(e, c, { cible: 5, ecart: 3 });
  assert.ok(bas.offres.every((o) => e.x[o] >= p.reserve - 1e-9));
});

test("générateur : le dit quand il n'y a pas assez de matière", () => {
  const p = projet("saas");
  p.enjeux = p.enjeux.slice(0, 1);
  p.contreparties = [];
  const e = espace(p);
  assert.equal(M.genererOffres(e, M.deduire(M.hypotheses(1), []), p).manque, "variete");
  const q = projet("saas");
  q.reserve = 100;
  const eq = espace(q);
  const l = M.genererOffres(eq, M.deduire(H, []), { cible: 100, ecart: 0 });
  assert.equal(l.offres.length, 1);
  assert.equal(l.manque, "variete");
});

test("inférence : sans réaction, priorités égales ; même graine, même résultat", () => {
  const c = M.deduire(H, []);
  for (const m of c.moyenne) assert.ok(Math.abs(m - 0.2) < 1e-9);
  assert.equal(c.evidence, 1);
  assert.deepEqual(M.deduire(M.hypotheses(5), []).bas, c.bas);
});

test("inférence : une préférence fait monter les enjeux qui la distinguent, les poids restent normalisés", () => {
  const offres = [[100, 0, 50, 50, 50], [0, 100, 50, 50, 50], [0, 0, 100, 50, 50]];
  const c = M.deduire(H, [{ offres, preferee: 0 }]);
  assert.ok(c.moyenne[0] > 0.25 && c.moyenne[1] < 0.2);
  assert.ok(Math.abs(c.moyenne.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  c.moyenne.forEach((m, i) => assert.ok(c.bas[i] <= m && m <= c.haut[i]));
  const r = M.deduire(H, [{ offres, ecartee: 0 }]);
  assert.ok(r.moyenne[0] < 0.2);
});

test("inférence : l'ordre des réactions est sans effet et l'incertitude se resserre", () => {
  const a: M.Reaction = { offres: [[100, 0, 50, 50, 50], [0, 100, 50, 50, 50], [0, 0, 100, 50, 50]], preferee: 0 };
  const b: M.Reaction = { offres: [[60, 0, 50, 90, 0], [40, 100, 50, 0, 50], [0, 20, 100, 50, 80]], preferee: 0, ecartee: 2 };
  const x = M.deduire(H, [a, b]);
  const y = M.deduire(H, [b, a]);
  x.moyenne.forEach((m, i) => assert.ok(Math.abs(m - y.moyenne[i]) < 1e-9));
  const large = (c: M.Croyance) => c.haut.reduce((s, h, i) => s + h - c.bas[i], 0);
  assert.ok(large(x) < large(M.deduire(H, [])));
});

test("inférence : des réactions contradictoires font chuter la cohérence au lieu de créer une certitude", () => {
  const offres = [[100, 0, 0, 0, 0], [0, 100, 0, 0, 0], [0, 0, 100, 0, 0]];
  const pour = Array.from({ length: 4 }, (): M.Reaction => ({ offres, preferee: 0, ecartee: 1 }));
  const contre = pour.map((r, i): M.Reaction => (i % 2 ? { offres, preferee: 1, ecartee: 0 } : r));
  const net = M.deduire(H, pour);
  const flou = M.deduire(H, contre);
  assert.ok(net.evidence > 20 && flou.evidence < 1);
  assert.ok(Math.abs(flou.moyenne[0] - flou.moyenne[1]) < 0.05);
  assert.throws(() => M.deduire(H, [{ offres, preferee: 1, ecartee: 1 }]));
});

test("inférence : « aucune ne convient » relève la limite estimée de l'autre", () => {
  const offres = [[60, 50, 50, 50, 50], [50, 60, 50, 50, 50], [50, 50, 60, 50, 50]];
  const c0 = M.deduire(H, []);
  const c = M.deduire(H, [{ offres, aucune: true }]);
  assert.ok(c.limite.milieu > c0.limite.milieu + 5);
  assert.equal(c0.limite.informee, false);
  assert.equal(c.limite.informee, true);
});

test("même valeur pour moi, meilleure pour lui : les offres suivantes s'alignent sur ses priorités", () => {
  const vraies = [0.05, 0.1, 0.6, 0.05, 0.2];
  const e = espace(projet("saas"));
  const y = M.valeursAutre(e, vraies);
  const meilleure = (l: number[]) => Math.max(...l.map((o) => y[o]));
  const reactions: M.Reaction[] = [];
  const exclus = new Set<number>();
  let lot = M.genererOffres(e, M.deduire(H, []), { cible: 64, ecart: 4 });
  const debut = meilleure(lot.offres);
  for (let t = 0; t < 4; t++) {
    const v = lot.offres.map((o) => y[o]);
    reactions.push({ offres: vues(e, lot.offres), preferee: v.indexOf(Math.max(...v)), ecartee: v.indexOf(Math.min(...v)) });
    lot.offres.forEach((o) => exclus.add(o));
    lot = M.genererOffres(e, M.deduire(H, reactions), { cible: 64, ecart: 4, exclus });
  }
  assert.ok(meilleure(lot.offres) >= debut);
  const c = M.deduire(H, reactions);
  assert.equal(c.moyenne.indexOf(Math.max(...c.moyenne)), 2);
});

test("espace : trop de combinaisons, le pas s'élargit et les extrémités restent", () => {
  const p = projet("saas");
  p.enjeux.forEach((e) => { if (e.type === "nombre") e.pas = 0.01; });
  const e = espace(p);
  assert.ok(e.nb <= M.MAX_ACCORDS);
  assert.equal(e.niveaux[0][0], 44);
  assert.equal(e.niveaux[0].at(-1), 62);
});

test("contre-offre : le mélange demandé renseigne sur les priorités, pas son niveau", () => {
  const e = espace(projet("saas"));
  const vraies = [0.05, 0.1, 0.6, 0.05, 0.2];
  const y = M.valeursAutre(e, vraies);
  // À valeur égale pour moi, il demande ce qui l'arrange le plus.
  const demandes = [30, 45, 60].map((niveau) => {
    let k = -1;
    for (let i = 0; i < e.nb; i++) if (Math.abs(e.x[i] - niveau) < 1 && (k < 0 || y[i] > y[k])) k = i;
    return M.lireContreOffre(e, M.termesDe(e, k));
  });
  for (const d of demandes) assert.ok(d.contre && d.offres.length > 20 && d.offres.length <= 62, String(d.offres.length));
  const c = M.deduire(H, demandes);
  assert.equal(c.moyenne.indexOf(Math.max(...c.moyenne)), 2);
  assert.ok(Math.abs(c.moyenne.reduce((a, b) => a + b, 0) - 1) < 1e-9);
});

test("contre-offre au-delà de mes limites : ramenée à la limite, jamais une erreur", () => {
  const e = espace(projet("saas"));
  const t = M.termesDe(e, 0);
  const dehors = M.lireContreOffre(e, { ...t, prix: 12, volume: 9000 });
  const auBord = M.lireContreOffre(e, { ...t, prix: 44, volume: 150 });
  assert.deepEqual(dehors.offres[0], auBord.offres[0]);
  assert.ok(dehors.offres.flat().every((v) => v >= 0 && v <= 100));
});

test("cohérence : nulle avec une seule source, muette s'il est constant, contredite s'il choisit à l'inverse de ce qu'il demande", () => {
  const e = espace(projet("saas"));
  const joue = (choisit: number[], demande: number[]) => {
    const [yc, yd] = [M.valeursAutre(e, choisit), M.valeursAutre(e, demande)];
    const l: M.Reaction[] = [];
    const exclus = new Set<number>();
    for (let t = 0; t < 4; t++) {
      const o = M.genererOffres(e, M.deduire(H, l), { cible: 64, ecart: 4, exclus }).offres;
      o.forEach((k) => exclus.add(k));
      const v = o.map((k) => yc[k]);
      l.push({ offres: vues(e, o), preferee: v.indexOf(Math.max(...v)), ecartee: v.indexOf(Math.min(...v)) });
      let k = -1;
      for (let i = 0; i < e.nb; i++) if (Math.abs(e.x[i] - 25 - 8 * t) < 1 && (k < 0 || yd[i] > yd[k])) k = i;
      l.push(M.lireContreOffre(e, M.termesDe(e, k)));
    }
    return l;
  };
  const a = [0.6, 0.1, 0.05, 0.05, 0.2];
  const b = [0.05, 0.1, 0.6, 0.2, 0.05];
  assert.equal(M.coherence(H, joue(a, a).filter((r) => !r.contre)), null);
  assert.equal(M.coherence(H, joue(a, a))!.contredit, false);
  const k = M.coherence(H, joue(a, b))!;
  assert.equal(k.contredit, true);
  assert.equal(k.selonChoix.moyenne.indexOf(Math.max(...k.selonChoix.moyenne)), 0);
  assert.equal(k.selonDemandes.moyenne.indexOf(Math.max(...k.selonDemandes.moyenne)), 2);
});

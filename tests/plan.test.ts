// Préparation : plan de concessions, barème, ripostes, tableau, dossier, fiche.
import { test } from "node:test";
import assert from "node:assert/strict";
import { EXEMPLES } from "../src/exemples.ts";
import { MODELES_METIER } from "../src/modeles.ts";
import { ecrireDossier, lireDossier, SCHEMA } from "../src/dossier.ts";
import { ecrireTableau, lireTableau } from "../src/tableur.ts";
import { pageFiche, questions, type Preparation } from "../src/fiche.ts";
import { MOI, defaut, versNego, type Projet } from "../src/projet.ts";
import * as M from "../src/moteur/index.ts";

const tous: [string, Projet][] = [...Object.entries(EXEMPLES), ...Object.entries(MODELES_METIER)].map(([k, m]) => [k, structuredClone(m.projet)]);
const espace = (p: Projet) => M.espace(versNego(p), MOI, Object.fromEntries(p.enjeux.map((e) => [e.id, e.pas])));
const egal = (e: M.Espace) => M.valeursAutre(e, new Array(e.n).fill(1 / e.n));

test("modèles métier : chacun se calcule, donne trois offres et un plan", () => {
  for (const [k, p] of tous) {
    assert.equal(defaut(p), null, k);
    const e = espace(p);
    assert.equal(M.genererOffres(e, M.deduire(M.hypotheses(e.n), []), p).offres.length, 3, k);
    assert.ok(M.paliers(e, egal(e), p.cible, p.reserve).length >= 3, k);
  }
});

test("plan de concessions : chaque palier descend, ne reprend rien, respecte réserve et contreparties", () => {
  for (const [k, p] of tous) {
    const e = espace(p);
    const pos = e.nego.positions[MOI];
    const l = M.paliers(e, egal(e), p.cible, p.reserve);
    l.forEach((q, i) => {
      assert.ok(q.moi >= p.reserve - 1e-6, `${k} : palier sous la réserve`);
      assert.ok(M.contrepartiesRespectees(e.nego.contreparties, q.termes), k);
      assert.ok(Math.abs(q.moi - M.valeurTotale(e.enjeux, pos, q.termes)) < 1e-6);
      if (!i) return;
      assert.ok(q.moi < l[i - 1].moi, `${k} : palier ${i} ne descend pas`);
      assert.ok(q.changements.length && q.changements.every((c) => c.points < 0), `${k} : palier ${i} reprend quelque chose`);
      assert.ok(Math.abs(q.changements.reduce((s, c) => s + c.points, 0) - (q.moi - l[i - 1].moi)) < 1e-6, "les points des gestes expliquent l'écart");
    });
  }
});

test("barème : les points d'un geste sont ceux que donne le calcul, l'équivalent aussi", () => {
  const e = espace(EXEMPLES.saas.projet);
  const pos = e.nego.positions[MOI];
  const b = M.bareme(e);
  assert.equal(b.reference?.id, "prix");
  const t = M.termesDe(e, e.ordre[0]);
  const v = (x: M.Termes) => M.valeurTotale(e.enjeux, pos, x);
  for (const g of b.gestes) {
    const id = g.enjeu.id;
    const vrai = g.pas === null ? v({ ...t, [id]: g.a }) - v({ ...t, [id]: g.de }) : Math.abs(v({ ...t, [id]: g.de }) - v({ ...t, [id]: Number(g.de) + g.pas }));
    assert.ok(Math.abs(vrai - g.points) < 1e-6, `${id} : ${vrai} contre ${g.points}`);
    if (g.equivalent !== null) assert.ok(Math.abs(Math.abs(v({ ...t, prix: 50 }) - v({ ...t, prix: 50 + g.equivalent })) - g.points) < 1e-6, id);
  }
});

test("ripostes : ramènent au seuil sans rien lâcher de plus, vérifiées par force brute", () => {
  for (const [k, p] of tous) {
    const e = espace(p);
    const y = egal(e);
    const h = M.alea(7);
    for (let q = 0; q < 25; q++) {
      const d = M.termesDe(e, Math.floor(h() * e.nb));
      const vaut = M.valeurTotale(e.enjeux, e.nego.positions[MOI], d);
      if (vaut >= p.reserve) continue;
      const l = M.ripostes(e, d, y, p.reserve);
      for (const r of l) {
        assert.ok(r.moi >= p.reserve - 1e-6 && r.demandes.length > 0, k);
        assert.ok(r.demandes.every((c) => c.points >= 0), `${k} : riposte qui cède`);
      }
      let existe = false; // une solution à un seul enjeu existe-t-elle ?
      for (let i = 0; i < e.n && !existe; i++) existe = e.niveaux[i].some((v) => { const o = M.trouver(e, { ...d, [e.enjeux[i].id]: v }); return o >= 0 && e.x[o] >= p.reserve; });
      if (existe) assert.ok(l.length > 0, `${k} : riposte simple manquée`);
    }
  }
});

test("tableau : aller-retour, séparateurs et nombres français ou anglais", () => {
  for (const [k, p] of tous) {
    const l = lireTableau(ecrireTableau(p.enjeux));
    assert.deepEqual(l.map((e) => [e.libelle, e.type, e.unite, e.ideal, e.limite, e.priorite, e.pas, e.options.map((o) => o.nom)]), p.enjeux.map((e) => [e.libelle, e.type, e.unite, e.ideal, e.limite, e.priorite, e.pas, e.options.map((o) => o.nom)]), k);
  }
  const a = lireTableau("Enjeu\tUnité\tVise\tLimite\tImportance\nPrix\t€\t12 500,50\t9.000\t9\nGarantie\t\t\t\t4\t\tA | B | C");
  assert.deepEqual([a[0].ideal, a[0].limite, a[1].options.length], [12500.5, 9000, 3]);
  assert.equal(lireTableau('"Prix, HT",EUR,1200.5,900,8')[0].ideal, 1200.5);
  assert.throws(() => lireTableau("Prix;€;douze;9"), /il manque un nombre/);
  assert.throws(() => lireTableau(""), /vide/);
});

test("tableau : une cellule ne peut pas devenir une formule", () => {
  const e = { ...EXEMPLES.saas.projet.enjeux[0], libelle: "=HYPERLINK(1)" };
  assert.match(ecrireTableau([e]), /'=HYPERLINK/);
});

test("dossier : aller-retour exact, champs inconnus ignorés, valeurs bornées", () => {
  const p = structuredClone(EXEMPLES.saas.projet);
  const e = espace(p);
  const lot = M.genererOffres(e, M.deduire(M.hypotheses(e.n), []), p).offres.map((o) => M.termesDe(e, o));
  p.tours = [{ offres: lot, preferee: 1, demande: lot[2] }];
  p.planB = lot[0];
  p.langue = "en";
  const d = { projet: p, lot, reaction: { preferee: 0 } };
  assert.deepEqual(lireDossier(JSON.parse(ecrireDossier(d))), d);
  const brut = JSON.parse(ecrireDossier(d));
  Object.assign(brut.projet, { reserve: 900, cible: -5, role: "pirate", intrus: "<script>" });
  brut.projet.tours[0].preferee = 12;
  const lu = lireDossier(brut).projet;
  assert.deepEqual([lu.reserve, lu.cible, lu.role, "intrus" in lu, lu.tours[0].preferee], [90, 90, "vendeur", false, undefined]);
});

test("dossier : fichiers hostiles refusés", () => {
  assert.throws(() => lireDossier({ schema: "autre" }), /illisible/);
  assert.throws(() => lireDossier(null), /illisible/);
  for (const id of ["__proto__", "constructor", "a b", "", 3]) assert.throws(() => lireDossier({ schema: SCHEMA, projet: { enjeux: [{ id }] } }), /illisible/, String(id));
  assert.throws(() => lireDossier({ schema: SCHEMA, projet: { enjeux: [{ id: "a" }, { id: "a" }] } }), /même identifiant/);
});

test("répliques : il obtient ce qu'il demande, je ne perds pas plus d'un point, contreparties respectées", () => {
  let avec = 0, sans = 0;
  for (const [k, p] of tous) {
    const e = espace(p), pos = e.nego.positions[MOI], base = M.paliers(e, egal(e), p.cible, p.reserve)[0].termes, x0 = M.valeurTotale(e.enjeux, pos, base);
    const l = M.repliques(e, egal(e), base);
    assert.equal(new Set(l.map((r) => r.demande.enjeu.id)).size, l.length, k);
    for (const r of l) {
      assert.ok(r.demande.points < 0, `${k} : ce qu'il demande me coûte`);
      if (!r.contre.length) { sans++; assert.ok(r.moi < x0); continue; }
      avec++;
      const t = { ...base, [r.demande.enjeu.id]: r.demande.a, ...Object.fromEntries(r.contre.map((m) => [m.enjeu.id, m.a])) };
      assert.ok(r.contre.length < 3 && r.contre.every((m) => m.points > 0 && m.enjeu.id !== r.demande.enjeu.id), k);
      assert.ok(M.valeurTotale(e.enjeux, pos, t) >= x0 - 1 - 1e-6, k);
      assert.ok(M.contrepartiesRespectees(e.nego.contreparties, t), k);
    }
  }
  assert.ok(avec > 4 * Math.max(1, sans), `${avec} échanges trouvés, ${sans} sans compensation`);
});

test("fiche de préparation : complète, sans script, échappée", () => {
  const p = structuredClone(EXEMPLES.prestation.projet);
  p.titre = "<img src=x onerror=1>";
  p.enjeux[0].libelle = "<b>Forfait</b>";
  const e = espace(p);
  const t = M.termesDe(e, e.ordre[0]);
  const prep: Preparation = {
    titre: p.titre, role: p.role, enjeux: e.enjeux, lignes: e.enjeux.map(() => ({ vise: "a", limite: "b", poids: 20 })), reserve: 35, cible: 64, plancher: t, planB: { termes: t, valeur: 50 },
    contreparties: p.contreparties, offres: [{ termes: t, moi: 64 }], paliers: M.paliers(e, egal(e), 64, 35), repliques: M.repliques(e, egal(e), t), bareme: M.bareme(e), questions: questions(e.enjeux, [1, 2, 3, 4, 5], true), lui: [],
  };
  const h = pageFiche(prep, "24 décembre 2026");
  assert.ok(!/<script|<img|<b>Forfait/.test(h));
  for (const mot of ["Confidentiel", "relevez-la", "Dernier palier", "À lui demander"]) assert.ok(h.includes(mot), mot);
});

test("documents client en anglais : aucun mot français de l'outil", () => {
  const p = EXEMPLES.saas.projet;
  const e = espace(p);
  const o = M.genererOffres(e, M.deduire(M.hypotheses(e.n), []), p).offres.map((k) => M.termesDe(e, k));
  const h = M.pageClient(M.ficheClient("Offer", e.enjeux, o, "en"));
  assert.match(h, /<html lang="en">/);
  assert.match(h, /Which one suits you best/);
  assert.ok(!/Formule|maximum<|minimum|Laquelle/.test(h));
});

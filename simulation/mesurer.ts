import { EXEMPLES } from "../src/exemples.ts";
import { MOI, versNego } from "../src/projet.ts";
import { alea, coherence, deduire, dirichlet, espace, genererOffres, hypotheses, lireContreOffre, poidsArrondis, termesDe, valeursAutre, SEUIL_HASARD, type Alea, type Espace, type Reaction } from "../src/moteur/index.ts";
import { contreOffre, type Profil } from "./interlocuteurs.ts";

export const ETAPES = [0, 1, 2, 3, 5];
export const CIBLE = 64;
const H = hypotheses(5);

/** Une négociation fictive : l'un des trois exemples, avec mes priorités tirées au sort. */
export function situation(h: Alea, k: number): Espace {
  const p = structuredClone(Object.values(EXEMPLES)[k % 3].projet);
  const n = versNego(p);
  n.positions[MOI].poids = poidsArrondis(n.enjeux, dirichlet(h, n.enjeux.length, 2));
  return espace(n, MOI, Object.fromEntries(p.enjeux.map((e) => [e.id, e.pas])));
}

export interface Mesure { erreur: number; premier: number; dedans: number; largeur: number; gain: number; alerte: number; contredit: number }
/** Ce que l'autre livre à chaque tour : sa préférée, sa préférée et son écartée, les deux et une contre-offre, ou une contre-offre seule. */
export type Mode = "preferee" | "deux" | "contre" | "demandes";

/** Meilleur accord pour l'autre, à valeur garantie pour moi, si ses priorités étaient `poids`. */
function meilleurAccord(e: Espace, poids: ArrayLike<number>): number {
  const y = valeursAutre(e, poids);
  let b = -1;
  for (const k of e.ordre) { if (e.x[k] < CIBLE) break; if (b < 0 || y[k] > y[b]) b = k; }
  return b;
}

/** Joue une négociation et mesure l'estimation après 0, 1, 2, 3 et 5 réactions. */
export function jouer(profil: Profil, graine: number, mode: Mode, ecart = 4): { mesures: Mesure[]; naif: number; naifPremier: number; possible: number } {
  const h = alea(graine);
  const e = situation(h, graine);
  const autre = profil.cree(h, e.n);
  const h2 = alea(graine + 1e6); // à part : les autres tirages restent ceux de la version 1.0.0
  const style = h2() < 0.5 ? "echange" : "ancrage";
  const reel = (k: number) => autre.w.reduce((s, w, i) => s + w * autre.u(i, e.ua[k * e.n + i]), 0);
  const top = autre.w.indexOf(Math.max(...autre.w));
  const naifAccord = reel(meilleurAccord(e, new Array(e.n).fill(1 / e.n)));
  // Le mieux possible pour lui à valeur égale pour moi, si l'on connaissait tout de lui.
  let ideal = -Infinity;
  for (const k of e.ordre) { if (e.x[k] < CIBLE) break; ideal = Math.max(ideal, reel(k)); }

  const reactions: Reaction[] = [];
  const exclus = new Set<number>();
  const mesures: Mesure[] = [];
  for (let t = 0; t <= 5; t++) {
    const c = deduire(H, reactions);
    if (ETAPES.includes(t)) {
      const m = c.moyenne;
      mesures.push({
        erreur: (100 * m.reduce((s, x, i) => s + Math.abs(x - autre.w[i]), 0)) / e.n,
        premier: t ? Number(m.indexOf(Math.max(...m)) === top) : 1 / e.n,
        dedans: autre.w.filter((w, i) => w >= c.bas[i] && w <= c.haut[i]).length / e.n,
        largeur: (100 * c.haut.reduce((s, x, i) => s + x - c.bas[i], 0)) / e.n,
        gain: t ? reel(meilleurAccord(e, m)) - naifAccord : 0,
        alerte: Number(c.evidence < SEUIL_HASARD),
        contredit: Number(coherence(H, reactions)?.contredit ?? false),
      });
    }
    if (t === 5) break;
    if (mode !== "demandes") {
      const l = genererOffres(e, c, { cible: CIBLE, ecart, exclus });
      const v = l.offres.map((k) => Array.from(e.ua.subarray(k * e.n, (k + 1) * e.n)));
      const [a, b] = v.length > 1 ? autre.reagit(v) : [undefined, undefined]; // une seule offre : rien à comparer
      reactions.push(mode === "preferee" ? { offres: v, preferee: a } : { offres: v, preferee: a, ecartee: b });
      l.offres.forEach((k) => exclus.add(k));
    }
    if (mode === "contre" || mode === "demandes") reactions.push(lireContreOffre(e, termesDe(e, contreOffre(h2, e, autre, t, style))));
  }
  const naif = (100 * autre.w.reduce((s, w) => s + Math.abs(w - 1 / e.n), 0)) / e.n;
  return { mesures, naif, naifPremier: 1 / e.n, possible: ideal - naifAccord };
}

/** Projection sur les poids positifs de somme 1. */
function simplexe(v: number[]): number[] {
  const u = [...v].sort((a, b) => b - a);
  let s = 0;
  let t = 0;
  u.forEach((x, i) => { s += x; const c = (s - 1) / (i + 1); if (x - c > 0) t = c; });
  return v.map((x) => Math.max(0, x - t));
}

/**
 * L'attaque inverse : l'interlocuteur sait que mes offres se valent pour moi et en déduit MES priorités.
 * Il cherche les poids qui rendent les offres vues aussi égales que possible.
 */
export function attaque(graine: number, ecart: number): { erreurs: number[]; premiers: number[]; naif: number } {
  const h = alea(graine);
  const e = situation(h, graine);
  const n = e.n;
  const w = e.enjeux.map((j) => e.nego.positions[MOI].poids[j.id]);
  const autre = dirichlet(h, n);
  const reactions: Reaction[] = [];
  const exclus = new Set<number>();
  const vus: number[][] = [];
  const erreurs: number[] = [];
  const premiers: number[] = [];
  const err = (a: number[]) => (100 * a.reduce((s, x, i) => s + Math.abs(x - w[i]), 0)) / n;
  const premier = w.indexOf(Math.max(...w));
  for (let t = 0; t < 3; t++) {
    const l = genererOffres(e, deduire(H, reactions), { cible: CIBLE, ecart, exclus });
    const v = l.offres.map((k) => Array.from(e.ua.subarray(k * n, (k + 1) * n)));
    const s = v.map((x) => x.reduce((a, b, i) => a + b * autre[i], 0));
    reactions.push({ offres: v, preferee: s.indexOf(Math.max(...s)), ecartee: s.indexOf(Math.min(...s)) });
    for (const k of l.offres) { exclus.add(k); vus.push(e.uMoi.map((u, i) => u[e.idx[k * n + i]])); }
    const moy = w.map((_, i) => vus.reduce((s, x) => s + x[i], 0) / vus.length);
    const d = vus.map((x) => x.map((v, i) => v - moy[i]));
    const lambda = (ecart ** 2 / 12) / 0.0267; // bruit de l'écart rapporté à la dispersion a priori des poids
    let q = new Array<number>(n).fill(1 / n);
    const pas = 1 / (d.reduce((s, r) => s + r.reduce((a, b) => a + b * b, 0), 0) + lambda);
    for (let k = 0; k < 4000; k++) {
      const g = q.map((x) => lambda * (x - 1 / n));
      for (const r of d) { const z = r.reduce((s, x, i) => s + x * q[i], 0); r.forEach((x, i) => { g[i] += z * x; }); }
      q = simplexe(q.map((x, i) => x - pas * g[i]));
    }
    erreurs.push(err(q));
    premiers.push(Number(q.indexOf(Math.max(...q)) === premier));
  }
  return { erreurs, premiers, naif: err(new Array(n).fill(1 / n)) };
}

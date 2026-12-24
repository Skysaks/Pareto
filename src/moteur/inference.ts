import { alea, dirichlet } from "./alea.ts";

/**
 * Croyance sur l'autre : un nuage d'hypothèses, chacune pondérée par sa vraisemblance.
 * Une hypothèse = priorités (w), netteté des choix (t), part de réactions au hasard (hasard), limite de l'autre (r).
 * Recalculée depuis zéro à chaque lecture : l'ordre des réactions n'a pas d'effet et tout s'annule.
 */
export interface Hypotheses {
  n: number;
  nb: number;
  w: Float64Array;
  t: Float64Array;
  hasard: Float64Array;
  r: Float64Array;
}

/** Utilités pour l'autre, par enjeu, des offres montrées ensemble, et ce qu'il en a dit. */
export interface Reaction {
  offres: number[][];
  preferee?: number;
  ecartee?: number;
  /** Aucune des offres ne convient. */
  aucune?: boolean;
  /**
   * Contre-offre : ce que l'autre demande lui-même. `offres[0]` est sa demande, les suivantes sont d'autres
   * accords qui me coûteraient à peu près autant. Demander celui-là plutôt qu'un autre renseigne sur ses priorités.
   */
  contre?: boolean;
}

export interface Croyance {
  h: Hypotheses;
  /** Poids normalisés des hypothèses. */
  p: Float64Array;
  moyenne: number[];
  bas: number[];
  haut: number[];
  limite: { bas: number; milieu: number; haut: number; informee: boolean };
  /** Vraisemblance des réactions comparée au pur hasard. Sous 1 : le hasard les explique mieux. */
  evidence: number;
  /** Nombre d'hypothèses encore réellement utiles. */
  effectif: number;
}

export const COUVERTURE = 0.8;
/** Sous ce rapport au pur hasard, les réactions ne permettent rien de conclure. */
export const SEUIL_HASARD = 0.5;
const LIMITE_MIN = 15;
const LIMITE_MAX = 65;
/** Forme des priorités possibles, à parts égales : très contrastées, quelconques, presque égales. */
const FORMES = [0.4, 1, 6];
/** Une contre-offre est un choix plus libre qu'une réaction à trois offres : on la suppose moins nette. */
const FLOU_CONTRE = 2;

export function hypotheses(n: number, nb = 8000, graine = 20261223): Hypotheses {
  const h = alea(graine);
  const tours = Math.ceil(nb / n);
  nb = tours * n;
  const r: Hypotheses = { n, nb, w: new Float64Array(nb * n), t: new Float64Array(nb), hasard: new Float64Array(nb), r: new Float64Array(nb) };
  for (let k = 0; k < tours; k++) {
    // Chaque tirage est repris dans ses n rotations : sans réaction, la moyenne est exactement 1/n.
    const w = dirichlet(h, n, FORMES[k % FORMES.length]);
    for (let d = 0; d < n; d++) {
      const p = k * n + d;
      for (let i = 0; i < n; i++) r.w[p * n + i] = w[(i + d) % n];
      r.t[p] = 2 * 7.5 ** h(); // de 2 (choix net) à 15 points (choix flou), échelle log
      r.hasard[p] = h() ** 3; // le plus souvent faible, jusqu'à la totalité
      r.r[p] = LIMITE_MIN + (LIMITE_MAX - LIMITE_MIN) * h(); // limite de l'autre : au large, faute de mieux
    }
  }
  return r;
}

/** Softmax sur les indices permis, probabilité de `choix`. */
function proba(u: number[], choix: number, t: number, sauf = -1): number {
  let s = 0;
  for (let k = 0; k < u.length; k++) if (k !== sauf) s += Math.exp((u[k] - u[choix]) / t);
  return 1 / s;
}

function vraisemblance(h: Hypotheses, p: number, r: Reaction, u: number[], neg: number[]): number {
  const { n } = h;
  const m = r.offres.length;
  for (let k = 0; k < m; k++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += h.w[p * n + i] * r.offres[k][i];
    u[k] = s;
    neg[k] = -s;
  }
  const t = h.t[p];
  const e = h.hasard[p];
  if (r.contre) return (1 - e) * proba(u, 0, FLOU_CONTRE * t) + e / m;
  let v = 1;
  if (r.preferee != null && r.ecartee != null) {
    v *= (1 - e) * proba(u, r.preferee, t) * proba(neg, r.ecartee, t, r.preferee) + e / (m * (m - 1));
  } else if (r.preferee != null) v *= (1 - e) * proba(u, r.preferee, t) + e / m;
  else if (r.ecartee != null) v *= (1 - e) * proba(neg, r.ecartee, t) + e / m;
  if (r.aucune) {
    let q = 1;
    for (let k = 0; k < m; k++) q *= 1 / (1 + Math.exp((u[k] - h.r[p]) / t));
    v *= (1 - e) * q + e / 2;
  }
  return v;
}

/** Probabilité de la réaction si l'autre répondait au hasard. */
function auHasard(r: Reaction): number {
  const m = r.offres.length;
  if (r.contre) return 1 / m;
  const rang = r.preferee != null && r.ecartee != null ? m * (m - 1) : r.preferee != null || r.ecartee != null ? m : 1;
  return (r.aucune ? 0.5 : 1) / rang;
}

/** Quantiles pondérés, lus sur un histogramme fin (précision : un millième de la plage). */
function quantiles(v: Float64Array, debut: number, saut: number, p: Float64Array, min: number, max: number, qs: number[]): number[] {
  const CASES = 1000;
  const cases = new Float64Array(CASES);
  const f = CASES / (max - min);
  for (let k = 0; k < p.length; k++) cases[Math.min(CASES - 1, Math.max(0, Math.floor((v[debut + k * saut] - min) * f)))] += p[k];
  const res: number[] = [];
  let s = 0;
  for (let c = 0; c < CASES && res.length < qs.length; c++) {
    while (res.length < qs.length && s + cases[c] >= qs[res.length] - 1e-12 && cases[c] > 0) {
      res.push(min + (c + (qs[res.length] - s) / cases[c]) / f);
    }
    s += cases[c];
  }
  while (res.length < qs.length) res.push(max);
  return res;
}

/** Vraisemblance d'une réaction sous chaque hypothèse. Gardée en mémoire : une réaction ne change pas. */
const dejaVu = new WeakMap<Reaction, { h: Hypotheses; l: Float64Array }>();
function vraisemblances(h: Hypotheses, r: Reaction): Float64Array {
  const vu = dejaVu.get(r);
  if (vu?.h === h) return vu.l;
  const u = new Array<number>(r.offres.length);
  const neg = new Array<number>(r.offres.length);
  const l = new Float64Array(h.nb);
  for (let k = 0; k < h.nb; k++) l[k] = vraisemblance(h, k, r, u, neg);
  dejaVu.set(r, { h, l });
  return l;
}

export function deduire(h: Hypotheses, reactions: Reaction[]): Croyance {
  const { n, nb } = h;
  const p = new Float64Array(nb).fill(1 / nb);
  let evidence = 1;
  for (const r of reactions) {
    if (r.preferee == null && r.ecartee == null && !r.aucune && !r.contre) continue;
    if (r.preferee != null && r.preferee === r.ecartee) throw new Error("Une offre ne peut pas être à la fois préférée et écartée.");
    const l = vraisemblances(h, r);
    let s = 0;
    for (let k = 0; k < nb; k++) { p[k] *= l[k]; s += p[k]; }
    for (let k = 0; k < nb; k++) p[k] /= s;
    evidence *= s / auHasard(r);
  }
  const m = (1 - COUVERTURE) / 2;
  const moyenne: number[] = [];
  const bas: number[] = [];
  const haut: number[] = [];
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 0; k < nb; k++) s += p[k] * h.w[k * n + i];
    moyenne.push(s);
    const [b, t] = quantiles(h.w, i, n, p, 0, 1, [m, 1 - m]);
    bas.push(b);
    haut.push(t);
  }
  const [lb, lm, lh] = quantiles(h.r, 0, 1, p, LIMITE_MIN, LIMITE_MAX, [m, 0.5, 1 - m]);
  let carre = 0;
  for (let k = 0; k < nb; k++) carre += p[k] * p[k];
  return { h, p, moyenne, bas, haut, limite: { bas: lb, milieu: lm, haut: lh, informee: reactions.some((r) => r.aucune) }, evidence, effectif: 1 / carre };
}

/** Tire `nb` priorités plausibles, en proportion de leur vraisemblance (tirage systématique, sans hasard). */
export function tirages(c: Croyance, nb: number): Float64Array[] {
  const { n } = c.h;
  const res: Float64Array[] = [];
  let s = 0;
  let k = -1;
  for (let i = 0; i < nb; i++) {
    const seuil = (i + 0.5) / nb;
    while (s < seuil && k < c.p.length - 1) s += c.p[++k];
    res.push(c.h.w.subarray(k * n, k * n + n));
  }
  return res;
}

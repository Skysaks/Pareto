import { valeursAutre, type Espace } from "./accords.ts";

const EPS = 1e-9;

/**
 * Accords non dominés : aucun autre n'est au moins aussi bon pour les deux et meilleur pour l'un.
 * `ordre` trie par x décroissant ; un seul passage suffit. Résultat par x croissant.
 */
export function frontiere(x: ArrayLike<number>, y: ArrayLike<number>, ordre: ArrayLike<number>): number[] {
  const garde: number[] = [];
  let record = -Infinity; // meilleur y parmi les x strictement plus grands
  for (let i = 0; i < ordre.length; ) {
    // Groupe d'accords de même valeur pour moi : seuls ceux du meilleur y restent.
    let j = i;
    let haut = -Infinity;
    while (j < ordre.length && x[ordre[i]] - x[ordre[j]] <= EPS) haut = Math.max(haut, y[ordre[j++]]);
    if (haut > record + EPS) {
      for (let k = i; k < j; k++) if (y[ordre[k]] >= haut - EPS) garde.push(ordre[k]);
      record = haut;
    }
    i = j;
  }
  return garde.reverse();
}

export interface Bande { x: number[]; bas: number[]; milieu: number[]; haut: number[] }

/** Pour chaque niveau de valeur pour moi, le mieux qu'on puisse offrir à l'autre, selon les priorités plausibles. */
export function bandeFrontiere(e: Espace, tirages: Float64Array[], pas = 2, couverture = 0.8): Bande {
  const xs: number[] = [];
  const debut = Math.floor(e.x[e.ordre[e.nb - 1]] / pas) * pas;
  for (let v = debut; v <= e.x[e.ordre[0]]; v += pas) xs.push(v);
  const max = e.x[e.ordre[0]];
  if (xs[xs.length - 1] < max) xs.push(max);
  const lignes = xs.map(() => [] as number[]);
  const y = new Float64Array(e.nb);
  for (const w of tirages) {
    valeursAutre(e, w, y);
    let r = -Infinity;
    let i = 0;
    for (let c = xs.length - 1; c >= 0; c--) {
      while (i < e.nb && e.x[e.ordre[i]] >= xs[c] - EPS) r = Math.max(r, y[e.ordre[i++]]);
      lignes[c].push(r);
    }
  }
  const q = (l: number[], p: number) => l[Math.min(l.length - 1, Math.max(0, Math.round(p * (l.length - 1))))];
  for (const l of lignes) l.sort((a, b) => a - b);
  const m = (1 - couverture) / 2;
  return { x: xs, bas: lignes.map((l) => q(l, m)), milieu: lignes.map((l) => q(l, 0.5)), haut: lignes.map((l) => q(l, 1 - m)) };
}

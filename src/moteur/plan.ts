import { termesDe, type Espace } from "./accords.ts";
import type { Enjeu, Termes, Valeur } from "./types.ts";

/**
 * La préparation d'un rendez-vous : ce que vaut chaque geste, dans quel ordre céder, quoi demander en retour.
 * Tout se calcule sur MES priorités. Celles de l'autre, estimées, ne servent qu'à départager.
 */

const poids = (e: Espace, i: number) => e.nego.positions[e.moi].poids[e.enjeux[i].id];

export interface Mouvement { enjeu: Enjeu; de: Valeur; a: Valeur; /** Points gagnés pour moi, négatifs si je cède. */ points: number }

/** Ce qui change entre deux accords, du plus important pour moi au moins important. */
export function mouvements(e: Espace, de: Termes, a: Termes): Mouvement[] {
  return e.enjeux.flatMap((j, i): Mouvement[] => {
    if (de[j.id] === a[j.id]) return [];
    const u = (v: Valeur) => e.uMoi[i][e.niveaux[i].indexOf(v)];
    return [{ enjeu: j, de: de[j.id], a: a[j.id], points: poids(e, i) * (u(a[j.id]) - u(de[j.id])) }];
  }).sort((p, q) => Math.abs(q.points) - Math.abs(p.points));
}

export interface Geste {
  enjeu: Enjeu;
  /** Nombre : taille du geste, dans l'unité de l'enjeu. Choix : passage d'une option à une autre. */
  pas: number | null;
  de: Valeur;
  a: Valeur;
  points: number;
  /** Même valeur, exprimée sur l'enjeu de référence. Nul pour l'enjeu de référence lui-même. */
  equivalent: number | null;
}
export interface Bareme { reference: Enjeu | null; gestes: Geste[] }

/** Un geste parlant : environ un sixième de la plage, arrondi à un nombre entier de pas. */
function taille(l: number[]): number {
  const plage = l[l.length - 1] - l[0];
  const pas = Math.min(...l.slice(1).map((v, k) => v - l[k]));
  return Number((Math.max(1, Math.round(plage / 6 / pas)) * pas).toPrecision(10));
}

/** Le barème des échanges : combien vaut un geste sur chaque enjeu, en points et sur l'enjeu chiffré qui compte le plus. */
export function bareme(e: Espace): Bareme {
  const nombres = e.enjeux.map((_, i) => i).filter((i) => e.enjeux[i].type === "nombre" && poids(e, i) > 0 && e.niveaux[i].length > 1);
  const ref = nombres.sort((a, b) => poids(e, b) - poids(e, a))[0] ?? -1;
  const pente = (i: number) => { const l = e.niveaux[i] as number[]; return (100 * poids(e, i)) / (l[l.length - 1] - l[0]); }; // points par unité, en moyenne
  const convertir = (i: number, points: number) => (i === ref || ref < 0 ? null : points / pente(ref));
  return {
    reference: e.enjeux[ref] ?? null,
    gestes: e.enjeux.flatMap((j, i): Geste[] => {
      const l = e.niveaux[i];
      if (l.length < 2 || !(poids(e, i) > 0)) return [];
      if (j.type === "nombre") {
        const pas = taille(l as number[]);
        const points = pas * pente(i);
        return [{ enjeu: j, pas, de: l[0], a: l[l.length - 1], points, equivalent: convertir(i, points) }];
      }
      const tri = l.map((v, k) => [v, e.uMoi[i][k]] as const).sort((a, b) => b[1] - a[1]);
      return tri.slice(1).map(([v, u]): Geste => {
        const points = poids(e, i) * (tri[0][1] - u);
        return { enjeu: j, pas: null, de: v, a: tri[0][0], points, equivalent: convertir(i, points) };
      });
    }).sort((a, b) => b.points - a.points),
  };
}

export interface Palier { niveau: number; termes: Termes; moi: number; autre: number; changements: Mouvement[] }
/** Part du chemin visé → réserve cédée à chaque palier. Des gestes de plus en plus petits annoncent la limite sans la dire. */
const DESCENTE = [0, 0.5, 0.8, 1];

/** Le plan de concessions : l'accord à proposer à chaque niveau, le meilleur pour l'autre parmi ceux qui changent peu de choses. On ne reprend jamais ce qui a été cédé. */
export function paliers(e: Espace, y: ArrayLike<number>, cible: number, reserve: number): Palier[] {
  const res: Palier[] = [];
  for (const part of DESCENTE) {
    const niveau = cible - part * (cible - reserve);
    const avant = res[res.length - 1];
    const rang = avant && e.enjeux.map((j, i) => e.uMoi[i][e.niveaux[i].indexOf(avant.termes[j.id])]);
    let mieux = -1;
    let note = -Infinity;
    for (const k of e.ordre) {
      if (e.x[k] > niveau + 4) continue;
      if (e.x[k] < niveau - 1e-9) break;
      let change = 0;
      let reprend = false;
      if (rang) for (let i = 0; i < e.n; i++) { const d = e.uMoi[i][e.idx[k * e.n + i]] - rang[i]; if (d > 1e-9) { reprend = true; break; } if (d < 0) change++; }
      if (reprend) continue;
      const v = y[k] - 2 * change - 0.5 * (e.x[k] - niveau);
      if (v > note) { note = v; mieux = k; }
    }
    if (mieux < 0) continue;
    const termes = termesDe(e, mieux);
    const changements = avant ? mouvements(e, avant.termes, termes) : [];
    if (avant && !changements.length) continue;
    res.push({ niveau, termes, moi: e.x[mieux], autre: y[mieux], changements });
  }
  return res;
}

export interface Riposte { termes: Termes; moi: number; autre: number; demandes: Mouvement[] }

/**
 * Sa demande ne me va pas : que lui demander en échange ? Les accords qui atteignent `seuil` en touchant
 * le moins d'enjeux possible, et parmi eux ceux qui lui coûteraient le moins.
 */
export function ripostes(e: Espace, demande: Termes, y: ArrayLike<number>, seuil: number, nb = 3): Riposte[] {
  const c = e.enjeux.map((j, i) => e.niveaux[i].indexOf(demande[j.id]));
  const parGroupe = new Map<string, { k: number; touches: number }>();
  for (const k of e.ordre) {
    if (e.x[k] < seuil - 1e-9) break;
    let groupe = "";
    let touches = 0;
    let vain = false; // un accord qui me fait céder encore plus sur un enjeu n'est pas une riposte
    for (let i = 0; i < e.n; i++) {
      const q = e.idx[k * e.n + i];
      if (q === c[i]) continue;
      if (c[i] >= 0 && e.uMoi[i][q] < e.uMoi[i][c[i]]) { vain = true; break; }
      groupe += `${i},`;
      touches++;
    }
    if (vain || !touches) continue;
    const vu = parGroupe.get(groupe);
    if (!vu || y[k] > y[vu.k]) parGroupe.set(groupe, { k, touches });
  }
  return [...parGroupe.values()].sort((a, b) => (y[b.k] - 6 * b.touches) - (y[a.k] - 6 * a.touches)).slice(0, nb).map(({ k }) => {
    const termes = termesDe(e, k);
    return { termes, moi: e.x[k], autre: y[k], demandes: mouvements(e, demande, termes) };
  });
}

export interface Replique {
  /** Ce qu'il pourrait demander : un geste net sur un seul enjeu. */
  demande: Mouvement;
  /** Ce qu'il faut obtenir en échange pour ne rien perdre. Vide : rien ne le compense, dans mes limites. */
  contre: Mouvement[];
  moi: number;
}
/** « S'il demande ceci, demandez cela » : pour chaque enjeu, un geste probable et la contrepartie qui me ramène au même niveau, choisie au mieux pour lui. */
export function repliques(e: Espace, y: ArrayLike<number>, base: Termes, tolerance = 1): Replique[] {
  const x0 = e.enjeux.reduce((s, j, i) => s + poids(e, i) * e.uMoi[i][e.niveaux[i].indexOf(base[j.id])], 0);
  return e.enjeux.flatMap((j, i): Replique[] => {
    const u = e.uMoi[i], ici = u[e.niveaux[i].indexOf(base[j.id])], bas = Math.min(...u);
    // Environ un tiers du chemin vers ma limite, au moins un cran.
    const pires = u.map((v, k) => [v, k] as const).filter(([v]) => v < ici).sort((a, b) => b[0] - a[0]);
    if (!pires.length || !(poids(e, i) > 0)) return [];
    const [, k] = pires.reduce((a, b) => (Math.abs(b[0] - (ici - (ici - bas) / 3)) < Math.abs(a[0] - (ici - (ici - bas) / 3)) ? b : a));
    const demande: Termes = { ...base, [j.id]: e.niveaux[i][k] };
    // Il obtient ce qu'il demande : la contrepartie se prend ailleurs, en un geste si possible, en deux au plus.
    const l = ripostes(e, demande, y, x0 - tolerance, 24).filter((r) => r.termes[j.id] === demande[j.id] && r.demandes.length < 3);
    const r = l.find((q) => q.demandes.length === 1) ?? l[0];
    return [{ demande: mouvements(e, base, demande)[0], contre: r?.demandes ?? [], moi: r?.moi ?? x0 + mouvements(e, base, demande)[0].points }];
  }).sort((a, b) => a.demande.points - b.demande.points);
}

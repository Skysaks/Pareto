import type { Espace } from "./accords.ts";
import { tirages, type Croyance } from "./inference.ts";

export interface Reglages {
  /** Valeur visée pour moi, de 0 à 100. */
  cible: number;
  /** Écart maximal de valeur, pour moi, entre les trois offres. */
  ecart: number;
  nb?: number;
  /** Accords déjà présentés, à ne pas reproposer. */
  exclus?: Set<number>;
}
export interface Lot {
  offres: number[];
  /** Écart réel entre la meilleure et la moins bonne pour moi. */
  ecart: number;
  /** Renseigné quand le lot demandé n'existe pas. */
  manque?: "marge" | "variete";
}

/** Deux offres sont « vraiment différentes » si au moins deux enjeux bougent d'un quart de leur plage. */
export const SEUIL_DIFFERENCE = 0.25;
export function enjeuxDifferents(e: Espace, a: number, b: number): number {
  let d = 0;
  for (let i = 0; i < e.n; i++) {
    const la = e.idx[a * e.n + i];
    const lb = e.idx[b * e.n + i];
    if (e.enjeux[i].type === "choix") { if (la !== lb) d++; continue; }
    const v = e.niveaux[i] as number[];
    const plage = v[v.length - 1] - v[0];
    if (plage > 0 && Math.abs(v[la] - v[lb]) >= SEUIL_DIFFERENCE * plage - 1e-9) d++;
  }
  return d;
}

const NB_TIRAGES = 96;
const TEMP = 6; // netteté de choix supposée pour prévoir ce qu'une réaction apprendra
const HASARD = 0.1;
/** Une offre retenue est, pour au moins une hypothèse plausible, à ce nombre de points de la meilleure à prix égal pour moi. */
export const TOLERANCE = 2;
/** Quand l'autre est bien cerné, presque tout converge vers un seul accord : on élargit avant de renoncer à trois offres. */
const TOLERANCES = [TOLERANCE, 5, 12];

/**
 * Choisit trois offres de valeur presque égale pour moi. Parmi elles, on cherche :
 * 1. que l'autre ait de bonnes chances d'en trouver une qui lui convienne, quelles que soient ses priorités ;
 * 2. que sa réaction nous apprenne quelque chose ;
 * 3. qu'on ne soit pas à la limite partout à la fois.
 */
export function genererOffres(e: Espace, c: Croyance, reglages: Reglages): Lot {
  const veut = reglages.nb ?? 3;
  const max = e.x[e.ordre[0]];
  const ecart = Math.max(0, reglages.ecart);
  let bas = Math.min(reglages.cible - ecart / 2, max - ecart);
  bas = Math.max(bas, e.reserve);
  const haut = bas + ecart + 1e-9;

  const bande: number[] = [];
  for (let i = 0; i < e.nb; i++) {
    const k = e.ordre[i];
    if (e.x[k] < bas - 1e-9) break;
    if (e.x[k] <= haut && !reglages.exclus?.has(k)) bande.push(k);
  }
  if (!bande.length) {
    // Rien dans la bande : on rend l'accord le plus proche de la cible, s'il en existe un au-dessus de la réserve.
    let proche = -1;
    for (const k of e.ordre) {
      if (e.x[k] < e.reserve - 1e-9) break;
      if (!reglages.exclus?.has(k) && (proche < 0 || Math.abs(e.x[k] - reglages.cible) < Math.abs(e.x[proche] - reglages.cible))) proche = k;
    }
    return proche < 0 ? { offres: [], ecart: 0, manque: "marge" } : { offres: [proche], ecart: 0, manque: "variete" };
  }

  // Valeur de chaque accord de la bande pour l'autre, sous chaque hypothèse.
  const ws = tirages(c, NB_TIRAGES);
  const S = ws.length;
  const B = bande.length;
  const u = new Float32Array(B * S);
  const meilleur = new Float64Array(S).fill(-Infinity);
  for (let b = 0; b < B; b++) {
    const o = bande[b] * e.n;
    for (let s = 0; s < S; s++) {
      let v = 0;
      for (let i = 0; i < e.n; i++) v += ws[s][i] * e.ua[o + i];
      u[b * S + s] = v;
      if (v > meilleur[s]) meilleur[s] = v;
    }
  }
  const manques = new Float64Array(B);
  const moyens = new Float64Array(B);
  for (let b = 0; b < B; b++) {
    let somme = 0;
    let min = Infinity;
    for (let s = 0; s < S; s++) { const r = meilleur[s] - u[b * S + s]; somme += r; if (r < min) min = r; }
    manques[b] = min;
    moyens[b] = somme / S;
  }
  const ref = meilleur.reduce((a, b) => a + b, 0) / S;

  const chercher = (tolerance: number, minis: number[]): Lot | null => {
    // Candidats : proches du meilleur accord possible pour au moins une hypothèse.
    let cand: { b: number; moyen: number }[] = [];
    for (let b = 0; b < B; b++) if (manques[b] <= tolerance) cand.push({ b, moyen: moyens[b] });
    cand.sort((p, q) => p.moyen - q.moyen || p.b - q.b);
    if (cand.length > 120) {
      // On garde les meilleurs en moyenne, plus le favori de chaque hypothèse.
      const garde = new Set(cand.slice(0, 60).map((k) => k.b));
      for (let s = 0; s < S; s++) {
        let f = -1;
        for (const k of cand) if (f < 0 || u[k.b * S + s] > u[f * S + s]) f = k.b;
        garde.add(f);
      }
      cand = cand.filter((k) => garde.has(k.b));
    }
    const C = cand.length;
    const ex = new Float64Array(C * S);
    const malus = new Float64Array(C);
    for (let a = 0; a < C; a++) {
      for (let s = 0; s < S; s++) ex[a * S + s] = Math.exp((u[cand[a].b * S + s] - meilleur[s]) / TEMP);
      let ras = 0;
      for (let i = 0; i < e.n; i++) if (e.uMoi[i].length > 1 && e.uMoi[i][e.idx[bande[cand[a].b] * e.n + i]] <= 1e-9) ras++;
      malus[a] = 1.2 * Math.max(0, ras - 1) ** 2; // une limite atteinte passe, plusieurs coûtent
    }

    const note = (lot: number[]): number => {
      const m = lot.length;
      let gain = 0;
      let pire = Infinity;
      const pm = new Array<number>(m).fill(0);
      // Ce que la réaction apprendra : recul attendu de l'entropie quadratique (1 − Σp²) sur le choix.
      let info = 0;
      for (let s = 0; s < S; s++) {
        let mx = -Infinity;
        let z = 0;
        for (const a of lot) { mx = Math.max(mx, u[cand[a].b * S + s]); z += ex[a * S + s]; }
        gain += mx;
        for (let k = 0; k < m; k++) {
          const p = (1 - HASARD) * (ex[lot[k] * S + s] / z) + HASARD / m;
          pm[k] += p / S;
          info += (p * p) / S;
        }
      }
      for (const p of pm) info -= p * p;
      let cout = 0;
      for (const a of lot) { pire = Math.min(pire, ref - cand[a].moyen); cout += malus[a]; }
      return gain / S + 0.3 * pire + 43 * info - cout / m;
    };

    for (const mini of minis) {
      const compatible = (lot: number[], a: number, sauf = -1) =>
        lot.every((q, i) => i === sauf || (q !== a && enjeuxDifferents(e, bande[cand[q].b], bande[cand[a].b]) >= mini));
      let meilleurLot: number[] = [];
      let meilleureNote = -Infinity;
      // Plusieurs départs : une recherche gloutonne seule peut se bloquer.
      for (const d of new Set([0, C >> 1, C - 1])) {
        const lot = [d];
        while (lot.length < veut) {
          let f = -1;
          let nf = -Infinity;
          for (let a = 0; a < C; a++) if (compatible(lot, a)) { const v = note([...lot, a]); if (v > nf) { nf = v; f = a; } }
          if (f < 0) break;
          lot.push(f);
        }
        if (lot.length < veut) continue;
        let courant = note(lot);
        for (let passe = 0, mieux = true; mieux && passe < 4; passe++) {
          mieux = false;
          for (let k = 0; k < veut; k++) for (let a = 0; a < C; a++) {
            if (!compatible(lot, a, k)) continue;
            const v = note(lot.map((q, i) => (i === k ? a : q)));
            if (v > courant + 1e-9) { lot[k] = a; courant = v; mieux = true; }
          }
        }
        if (courant > meilleureNote) { meilleureNote = courant; meilleurLot = lot; }
      }
      if (meilleurLot.length) {
        const offres = meilleurLot.map((a) => bande[cand[a].b]);
        const v = offres.map((k) => e.x[k]);
        return { offres, ecart: Math.max(...v) - Math.min(...v), ...(mini < Math.min(2, e.n) || e.n < 2 ? { manque: "variete" as const } : {}) };
      }
    }
    return null;
  };
  if (e.n >= 2) for (const t of TOLERANCES) { const l = chercher(t, [2]); if (l) return l; }
  let premier = 0;
  for (let b = 1; b < B; b++) if (moyens[b] < moyens[premier]) premier = b;
  return chercher(TOLERANCE, [1]) ?? { offres: [bande[premier]], ecart: 0, manque: "variete" };
}

import type { Espace } from "./accords.ts";
import { deduire, type Croyance, type Hypotheses, type Reaction } from "./inference.ts";
import type { Termes } from "./types.ts";
import { utilite } from "./valeur.ts";

const NB_AUTRES = 60;

/**
 * Traduit une contre-offre en indice. Seul compte le choix du mélange : parmi les accords qui me coûteraient
 * à peu près autant, pourquoi demander celui-là ? Une valeur au-delà de ma limite est ramenée à la limite.
 */
export function lireContreOffre(e: Espace, t: Termes): Reaction {
  const moi = e.nego.positions[e.moi];
  const autre = e.nego.positions[e.autre];
  let x = 0;
  const demande = e.enjeux.map((j) => {
    x += moi.poids[j.id] * utilite(j, moi.utilites[j.id], t[j.id]);
    return utilite(j, autre.utilites[j.id], t[j.id]);
  });
  // Les accords sont triés par valeur pour moi : on prend ceux qui encadrent la demande, puis un sur `pas`.
  let debut = 0;
  let fin = e.nb;
  while (debut < fin) { const m = (debut + fin) >> 1; if (e.x[e.ordre[m]] > x) debut = m + 1; else fin = m; }
  let a = debut;
  let b = debut;
  while (b - a < e.nb && (b - a < NB_AUTRES || Math.min(a > 0 ? e.x[e.ordre[a - 1]] - x : Infinity, b < e.nb ? x - e.x[e.ordre[b]] : Infinity) <= 2)) {
    if (b >= e.nb || (a > 0 && e.x[e.ordre[a - 1]] - x <= x - e.x[e.ordre[b]])) a--; else b++;
  }
  const offres = [demande];
  const pas = Math.max(1, (b - a) / NB_AUTRES);
  for (let q = a; Math.floor(q) < b; q += pas) {
    const o = e.ordre[Math.floor(q)] * e.n;
    const u = Array.from(e.ua.subarray(o, o + e.n));
    if (u.some((v, i) => Math.abs(v - demande[i]) > 1e-3)) offres.push(u);
  }
  return { offres, contre: true };
}

/** Sous ce rapport, ses choix et ses demandes sont au moins deux fois plus plausibles avec des priorités différentes. */
export const SEUIL_CONTRADICTION = 0.5;
export interface Coherence {
  /** Plausibilité d'une seule série de priorités, comparée à deux séries sans rapport. Sous 1 : ses paroles divergent. */
  rapport: number;
  contredit: boolean;
  selonChoix: Croyance;
  selonDemandes: Croyance;
}

/**
 * Ce qu'il choisit parmi mes offres et ce qu'il demande lui-même décrivent-ils la même personne ?
 * Seul, un mensonge constant est indétectable : il ressemble trait pour trait à d'autres priorités.
 */
export function coherence(h: Hypotheses, reactions: Reaction[]): Coherence | null {
  const choix = reactions.filter((r) => !r.contre);
  const demandes = reactions.filter((r) => r.contre);
  const selonChoix = deduire(h, choix);
  const selonDemandes = deduire(h, demandes);
  if (selonChoix.evidence === 1 || selonDemandes.evidence === 1) return null; // il manque l'une des deux sources
  const rapport = deduire(h, reactions).evidence / (selonChoix.evidence * selonDemandes.evidence);
  return { rapport, contredit: rapport < SEUIL_CONTRADICTION, selonChoix, selonDemandes };
}

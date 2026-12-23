import { dirichlet, type Alea } from "../src/moteur/index.ts";

/** Un interlocuteur simulé : ses vraies priorités, et la façon dont il réagit. */
export interface Interlocuteur {
  /** Priorités réelles, celles qu'on cherche. */
  w: number[];
  /** Utilité réelle d'un enjeu, à partir de l'échelle régulière supposée par le moteur (0 à 100). */
  u: (enjeu: number, v: number) => number;
  /** Rend [préférée, écartée]. */
  reagit: (valeurs: number[][]) => [number, number];
}
export interface Profil { id: string; nom: string; groupe: "sincere" | "hypothese" | "trompeur"; detail: string; cree: (h: Alea, n: number) => Interlocuteur }

const somme = (w: number[], v: number[]) => w.reduce((s, x, i) => s + x * v[i], 0);

/** Choix par softmax : plus t est petit, plus le choix est net. */
function tire(h: Alea, u: number[], t: number, sauf = -1): number {
  const p = u.map((x, i) => (i === sauf ? 0 : Math.exp((x - Math.max(...u)) / t)));
  let r = h() * p.reduce((a, b) => a + b, 0);
  for (let i = 0; i < p.length; i++) { r -= p[i]; if (r < 0 && i !== sauf) return i; }
  return p.findLastIndex((_, i) => i !== sauf);
}
function choix(h: Alea, u: number[], t: number): [number, number] {
  const a = tire(h, u, t);
  return [a, tire(h, u.map((x) => -x), t, a)];
}
const auHasard = (h: Alea, m: number): [number, number] => {
  const a = Math.floor(h() * m);
  return [a, (a + 1 + Math.floor(h() * (m - 1))) % m];
};
const NET = 5;
const lineaire = (_: number, v: number) => v;

function sincere(alpha: number, t = NET, hasard = 0.05, u: Interlocuteur["u"] = lineaire) {
  return (h: Alea, n: number): Interlocuteur => {
    const w = dirichlet(h, n, alpha);
    return { w, u, reagit: (l) => (h() < hasard ? auHasard(h, l.length) : choix(h, l.map((v) => somme(w, v.map((x, i) => u(i, x)))), t)) };
  };
}

export const PROFILS: Profil[] = [
  { id: "varie", nom: "Sincère, priorités variées", groupe: "sincere", detail: "Cas favorable : il réagit comme le modèle le suppose.", cree: sincere(1) },
  { id: "contraste", nom: "Sincère, une priorité dominante", groupe: "sincere", detail: "Un ou deux enjeux pèsent presque tout.", cree: sincere(0.4) },
  { id: "proche", nom: "Sincère, priorités presque égales", groupe: "sincere", detail: "Cas où l'hypothèse naïve est déjà presque juste.", cree: sincere(8) },
  {
    id: "courbes", nom: "Satisfaction irrégulière", groupe: "hypothese", detail: "Sa satisfaction ne progresse pas régulièrement, contrairement à ce que suppose le modèle.",
    cree: (h, n) => { const k = Array.from({ length: n }, () => 4 ** (h() - 0.5)); return sincere(1, NET, 0.05, (i, v) => 100 * (v / 100) ** k[i])(h, n); },
  },
  {
    id: "sens", nom: "Un enjeu mal compris", groupe: "hypothese", detail: "Sur un enjeu, il veut la même chose que vous alors que vous avez indiqué l'inverse.",
    cree: (h, n) => { const j = Math.floor(h() * n); return sincere(1, NET, 0.05, (i, v) => (i === j ? 100 - v : v))(h, n); },
  },
  { id: "hesitant", nom: "Hésitant", groupe: "trompeur", detail: "Une réaction sur trois au hasard, choix flous le reste du temps.", cree: sincere(1, 12, 0.33) },
  { id: "hasard", nom: "Au hasard", groupe: "trompeur", detail: "Ses réactions ne disent rien.", cree: (h, n) => ({ w: dirichlet(h, n), u: lineaire, reagit: (l) => auHasard(h, l.length) }) },
  {
    id: "prix", nom: "Tout sur le prix", groupe: "trompeur", detail: "Il désigne toujours l'offre au meilleur prix pour lui, quelles que soient ses vraies priorités.",
    cree: (h, n) => { const f = Array.from({ length: n }, (_, i) => (i ? 0.02 : 1)); return { w: dirichlet(h, n), u: lineaire, reagit: (l) => choix(h, l.map((v) => somme(f, v)), 2) }; },
  },
  {
    id: "menteur", nom: "Menteur constant", groupe: "trompeur", detail: "Il joue sans faille de fausses priorités : l'ordre inverse des vraies.",
    cree: (h, n) => {
      const w = dirichlet(h, n);
      const rang = w.map((_, i) => i).sort((a, b) => w[a] - w[b]);
      const faux = new Array<number>(n);
      rang.forEach((i, k) => { faux[i] = w[rang[n - 1 - k]]; });
      return { w, u: lineaire, reagit: (l) => choix(h, l.map((v) => somme(faux, v)), NET) };
    },
  },
];

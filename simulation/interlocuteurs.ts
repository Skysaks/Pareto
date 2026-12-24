import { dirichlet, valeursAutre, type Alea, type Espace } from "../src/moteur/index.ts";

/** Un interlocuteur simulé : ses vraies priorités, et la façon dont il réagit. */
export interface Interlocuteur {
  /** Priorités réelles, celles qu'on cherche. */
  w: number[];
  /** Utilité réelle d'un enjeu, à partir de l'échelle régulière supposée par le moteur (0 à 100). */
  u: (enjeu: number, v: number) => number;
  /** Rend [préférée, écartée]. */
  reagit: (valeurs: number[][]) => [number, number];
  /** Priorités qui guident ses contre-offres, si ce ne sont pas les vraies. Tirées à chaque fois pour le profil au hasard. */
  demande?: (h: Alea) => number[];
}
export interface Profil { id: string; nom: string; groupe: "sincere" | "hypothese" | "trompeur"; detail: string; contreSeulement?: boolean; cree: (h: Alea, n: number) => Interlocuteur }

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
  { id: "hasard", nom: "Au hasard", groupe: "trompeur", detail: "Ses réactions ne disent rien.", cree: (h, n) => ({ w: dirichlet(h, n), u: lineaire, reagit: (l) => auHasard(h, l.length), demande: (h2) => dirichlet(h2, n) }) },
  {
    id: "prix", nom: "Tout sur le prix", groupe: "trompeur", detail: "Il désigne toujours l'offre au meilleur prix pour lui, quelles que soient ses vraies priorités.",
    cree: (h, n) => { const f = Array.from({ length: n }, (_, i) => (i ? 0.02 : 1)); return { w: dirichlet(h, n), u: lineaire, reagit: (l) => choix(h, l.map((v) => somme(f, v)), 2), demande: () => f }; },
  },
  { id: "menteur", nom: "Menteur constant", groupe: "trompeur", detail: "Il joue sans faille de fausses priorités, l'ordre inverse des vraies, y compris dans ses demandes.", cree: (h, n) => menteur(h, n, true) },
  { id: "double", nom: "Ment sur ses choix seulement", groupe: "trompeur", detail: "Il cache ses priorités quand il choisit, mais demande ce qu'il veut vraiment.", contreSeulement: true, cree: (h, n) => menteur(h, n, false) },
];

function menteur(h: Alea, n: number, partout: boolean): Interlocuteur {
  const w = dirichlet(h, n);
  const rang = w.map((_, i) => i).sort((a, b) => w[a] - w[b]);
  const faux = new Array<number>(n);
  rang.forEach((i, k) => { faux[i] = w[rang[n - 1 - k]]; });
  return { w, u: lineaire, reagit: (l) => choix(h, l.map((v) => somme(faux, v)), NET), ...(partout ? { demande: () => faux } : {}) };
}

/**
 * Contre-offre simulée au tour t, deux façons à parts égales, aucune n'étant celle que suppose le moteur :
 * - « échange » : il vise un niveau pour lui et tente de deviner ce qui me coûte peu ;
 * - « ancrage » : il tient ce qui compte pour lui et lâche le reste, sans penser à moi.
 */
export function contreOffre(h: Alea, e: Espace, a: Interlocuteur, t: number, style: "echange" | "ancrage"): number {
  const w = a.demande?.(h) ?? a.w;
  const niveau = Math.max(45, 88 - 8 * t + 6 * (h() - 0.5));
  const { n, nb, ua } = e;
  let choisi = 0;
  let mieux = -Infinity;
  const retient = (k: number, v: number) => { if (v > mieux) { mieux = v; choisi = k; } };
  if (style === "echange") {
    const devine = dirichlet(h, n, 3);
    const y = valeursAutre(e, w);
    for (let q = 0; q < 1200; q++) {
      const k = Math.floor(h() * nb);
      let v = 8 * h() - 20 * Math.max(0, Math.abs(y[k] - niveau) - 3);
      for (let i = 0; i < n; i++) v += devine[i] * (100 - ua[k * n + i]);
      retient(k, v);
    }
    return choisi;
  }
  const fort = Math.max(...w);
  const vise = w.map((x) => Math.max(0, 100 - 1.6 * (100 - niveau) * (1 - x / fort) * (0.5 + h()) - 10 * h()));
  for (let k = 0; k < nb; k++) {
    let v = 0;
    for (let i = 0; i < n; i++) v -= Math.abs(ua[k * n + i] - vise[i]);
    retient(k, v);
  }
  return choisi;
}

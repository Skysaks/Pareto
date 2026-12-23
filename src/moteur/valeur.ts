import type { Condition, Contrepartie, Enjeu, Position, Termes, Valeur } from "./types.ts";

/** Utilité (0 à 100) d'une valeur sur un enjeu. Hors des points connus, on garde l'extrémité. */
export function utilite(enjeu: Enjeu, points: [Valeur, number][], valeur: Valeur): number {
  if (enjeu.type === "choix") {
    const p = points.find(([v]) => v === valeur);
    if (!p) throw new Error(`Option inconnue pour « ${enjeu.libelle} » : ${valeur}`);
    return p[1];
  }
  const x = Number(valeur);
  const tri = points.map(([v, u]) => [Number(v), u] as const).sort((a, b) => a[0] - b[0]);
  if (!tri.length || !Number.isFinite(x)) throw new Error(`Valeur illisible pour « ${enjeu.libelle} »`);
  if (x <= tri[0][0]) return tri[0][1];
  for (let i = 1; i < tri.length; i++) {
    const [x1, u1] = tri[i];
    const [x0, u0] = tri[i - 1];
    if (x <= x1) return x1 === x0 ? u1 : u0 + ((x - x0) / (x1 - x0)) * (u1 - u0);
  }
  return tri[tri.length - 1][1];
}

/** Valeur totale d'un accord pour une partie : somme pondérée des utilités. */
export function valeurTotale(enjeux: Enjeu[], position: Position, termes: Termes): number {
  return enjeux.reduce((s, e) => s + position.poids[e.id] * utilite(e, position.utilites[e.id], termes[e.id]), 0);
}

function satisfait(valeur: Valeur, c: Condition): boolean {
  if (typeof c !== "object") return valeur === c;
  const x = Number(valeur);
  return (c.min == null || x >= c.min) && (c.max == null || x <= c.max);
}

/** « Si je t'accorde ceci, alors j'obtiens cela » : vrai si l'accord respecte toutes les contreparties. */
export function contrepartiesRespectees(contreparties: Contrepartie[], termes: Termes): boolean {
  const toutes = (c: Record<string, Condition>) => Object.entries(c).every(([id, k]) => satisfait(termes[id], k));
  return contreparties.every((c) => !toutes(c.si) || toutes(c.alors));
}

export function dansLesLimites(enjeux: Enjeu[], position: Position, termes: Termes): boolean {
  return enjeux.every((e) => e.type === "choix"
    ? position.utilites[e.id].some(([v]) => v === termes[e.id])
    : satisfait(termes[e.id], position.limites[e.id] ?? {}));
}

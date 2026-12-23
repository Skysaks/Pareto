import { contrepartiesRespectees, utilite } from "./valeur.ts";
import type { Enjeu, Nego, Position, Termes, Valeur } from "./types.ts";

export const MAX_ACCORDS = 30_000;

/** Tous les accords possibles, prêts pour le calcul. L'accord k occupe n cases consécutives. */
export interface Espace {
  nego: Nego;
  moi: string;
  autre: string;
  enjeux: Enjeu[];
  n: number;
  /** Valeurs envisagées par enjeu, de la limite à l'idéal ou inversement. */
  niveaux: Valeur[][];
  /** Utilité par enjeu et par niveau. */
  uMoi: number[][];
  uAutre: number[][];
  nb: number;
  /** Niveau de chaque enjeu, taille nb × n. */
  idx: Uint8Array;
  /** Valeur pour moi, taille nb. */
  x: Float64Array;
  /** Utilité pour l'autre par enjeu, avant pondération, taille nb × n. */
  ua: Float32Array;
  /** Accords triés par valeur décroissante pour moi. */
  ordre: Uint32Array;
  reserve: number;
}

const arrondi = (v: number) => Number(v.toPrecision(10));

/** Pas « rond » donnant environ dix niveaux. */
export function pasRond(min: number, max: number): number {
  const brut = (max - min) / 10;
  if (!(brut > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(brut));
  return arrondi([1, 2, 5, 10].map((m) => m * p).find((m) => m >= brut * 0.999)!);
}

function echelle(min: number, max: number, pas: number): number[] {
  const vals = new Set<number>([min, max]);
  for (let v = Math.ceil(min / pas - 1e-9) * pas; v <= max + 1e-9; v += pas) vals.add(arrondi(Math.min(max, v)));
  return [...vals].sort((a, b) => a - b);
}

/** Garde les extrémités d'une liste fermée et, entre elles, des valeurs distantes d'au moins `pas`. */
function eclaircir(l: number[], pas: number): number[] {
  let dernier = -Infinity;
  return l.filter((v, k) => { const garde = k === l.length - 1 || v - dernier >= pas - 1e-9; if (garde) dernier = v; return garde; });
}

function bornes(e: Enjeu, p: Position): [number, number] {
  const [a, b] = [Number(e.domaine[0]), Number(e.domaine[e.domaine.length - 1])];
  const l = p.limites[e.id];
  return [Math.max(Math.min(a, b), l?.min ?? -Infinity), Math.min(Math.max(a, b), l?.max ?? Infinity)];
}

/** Énumère les accords permis par mes limites et mes contreparties. La réserve n'élimine rien ici : elle sert plus loin. */
export function espace(nego: Nego, moi: string, pas: Record<string, number> = {}, max = MAX_ACCORDS): Espace {
  const autre = nego.parties.find((p) => p.id !== moi)?.id;
  if (!autre || !nego.positions[moi] || !nego.positions[autre]) throw new Error("Il faut deux parties et leurs positions.");
  const { enjeux } = nego;
  const n = enjeux.length;
  if (!n) throw new Error("Ajoutez au moins un enjeu.");
  const pm = nego.positions[moi];
  const pa = nego.positions[autre];

  const pasUtilise = enjeux.map((e) => {
    if (e.type === "choix") return 0;
    const [a, b] = bornes(e, pm);
    if (!(b >= a)) throw new Error(`Limites impossibles pour « ${e.libelle} ».`);
    if (e.domaine.length > 2) return Math.max((b - a) / 200, Math.min(...(e.domaine as number[]).slice(1).map((v, k) => v - Number(e.domaine[k]))));
    const p = pas[e.id] > 0 ? pas[e.id] : pasRond(a, b);
    return Math.max(p, (b - a) / 200); // jamais plus de 255 niveaux
  });
  // Une liste fermée de nombres se parcourt telle quelle ; un intervalle se découpe selon le pas.
  const calcul = () => enjeux.map((e, i): Valeur[] => {
    if (e.type === "choix") return e.domaine.filter((o) => pm.utilites[e.id].some(([v]) => v === o)); // sans utilité : option refusée
    const [a, b] = bornes(e, pm);
    if (e.domaine.length === 2) return echelle(a, b, pasUtilise[i]);
    return eclaircir((e.domaine as number[]).filter((v) => v >= a && v <= b), pasUtilise[i]);
  });
  let niveaux = calcul();
  const taille = () => niveaux.reduce((s, l) => s * l.length, 1);
  // Trop de combinaisons : on élargit le pas de l'enjeu numérique le plus fin.
  while (taille() > max) {
    let k = -1;
    enjeux.forEach((e, i) => { if (e.type === "nombre" && niveaux[i].length > 2 && (k < 0 || niveaux[i].length > niveaux[k].length)) k = i; });
    if (k < 0) throw new Error("Trop d'enjeux ou d'options pour être tous comparés. Retirez-en.");
    pasUtilise[k] *= 2;
    niveaux = calcul();
  }

  const uMoi = niveaux.map((l, i) => l.map((v) => utilite(enjeux[i], pm.utilites[enjeux[i].id], v)));
  const uAutre = niveaux.map((l, i) => l.map((v) => utilite(enjeux[i], pa.utilites[enjeux[i].id], v)));
  const wm = enjeux.map((e) => pm.poids[e.id]);

  const total = taille();
  const idx = new Uint8Array(total * n);
  const xs = new Float64Array(total);
  const c = new Array<number>(n).fill(0);
  const termes: Termes = {};
  let nb = 0;
  for (let k = 0; k < total; k++) {
    let garde = true;
    if (nego.contreparties.length) {
      for (let i = 0; i < n; i++) termes[enjeux[i].id] = niveaux[i][c[i]];
      garde = contrepartiesRespectees(nego.contreparties, termes);
    }
    if (garde) {
      let s = 0;
      for (let i = 0; i < n; i++) { idx[nb * n + i] = c[i]; s += wm[i] * uMoi[i][c[i]]; }
      xs[nb++] = s;
    }
    for (let i = 0; i < n && ++c[i] === niveaux[i].length; i++) c[i] = 0;
  }
  if (!nb) throw new Error("Vos contreparties se contredisent : aucun accord ne les respecte.");
  const ua = new Float32Array(nb * n);
  for (let k = 0; k < nb; k++) for (let i = 0; i < n; i++) ua[k * n + i] = uAutre[i][idx[k * n + i]];
  const x = xs.slice(0, nb);
  const ordre = new Uint32Array(nb).map((_, i) => i).sort((a, b) => x[b] - x[a] || a - b);
  return { nego, moi, autre, enjeux, n, niveaux, uMoi, uAutre, nb, idx: idx.slice(0, nb * n), x, ua, ordre, reserve: pm.reserve };
}

export function termesDe(e: Espace, k: number): Termes {
  return Object.fromEntries(e.enjeux.map((j, i) => [j.id, e.niveaux[i][e.idx[k * e.n + i]]]));
}

/** Valeur de chaque accord pour l'autre, si ses priorités étaient `poids`. */
export function valeursAutre(e: Espace, poids: ArrayLike<number>, sortie = new Float64Array(e.nb)): Float64Array {
  const { n, ua, nb } = e;
  for (let k = 0, o = 0; k < nb; k++, o += n) {
    let s = 0;
    for (let i = 0; i < n; i++) s += poids[i] * ua[o + i];
    sortie[k] = s;
  }
  return sortie;
}

/** Retrouve un accord à partir de ses termes, ou -1 s'il n'est pas dans l'espace. */
export function trouver(e: Espace, t: Termes): number {
  const c = e.enjeux.map((j, i) => e.niveaux[i].indexOf(t[j.id]));
  if (c.includes(-1)) return -1;
  for (let k = 0, o = 0; k < e.nb; k++, o += e.n) {
    let i = 0;
    while (i < e.n && e.idx[o + i] === c[i]) i++;
    if (i === e.n) return k;
  }
  return -1;
}

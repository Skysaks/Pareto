/** Hasard reproductible : même graine, mêmes résultats. */
export type Alea = () => number;

export function alea(graine: number): Alea {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normale(h: Alea): number {
  return Math.sqrt(-2 * Math.log(1 - h())) * Math.cos(2 * Math.PI * h());
}

/** Loi gamma (Marsaglia et Tsang, 2000). */
function gamma(h: Alea, k: number): number {
  if (k < 1) return gamma(h, k + 1) * Math.pow(1 - h(), 1 / k);
  const d = k - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = normale(h);
    const v = (1 + c * x) ** 3;
    if (v > 0 && Math.log(1 - h()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}

/** Poids positifs de somme 1. alpha = 1 : uniforme ; grand : poids proches ; petit : poids contrastés. */
export function dirichlet(h: Alea, n: number, alpha = 1): number[] {
  const g = Array.from({ length: n }, () => (alpha === 1 ? -Math.log(1 - h()) : gamma(h, alpha)));
  const s = g.reduce((a, b) => a + b, 0);
  return g.map((x) => x / s);
}

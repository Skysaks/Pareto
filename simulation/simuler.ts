/** Lance toutes les simulations et écrit resultats.json. Usage : npm run simuler [-- nombre] */
import { availableParallelism } from "node:os";
import { writeFileSync } from "node:fs";
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { PROFILS } from "./interlocuteurs.ts";
import { ETAPES, attaque, jouer, type Mode } from "./mesurer.ts";

const NB = Number(process.argv[2]) || 1000;
const GRAINE = 1000;
type Tache = { type: "profil"; id: string; mode: Mode } | { type: "attaque"; ecart: number };
const TACHES: Tache[] = [
  ...PROFILS.flatMap((p) => (p.contreSeulement ? (["contre", "demandes"] as const) : (["deux", "preferee", "contre", "demandes"] as const)).map((mode): Tache => ({ type: "profil", id: p.id, mode }))),
  ...[2, 4, 8].map((ecart): Tache => ({ type: "attaque", ecart })),
];

const moyenne = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
/** Demi-largeur de l'intervalle de confiance à 95 %. */
const marge = (l: number[]) => { const m = moyenne(l); return (1.96 * Math.sqrt(l.reduce((s, x) => s + (x - m) ** 2, 0) / (l.length - 1))) / Math.sqrt(l.length); };
const r = (x: number, d = 2) => Number(x.toFixed(d));

function traiter(t: Tache) {
  const graines = Array.from({ length: NB }, (_, i) => GRAINE + i);
  if (t.type === "attaque") {
    const l = graines.map((g) => attaque(g, t.ecart));
    return {
      ...t, nb: NB, naif: r(moyenne(l.map((x) => x.naif))),
      tours: [0, 1, 2].map((i) => ({
        tours: i + 1, erreur: r(moyenne(l.map((x) => x.erreurs[i]))), marge: r(marge(l.map((x) => x.erreurs[i]))), premier: r(moyenne(l.map((x) => x.premiers[i])), 3),
      })),
    };
  }
  const p = PROFILS.find((x) => x.id === t.id)!;
  const l = graines.map((g) => jouer(p, g, t.mode));
  const possible = moyenne(l.map((x) => x.possible));
  return {
    ...t, nom: p.nom, groupe: p.groupe, detail: p.detail, nb: NB,
    naif: r(moyenne(l.map((x) => x.naif))), possible: r(possible),
    etapes: ETAPES.map((n, i) => {
      const c = l.map((x) => x.mesures[i]);
      const diff = l.map((x) => x.mesures[i].erreur - x.naif);
      return {
        reactions: n,
        erreur: r(moyenne(c.map((x) => x.erreur))),
        marge: r(marge(c.map((x) => x.erreur))),
        ecartNaif: r(moyenne(diff)), margeEcart: r(marge(diff)),
        meilleurQueNaif: r(moyenne(diff.map((d) => Number(d < 0))), 3),
        premier: r(moyenne(c.map((x) => x.premier)), 3),
        couverture: r(moyenne(c.map((x) => x.dedans)), 3),
        largeur: r(moyenne(c.map((x) => x.largeur)), 1),
        gain: r(moyenne(c.map((x) => x.gain))), margeGain: r(marge(c.map((x) => x.gain))),
        alerte: r(moyenne(c.map((x) => x.alerte)), 3),
        contredit: r(moyenne(c.map((x) => x.contredit)), 3),
      };
    }),
  };
}

if (isMainThread) {
  const debut = Date.now();
  const res: unknown[] = new Array(TACHES.length);
  let suivant = 0;
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), TACHES.length) }, () => new Promise<void>((fin, rate) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { ouvrier: true }, argv: [String(NB)] });
    const donne = () => { if (suivant < TACHES.length) w.postMessage(suivant++); else { void w.terminate(); fin(); } };
    w.on("message", ({ i, v }) => { res[i] = v; console.log(`${res.filter(Boolean).length}/${TACHES.length}`); donne(); });
    w.on("error", rate);
    donne();
  })));
  const sortie = {
    avertissement: "Résultats de simulations, pas de vraies négociations.",
    nb: NB, graine: GRAINE, enjeux: 5, naif: "priorités égales",
    profils: res.filter((x: any) => x.type === "profil"), attaques: res.filter((x: any) => x.type === "attaque"),
  };
  writeFileSync(new URL("./resultats.json", import.meta.url), JSON.stringify(sortie, null, 1) + "\n");
  console.log(`Terminé en ${Math.round((Date.now() - debut) / 1000)} s.`);
} else if (workerData?.ouvrier) {
  parentPort!.on("message", (i: number) => parentPort!.postMessage({ i, v: traiter(TACHES[i]) }));
}

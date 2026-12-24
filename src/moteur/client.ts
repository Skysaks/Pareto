import type { Enjeu, Termes, Valeur } from "./types.ts";

/**
 * Tout ce que le client peut voir, et rien d'autre.
 * Ces fonctions ne reçoivent que les termes et les libellés : ni réserve, ni priorités, ni valeur calculée.
 * La non-fuite tient à cette signature, pas à un masquage à l'affichage.
 */
export type Langue = "fr" | "en";
export interface FicheClient {
  langue: Langue;
  titre: string;
  offres: { lettre: string; accroche: string; lignes: { libelle: string; valeur: string }[] }[];
}

const MOTS = {
  fr: { bas: "au minimum", haut: "au maximum", egal: "Équilibre", formule: "Formule", choix: "Plusieurs formules possibles. Laquelle vous convient le mieux ?", seule: "Notre proposition." },
  en: { bas: "lowest", haut: "highest", egal: "Balanced", formule: "Option", choix: "Several options are possible. Which one suits you best?", seule: "Our proposal." },
};
export const mots = (l: Langue) => MOTS[l];

const SYMBOLES = /^[€$£]/;
export function ecrire(e: Pick<Enjeu, "type" | "unite">, v: Valeur, langue: Langue = "fr"): string {
  if (e.type === "choix") return String(v);
  const n = Number(v).toLocaleString(langue === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 2 });
  if (!e.unite) return n;
  return e.unite === "%" || SYMBOLES.test(e.unite) ? `${n}\u202f${e.unite}` : `${n}\u00a0${e.unite}`;
}

/** Ordre neutre : par termes, enjeu après enjeu. Il ne dit pas laquelle m'arrange. */
export function ordreNeutre(enjeux: Enjeu[], offres: Termes[]): number[] {
  const cle = (e: Enjeu, v: Valeur) => (e.type === "choix" ? e.domaine.indexOf(v) : Number(v));
  return offres.map((_, i) => i).sort((a, b) => {
    for (const e of enjeux) {
      const d = cle(e, offres[a][e.id]) - cle(e, offres[b][e.id]);
      if (d) return d;
    }
    return a - b;
  });
}

/** Ce qui distingue une offre des autres, en quelques mots, d'après les seuls termes visibles. */
export function accroches(enjeux: Enjeu[], offres: Termes[], langue: Langue = "fr"): string[] {
  const m = MOTS[langue];
  const pris = new Set<string>();
  return offres.map((o, k) => {
    let mieux = { mot: m.egal, id: "", ecart: 0 };
    for (const e of enjeux) {
      const autres = offres.filter((_, i) => i !== k).map((q) => q[e.id]);
      if (!autres.length || pris.has(e.id)) continue;
      let ecart = 0;
      let mot = "";
      if (e.type === "choix") {
        if (!autres.includes(o[e.id])) { ecart = 0.55; mot = `${e.libelle}${langue === "en" ? ":" : " :"} ${o[e.id]}`; }
      } else {
        const v = Number(o[e.id]);
        const bas = Math.min(...autres.map(Number));
        const haut = Math.max(...autres.map(Number));
        if (v < bas) { ecart = (bas - v) / (haut - v); mot = `${e.libelle} ${m.bas}`; }
        else if (v > haut) { ecart = (v - haut) / (v - bas); mot = `${e.libelle} ${m.haut}`; }
      }
      if (ecart > mieux.ecart) mieux = { mot, id: e.id, ecart };
    }
    pris.add(mieux.id);
    return mieux.mot;
  });
}

export function ficheClient(titre: string, enjeux: Enjeu[], offres: Termes[], langue: Langue = "fr"): FicheClient {
  const noms = accroches(enjeux, offres, langue);
  return {
    langue,
    titre,
    offres: offres.map((o, i) => ({
      lettre: String.fromCharCode(65 + i),
      accroche: noms[i],
      lignes: enjeux.map((e) => ({ libelle: e.libelle, valeur: ecrire(e, o[e.id], langue) })),
    })),
  };
}

const ECHAPPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ECHAPPE[c]);

/** Page autonome à envoyer au client. Aucun script, aucune métadonnée. */
export function pageClient(f: FicheClient): string {
  const x = echapper;
  const m = MOTS[f.langue];
  return `<!doctype html>
<html lang="${f.langue}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${x(f.titre)}</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0;padding:clamp(24px,6vw,72px);background:#fff;color:#111;font:17px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Segoe UI",Roboto,sans-serif}
h1{margin:0 0 .3em;font-size:clamp(28px,5vw,46px);line-height:1.08;letter-spacing:-.025em;font-weight:600;overflow-wrap:anywhere}
p{margin:0 0 2.4em;color:#5d5d62}
main{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));max-width:1160px}
section{border:1px solid #dcdce0;border-radius:20px;padding:26px;break-inside:avoid}
h2{margin:0;font-size:24px;font-weight:600;letter-spacing:-.015em}
h2+div{color:#5d5d62;margin:2px 0 20px;min-height:1.5em;overflow-wrap:anywhere}
dl{margin:0}dl div{display:flex;justify-content:space-between;gap:16px;padding:11px 0;border-top:1px solid #ececef}
dt{color:#5d5d62}dd{margin:0;font-weight:600;text-align:right;overflow-wrap:anywhere}
@media print{body{padding:0}}
</style></head><body>
<h1>${x(f.titre)}</h1><p>${f.offres.length > 1 ? m.choix : m.seule}</p>
<main>${f.offres.map((o) => `<section><h2>${m.formule} ${x(o.lettre)}</h2><div>${x(o.accroche)}</div><dl>${o.lignes.map((l) => `<div><dt>${x(l.libelle)}</dt><dd>${x(l.valeur)}</dd></div>`).join("")}</dl></section>`).join("")}</main>
</body></html>
`;
}

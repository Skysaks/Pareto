import { alea, contrepartiesRespectees, ecrire, utilite, type Enjeu, type Nego, type Valeur } from "./moteur/index.ts";
import { celluleCsv, decouper, lireNombre } from "./tableur.ts";

/**
 * Plusieurs offres reçues, notées avec les critères posés avant de les ouvrir : mes enjeux, mes limites, mes priorités.
 * Ce qui manque n'est pas inventé : la note devient une fourchette, du pire au meilleur cas.
 */
export interface OffreRecue { nom: string; valeurs: Record<string, Valeur | null> }
export const MAX_OFFRES = 8;

export interface Note {
  nom: string;
  /** Note au pire et au mieux de ce qui n'est pas précisé. Égales si l'offre est complète. */
  bas: number;
  haut: number;
  /** Points gagnés par enjeu, dans l'ordre des enjeux. Null si non précisé. */
  detail: (number | null)[];
  /** Enjeux où l'offre dépasse ma limite, ou choisit une option que j'ai exclue. */
  hors: string[];
  /** Enjeux non précisés. */
  manque: string[];
  contreparties: boolean;
  /** Aucune limite dépassée, aucune contrepartie oubliée. */
  recevable: boolean;
  /** Part des variantes d'importance où elle reste première parmi les recevables. */
  tete: number;
}
export interface Demande { enjeu: Enjeu; de: Valeur | null; a: Valeur; /** Points que le geste rapporte. */ points: number }

/** Je me trompe sûrement un peu sur l'importance de chaque critère : écart type de 0,35 en logarithme, soit environ un tiers en plus ou en moins. */
export const VARIANTES = 2000, FLOU = 0.35;

function lirePlage(nego: Nego, moi: string, j: Enjeu, v: Valeur | null | undefined): { u: number; etat: "ok" | "hors" | "manque" } {
  const p = nego.positions[moi];
  if (v === null || v === undefined || v === "" || (j.type === "nombre" && !Number.isFinite(Number(v)))) return { u: NaN, etat: "manque" };
  if (j.type === "choix") return p.utilites[j.id].some(([o]) => o === v) ? { u: utilite(j, p.utilites[j.id], v), etat: "ok" } : { u: 0, etat: "hors" };
  const l = p.limites[j.id] ?? {}, n = Number(v);
  // Les deux bornes de mon enjeu sont mon objectif et ma limite : seule la limite exclut. Au-delà de l'objectif, rien de plus.
  const bornes = p.utilites[j.id].filter(([, u]) => u === 0).map(([b]) => Number(b)), but = p.utilites[j.id].filter(([, u]) => u === 100).map(([b]) => Number(b))[0];
  const limite = bornes[0] ?? (l.min ?? l.max ?? n);
  const hors = but >= limite ? n < limite - 1e-9 : n > limite + 1e-9;
  return { u: utilite(j, p.utilites[j.id], n), etat: hors ? "hors" : "ok" };
}

export function comparer(nego: Nego, moi: string, enjeux: Enjeu[], offres: OffreRecue[]): Note[] {
  const w = enjeux.map((j) => nego.positions[moi].poids[j.id]);
  const lu = offres.map((o) => enjeux.map((j) => lirePlage(nego, moi, j, o.valeurs[j.id])));
  const notes = offres.map((o, k): Note => {
    const connu = lu[k].reduce((s, v, i) => s + (v.etat === "manque" ? 0 : w[i] * v.u), 0);
    const flou = lu[k].reduce((s, v, i) => s + (v.etat === "manque" ? w[i] * 100 : 0), 0);
    const complets = lu[k].every((v) => v.etat !== "manque");
    const regles = !complets || contrepartiesRespectees(nego.contreparties, o.valeurs as Record<string, Valeur>);
    const hors = enjeux.filter((_, i) => lu[k][i].etat === "hors").map((j) => j.id);
    return { nom: o.nom, bas: connu, haut: connu + flou, detail: lu[k].map((v, i) => (v.etat === "manque" ? null : w[i] * v.u)), hors, manque: enjeux.filter((_, i) => lu[k][i].etat === "manque").map((j) => j.id), contreparties: regles, recevable: !hors.length && regles, tete: 0 };
  });
  const admises = notes.map((_, k) => k).filter((k) => notes[k].recevable);
  if (admises.length) {
    const h = alea(20261224), normale = () => Math.sqrt(-2 * Math.log(1 - h())) * Math.cos(2 * Math.PI * h());
    for (let n = 0; n < VARIANTES; n++) {
      const v = w.map((x) => x * Math.exp(FLOU * normale())), s = v.reduce((a, b) => a + b, 0) || 1;
      // Ce qui manque est tiré au hasard entre ma limite et mon objectif : une offre incomplète est donc moins sûre d'être première.
      const total = admises.map((k) => lu[k].reduce((a, x, i) => a + (v[i] / s) * (x.etat === "manque" ? 100 * h() : x.u), 0));
      notes[admises[total.indexOf(Math.max(...total))]].tete += 1 / VARIANTES;
    }
  }
  return notes;
}
export const milieu = (n: Note) => (n.bas + n.haut) / 2;
/** Recevables d'abord, puis par note. */
export const classer = (notes: Note[]): number[] => notes.map((_, i) => i).sort((a, b) => Number(notes[b].recevable) - Number(notes[a].recevable) || milieu(notes[b]) - milieu(notes[a]));

/**
 * Quoi demander à un offrant, un seul geste à la fois, pour atteindre une note donnée. Pour chaque enjeu, le plus petit geste qui
 * suffit ; s'il n'en existe pas, aligner l'enjeu sur la meilleure des autres offres, ce qui est toujours défendable.
 */
export function demandes(nego: Nego, moi: string, enjeux: Enjeu[], niveaux: Valeur[][], offres: OffreRecue[], notes: Note[], k: number, but: number): { suffisent: Demande[]; alignements: Demande[] } {
  const p = nego.positions[moi], note = milieu(notes[k]), suffisent: Demande[] = [], alignements: Demande[] = [];
  enjeux.forEach((j, i) => {
    const de = offres[k].valeurs[j.id] ?? null, moi0 = notes[k].detail[i];
    if (moi0 === null) return; // il faut d'abord la connaître
    const gain = (v: Valeur) => p.poids[j.id] * utilite(j, p.utilites[j.id], v) - moi0;
    const l = niveaux[i].map((v) => ({ v, g: gain(v) })).filter((q) => q.g > 1e-6).sort((a, b) => a.g - b.g);
    const assez = l.find((q) => note + q.g >= but);
    if (assez && but > note) suffisent.push({ enjeu: j, de, a: assez.v, points: assez.g });
    const mieux = offres.map((o) => o.valeurs[j.id]).filter((v, q): v is Valeur => q !== k && v != null && !notes[q].hors.includes(j.id)).map((v) => ({ v, g: gain(v) })).sort((a, b) => b.g - a.g)[0];
    if (mieux && mieux.g > 0.5) alignements.push({ enjeu: j, de, a: mieux.v, points: mieux.g });
  });
  return { suffisent: suffisent.sort((a, b) => a.points - b.points), alignements: alignements.sort((a, b) => b.points - a.points) };
}

/** Une ligne par enjeu, une colonne par offrant : la première ligne donne les noms. Les libellés sont rapprochés sans accent ni casse. */
export function lireOffres(texte: string, enjeux: Enjeu[], options: Record<string, string[]>): { offres: OffreRecue[]; ignores: string[] } {
  const l = decouper(texte), tete = l.shift();
  if (!tete || !l.length) throw new Error("Tableau vide. Première ligne : les noms. Ensuite, une ligne par enjeu.");
  const noms = tete.slice(1, 1 + MAX_OFFRES).map((n, i) => n.slice(0, 60) || `Offre ${i + 1}`);
  if (!noms.length) throw new Error("Il manque les noms des offrants, sur la première ligne.");
  const plat = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const offres = noms.map((nom): OffreRecue => ({ nom, valeurs: {} })), ignores: string[] = [];
  for (const r of l) {
    const cle = plat(r[0]);
    const j = enjeux.find((e) => plat(e.libelle) === cle) ?? enjeux.find((e) => cle.length > 3 && (plat(e.libelle).startsWith(cle) || cle.startsWith(plat(e.libelle))));
    if (!j) { ignores.push(r[0].slice(0, 40)); continue; }
    offres.forEach((o, i) => {
      const brut = r[i + 1] ?? "";
      if (!brut) { o.valeurs[j.id] = null; return; }
      if (j.type === "choix") o.valeurs[j.id] = options[j.id].find((q) => plat(q) === plat(brut)) ?? null;
      else { const n = lireNombre(brut.replace(/[^\d.,\s\u00a0\u202f-]/g, "")); o.valeurs[j.id] = Number.isFinite(n) ? n : null; }
    });
  }
  if (ignores.length === l.length) throw new Error(`Aucune ligne ne correspond à vos enjeux : ${enjeux.map((e) => e.libelle).join(", ")}.`);
  return { offres, ignores };
}

export function comparatifCsv(enjeux: Enjeu[], offres: OffreRecue[], notes: Note[]): string {
  const r = classer(notes), a = (v: number) => Math.round(v * 10) / 10;
  const l: (string | number)[][] = [
    ["", ...r.map((k) => offres[k].nom)],
    ...enjeux.map((j) => [j.libelle, ...r.map((k) => { const v = offres[k].valeurs[j.id]; return v == null ? "non précisé" : j.type === "nombre" ? Number(v) : String(v); })]),
    ["Note au plus bas", ...r.map((k) => a(notes[k].bas))], ["Note au plus haut", ...r.map((k) => a(notes[k].haut))],
    ["Première, en % des variantes d'importance", ...r.map((k) => Math.round(100 * notes[k].tete))],
    ["Limites dépassées", ...r.map((k) => notes[k].hors.map((id) => enjeux.find((j) => j.id === id)!.libelle).join(", ") || "aucune")],
  ];
  return "\uFEFF" + l.map((x) => x.map(celluleCsv).join(";")).join("\r\n") + "\r\n";
}

const x = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Fiche de décision : critères, offres, notes et ce qui pourrait changer l'ordre. À joindre au dossier d'achat. */
export function pageComparatif(o: { titre: string; date: string; verdict: string; enjeux: Enjeu[]; poids: number[]; vise: string[]; limite: string[]; offres: OffreRecue[]; notes: Note[] }): string {
  const r = classer(o.notes), nb = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 0 });
  const note = (n: Note) => (n.haut - n.bas < 0.5 ? nb(n.bas) : `${nb(n.bas)} à ${nb(n.haut)}`);
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Comparatif : ${x(o.titre)}</title><style>
:root{color-scheme:light}*{box-sizing:border-box}body{margin:0 auto;max-width:1000px;padding:clamp(20px,5vw,56px);background:#fff;color:#111;font:15px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Segoe UI",Roboto,sans-serif;font-variant-numeric:tabular-nums}
h1{font-size:30px;line-height:1.12;letter-spacing:-.022em;font-weight:600;margin:.4em 0 .7em;max-width:24ch;text-wrap:balance}h2{font-size:18px;font-weight:600;margin:30px 0 8px}.g,small{color:#5d5d62}.t{overflow-x:auto}
table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:9px 14px 9px 0;border-top:1px solid #dddde2;vertical-align:top}thead th{border:0}tbody th{font-weight:500}tfoot td,tfoot th{font-weight:600}.hors{color:#b32c0c;font-weight:600}
@media print{body{padding:0;font-size:12px}@page{margin:12mm;size:landscape}}</style></head><body>
<p class="g">${x(o.titre)}, ${x(o.date)}. Document interne.</p><h1>${x(o.verdict)}</h1>
<div class="t"><table><thead><tr><th>Critère</th><th>Poids</th><th>Visé</th><th>Limite</th>${r.map((k) => `<th>${x(o.offres[k].nom)}</th>`).join("")}</tr></thead>
<tbody>${o.enjeux.map((j, i) => `<tr><th>${x(j.libelle)}</th><td>${nb(o.poids[i])} %</td><td>${x(o.vise[i])}</td><td>${x(o.limite[i])}</td>${r.map((k) => { const v = o.offres[k].valeurs[j.id]; return `<td${o.notes[k].hors.includes(j.id) ? ' class="hors"' : ""}>${v == null ? "<span class=\"g\">non précisé</span>" : x(ecrire(j, v))}${o.notes[k].hors.includes(j.id) ? "<br><small>hors limite</small>" : ""}</td>`; }).join("")}</tr>`).join("")}</tbody>
<tfoot><tr><th>Note sur 100</th><td></td><td></td><td></td>${r.map((k) => `<td>${note(o.notes[k])}</td>`).join("")}</tr><tr><th>Première dans</th><td></td><td></td><td></td>${r.map((k) => `<td>${o.notes[k].recevable ? `${nb(100 * o.notes[k].tete)} % des cas` : "écartée"}</td>`).join("")}</tr></tfoot></table></div>
<h2>Comment lire ces notes</h2><p>Chaque critère va de 0 (la limite) à 100 (l'objectif), puis compte selon son poids. Dépasser l'objectif ne rapporte rien de plus. Une valeur non précisée donne une fourchette.</p>
<p>« Première dans » : le classement refait sur ${VARIANTES.toLocaleString("fr-FR")} variantes, où l'importance de chaque critère varie d'environ un tiers. Sous 70 %, l'écart ne suffit pas pour trancher sur la note seule.</p></body></html>
`;
}

import type { Condition, Enjeu, Nego } from "./types.ts";

const objet = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nombre = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const texte = (v: unknown): v is string => typeof v === "string";
const COUPS = ["offre", "concession", "acceptation", "refus", "retrait"];
const INTERDITS = ["__proto__", "constructor", "prototype"];
const TAILLE_MAX = 200;

/** Contrôle un fichier nego/1 et liste ses erreurs en français. Liste vide : le fichier est valide. */
export function verifier(d: unknown): string[] {
  const err: string[] = [];
  if (!objet(d)) return ["Le fichier n'est pas un objet JSON."];
  if (d.schema !== "nego/1") return [`Schéma attendu « nego/1 », reçu « ${String(d.schema).slice(0, 40)} ».`];
  if (!texte(d.devise)) err.push("devise : texte attendu.");
  for (const k of ["parties", "enjeux", "contreparties", "coups"]) {
    const l = d[k];
    if (!Array.isArray(l)) err.push(`${k} : liste attendue.`);
    else if (l.length > TAILLE_MAX) err.push(`${k} : trop d'éléments.`);
    else if (!l.every(objet)) err.push(`${k} : objets attendus.`);
  }
  if (!objet(d.positions)) err.push("positions : objet attendu.");
  if (err.length) return err;

  const parties = d.parties as Record<string, unknown>[];
  const enjeux = d.enjeux as Record<string, unknown>[];
  const positions = d.positions as Record<string, unknown>;
  const idOk = (v: unknown) => texte(v) && v !== "" && !INTERDITS.includes(v);
  const unique = (l: unknown[]) => new Set(l).size === l.length;

  if (parties.length !== 2) err.push("parties : deux parties attendues.");
  for (const p of parties) {
    if (!idOk(p.id)) err.push("parties : identifiant manquant ou interdit.");
    if (p.role !== "vendeur" && p.role !== "acheteur") err.push(`partie « ${p.id} » : rôle vendeur ou acheteur attendu.`);
  }
  if (!unique(parties.map((p) => p.id))) err.push("parties : identifiants en double.");
  if (!enjeux.length) err.push("enjeux : au moins un enjeu attendu.");
  if (!unique(enjeux.map((e) => e.id))) err.push("enjeux : identifiants en double.");
  for (const e of enjeux) {
    if (!idOk(e.id) || !texte(e.libelle) || !texte(e.unite)) { err.push("enjeux : id, libelle et unite doivent être du texte."); continue; }
    if (e.type !== "nombre" && e.type !== "choix") { err.push(`enjeu « ${e.id} » : type nombre ou choix attendu.`); continue; }
    const dom = e.domaine;
    if (!Array.isArray(dom) || dom.length > TAILLE_MAX) err.push(`enjeu « ${e.id} » : domaine illisible.`);
    else if (e.type === "nombre" && !(dom.length >= 2 && dom.every(nombre) && dom.every((v, i) => i === 0 || dom[i - 1] < v))) err.push(`enjeu « ${e.id} » : domaine croissant attendu, [min, max] ou liste de valeurs.`);
    else if (e.type === "choix" && !(dom.length && dom.every(texte) && unique(dom))) err.push(`enjeu « ${e.id} » : liste d'options distinctes attendue.`);
  }
  if (err.length) return err;
  if (!parties.some((p) => objet(positions[p.id as string]))) return ["positions : aucune position lisible."];

  const ids = enjeux.map((e) => e.id as string);
  for (const p of parties) {
    const q = positions[p.id as string];
    if (q === undefined) continue; // un mandat peut ne décrire que sa propre partie
    if (!objet(q)) { err.push(`positions : « ${p.id} » illisible.`); continue; }
    const ou = `position « ${p.id} »`;
    if (q.source !== "declare" && q.source !== "estime") err.push(`${ou} : source declare ou estime attendue.`);
    if (!nombre(q.reserve) || q.reserve < 0 || q.reserve > 100) err.push(`${ou} : réserve de 0 à 100 attendue.`);
    if (!objet(q.poids) || !objet(q.utilites) || !objet(q.limites)) { err.push(`${ou} : poids, utilites et limites attendus.`); continue; }
    const poids = q.poids;
    const somme = ids.reduce((s, i) => s + (nombre(poids[i]) && poids[i] >= 0 ? poids[i] : NaN), 0);
    if (!(Math.abs(somme - 1) < 1e-3)) err.push(`${ou} : la somme des poids doit valoir 1.`);
    for (const e of enjeux) {
      const id = e.id as string;
      const pts = q.utilites[id];
      const ok = Array.isArray(pts) && pts.length > 0 && pts.length <= TAILLE_MAX && pts.every((x) => Array.isArray(x) && x.length === 2
        && (e.type === "nombre" ? nombre(x[0]) : texte(x[0])) && nombre(x[1]) && x[1] >= 0 && x[1] <= 100);
      if (!ok) err.push(`${ou} : utilités de « ${id} » illisibles (paires [valeur, 0 à 100]).`);
      else if (e.type === "choix" && !(pts as [string, number][]).every(([v]) => (e.domaine as string[]).includes(v))) err.push(`${ou} : une utilité de « ${id} » vise une option inconnue.`);
      const l = q.limites[id];
      if (l !== undefined && !(objet(l) && [l.min, l.max].every((v) => v == null || nombre(v)))) err.push(`${ou} : limites de « ${id} » illisibles.`);
    }
  }
  const condOk = (id: string, c: unknown): c is Condition => {
    const e = enjeux.find((x) => x.id === id);
    if (!e) return false;
    if (e.type === "choix") return texte(c) && (e.domaine as string[]).includes(c);
    return nombre(c) || (objet(c) && Object.keys(c).every((k) => k === "min" || k === "max") && (c.min != null || c.max != null) && [c.min, c.max].every((v) => v == null || nombre(v)));
  };
  for (const c of d.contreparties as Record<string, unknown>[]) {
    for (const cote of ["si", "alors"]) {
      const m = c[cote];
      if (!objet(m) || !Object.keys(m).length || !Object.entries(m).every(([i, v]) => condOk(i, v))) err.push(`contreparties : bloc « ${cote} » illisible.`);
    }
  }
  for (const c of d.coups as Record<string, unknown>[]) {
    if (!nombre(c.n) || !parties.some((p) => p.id === c.partie) || !COUPS.includes(c.type as string) || !objet(c.termes) || !texte(c.citation)) err.push("coups : un coup est illisible.");
  }
  return err;
}

export function lire(json: string): Nego {
  let d: unknown;
  try { d = JSON.parse(json); } catch { throw new Error("Ce fichier n'est pas du JSON valide."); }
  const err = verifier(d);
  if (err.length) throw new Error(err.slice(0, 3).join(" "));
  return d as Nego;
}

/** Arrondit des poids en gardant une somme exactement égale à 1. */
export function poidsArrondis(enjeux: Enjeu[], poids: ArrayLike<number>, decimales = 4): Record<string, number> {
  const f = 10 ** decimales;
  const total = enjeux.reduce((s, _, i) => s + poids[i], 0);
  const v = enjeux.map((_, i) => Math.round((poids[i] / total) * f));
  v[v.indexOf(Math.max(...v))] += f - v.reduce((a, b) => a + b, 0);
  return Object.fromEntries(enjeux.map((e, i) => [e.id, v[i] / f]));
}

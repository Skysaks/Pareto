import { EXEMPLES } from "../exemples.ts";
import { MOI, defaut, versNego, type Projet, type Tour } from "../projet.ts";
import * as M from "../moteur/index.ts";
import { ecrireDossier, lireDossier, SCHEMA, type Dossier } from "../dossier.ts";
import { questions, type Preparation } from "../fiche.ts";
import { MODELES_METIER } from "../modeles.ts";
import { changerContenu, langue, type Langue } from "./langue.ts";

const CLE = "pareto/v1";
const CLE_DOSSIERS = "pareto/dossiers";
const MAX_DOSSIERS = 40;
const HISTORIQUE = 60;

export type Onglet = "offres" | "enjeux" | "autre" | "plan" | "preuves" | "comparer" | "depart";
export interface Etat {
  /** Exemple ouvert, ou identifiant du dossier de la personne. */
  exemple: string;
  projet: Projet;
  /** Les trois offres affichées, dans un ordre neutre. */
  lot: M.Termes[];
  reaction: Omit<Tour, "offres">;
  onglet: Onglet;
  /** Case en cours d'ajustement : offre, enjeu. */
  ajuste: [number, number] | null;
}
export interface Calcul {
  espace: M.Espace;
  croyance: M.Croyance;
  /** Ses choix confrontés à ses demandes. Nul tant qu'il manque l'une des deux sources. */
  coherence: M.Coherence | null;
  tirages: Float64Array[];
  bande: M.Bande;
  /** Valeur de chaque accord pour l'autre, avec ses priorités moyennes. */
  y: Float64Array;
  frontiere: number[];
  manque?: M.Lot["manque"];
}

export const etat: Etat = { exemple: "saas", projet: structuredClone(EXEMPLES.saas.projet), lot: [], reaction: {}, onglet: "offres", ajuste: null };
export let calcul: Calcul | null = null;
export let blocage: string | null = null;

const ecouteurs: (() => void)[] = [];
export const surChangement = (f: () => void) => void ecouteurs.push(f);
export const prevenir = () => ecouteurs.forEach((f) => f());

// --- Annulation et sauvegarde locale ---
type Photo = Pick<Etat, "exemple" | "projet" | "lot" | "reaction">;
const passe: string[] = [];
let derniere = "";
const photo = () => JSON.stringify({ exemple: etat.exemple, projet: etat.projet, lot: etat.lot, reaction: etat.reaction } satisfies Photo);
export const peutAnnuler = () => passe.length > 0;

function memoriser(): void {
  const p = photo();
  if (p === derniere) return;
  if (derniere) { passe.push(derniere); if (passe.length > HISTORIQUE) passe.shift(); }
  derniere = p;
  try { localStorage.setItem(CLE, p); } catch { /* stockage refusé : l'outil marche sans */ }
  ranger();
}

// --- Dossiers : tout ce qui n'est pas un exemple se garde tout seul, dans ce navigateur. ---
interface Fiche { id: string; titre: string; date: string; dossier: string }
export function dossiers(): Fiche[] {
  try {
    const l = JSON.parse(localStorage.getItem(CLE_DOSSIERS) ?? "[]") as Fiche[];
    return Array.isArray(l) ? l.filter((d) => typeof d?.id === "string" && typeof d.titre === "string" && typeof d.dossier === "string") : [];
  } catch { return []; }
}
const poser = (l: Fiche[]) => { try { localStorage.setItem(CLE_DOSSIERS, JSON.stringify(l.slice(0, MAX_DOSSIERS))); } catch { /* stockage refusé ou plein */ } };
export const estDossier = () => /^d-/.test(etat.exemple);
const nouveauDossier = () => `d-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
function ranger(): void {
  if (!estDossier() || !etat.projet.enjeux.length) return;
  const reste = dossiers().filter((d) => d.id !== etat.exemple);
  poser([{ id: etat.exemple, titre: etat.projet.titre, date: new Date().toISOString(), dossier: dossier() }, ...reste]);
}
export const dossier = () => ecrireDossier({ projet: etat.projet, lot: etat.lot, reaction: etat.reaction });
export function ouvrirDossier(d: Dossier, id = nouveauDossier()): void {
  appliquer({ exemple: id, ...d });
  if (!etat.lot.length) calculer();
  memoriser();
  prevenir();
}
export function reprendreDossier(id: string): void {
  const d = dossiers().find((q) => q.id === id);
  if (d) ouvrirDossier(lireDossier(JSON.parse(d.dossier)), id);
}
export function supprimerDossier(id: string): void {
  poser(dossiers().filter((d) => d.id !== id));
  if (etat.exemple === id) charger("saas"); else prevenir();
}
export const estFichierDossier = (v: unknown) => typeof v === "object" && v !== null && (v as { schema?: unknown }).schema === SCHEMA;
/** Un exemple modifié devient un dossier à soi. */
export function garder(): void { etat.exemple = nouveauDossier(); derniere = ""; memoriser(); prevenir(); }

function appliquer(p: Photo): void {
  // JSON ne connaît pas « pas de nombre » : un champ vidé revient en nul.
  for (const e of p.projet.enjeux) { e.ideal ??= NaN; e.limite ??= NaN; }
  Object.assign(etat, p, { ajuste: null });
  calculer({ garderLot: true });
}
export function annuler(): void {
  const p = passe.pop();
  if (!p) return;
  derniere = p;
  try { localStorage.setItem(CLE, p); } catch { /* idem */ }
  appliquer(JSON.parse(p));
  prevenir();
}
/** Rend faux à la première visite, et tant que la personne n'a pas touché à l'exemple ouvert d'office. */
export function restaurer(): boolean {
  try {
    const p = JSON.parse(localStorage.getItem(CLE) ?? "null") as Photo | null;
    if (p?.projet?.enjeux && Array.isArray(p.lot)) { appliquer(p); derniere = photo(); if (!blocage && etat.lot.length) return estDossier() || photoNeuve(p) !== photo(); }
  } catch { /* sauvegarde illisible : on repart de l'exemple */ }
  charger("saas");
  return false;
}
function photoNeuve(p: Photo): string {
  const x = EXEMPLES[p.exemple];
  return x && JSON.stringify(x.projet) === JSON.stringify(vers("fr", p.projet)) && !Object.keys(p.reaction).length ? photo() : "";
}

// --- Calcul ---
let cleEspace = "";
let espace: M.Espace | null = null;
const nuages = new Map<number, M.Hypotheses>();

export function vueAutre(e: M.Espace, t: M.Termes): number[] {
  const u = e.nego.positions[e.autre].utilites;
  return e.enjeux.map((j) => M.utilite(j, u[j.id], t[j.id]));
}

function calculer({ garderLot = false } = {}): void {
  const p = etat.projet;
  blocage = defaut(p);
  if (blocage) { calcul = null; return; }
  try {
    const cle = JSON.stringify([p.enjeux, p.contreparties, p.role]);
    if (cle !== cleEspace || !espace) {
      espace = M.espace(versNego({ ...p, tours: [] }), MOI, Object.fromEntries(p.enjeux.map((e) => [e.id, e.pas])));
      cleEspace = cle;
    }
    const e = espace;
    e.reserve = p.reserve;
    if (!nuages.has(e.n)) nuages.set(e.n, M.hypotheses(e.n));
    const h = nuages.get(e.n)!;
    const reactions = p.tours.flatMap(({ demande, ...t }): M.Reaction[] => [
      { ...t, offres: t.offres.map((o) => vueAutre(e, o)) },
      ...(demande ? [M.lireContreOffre(e, demande)] : []),
    ]);
    const coherence = M.coherence(h, reactions);
    const croyance = coherence && p.croire === "choix" ? coherence.selonChoix : coherence && p.croire === "demandes" ? coherence.selonDemandes : M.deduire(h, reactions);
    const tirages = M.tirages(croyance, 80);
    const y = M.valeursAutre(e, croyance.moyenne);
    let manque: M.Lot["manque"];
    if (!garderLot) {
      const exclus = new Set(p.tours.flatMap((t) => t.offres.map((o) => M.trouver(e, o))));
      const l = M.genererOffres(e, croyance, { cible: p.cible, ecart: p.ecart, exclus });
      const termes = l.offres.map((k) => M.termesDe(e, k));
      etat.lot = M.ordreNeutre(e.enjeux, termes).map((i) => termes[i]);
      etat.reaction = {};
      etat.ajuste = null;
      manque = l.manque;
    } else manque = calcul?.manque;
    calcul = { espace: e, croyance, coherence, tirages, y, bande: M.bandeFrontiere(e, tirages), frontiere: M.frontiere(e.x, y, e.ordre), manque };
  } catch (err) {
    blocage = (err as Error).message;
    calcul = null;
  }
}

let attente = 0;
/** Recalcule après une modification. `direct` : pendant un geste, on regroupe les demandes. */
export function modifier(f: (p: Projet) => void, { direct = false, garderLot = false } = {}): void {
  f(etat.projet);
  cancelAnimationFrame(attente);
  const tout = () => { calculer({ garderLot }); if (!direct) memoriser(); prevenir(); };
  if (direct) attente = requestAnimationFrame(tout); else tout();
}
export const terminerGeste = () => { cancelAnimationFrame(attente); calculer(); memoriser(); prevenir(); };

export function charger(k: string, projet?: Projet): void {
  etat.exemple = projet || !EXEMPLES[k] ? nouveauDossier() : k;
  etat.projet = vers(langue(), structuredClone(projet ?? EXEMPLES[k]?.projet ?? VIERGE)); // remplacé, pas fusionné : rien ne reste du précédent
  modifier(() => {});
}
export const VIERGE: Projet = { titre: "Ma négociation", devise: "EUR", role: "vendeur", enjeux: [], reserve: 35, cible: 64, ecart: 4, contreparties: [], tours: [] };

/** Les mots des exemples et des modèles suivent la langue de l'écran ; ceux de la personne restent tels qu'elle les a écrits. */
const textesFournis = new Set<string>(["Nouvel enjeu", "Option préférée", "Option de repli", "Offre fictive A", "Offre fictive B", "Offre fictive C", "Prix", "Délai", "Volume", "Durée", "Paiement", "Enjeu libre", "semaines", "unités", "mois", "jours"]);
for (const p of [VIERGE, ...[...Object.values(EXEMPLES), ...Object.values(MODELES_METIER)].map((m) => m.projet)]) { textesFournis.add(p.titre); for (const e of p.enjeux) { textesFournis.add(e.libelle); if (e.unite) textesFournis.add(e.unite); for (const o of e.options) textesFournis.add(o.nom); } }
const vers = <T>(l: Langue, v: T): T => changerContenu(v, l, textesFournis, ["id", "type", "role", "courbe", "autreVeut" as string, "exemple", "langue", "devise"]);
/** Un contenu proposé par l'outil, dans la langue de l'écran. */
export const fournir = <T>(v: T): T => vers(langue(), v);
/** L'écran vient de changer de langue : le dossier ouvert suit, sans compter comme une modification. */
export function changerLangue(): void {
  const l = langue(), { projet, lot, reaction } = etat;
  Object.assign(etat, vers(l, { projet, lot, reaction }));
  passe.splice(0, passe.length, ...passe.map((p) => JSON.stringify(vers(l, JSON.parse(p)))));
  calculer({ garderLot: true });
  derniere = photo();
  prevenir();
}

/** Un changement d'enjeux rend les réactions passées inutilisables. */
export const restructurer = (f: (p: Projet) => void) => modifier((p) => { f(p); p.tours = []; delete p.croire; delete p.planB; });

export function reagir(r: Etat["reaction"]): void { etat.reaction = r; memoriser(); prevenir(); }

/** Ouvre ou referme la saisie de sa contre-offre. Départ : sa dernière demande, sinon l'offre qu'il préfère. */
export function basculerDemande(): void {
  const { demande, ...r } = etat.reaction;
  const derniere = etat.projet.tours.findLast((t) => t.demande)?.demande;
  reagir(demande ? r : { ...r, demande: { ...(derniere ?? etat.lot[r.preferee ?? 0]) } });
}
/** `direct` : pendant le glissement du curseur, sans encombrer l'annulation. */
export function reglerDemande(i: number, niveau: number, direct: boolean): void {
  if (!calcul || !etat.reaction.demande) return;
  const { enjeux, niveaux } = calcul.espace;
  etat.reaction = { ...etat.reaction, demande: { ...etat.reaction.demande, [enjeux[i].id]: niveaux[i][niveau] } };
  if (!direct) memoriser();
  prevenir();
}

/** Valide la réaction et prépare la série suivante. Rend le gain estimé pour l'autre, à valeur égale pour moi. */
export function serieSuivante(): number {
  const avant = etat.lot;
  modifier((p) => p.tours.push({ offres: avant, ...etat.reaction }));
  if (!calcul) return 0;
  const { espace: e, tirages } = calcul;
  const mieux = (l: M.Termes[]) => {
    const v = l.map((o) => vueAutre(e, o));
    return tirages.reduce((s, w) => s + Math.max(...v.map((u) => u.reduce((a, b, i) => a + b * w[i], 0))), 0) / tirages.length;
  };
  return mieux(etat.lot) - mieux(avant);
}
export const retirerSerie = (i: number) => modifier((p) => { p.tours.splice(i, 1); if (!p.tours.length) delete p.croire; });

export function ajuster(k: number, i: number, sens: number): void {
  if (!calcul) return;
  const { niveaux, enjeux } = calcul.espace;
  const j = niveaux[i].indexOf(etat.lot[k][enjeux[i].id]) + sens;
  if (j < 0 || j >= niveaux[i].length) return;
  etat.lot = etat.lot.map((o, q) => (q === k ? { ...o, [enjeux[i].id]: niveaux[i][j] } : o));
  memoriser();
  prevenir();
}
export const regenerer = () => modifier(() => {});

/** Valeur d'une offre pour moi, et pour l'autre avec son intervalle à 80 %. */
export function valeurs(t: M.Termes): { moi: number; autre: number; bas: number; haut: number } {
  const { espace: e, croyance: c, tirages } = calcul!;
  const u = vueAutre(e, t);
  const pour = (w: ArrayLike<number>) => u.reduce((s, x, i) => s + x * w[i], 0);
  const l = tirages.map(pour).sort((a, b) => a - b);
  const m = (1 - M.COUVERTURE) / 2;
  return { moi: M.valeurTotale(e.enjeux, e.nego.positions[MOI], t), autre: pour(c.moyenne), bas: l[Math.floor(m * l.length)], haut: l[Math.ceil((1 - m) * l.length) - 1] };
}

export function mandat(): string {
  const c = calcul!.croyance;
  return JSON.stringify(versNego(etat.projet, { estimation: { poids: c.moyenne, reserve: c.limite.milieu }, niveaux: calcul!.espace.niveaux }), null, 2) + "\n";
}

// --- Préparation ---
/** Accord le plus équilibré parmi ceux qui valent juste la réserve : il la rend concrète. */
export function plancher(): M.Termes | null {
  const { espace: e } = calcul!;
  const r = etat.projet.reserve;
  let mieux = -1;
  let note = Infinity;
  for (let k = 0; k < e.nb; k++) {
    if (e.x[k] < r || e.x[k] > r + 2) continue;
    let s = 0;
    for (let i = 0; i < e.n; i++) s += (e.uMoi[i][e.idx[k * e.n + i]] - r) ** 2;
    if (s < note) { note = s; mieux = k; }
  }
  return mieux < 0 ? null : M.termesDe(e, mieux);
}
/** Mon plan B, ramené sur les valeurs envisagées. Null tant qu'il n'est pas renseigné. */
export function planB(): { termes: M.Termes; valeur: number } | null {
  const { espace: e } = calcul!;
  const t = etat.projet.planB;
  if (!t || e.enjeux.some((j, i) => !e.niveaux[i].includes(t[j.id]))) return null;
  return { termes: t, valeur: M.valeurTotale(e.enjeux, e.nego.positions[MOI], t) };
}
export const paliers = () => M.paliers(calcul!.espace, calcul!.y, etat.projet.cible, etat.projet.reserve);
/** L'offre d'où partent les répliques : celle qu'il préfère, sinon l'ouverture du plan. */
export function base(): { termes: M.Termes; lettre: string } {
  const k = etat.reaction.preferee;
  return k != null && etat.lot[k] ? { termes: etat.lot[k], lettre: "ABC"[k] } : { termes: paliers()[0]?.termes ?? etat.lot[0], lettre: "" };
}
export const repliques = () => { const b = base().termes; return b ? M.repliques(calcul!.espace, calcul!.y, b) : []; };
/** Range la réponse écrite du client. Rend ce qu'il faut en dire ; lève une erreur lisible si elle ne correspond pas. */
export function lireReponse(texte: string): string {
  const { enjeux } = calcul!.espace, r = M.lireReponse(texte);
  if (!r) throw new Error("Pas de référence dans ce message. Collez-le en entier, avec sa dernière ligne [réf. …], ou notez sa réaction à la main.");
  const ancienne = etat.projet.tours.findIndex((t) => M.reference(enjeux, t.offres) === r.reference);
  if (r.reference !== M.reference(enjeux, etat.lot)) throw new Error(ancienne >= 0 ? `Cette réponse porte sur la série ${ancienne + 1}, déjà passée.` : "Cette réponse porte sur d'autres offres que celles affichées. Rien n'a été modifié.");
  const rang = (k?: number) => (k !== undefined && k < etat.lot.length ? k : undefined), points = r.points.flatMap((i) => enjeux[i]?.id ?? []);
  const { demande } = etat.reaction, [p, e] = [rang(r.preferee), rang(r.ecartee)];
  reagir({ ...(demande ? { demande } : {}), ...(p !== undefined ? { preferee: p } : {}), ...(e !== undefined ? { ecartee: e } : {}), ...(r.aucune ? { aucune: true } : {}), ...(points.length ? { aDiscuter: points } : {}) });
  return p !== undefined ? `Réponse notée : il préfère l'offre ${"ABC"[p]}.` : r.aucune ? "Réponse notée : aucune ne lui convient." : "Réponse notée.";
}
/** Ripostes à sa demande : au niveau visé si possible, sinon au-dessus de la réserve. */
export function ripostes(d: M.Termes): { seuil: number; liste: M.Riposte[] } {
  const { espace: e, y } = calcul!;
  const p = etat.projet;
  for (const seuil of [p.cible - p.ecart / 2, (p.cible + p.reserve) / 2, p.reserve]) {
    const liste = M.ripostes(e, d, y, seuil);
    if (liste.some((r) => r.demandes.length < 3)) return { seuil, liste: liste.filter((r) => r.demandes.length < 3) };
  }
  return { seuil: p.reserve, liste: M.ripostes(e, d, y, p.reserve) };
}
export function preparation(): Preparation {
  const { espace: e, croyance: c } = calcul!;
  const p = etat.projet;
  const total = p.enjeux.reduce((s, q) => s + q.priorite, 0) || 1;
  return {
    titre: p.titre, role: p.role, enjeux: e.enjeux, reserve: p.reserve, cible: p.cible, plancher: plancher(), planB: planB(), contreparties: p.contreparties,
    lignes: e.enjeux.map((j, i) => {
      const u = e.uMoi[i];
      const v = (q: number) => M.ecrire(j, e.niveaux[i][u.indexOf(q)]);
      return { vise: v(Math.max(...u)), limite: v(Math.min(...u)), poids: (100 * p.enjeux[i].priorite) / total };
    }),
    offres: etat.lot.map((t) => ({ termes: t, moi: valeurs(t).moi })), paliers: paliers(), repliques: repliques(), bareme: M.bareme(e),
    questions: questions(e.enjeux, c.haut.map((h, i) => h - c.bas[i]), p.tours.length > 0),
    lui: p.tours.length ? e.enjeux.map((j, i) => ({ libelle: j.libelle, milieu: 100 * c.moyenne[i], bas: 100 * c.bas[i], haut: 100 * c.haut[i] })).sort((a, b) => b.milieu - a.milieu) : [],
  };
}

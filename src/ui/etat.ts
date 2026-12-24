import { EXEMPLES } from "../exemples.ts";
import { MOI, defaut, versNego, type Projet, type Tour } from "../projet.ts";
import * as M from "../moteur/index.ts";

const CLE = "pareto/v1";
const HISTORIQUE = 60;

export type Onglet = "offres" | "enjeux" | "autre" | "preuves";
export interface Etat {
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
}
function appliquer(p: Photo): void {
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
export function restaurer(): void {
  try {
    const p = JSON.parse(localStorage.getItem(CLE) ?? "null") as Photo | null;
    if (p?.projet?.enjeux && Array.isArray(p.lot)) { appliquer(p); derniere = photo(); if (!blocage && etat.lot.length) return; }
  } catch { /* sauvegarde illisible : on repart de l'exemple */ }
  charger("saas");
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
  etat.exemple = k;
  modifier((p) => Object.assign(p, structuredClone(projet ?? EXEMPLES[k]?.projet ?? VIERGE)));
}
export const VIERGE: Projet = { titre: "Ma négociation", devise: "EUR", role: "vendeur", enjeux: [], reserve: 35, cible: 64, ecart: 4, contreparties: [], tours: [] };

/** Un changement d'enjeux rend les réactions passées inutilisables. */
export const restructurer = (f: (p: Projet) => void) => modifier((p) => { f(p); p.tours = []; delete p.croire; });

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

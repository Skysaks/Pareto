import type { Projet, EnjeuSaisi, Tour } from "./projet.ts";
import type { Condition, Contrepartie, Termes, Valeur } from "./moteur/index.ts";

/** Dossier complet : tout ce que PARETO sait d'une négociation, tours compris. nego/1 reste le format d'échange avec MANDAT et DÉBRIEF. */
export const SCHEMA = "pareto/dossier-1";
export interface Dossier { projet: Projet; lot: Termes[]; reaction: Omit<Tour, "offres"> }

const objet = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const refuser = (quoi: string): never => { throw new Error(`Dossier PARETO illisible : ${quoi}.`); };
const texte = (v: unknown, max: number, defaut = "") => (typeof v === "string" ? v.slice(0, max) : defaut);
const nombre = (v: unknown, a: number, b: number, defaut: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : defaut);
const parmi = <T extends string>(v: unknown, l: readonly T[], defaut: T): T => (l.includes(v as T) ? (v as T) : defaut);
const liste = (v: unknown, max: number): unknown[] => (Array.isArray(v) ? v.slice(0, max) : []);
const ID = /^[a-z][a-z0-9_-]{0,30}$/i;
const INTERDITS = ["constructor", "prototype"];

/** Reconstruit chaque champ connu et ignore le reste : un fichier reçu ne peut rien introduire d'autre. */
export function lireDossier(v: unknown): Dossier {
  if (!objet(v) || v.schema !== SCHEMA || !objet(v.projet)) return refuser("format inconnu");
  const p = v.projet;
  const enjeux = liste(p.enjeux, 20).map((e, i): EnjeuSaisi => {
    if (!objet(e) || typeof e.id !== "string" || !ID.test(e.id) || INTERDITS.includes(e.id)) return refuser(`enjeu ${i + 1}`);
    const valeurs = liste(e.valeurs, 200).filter((x): x is number => typeof x === "number" && Number.isFinite(x));
    const q = (x: unknown) => (typeof x === "number" ? x : NaN);
    return {
      id: e.id, libelle: texte(e.libelle, 60), type: parmi(e.type, ["nombre", "choix"] as const, "nombre"), unite: texte(e.unite, 30),
      ideal: q(e.ideal), limite: q(e.limite), pas: nombre(e.pas, 0, 1e12, 0), ...(valeurs.length > 2 ? { valeurs } : {}),
      courbe: parmi(e.courbe, ["regulier", "debut", "fin"] as const, "regulier"), priorite: nombre(e.priorite, 0, 10, 5),
      autreVeut: parmi(e.autreVeut, ["inverse", "pareil"] as const, "inverse"),
      options: liste(e.options, 30).filter(objet).map((o) => ({ nom: texte(o.nom, 60), exclue: o.exclue === true })),
    };
  });
  const ids = new Set(enjeux.map((e) => e.id));
  if (ids.size !== enjeux.length) return refuser("deux enjeux portent le même identifiant");
  const valeur = (x: unknown): x is Valeur => (typeof x === "number" && Number.isFinite(x)) || typeof x === "string";
  const termes = (t: unknown): Termes | null => (objet(t) && [...ids].every((k) => valeur(t[k])) ? Object.fromEntries([...ids].map((k) => [k, t[k] as Valeur])) : null);
  const lots = (l: unknown) => liste(l, 3).map(termes).filter((t) => t !== null);
  const rang = (x: unknown, n: number) => (Number.isInteger(x) && (x as number) >= 0 && (x as number) < n ? (x as number) : undefined);
  const reaction = (r: unknown, n: number): Omit<Tour, "offres"> => {
    if (!objet(r)) return {};
    const [a, b, d, q] = [rang(r.preferee, n), rang(r.ecartee, n), termes(r.demande), liste(r.aDiscuter, 20).filter((x): x is string => typeof x === "string" && ids.has(x))];
    return { ...(a !== undefined ? { preferee: a } : {}), ...(b !== undefined && b !== a ? { ecartee: b } : {}), ...(r.aucune === true ? { aucune: true } : {}), ...(d ? { demande: d } : {}), ...(q.length ? { aDiscuter: q } : {}) };
  };
  const conditions = (c: unknown): Record<string, Condition> | null => {
    if (!objet(c)) return null;
    const l = Object.entries(c).filter(([k]) => ids.has(k)).map(([k, x]): [string, Condition] | null => {
      if (valeur(x)) return [k, x];
      if (!objet(x)) return null;
      const borne = (y: unknown) => (typeof y === "number" && Number.isFinite(y) ? y : undefined);
      const [min, max] = [borne(x.min), borne(x.max)];
      return min === undefined && max === undefined ? null : [k, { ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}) }];
    });
    return l.length && l.every((x) => x !== null) ? Object.fromEntries(l) : null;
  };
  const planB = termes(p.planB);
  const reserve = nombre(p.reserve, 5, 90, 35);
  const projet: Projet = {
    titre: texte(p.titre, 90, "Ma négociation"), devise: texte(p.devise, 8, "EUR"), role: parmi(p.role, ["vendeur", "acheteur"] as const, "vendeur"),
    enjeux, reserve, cible: Math.max(reserve, nombre(p.cible, 5, 95, 64)), ecart: nombre(p.ecart, 1, 12, 4),
    contreparties: liste(p.contreparties, 40).flatMap((c): Contrepartie[] => { if (!objet(c)) return []; const [si, alors] = [conditions(c.si), conditions(c.alors)]; return si && alors ? [{ si, alors }] : []; }),
    tours: liste(p.tours, 60).filter(objet).flatMap((t): Tour[] => { const offres = lots(t.offres); return offres.length ? [{ offres, ...reaction(t, offres.length) }] : []; }),
    ...(p.croire === "choix" || p.croire === "demandes" ? { croire: p.croire } : {}),
    ...(planB ? { planB } : {}), ...(p.langue === "en" || p.langue === "fr" ? { langue: p.langue as "en" | "fr" } : {}),
  };
  const recues = liste(p.recues, 8).filter(objet).map((o) => ({ nom: texte(o.nom, 60, "Offre"), valeurs: Object.fromEntries([...ids].map((k) => [k, objet(o.valeurs) && Object.hasOwn(o.valeurs, k) && valeur(o.valeurs[k]) ? (o.valeurs[k] as Valeur) : null])) }));
  if (recues.length) projet.recues = recues;
  const lot = lots(v.lot);
  return { projet, lot, reaction: reaction(v.reaction, lot.length) };
}
export const ecrireDossier = (d: Dossier): string => JSON.stringify({ schema: SCHEMA, projet: d.projet, lot: d.lot, reaction: d.reaction }, null, 2) + "\n";

import { lire, poidsArrondis, type Condition, type Langue, type Contrepartie, type Coup, type Enjeu, type Nego, type Position, type Role, type Termes, type Valeur } from "./moteur/index.ts";

/** Ce que la personne saisit, en langage courant. Converti en nego/1 pour tout calcul. */
export interface EnjeuSaisi {
  id: string;
  libelle: string;
  type: "nombre" | "choix";
  unite: string;
  /** Nombre : ce que je vise, et le pire que j'accepte. */
  ideal: number;
  limite: number;
  pas: number;
  /** Seules valeurs admises, quand un fichier importé en donne la liste. */
  valeurs?: number[];
  /** Où se gagne ma satisfaction entre la limite et l'idéal. */
  courbe: "regulier" | "debut" | "fin";
  /** Importance du passage de la limite à l'idéal, de 0 à 10. */
  priorite: number;
  /** L'autre préfère-t-il l'inverse de moi, ou la même chose ? */
  autreVeut: "inverse" | "pareil";
  /** Choix : de la meilleure option pour moi à la moins bonne. */
  options: { nom: string; exclue: boolean }[];
}
export interface Tour {
  offres: Termes[];
  preferee?: number;
  ecartee?: number;
  aucune?: boolean;
  /** Ce qu'il propose lui-même, s'il a répondu par une contre-offre. */
  demande?: Termes;
  /** Identifiants des enjeux dont il veut parler, d'après sa réponse écrite. */
  aDiscuter?: string[];
}
export interface Projet {
  titre: string;
  devise: string;
  role: Role;
  enjeux: EnjeuSaisi[];
  reserve: number;
  cible: number;
  ecart: number;
  contreparties: Contrepartie[];
  tours: Tour[];
  /** Quand ses choix et ses demandes se contredisent, ce qu'on retient. Tout, par défaut. */
  croire?: "choix" | "demandes";
  /** Ce que j'aurais sans accord avec lui : le meilleur accord possible ailleurs. */
  planB?: Termes;
  /** Langue des documents remis au client. */
  langue?: Langue;
  /** Offres reçues de plusieurs personnes, à comparer entre elles. */
  recues?: { nom: string; valeurs: Record<string, Valeur | null> }[];
}

export const MOI = "moi";
export const AUTRE = "autre";
const MILIEU = { regulier: 50, debut: 75, fin: 25 };

export const optionsPermises = (e: EnjeuSaisi) => e.options.filter((o) => !o.exclue).map((o) => o.nom);

/** Utilités : 0 à ma limite, 100 à mon idéal. Pour l'autre, l'échelle est supposée régulière. */
function utilites(e: EnjeuSaisi): { moi: [Valeur, number][]; autre: [Valeur, number][] } {
  if (e.type === "choix") {
    const o = optionsPermises(e);
    const u = (i: number) => (o.length > 1 ? Math.round((100 * (o.length - 1 - i)) / (o.length - 1)) : 100);
    return { moi: o.map((n, i) => [n, u(i)]), autre: o.map((n, i) => [n, e.autreVeut === "inverse" ? 100 - u(i) : u(i)]) };
  }
  const tri = (l: [number, number][]) => l.sort((a, b) => a[0] - b[0]);
  const m = (e.limite + e.ideal) / 2;
  const moi: [number, number][] = [[e.limite, 0], [e.ideal, 100]];
  if (e.courbe !== "regulier") moi.push([m, MILIEU[e.courbe]]);
  return { moi: tri(moi), autre: tri(e.autreVeut === "inverse" ? [[e.limite, 100], [e.ideal, 0]] : [[e.limite, 0], [e.ideal, 100]]) };
}

/** Dit ce qui empêche de calculer, ou null. */
export function defaut(p: Projet): string | null {
  if (!p.enjeux.length) return "Ajoutez un enjeu pour commencer.";
  for (const e of p.enjeux) {
    const nom = e.libelle.trim() || "Enjeu sans nom";
    if (e.type === "nombre" && !(Number.isFinite(e.ideal) && Number.isFinite(e.limite))) return `${nom} : indiquez un idéal et une limite.`;
    if (e.type === "nombre" && e.ideal === e.limite) return `${nom} : l'idéal et la limite sont identiques, il n'y a rien à négocier.`;
    if (e.type === "choix") {
      const o = optionsPermises(e).map((n) => n.trim());
      if (o.length < 2) return `${nom} : gardez au moins deux options acceptables.`;
      if (o.some((n) => !n) || new Set(o).size < o.length) return `${nom} : chaque option doit avoir un nom différent.`;
    }
  }
  if (!p.enjeux.some((e) => e.priorite > 0)) return "Donnez de l'importance à au moins un enjeu.";
  return null;
}

function domaine(e: EnjeuSaisi, niveaux?: Valeur[]): Valeur[] {
  if (e.type === "choix") return e.options.map((o) => o.nom); // une option refusée reste au domaine, sans utilité
  const [a, b] = [Math.min(e.ideal, e.limite), Math.max(e.ideal, e.limite)];
  const l = niveaux ?? e.valeurs?.filter((v) => v >= a && v <= b) ?? [];
  return l.length > 2 ? [...l] : [a, b];
}

/**
 * `niveaux` : valeurs réellement envisagées. Fournies à l'export, elles deviennent des listes fermées,
 * pour que MANDAT négocie sur les mêmes arrondis et n'ait pas à explorer des millions de combinaisons.
 */
export function versNego(p: Projet, { estimation, niveaux }: { estimation?: { poids: ArrayLike<number>; reserve: number }; niveaux?: Valeur[][] } = {}): Nego {
  const enjeux: Enjeu[] = p.enjeux.map((e, i) => ({
    id: e.id, libelle: e.libelle, type: e.type, unite: e.unite,
    domaine: domaine(e, niveaux?.[i]),
  }));
  const u = p.enjeux.map(utilites);
  const parEnjeu = <T>(f: (e: EnjeuSaisi, i: number) => T) => Object.fromEntries(p.enjeux.map((e, i) => [e.id, f(e, i)]));
  const moi: Position = {
    source: "declare",
    poids: poidsArrondis(enjeux, p.enjeux.map((e) => e.priorite)),
    utilites: parEnjeu((_, i) => u[i].moi),
    limites: parEnjeu((e) => ({
      min: e.type === "nombre" && e.ideal > e.limite ? e.limite : null,
      max: e.type === "nombre" && e.ideal < e.limite ? e.limite : null,
    })),
    reserve: p.reserve,
  };
  const autre: Position = {
    source: "estime",
    poids: poidsArrondis(enjeux, estimation?.poids ?? p.enjeux.map(() => 1)),
    utilites: parEnjeu((_, i) => u[i].autre),
    limites: parEnjeu(() => ({ min: null, max: null })),
    reserve: Math.round(estimation?.reserve ?? 40),
  };
  return {
    schema: "nego/1",
    devise: p.devise,
    parties: [{ id: MOI, role: p.role }, { id: AUTRE, role: p.role === "vendeur" ? "acheteur" : "vendeur" }],
    enjeux,
    positions: { [MOI]: moi, [AUTRE]: autre },
    contreparties: p.contreparties.filter((c) => conditionsValides(p, c.si) && conditionsValides(p, c.alors)),
    coups: coups(p),
  };
}

function conditionsValides(p: Projet, c: Record<string, Condition>): boolean {
  const l = Object.entries(c);
  return l.length > 0 && l.every(([id, v]) => {
    const e = p.enjeux.find((x) => x.id === id);
    return !!e && (e.type === "nombre" ? typeof v !== "string" : optionsPermises(e).includes(v as string));
  });
}

/**
 * Journal des tours qui ont reçu une réaction. Sa contre-offre y est une « offre » de sa part. nego/1 n'a pas de type « préférence » :
 * une préférence n'est ni une acceptation ni une citation, elle n'est donc pas écrite ici.
 * Son effet se lit dans les poids estimés de l'autre.
 */
function coups(p: Projet): Coup[] {
  const res: Coup[] = [];
  const ajoute = (partie: string, type: Coup["type"], termes: Termes) => res.push({ n: res.length + 1, partie, type, termes: { ...termes }, citation: "" });
  for (const t of p.tours) {
    for (const o of t.offres) ajoute(MOI, "offre", o);
    t.offres.forEach((o, i) => { if (t.aucune || t.ecartee === i) ajoute(AUTRE, "refus", o); });
    if (t.demande) ajoute(AUTRE, "offre", t.demande);
  }
  return res;
}

/** Reprend un fichier nego/1. Les réglages propres à PARETO (pas, cible, écart) prennent leur valeur par défaut. */
export function depuisNego(json: string, titre = "Négociation importée"): Projet {
  const n = lire(json);
  const connues = n.parties.filter((p) => n.positions[p.id]);
  const moi = connues.find((p) => n.positions[p.id].source === "declare") ?? connues[0];
  const autre = n.parties.find((p) => p.id !== moi.id)!;
  const pm = n.positions[moi.id];
  const pa: Position | undefined = n.positions[autre.id];
  const max = Math.max(...n.enjeux.map((e) => pm.poids[e.id]));
  const u = (pts: [Valeur, number][], v: Valeur) => pts.find(([x]) => x === v)?.[1] ?? 0;
  const enjeux = n.enjeux.map((e): EnjeuSaisi => {
    const base = { id: e.id, libelle: e.libelle, type: e.type, unite: e.unite, pas: 0, priorite: Math.round((100 * pm.poids[e.id]) / max) / 10 };
    if (e.type === "choix") {
      const o = (e.domaine as string[]).slice().sort((a, b) => u(pm.utilites[e.id], b) - u(pm.utilites[e.id], a));
      const refusee = (nom: string) => !pm.utilites[e.id].some(([v]) => v === nom);
      const ok = o.filter((nom) => !refusee(nom));
      const pareil = !!pa && u(pa.utilites[e.id], ok[0]) > u(pa.utilites[e.id], ok[ok.length - 1]);
      return { ...base, ideal: 0, limite: 0, courbe: "regulier", autreVeut: pareil ? "pareil" : "inverse", options: o.map((nom) => ({ nom, exclue: refusee(nom) })) };
    }
    const pts = (pm.utilites[e.id] as [number, number][]).slice().sort((a, b) => a[1] - b[1]);
    const ideal = pts[pts.length - 1][0];
    const l = pm.limites[e.id] ?? {};
    const dom = e.domaine as number[];
    const [d0, d1] = [dom[0], dom[dom.length - 1]];
    const limite = ideal > pts[0][0] ? (l.min ?? Math.max(d0, pts[0][0])) : (l.max ?? Math.min(d1, pts[0][0]));
    const mil = pts.length === 3 ? pts[1][1] : 50;
    const a = ((pa?.utilites[e.id] ?? []) as [number, number][]).slice().sort((x, y) => x[0] - y[0]);
    const pareil = a.length > 1 && (a[a.length - 1][1] > a[0][1]) === ideal > limite;
    return { ...base, ...(dom.length > 2 ? { valeurs: dom } : {}), ideal, limite, courbe: mil > 60 ? "debut" : mil < 40 ? "fin" : "regulier", autreVeut: pareil ? "pareil" : "inverse", options: [] };
  });
  return {
    titre, devise: n.devise, role: moi.role, enjeux, reserve: Math.round(pm.reserve), ecart: 4,
    cible: Math.round(pm.reserve + (100 - pm.reserve) * 0.5), contreparties: n.contreparties, tours: [],
  };
}

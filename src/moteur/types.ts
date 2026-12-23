/** Format commun « nego/1 », partagé avec MANDAT et DÉBRIEF. Ne pas modifier ici seul. */
export type Valeur = number | string;
export type Role = "vendeur" | "acheteur";
export type Termes = Record<string, Valeur>;

export interface Partie { id: string; role: Role }
export interface Enjeu {
  id: string;
  libelle: string;
  type: "nombre" | "choix";
  unite: string;
  /** nombre : [min, max] = intervalle ; trois valeurs ou plus = liste fermée. choix : options. */
  domaine: Valeur[];
}
export interface Limite { min: number | null; max: number | null }
export interface Position {
  source: "declare" | "estime";
  /** Somme égale à 1. */
  poids: Record<string, number>;
  /** Points [valeur, utilité de 0 à 100]. Nombres : interpolation linéaire. */
  utilites: Record<string, [Valeur, number][]>;
  limites: Record<string, Limite>;
  /** De 0 à 100. */
  reserve: number;
}
/** Une valeur exacte, ou un intervalle. */
export type Condition = Valeur | { min?: number | null; max?: number | null };
export interface Contrepartie { si: Record<string, Condition>; alors: Record<string, Condition> }
export interface Coup {
  n: number;
  partie: string;
  type: "offre" | "concession" | "acceptation" | "refus" | "retrait";
  termes: Termes;
  citation: string;
}
export interface Nego {
  schema: "nego/1";
  devise: string;
  parties: Partie[];
  enjeux: Enjeu[];
  positions: Record<string, Position>;
  contreparties: Contrepartie[];
  coups: Coup[];
}

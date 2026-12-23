import type { EnjeuSaisi, Projet } from "./projet.ts";

type N = Partial<EnjeuSaisi> & Pick<EnjeuSaisi, "id" | "libelle" | "unite" | "ideal" | "limite" | "pas" | "priorite">;
const nombre = (e: N): EnjeuSaisi => ({ type: "nombre", courbe: "regulier", autreVeut: "inverse", options: [], ...e });
const choix = (id: string, libelle: string, priorite: number, noms: string[]): EnjeuSaisi => ({
  id, libelle, priorite, type: "choix", unite: "", ideal: 0, limite: 0, pas: 0, courbe: "regulier", autreVeut: "inverse",
  options: noms.map((nom) => ({ nom, exclue: false })),
});

/** Trois situations fictives. */
export const EXEMPLES: Record<string, { nom: string; projet: Projet }> = {
  saas: {
    nom: "SaaS",
    projet: {
      titre: "Abonnement logiciel, équipe commerciale", devise: "EUR", role: "vendeur", reserve: 35, cible: 64, ecart: 4, tours: [],
      enjeux: [
        nombre({ id: "prix", libelle: "Prix par licence", unite: "€/mois", ideal: 62, limite: 44, pas: 1, priorite: 9 }),
        nombre({ id: "volume", libelle: "Licences", unite: "postes", ideal: 150, limite: 60, pas: 10, priorite: 5 }),
        nombre({ id: "duree", libelle: "Engagement", unite: "mois", ideal: 36, limite: 12, pas: 6, priorite: 7 }),
        choix("paiement", "Paiement", 3, ["Annuel d'avance", "Trimestriel", "Mensuel"]),
        nombre({ id: "delai", libelle: "Mise en service", unite: "semaines", ideal: 8, limite: 3, pas: 1, priorite: 2 }),
      ],
      contreparties: [{ si: { paiement: "Mensuel" }, alors: { duree: { min: 24 } } }],
    },
  },
  recrutement: {
    nom: "Recrutement",
    projet: {
      titre: "Proposition d'embauche, responsable commercial", devise: "EUR", role: "acheteur", reserve: 35, cible: 62, ecart: 4, tours: [],
      enjeux: [
        nombre({ id: "salaire", libelle: "Salaire brut annuel", unite: "€", ideal: 44000, limite: 54000, pas: 500, priorite: 9 }),
        nombre({ id: "variable", libelle: "Variable annuel", unite: "€", ideal: 4000, limite: 12000, pas: 1000, priorite: 4 }),
        nombre({ id: "teletravail", libelle: "Télétravail", unite: "jours/sem.", ideal: 1, limite: 4, pas: 1, priorite: 3 }),
        nombre({ id: "arrivee", libelle: "Délai d'arrivée", unite: "semaines", ideal: 4, limite: 12, pas: 1, priorite: 6 }),
        nombre({ id: "conges", libelle: "Congés supplémentaires", unite: "jours", ideal: 0, limite: 5, pas: 1, priorite: 2 }),
      ],
      contreparties: [],
    },
  },
  prestation: {
    nom: "Prestation",
    projet: {
      titre: "Refonte de site, mission au forfait", devise: "EUR", role: "vendeur", reserve: 35, cible: 64, ecart: 4, tours: [],
      enjeux: [
        nombre({ id: "prix", libelle: "Forfait", unite: "€", ideal: 14000, limite: 9500, pas: 500, priorite: 8 }),
        nombre({ id: "delai", libelle: "Délai de livraison", unite: "semaines", ideal: 12, limite: 6, pas: 1, priorite: 6 }),
        nombre({ id: "acompte", libelle: "Acompte", unite: "%", ideal: 50, limite: 20, pas: 10, priorite: 4 }),
        nombre({ id: "revisions", libelle: "Cycles de corrections", unite: "cycles", ideal: 1, limite: 4, pas: 1, priorite: 5 }),
        choix("droits", "Droits d'usage", 2, ["Licence 2 ans", "Licence 5 ans", "Cession complète"]),
      ],
      contreparties: [{ si: { droits: "Cession complète" }, alors: { acompte: { min: 30 } } }],
    },
  },
};

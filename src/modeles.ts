import type { Contrepartie } from "./moteur/index.ts";
import type { EnjeuSaisi, Projet } from "./projet.ts";

type Nombre = [id: string, libelle: string, unite: string, ideal: number, limite: number, pas: number, priorite: number, autreVeut?: "pareil"];
type Choix = [id: string, libelle: string, priorite: number, options: string[]];

const enjeu = (e: Nombre | Choix): EnjeuSaisi => {
  if (Array.isArray(e[3])) {
    const [id, libelle, priorite, noms] = e as Choix;
    return { id, libelle, priorite, type: "choix", unite: "", ideal: 0, limite: 0, pas: 0, courbe: "regulier", autreVeut: "inverse", options: noms.map((nom) => ({ nom, exclue: false })) };
  }
  const [id, libelle, unite, ideal, limite, pas, priorite, autreVeut] = e as Nombre;
  return { id, libelle, unite, ideal, limite, pas, priorite, type: "nombre", courbe: "regulier", autreVeut: autreVeut ?? "inverse", options: [] };
};
const modele = (nom: string, detail: string, role: Projet["role"], titre: string, enjeux: (Nombre | Choix)[], contreparties: Contrepartie[] = []) => ({
  nom, detail,
  projet: { titre, devise: "EUR", role, reserve: 35, cible: 64, ecart: 4, tours: [], enjeux: enjeux.map(enjeu), contreparties } satisfies Projet,
});

/** Points de départ par métier. Les montants sont des exemples à remplacer, pas des références de marché. */
export const MODELES_METIER: Record<string, { nom: string; detail: string; projet: Projet }> = {
  achat: modele("Achat fournisseur", "Prix, volume, paiement, délai, garantie", "acheteur", "Contrat d'approvisionnement", [
    ["prix", "Prix unitaire", "€/unité", 18, 23, 0.5, 9],
    ["volume", "Volume garanti", "unités/an", 5000, 12000, 1000, 4],
    ["paiement", "Délai de paiement", "jours", 60, 30, 15, 5],
    ["delai", "Délai de livraison", "jours", 7, 21, 2, 6],
    ["garantie", "Garantie", "mois", 36, 12, 12, 3],
  ], [{ si: { volume: { min: 9000 } }, alors: { prix: { max: 21 } } }]),
  renouvellement: modele("Renouvellement client", "Hausse de prix contre durée et services", "vendeur", "Renouvellement de contrat", [
    ["hausse", "Hausse de prix", "%", 8, 0, 1, 9],
    ["duree", "Nouvel engagement", "mois", 36, 12, 6, 7],
    ["postes", "Postes supplémentaires", "postes", 40, 0, 10, 4],
    ["support", "Support", 3, ["Standard", "Prioritaire", "Dédié"]],
    ["reference", "Référence publique", 2, ["Étude de cas", "Logo", "Aucune"]],
  ], [{ si: { support: "Dédié" }, alors: { duree: { min: 24 } } }]),
  freelance: modele("Mission freelance", "TJM, durée, télétravail, paiement", "vendeur", "Mission de conseil", [
    ["tjm", "Tarif journalier", "€", 650, 480, 10, 9],
    ["duree", "Durée de la mission", "mois", 9, 3, 1, 5],
    ["surplace", "Présence sur site", "jours/sem.", 1, 4, 1, 6],
    ["paiement", "Délai de paiement", "jours", 15, 45, 15, 4],
    ["preavis", "Préavis de fin", "semaines", 6, 2, 1, 3],
  ]),
  salaire: modele("Négocier son salaire", "Côté candidat ou salarié", "vendeur", "Proposition d'embauche", [
    ["fixe", "Salaire brut annuel", "€", 52000, 44000, 500, 9],
    ["variable", "Variable annuel", "€", 10000, 3000, 1000, 5],
    ["teletravail", "Télétravail", "jours/sem.", 3, 1, 1, 6],
    ["conges", "Congés supplémentaires", "jours", 8, 0, 1, 3],
    ["revision", "Révision du salaire", "mois", 6, 18, 6, 4],
  ]),
  joueur: modele("Contrat de joueur", "Côté agent, face au club", "vendeur", "Contrat professionnel, joueur fictif", [
    ["salaire", "Salaire mensuel brut", "€", 32000, 20000, 1000, 9],
    ["duree", "Durée du contrat", "saisons", 2, 4, 1, 6],
    ["prime", "Prime à la signature", "€", 150000, 30000, 10000, 6],
    ["clause", "Clause libératoire", "M€", 4, 12, 1, 7],
    ["bonus", "Prime par but ou passe", "€", 3000, 500, 500, 3],
  ], [{ si: { duree: { min: 4 } }, alors: { clause: { max: 8 } } }]),
  bail: modele("Bail commercial", "Côté locataire", "acheteur", "Bail d'un local commercial", [
    ["loyer", "Loyer mensuel HT", "€", 1800, 2400, 50, 9],
    ["franchise", "Franchise de loyer", "mois", 6, 1, 1, 6],
    ["depot", "Dépôt de garantie", "mois de loyer", 1, 3, 1, 4],
    ["travaux", "Travaux pris en charge", "€", 25000, 5000, 5000, 6],
    ["ferme", "Durée ferme", "ans", 3, 9, 3, 5],
  ]),
  sponsoring: modele("Partenariat, sponsoring", "Côté club, média ou événement", "vendeur", "Partenariat annuel", [
    ["montant", "Contribution annuelle", "€", 40000, 22000, 1000, 9],
    ["duree", "Durée", "ans", 3, 1, 1, 6],
    ["visibilite", "Emplacements réservés", "emplacements", 2, 6, 1, 4],
    ["contenus", "Contenus dédiés", "par mois", 1, 6, 1, 5],
    ["exclusivite", "Exclusivité", 4, ["Aucune", "Sur le secteur", "Totale"]],
  ], [{ si: { exclusivite: "Totale" }, alors: { montant: { min: 32000 } } }]),
  immobilier: modele("Vente immobilière", "Côté vendeur", "vendeur", "Vente d'un appartement", [
    ["prix", "Prix de vente", "€", 298000, 272000, 1000, 9],
    ["signature", "Signature définitive", "semaines", 8, 16, 1, 5],
    ["depot", "Dépôt de garantie", "%", 10, 5, 1, 4],
    ["mobilier", "Mobilier laissé", 2, ["Aucun", "Cuisine", "Cuisine et dressing"]],
    ["pret", "Condition de prêt", 6, ["Sans condition", "Accord de principe fourni", "Condition classique"]],
  ]),
};

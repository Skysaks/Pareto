import { EXEMPLES } from "../exemples.ts";
import { lireDossier } from "../dossier.ts";
import { direMouvement, pageFiche } from "../fiche.ts";
import { MODELES_METIER } from "../modeles.ts";
import * as C from "../comparatif.ts";
import { remettre, reprendre } from "../passage.ts";
import { depuisNego, MOI, type EnjeuSaisi } from "../projet.ts";
import { ecrireTableau, lireTableau } from "../tableur.ts";
import type { Contrepartie, Role } from "../moteur/index.ts";
import { actualiserCarte, installerCarte } from "./carte.ts";
import { $, rendre } from "./dom.ts";
import * as E from "./etat.ts";
import * as P from "./panneaux.ts";
import { fichierClient, ouvrirRdv, texteClient } from "./rdv.ts";

const { etat } = E;
const VUES: Record<E.Onglet, () => string> = { offres: P.offres, enjeux: P.enjeux, autre: P.autre, plan: P.plan, preuves: P.preuves, comparer: P.comparer };

function afficher(): void {
  document.body.dataset.onglet = etat.onglet;
  document.body.toggleAttribute("data-vide", !etat.projet.enjeux.length || etat.onglet === "comparer"); // la carte compare des accords, pas des offrants
  rendre($("#exemples"), Object.entries(EXEMPLES).map(([k, e]) => `<button data-a="exemple" data-v="${k}" aria-pressed="${etat.exemple === k}">${e.nom}</button>`).join("") + `<button data-a="exemple" data-v="vierge" aria-pressed="${E.estDossier()}">Mon dossier</button>`);
  rendre($("#dossiers"), P.mesDossiers());
  document.querySelectorAll<HTMLElement>("[data-a=onglet][role=tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.v === etat.onglet)));
  $<HTMLButtonElement>("#annuler").disabled = !E.peutAnnuler();
  rendre($("#compte"), P.compte());
  rendre($("#panneau"), VUES[etat.onglet]());
}
E.surChangement(() => { actualiserCarte(); afficher(); });

function onglet(v: E.Onglet): void {
  if (etat.onglet === v) return;
  etat.onglet = v;
  etat.ajuste = null;
  $("#panneau").replaceChildren();
  afficher();
  $("#panneau").scrollTop = 0;
  if (scrollY > 0) scrollTo(0, 0);
}

let minuteur = 0;
function dire(m: string): void {
  const t = $("#toast");
  t.textContent = m;
  t.hidden = false;
  clearTimeout(minuteur);
  minuteur = window.setTimeout(() => { t.hidden = true; }, 3600);
}

// --- Fichiers ---
/** Une page hôte peut fournir sa propre façon d'enregistrer ; sinon, téléchargement classique. */
type Hote = { /** true : enregistré ; null : la personne a renoncé ; false : impossible ici. */ enregistrer?: (nom: string, contenu: string) => Promise<boolean | null> };
async function enregistrer(nom: string, contenu: string, type: string): Promise<void> {
  const hote = (globalThis as { paretoHote?: Hote }).paretoHote;
  if (hote?.enregistrer) {
    const fait = await hote.enregistrer(nom, contenu).catch(() => false);
    if (fait) dire(`${nom} enregistré.`);
    if (fait !== false) return;
    await copier(contenu, "Enregistrement indisponible ici : contenu copié.");
    return;
  }
  const u = URL.createObjectURL(new Blob([contenu], { type }));
  const a = Object.assign(document.createElement("a"), { href: u, download: nom });
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
  dire(`${nom} enregistré.`);
}
async function copier(t: string, message: string): Promise<void> {
  try { await navigator.clipboard.writeText(t); dire(message); } catch { dire("Copie refusée par le navigateur."); }
}
const nomFichier = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "negociation";
const langue = () => etat.projet.langue ?? "fr";
const pourClient = () => [etat.projet.titre, E.calcul!.espace.enjeux, etat.lot, langue()] as const;

// --- Actions ---
const num = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".")));
const nouvelId = () => { let i = 1; while (etat.projet.enjeux.some((e) => e.id === `enjeu${i}`)) i++; return `enjeu${i}`; };
/** Retire les contreparties qui citent un enjeu ou une option disparus. */
const nettoyer = (l: Contrepartie[], id: string) => l.filter((c) => !(id in c.si) && !(id in c.alors));

/** Ouvre un dossier reçu ou gardé : une erreur s'affiche, rien n'est perdu. */
function ouvrir(f: () => void): void {
  try { f(); onglet(E.calcul ? "offres" : "enjeux"); } catch (err) { dire((err as Error).message); }
}
/** Dossier PARETO, nego/1 ou tableau, reconnu au contenu. */
function ouvrirTexte(texte: string, nom: string): void {
  if (!texte.trimStart().startsWith("{")) { E.charger("", { ...E.VIERGE, titre: nom, enjeux: lireTableau(texte) }); return; }
  let v: unknown;
  try { v = JSON.parse(texte); } catch { throw new Error("Ce fichier est illisible."); }
  if (E.estFichierDossier(v)) E.ouvrirDossier(lireDossier(v)); else E.charger("", depuisNego(texte, nom));
}

const modifierRecues = (f: (l: C.OffreRecue[]) => void) => E.modifier((p) => { const l = [...(p.recues ?? [])]; f(l); if (l.length) p.recues = l; else delete p.recues; }, { garderLot: true });
type Donnees = { v: string; i: number; k: number; c: string };
const CLICS: Record<string, (d: Donnees) => void> = {
  onglet: (d) => onglet(d.v as E.Onglet),
  exemple: (d) => {
    const dernier = d.v === "vierge" && !E.estDossier() ? E.dossiers()[0] : undefined;
    if (dernier) { ouvrir(() => E.reprendreDossier(dernier.id)); return; }
    E.charger(d.v);
    onglet(d.v === "vierge" ? "enjeux" : "offres");
  },
  nouveau: () => { E.charger("vierge"); onglet("enjeux"); },
  reprendre: (d) => ouvrir(() => E.reprendreDossier(d.v)),
  effacer: (d) => { E.supprimerDossier(d.v); dire("Dossier supprimé."); },
  garder: () => { E.garder(); dire("Ajouté à vos dossiers."); },
  modele: (d) => { E.charger("", MODELES_METIER[d.v].projet); dire("Modèle chargé : remplacez les montants par les vôtres."); $("#panneau").scrollTop = 0; scrollTo(0, 0); },
  langue: (d) => E.modifier((p) => { if (d.v === "en") p.langue = "en"; else delete p.langue; }, { garderLot: true }),
  riposte: (d) => {
    const r = E.ripostes(etat.reaction.demande!).liste[d.i];
    if (r) void copier(`D'accord sur vos demandes, à une condition : ${r.demandes.map(direMouvement).join(", et ")}.`, "Phrase copiée.");
  },
  "aller-planb": () => { onglet("enjeux"); const z = $<HTMLDetailsElement>("#planb"); z.open = true; z.scrollIntoView({ block: "center" }); },
  "planb-creer": () => E.modifier((p) => { p.planB = E.plancher() ?? etat.lot[0]; }, { garderLot: true }),
  "planb-oter": () => E.modifier((p) => { delete p.planB; }, { garderLot: true }),
  "planb-reserve": (d) => E.modifier((p) => { p.reserve = Number(d.v); p.cible = Math.max(p.cible, p.reserve); }),
  preparation: () => void enregistrer(`${nomFichier(etat.projet.titre)}-preparation-confidentielle.html`, pageFiche(E.preparation(), new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })), "text/html"),
  enregistrer: () => void enregistrer(`${nomFichier(etat.projet.titre)}-confidentiel.pareto.json`, E.dossier(), "application/json"),
  tableur: () => { if (etat.projet.enjeux.length) void enregistrer(`${nomFichier(etat.projet.titre)}-enjeux.csv`, ecrireTableau(etat.projet.enjeux), "text/csv"); else dire("Ajoutez d'abord un enjeu."); },
  annuler: () => E.annuler(),
  case: (d) => { etat.ajuste = etat.ajuste?.[0] === d.k && etat.ajuste[1] === d.i ? null : [d.k, d.i]; afficher(); },
  moins: () => etat.ajuste && E.ajuster(...etat.ajuste, -1),
  plus: () => etat.ajuste && E.ajuster(...etat.ajuste, 1),
  "fin-ajuste": () => { etat.ajuste = null; afficher(); },
  regenerer: () => E.regenerer(),
  prefere: (d) => { const r = etat.reaction; E.reagir({ ...r, preferee: r.preferee === d.k ? undefined : d.k, ecartee: r.ecartee === d.k ? undefined : r.ecartee }); },
  ecarte: (d) => { const r = etat.reaction; E.reagir({ ...r, ecartee: r.ecartee === d.k ? undefined : d.k, preferee: r.preferee === d.k ? undefined : r.preferee }); },
  aucune: () => E.reagir({ ...etat.reaction, aucune: !etat.reaction.aucune }),
  demande: () => E.basculerDemande(),
  croire: (d) => E.modifier((p) => { if (d.v) p.croire = d.v as "choix" | "demandes"; else delete p.croire; }),
  suite: () => {
    const g = E.serieSuivante();
    if (E.calcul?.coherence?.contredit && !etat.projet.croire) { dire("Ses choix et ses demandes se contredisent : voyez l'onglet L'autre."); return; }
    dire(g >= 1 ? `Même niveau pour vous, environ ${Math.round(g)} points de mieux pour lui (estimation).` : "Trois nouvelles offres, au même niveau pour vous.");
  },
  ceder: (d) => E.modifier((p) => { p.cible = Number(d.v); }, { garderLot: true }),
  rdv: () => {
    const [titre, enjeux, lot] = pourClient();
    ouvrirRdv(titre, enjeux, lot, langue(), (k) => {
      if (k != null) E.reagir({ ...etat.reaction, preferee: k, ecartee: etat.reaction.ecartee === k ? undefined : etat.reaction.ecartee });
      E.prevenir();
    });
  },
  fiche: () => void enregistrer(`${nomFichier(etat.projet.titre)}-client.html`, fichierClient(...pourClient()), "text/html"),
  copier: () => void copier(texteClient(...pourClient()), "Texte client copié."),
  mandat: () => { if (!E.calcul) { dire(E.blocage ?? "Complétez les enjeux."); return; } void enregistrer(`${nomFichier(etat.projet.titre)}-confidentiel.nego.json`, E.mandat(), "application/json"); },
  copilote: (d) => {
    if (!E.calcul) { dire(E.blocage ?? "Complétez les enjeux."); return; }
    const o = Number.isInteger(d.k) ? etat.projet.recues?.[d.k] : undefined, titre = o ? `${etat.projet.titre}, ${o.nom}`.slice(0, 120) : etat.projet.titre;
    const offre = o ? Object.fromEntries(Object.entries(o.valeurs).filter(([, v]) => v != null)) : null;
    if (remettre("mandat", { titre, nego: JSON.parse(E.mandat()), offre, langue: langue() })) return;
    void enregistrer(`${nomFichier(titre)}-confidentiel.nego.json`, E.mandat(), "application/json").then(() => dire("Ouvrez ce fichier dans le copilote de MANDAT."));
  },
  "recue-ajouter": () => modifierRecues((l) => { l.push({ nom: `Offre ${l.length + 1}`, valeurs: {} }); }),
  "recue-oter": (d) => modifierRecues((l) => { l.splice(d.k, 1); }),
  "recues-exemple": () => modifierRecues((l) => {
    // Trois profils lisibles : cher et sûr, bon marché et contraignant, équilibré avec un silence.
    const { enjeux, niveaux, uMoi } = E.calcul!.espace;
    const viser = (i: number, u: number) => niveaux[i][uMoi[i].reduce((m, v, k) => (Math.abs(v - u) < Math.abs(uMoi[i][m] - u) ? k : m), 0)];
    for (const [nom, f] of [["Offre fictive A", (i: number) => (i === 0 ? 15 : 85)], ["Offre fictive B", (i: number) => (i === 0 ? 90 : 20)], ["Offre fictive C", (i: number) => 45 + 10 * (i % 3)]] as const) l.push({ nom, valeurs: Object.fromEntries(enjeux.map((j, i) => [j.id, nom.endsWith("C") && i === enjeux.length - 1 ? null : viser(i, f(i))])) });
  }),
  comparatif: () => {
    const { espace: e } = E.calcul!, offres = etat.projet.recues!, notes = C.comparer(e.nego, MOI, e.enjeux, offres), p = E.preparation();
    void enregistrer(`${nomFichier(etat.projet.titre)}-comparatif-confidentiel.html`, C.pageComparatif({ titre: etat.projet.titre, date: new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }), verdict: P.verdictComparatif(notes), enjeux: e.enjeux, poids: p.lignes.map((l) => l.poids), vise: p.lignes.map((l) => l.vise), limite: p.lignes.map((l) => l.limite), offres, notes }), "text/html");
  },
  "comparatif-csv": () => { const { espace: e } = E.calcul!, offres = etat.projet.recues!; void enregistrer(`${nomFichier(etat.projet.titre)}-comparatif-confidentiel.csv`, C.comparatifCsv(e.enjeux, offres, C.comparer(e.nego, MOI, e.enjeux, offres)), "text/csv"); },
  importer: () => $<HTMLInputElement>("#fichier").click(),
  // Enjeux
  role: (d) => E.modifier((p) => { p.role = d.v as Role; }, { garderLot: true }),
  courbe: (d) => E.modifier((p) => { p.enjeux[d.i].courbe = d.v as EnjeuSaisi["courbe"]; }),
  sens: (d) => E.modifier((p) => { p.enjeux[d.i].autreVeut = d.v as EnjeuSaisi["autreVeut"]; }),
  ajouter: (d) => E.restructurer((p) => {
    const base: EnjeuSaisi = { id: nouvelId(), libelle: d.v, type: "nombre", unite: "", ideal: 0, limite: 0, pas: 1, courbe: "regulier", priorite: 5, autreVeut: "inverse", options: [] };
    p.enjeux.push(d.v === "choix"
      ? { ...base, libelle: "Nouvel enjeu", type: "choix", options: ["Option préférée", "Option de repli"].map((nom) => ({ nom, exclue: false })) }
      : { ...base, ...structuredClone(P.MODELES[d.v]) });
  }),
  supprimer: (d) => { E.restructurer((p) => { p.contreparties = nettoyer(p.contreparties, p.enjeux[d.i].id); p.enjeux.splice(d.i, 1); }); dire("Enjeu supprimé. La flèche en haut permet d'annuler."); },
  monter: (d) => E.modifier((p) => { const o = p.enjeux[d.i].options; [o[d.k - 1], o[d.k]] = [o[d.k], o[d.k - 1]]; }),
  exclure: (d) => E.restructurer((p) => { const o = p.enjeux[d.i].options[d.k]; o.exclue = !o.exclue; }),
  "ajouter-option": (d) => E.modifier((p) => { const o = p.enjeux[d.i].options; let k = o.length + 1; while (o.some((q) => q.nom === `Option ${k}`)) k++; o.push({ nom: `Option ${k}`, exclue: false }); }),
  contrepartie: () => {
    const si = $<HTMLSelectElement>("#cp-si").value;
    const alors = $<HTMLSelectElement>("#cp-alors").value;
    if (!si || !alors) { dire("Choisissez les deux côtés de la contrepartie."); return; }
    const c: Contrepartie = { si: JSON.parse(si), alors: JSON.parse(alors) };
    if (Object.keys(c.si)[0] === Object.keys(c.alors)[0]) { dire("Choisissez deux enjeux différents."); return; }
    E.modifier((p) => p.contreparties.push(c));
  },
  "oter-contrepartie": (d) => E.modifier((p) => p.contreparties.splice(d.i, 1)),
  "oter-serie": (d) => E.retirerSerie(d.i),
};

const donnees = (e: HTMLElement): Donnees => ({ v: e.dataset.v ?? "", i: Number(e.dataset.i), k: Number(e.dataset.k), c: e.dataset.c ?? "" });

document.addEventListener("click", (ev) => {
  const e = (ev.target as Element).closest<HTMLElement>("button[data-a]");
  if (e) CLICS[e.dataset.a!]?.(donnees(e));
  const m = $<HTMLDetailsElement>("#menu");
  if (m?.open && !(ev.target as Element).closest("#menu summary")) m.open = false;
});

/** Curseurs : l'effet suit le doigt. */
document.addEventListener("input", (ev) => {
  const e = ev.target as HTMLInputElement;
  const v = Number(e.value);
  if ((e.dataset.a === "tableau" || e.dataset.a === "recues") && (ev as InputEvent).inputType === "insertFromPaste") { e.blur(); return; } // collé : on lit aussitôt
  if (e.type !== "range") return;
  e.style.setProperty("--p", `${(100 * (v - Number(e.min))) / (Number(e.max) - Number(e.min))}%`);
  if (e.dataset.a === "demande-valeur") E.reglerDemande(Number(e.dataset.i), v, true);
  else if (e.dataset.a === "priorite") E.modifier((p) => { p.enjeux[Number(e.dataset.i)].priorite = v; }, { direct: true });
  else E.modifier((p) => { p[e.dataset.a as "cible" | "ecart" | "reserve"] = v; p.cible = Math.max(p.cible, p.reserve); }, { direct: true });
});

document.addEventListener("change", (ev) => {
  const e = ev.target as HTMLInputElement;
  const d = donnees(e);
  switch (e.dataset.a) {
    case "priorite": case "cible": case "ecart": case "reserve": E.terminerGeste(); break;
    case "demande-valeur": E.reglerDemande(d.i, Number(e.value), false); break;
    case "titre": E.modifier((p) => { p.titre = e.value.trim() || "Ma négociation"; }, { garderLot: true }); break;
    case "champ": E.modifier((p) => {
      const q = p.enjeux[d.i];
      if (d.c !== "libelle" && d.c !== "unite") delete q.valeurs; // la liste importée ne vaut plus
      if (d.c === "libelle" || d.c === "unite") q[d.c] = e.value.trim();
      else if (d.c === "ideal" || d.c === "limite") { q[d.c] = num(e.value); p.contreparties = nettoyer(p.contreparties, q.id); }
      else q.pas = Math.max(0, num(e.value) || 0);
    }); break;
    case "option": E.restructurer((p) => { p.enjeux[d.i].options[d.k].nom = e.value.trim(); p.contreparties = nettoyer(p.contreparties, p.enjeux[d.i].id); }); break;
    case "fichier": {
      const f = e.files?.[0];
      e.value = "";
      if (!f) break;
      if (f.size > 2e6) { dire("Fichier trop lourd pour une négociation."); break; }
      void f.text().then((t) => ouvrir(() => { ouvrirTexte(t, f.name.replace(/(-confidentiel|-enjeux)?(\.nego|\.pareto)?\.\w+$/i, "").slice(0, 90)); dire("Négociation ouverte."); }));
      break;
    }
    case "planb": E.modifier((p) => { p.planB = { ...p.planB, [p.enjeux[d.i].id]: E.calcul!.espace.niveaux[d.i][Number(e.value)] }; }, { garderLot: true }); break;
    case "recue-nom": modifierRecues((l) => { l[d.k] = { ...l[d.k], nom: e.value.trim() || `Offre ${d.k + 1}` }; }); break;
    case "recue": modifierRecues((l) => {
      const q = etat.projet.enjeux[d.i], v = q.type === "choix" ? e.value || null : num(e.value);
      l[d.k] = { ...l[d.k], valeurs: { ...l[d.k].valeurs, [q.id]: typeof v === "number" && !Number.isFinite(v) ? null : v } };
    }); break;
    case "recues": {
      const texte = e.value;
      if (texte.trim()) try {
        const { offres, ignores } = C.lireOffres(texte, E.calcul!.espace.enjeux, Object.fromEntries(etat.projet.enjeux.map((q) => [q.id, q.options.map((o) => o.nom)])));
        e.value = "";
        modifierRecues((l) => { l.splice(0, l.length, ...offres); });
        dire(ignores.length ? `Lignes sans enjeu correspondant, ignorées : ${ignores.join(", ")}.` : `${offres.length} offres lues.`);
      } catch (err) { dire((err as Error).message); }
      break;
    }
    case "tableau": {
      const texte = e.value;
      if (texte.trim()) ouvrir(() => { E.charger("", { ...E.VIERGE, enjeux: lireTableau(texte) }); });
    }
  }
});

document.addEventListener("keydown", (ev) => {
  const t = ev.target as HTMLElement;
  if ((ev.metaKey || ev.ctrlKey) && ev.key === "z" && !ev.shiftKey && t.tagName !== "INPUT" && $("#panneau")) { ev.preventDefault(); E.annuler(); }
  if (ev.key === "Enter" && t.tagName === "INPUT") t.blur();
});

installerCarte();
E.restaurer();
{
  // Depuis DÉBRIEF : les enjeux de la négociation précédente, à reprendre et à corriger.
  const recu = reprendre("pareto");
  if (recu && typeof recu.tableau === "string") try {
    const role: Role = recu.role === "acheteur" ? "acheteur" : "vendeur";
    E.charger("", { ...E.VIERGE, role, titre: typeof recu.titre === "string" ? recu.titre.slice(0, 90) : E.VIERGE.titre, enjeux: lireTableau(recu.tableau) });
    etat.onglet = "enjeux";
    dire("Vos enjeux de la dernière fois. Corrigez les objectifs et l'importance.");
  } catch (err) { dire((err as Error).message); }
}
E.prevenir();

import { ecrireChamp, langue } from "./langue.ts";
import resultats from "../../simulation/resultats.json" with { type: "json" };
import * as C from "../comparatif.ts";
import * as M from "../moteur/index.ts";
import { EXEMPLES } from "../exemples.ts";
import { MODELES_METIER } from "../modeles.ts";
import { MOI, type EnjeuSaisi } from "../projet.ts";
import { direCondition, direGeste, direMouvement, direReplique, direTermes, questions } from "../fiche.ts";
import { nb, x } from "./dom.ts";
import { base, blocage, calcul, dossiers, estDossier, etat, paliers, planB, plancher, repliques, ripostes, valeurs } from "./etat.ts";

const LETTRES = "ABC";
const curseur = (id: string, action: string, min: number, max: number, val: number, nom: string, extra = "") =>
  `<input type="range" id="${id}" data-a="${action}" min="${min}" max="${max}" value="${val}" aria-label="${x(nom)}" style="--p:${(100 * (val - min)) / (max - min)}%" ${extra}>`;
const icone = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONES = {
  oui: icone("M5 12.5l4.5 4.5L19 7.5"), non: icone("M6.5 6.5l11 11m0-11l-11 11"), haut: icone("M6 14.5l6-6 6 6"), bas: icone("M6 9.5l6 6 6-6"),
  retour: icone("M9 6L4 11l5 5M4 11h10a6 6 0 010 12"), plus: icone("M12 5v14M5 12h14"), menu: icone("M5 8h14M5 16h14"),
};

const vide = () => `<div class="vide"><p>${x(blocage ?? "")}</p>${etat.onglet === "enjeux" ? "" : `<button class="noir" data-a="onglet" data-v="enjeux">Compléter les enjeux</button>`}</div>`;

// --- Offres ---
export function offres(): string {
  if (!calcul) return vide();
  const { projet: p, lot, reaction: r, ajuste } = etat;
  const e = calcul.espace;
  const v = lot.map(valeurs);
  const cols = lot.map((_, i) => i);
  const serie = p.tours.length + 1;
  if (!lot.length) return `<div class="vide"><h2>Aucun accord disponible à ce niveau</h2><p>Votre réserve dépasse ce que vos limites permettent d'obtenir. Baissez-la, ou élargissez un enjeu.</p></div>`;

  const ecart = Math.max(...v.map((q) => q.moi)) - Math.min(...v.map((q) => q.moi));
  const alertes: string[] = [];
  if (calcul.manque) alertes.push(e.n < 2 ? "Avec un seul enjeu, il n'y a rien à échanger. Ajoutez-en un second." : lot.length < 3 ? "Pas assez d'accords différents à ce niveau. Élargissez l'écart toléré ou les limites d'un enjeu." : "Ces offres se ressemblent : élargissez l'écart toléré ou les limites d'un enjeu.");
  if (ecart > p.ecart + 0.05) alertes.push(`Vos offres ne se valent plus : ${nb(ecart, 1)} points d'écart pour vous. <button class="lien" data-a="regenerer">Rééquilibrer</button>`);
  lot.forEach((o, i) => {
    if (v[i].moi < p.reserve - 1e-6) alertes.push(`L'offre ${LETTRES[i]} passe sous votre réserve.`);
    if (!M.contrepartiesRespectees(e.nego.contreparties, o)) alertes.push(`L'offre ${LETTRES[i]} ne respecte pas l'une de vos contreparties.`);
  });

  const ligne = (j: M.Enjeu, i: number) => `<tr role="row"><th role="rowheader" scope="row">${x(j.libelle)}${j.unite ? `<small>${x(j.unite)}</small>` : ""}</th>${cols.map((k) => {
    const u = M.utilite(j, e.nego.positions[MOI].utilites[j.id], lot[k][j.id]);
    const actif = ajuste?.[0] === k && ajuste[1] === i;
    return `<td role="cell"><button data-a="case" data-k="${k}" data-i="${i}" aria-pressed="${actif}" aria-label="Ajuster ${x(j.libelle)} de l'offre ${LETTRES[k]}, ${x(M.ecrire(j, lot[k][j.id]))}">${x(M.ecrire({ ...j, unite: "" }, lot[k][j.id]))}<i style="--v:${u}%"></i></button></td>`;
  }).join("")}</tr>`;

  const [ak, ai] = ajuste ?? [-1, -1];
  const j = e.enjeux[ai];
  const niveau = j ? e.niveaux[ai].indexOf(lot[ak][j.id]) : 0;
  const peut = r.preferee != null || r.ecartee != null || r.aucune || r.demande;
  const marge = Math.max(2, Math.round((p.cible - p.reserve) * 0.15));

  return `
  <h2>${serie === 1 ? "Trois offres qui se valent pour vous" : `Série ${serie}, ajustée à ses réactions`}</h2>
  <table role="table" class="offres" aria-label="Vos trois offres">
    <thead role="rowgroup"><tr role="row"><td role="cell"></td>${cols.map((k) => `<th role="columnheader" scope="col"><span class="vu">Offre </span><span class="pastille">${LETTRES[k]}</span></th>`).join("")}</tr></thead>
    <tbody role="rowgroup">${e.enjeux.map(ligne).join("")}</tbody>
    <tfoot role="rowgroup">
      <tr role="row"><th role="rowheader" scope="row"><button class="mot" data-mot="valeur">Pour vous</button><small>sur 100</small></th>${v.map((q) => `<td role="cell"><b class="moi">${nb(q.moi)}</b></td>`).join("")}</tr>
      <tr role="row"><th role="rowheader" scope="row"><button class="mot" data-mot="estimation">Pour l'autre</button><small>estimé</small></th>${v.map((q) => `<td role="cell"><b class="lui">${nb(q.autre)}</b><small>${nb(q.bas)} à ${nb(q.haut)}</small></td>`).join("")}</tr>
      <tr role="row" class="reac"><th role="rowheader" scope="row">Sa réaction</th>${cols.map((k) => `<td role="cell"><button data-a="prefere" data-k="${k}" aria-pressed="${r.preferee === k}" aria-label="Offre ${LETTRES[k]} préférée">${ICONES.oui}</button><button data-a="ecarte" data-k="${k}" aria-pressed="${r.ecartee === k}" aria-label="Offre ${LETTRES[k]} écartée">${ICONES.non}</button></td>`).join("")}</tr>
    </tfoot>
  </table>
  ${j ? `<div class="ajuste"><span><b>Offre ${LETTRES[ak]}</b> ${x(j.libelle)}</span><button data-a="moins" aria-label="Valeur précédente" ${niveau === 0 ? "disabled" : ""}>−</button><output>${x(M.ecrire(j, lot[ak][j.id]))}</output><button data-a="plus" aria-label="Valeur suivante" ${niveau === e.niveaux[ai].length - 1 ? "disabled" : ""}>+</button><button class="lien" data-a="fin-ajuste">Terminé</button></div>` : `<p class="note">Touchez une valeur pour l'ajuster. Le trait bleu montre ce que vous gardez sur cet enjeu.</p>`}
  ${alertes.map((a) => `<p class="alerte">${a}</p>`).join("")}
  <div class="actions">
    ${peut ? `<button class="noir" data-a="suite">Proposer la suite</button>` : `<button class="noir" data-a="rdv">Montrer au client</button>`}
    <button data-a="demande" aria-expanded="${!!r.demande}" aria-pressed="${!!r.demande}">Il propose autre chose</button>
    <button data-a="aucune" aria-pressed="${!!r.aucune}">Aucune ne convient</button>
  </div>
  ${r.aDiscuter?.length ? `<p class="note"><b>Il veut parler de :</b> ${x(e.enjeux.filter((j) => r.aDiscuter!.includes(j.id)).map((j) => j.libelle.toLowerCase()).join(", "))}.</p>` : ""}
  <details id="coller-reponse"><summary>Coller sa réponse écrite</summary><label>Le message reçu, avec sa dernière ligne [réf. …]<textarea id="reponse-client" data-a="reponse-client" rows="3" spellcheck="false"></textarea></label></details>
  ${r.demande ? demande(r.demande) : ""}
  ${peut && r.aucune ? `<p class="note">La suite garde votre niveau. Pour concéder, visez moins : <button class="lien" data-a="ceder" data-v="${Math.max(p.reserve, p.cible - marge)}">passer de ${nb(p.cible)} à ${nb(Math.max(p.reserve, p.cible - marge))}</button></p>` : ""}
  ${serie > 1 ? `<p class="alerte">Dès la deuxième série, ne lui dites jamais que vos offres se valent pour vous. S'il connaît vos bornes, il peut en déduire vos priorités.</p>` : ""}
  <div class="reglage"><label for="cible">Valeur visée pour vous</label><output>${nb(p.cible)} sur 100</output>${curseur("cible", "cible", p.reserve, 95, p.cible, "Valeur visée pour vous")}</div>
  <div class="reglage"><label for="ecart">Écart toléré entre les trois</label><output>${nb(p.ecart)} points</output>${curseur("ecart", "ecart", 1, 12, p.ecart, "Écart toléré entre les trois offres")}</div>
  <section class="remise" aria-label="Négocier par écrit"><h3>Négocier par écrit</h3><p class="note">Vous collez chaque message reçu, le copilote écrit la réponse sans jamais dépasser ces limites.</p><div class="fichiers"><button data-a="copilote">Continuer dans le copilote</button><button data-a="onglet" data-v="comparer">Comparer des offres reçues</button></div></section>
  <section class="remise" aria-label="Documents pour le client"><h3>À remettre au client</h3>${segment("langue", 0, p.langue ?? langue(), [["fr", "En français"], ["en", "En anglais"]], "Langue des documents")}<div class="fichiers"><button data-a="fiche">Page à envoyer</button><button data-a="copier">Copier le texte</button></div></section>`;
}

/** Sa contre-offre : un curseur par enjeu, sur les valeurs que j'accepte d'envisager. */
function demande(d: M.Termes): string {
  const { espace: e } = calcul!;
  const v = valeurs(d);
  const r = etat.projet.reserve;
  const horsRegle = !M.contrepartiesRespectees(e.nego.contreparties, d);
  return `<section class="demande" aria-label="Sa contre-offre"><h3>Sa contre-offre</h3>
    ${e.enjeux.map((j, i) => {
      const l = e.niveaux[i];
      const k = Math.max(0, l.indexOf(d[j.id]));
      return `<div class="reglage"><label for="demande-${i}">${x(j.libelle)}</label><output>${x(M.ecrire(j, l[k]))}</output>${curseur(`demande-${i}`, "demande-valeur", 0, l.length - 1, k, `${j.libelle} demandé`, `data-i="${i}" aria-valuetext="${x(M.ecrire(j, l[k]))}"`)}</div>`;
    }).join("")}
    <p class="note">Vaut <b class="moi">${nb(v.moi)}</b> pour vous${v.moi < r ? `, sous votre réserve (${nb(r)})` : v.moi >= etat.projet.cible ? ", autant ou plus que ce que vous visez" : ", au-dessus de votre réserve"}${horsRegle ? ", et ne respecte pas l'une de vos contreparties" : ""}. S'il demande au-delà de vos limites, laissez le curseur en butée.</p>
    ${riposter(d, v.moi)}</section>`;
}

/** Sa demande ne suffit pas : ce qu'il faudrait lui demander en échange, prêt à copier. */
function riposter(d: M.Termes, vaut: number): string {
  if (vaut >= etat.projet.cible - etat.projet.ecart / 2) return `<p class="note"><b>Vous pouvez accepter</b>, ou demander un dernier geste sur ce qui compte peu pour lui.</p>`;
  const { seuil, liste } = ripostes(d);
  if (!liste.length) return `<p class="note">Aucun échange simple ne ramène sa demande au-dessus de votre réserve.</p>`;
  return `<h4>Accepter, à condition d'obtenir</h4><ul class="liste">${liste.map((r, i) => `<li><span>${x(r.demandes.map(direMouvement).join(", et "))}<small>Vaudrait ${nb(r.moi)} pour vous${seuil < etat.projet.cible - etat.projet.ecart ? `, sous les ${nb(etat.projet.cible)} visés` : ""}</small></span><button class="lien" data-a="riposte" data-i="${i}">Copier</button></li>`).join("")}</ul>`;
}

// --- Plan ---
export function plan(): string {
  if (!calcul) return vide();
  const { espace: e, croyance: c } = calcul;
  const l = paliers();
  const b = M.bareme(e);
  const pb = planB();
  const r = etat.projet.reserve;
  const q = questions(e.enjeux, c.haut.map((h, i) => h - c.bas[i]), etat.projet.tours.length > 0);
  return `
  <h2>${l.length > 2 ? "Si vous devez céder, dans cet ordre" : "Il vous reste peu de marge pour céder"}</h2>
  <ol class="paliers">${l.map((p, i) => `<li><b class="moi">${nb(p.moi)}</b><p>${i ? p.changements.map((m) => `<span>${x(direMouvement(m))}</span>`).join("") : `<span>Ouverture</span><small>${x(direTermes(e.enjeux, p.termes))}</small>`}${i && i === l.length - 1 ? "<small>Dernier palier, au plus près de votre réserve</small>" : ""}</p></li>`).join("")}</ol>
  <p class="note">Des gestes de plus en plus petits montrent que vous approchez de la limite. Chaque palier se paie : demandez quelque chose avant de l'annoncer.</p>
  ${pb ? "" : `<p class="alerte">Vous n'avez pas écrit votre plan B. Sans lui, votre réserve (${nb(r)}) est une intuition. <button class="lien" data-a="aller-planb">Le renseigner</button></p>`}
  ${reparties()}
  <h3>Ce que vaut chaque geste, pour vous</h3>
  <table class="bareme"><thead><tr><th scope="col">Geste</th><th scope="col">Points</th>${b.reference ? `<th scope="col">Soit, en ${x(b.reference.libelle.toLowerCase())}</th>` : ""}</tr></thead><tbody>${b.gestes.map((_, i) => { const g = direGeste(b, i); return `<tr><th scope="row">${x(g.geste)}</th><td>${g.points}</td>${b.reference ? `<td>${g.equivalent ? x(g.equivalent) : "—"}</td>` : ""}</tr>`; }).join("")}</tbody></table>
  <p class="note">En moyenne, d'après l'importance que vous avez donnée à chaque enjeu. Utile pour savoir tout de suite si un échange est bon.</p>
  <h3>À lui demander</h3>
  <ul class="puce">${q.map((t) => `<li>${x(t)}</li>`).join("")}</ul>
  <div class="actions"><button class="noir" data-a="preparation">Fiche de préparation à imprimer</button></div>
  <p class="note">Elle contient votre réserve et votre plan de concessions : ne la laissez pas sur la table.</p>`;
}

/** S'il demande ceci, demandez cela : prêt avant d'entrer, phrase comprise. */
function reparties(): string {
  const l = repliques(), b = base();
  if (!l.length) return "";
  return `<h3>S'il demande, demandez</h3>
  <p class="note">En partant de ${b.lettre ? `l'offre ${b.lettre}, celle qu'il préfère` : "votre ouverture"}. Chaque échange vous laisse au même niveau, à un point près.</p>
  <ul class="liste repliques">${l.map((r, i) => `<li><span><small>S'il demande</small>${x(direMouvement(r.demande))}<small>${r.contre.length ? "Demandez" : ""}</small>${r.contre.length ? `<b>${x(r.contre.map(direMouvement).join(", et "))}</b>` : `<b>Rien ne le compense dans vos limites</b>`}</span>${r.contre.length ? `<button class="lien" data-a="replique" data-i="${i}" aria-label="Copier la phrase, ${x(r.demande.enjeu.libelle.toLowerCase())}">Copier</button>` : ""}</li>`).join("")}</ul>`;
}
export const phraseReplique = (i: number) => { const r = repliques()[i]; return r?.contre.length ? direReplique(r) : ""; };

// --- Offres reçues ---
/** Toutes les options, y compris celles que j'ai exclues : une offre reçue peut les contenir. */
const toutesOptions = (i: number) => etat.projet.enjeux[i].options.map((o) => o.nom);
const pc = (v: number) => `${nb(100 * v)}\u00a0%`;
export function verdictComparatif(notes: C.Note[]): string {
  const r = C.classer(notes), a = notes[r[0]], b = notes[r[1]];
  if (!a) return "Quelles offres avez-vous reçues ?";
  if (notes.every((n) => n.detail.every((v) => v === null))) return "Que propose chacun ?";
  if (!a.recevable) return notes.length > 1 ? "Aucune offre ne respecte vos limites" : `${a.nom} ne respecte pas vos limites`;
  if (!b) return `${a.nom} vaut ${nb(C.milieu(a))} sur 100 pour vous`;
  if (!b.recevable) return `${a.nom} est la seule à respecter vos limites`;
  return a.tete < 0.7 ? `Trop serré pour trancher sur la note : ${a.nom} ou ${b.nom}` : `${a.nom} arrive en tête, ${nb(C.milieu(a) - C.milieu(b))} points devant ${b.nom}`;
}
export function comparer(): string {
  if (!calcul) return vide();
  const { espace: e } = calcul, offres = etat.projet.recues ?? [];
  const retour = `<button class="lien retour" data-a="onglet" data-v="offres">Revenir à mes offres</button>`;
  const coller = `<label>Coller depuis Excel ou Google Sheets : les noms en première ligne, puis une ligne par enjeu<textarea id="recues" data-a="recues" rows="3" spellcheck="false" placeholder="; Atelier Nord ; Mécanor&#10;${x(e.enjeux[0].libelle)} ; … ; …"></textarea></label>`;
  if (!offres.length) return `${retour}<h2>Quelles offres avez-vous reçues ?</h2>
    <p class="note">Elles seront notées avec vos enjeux et vos priorités, posés avant de les lire. C'est ce qui rend le choix défendable.</p>
    <div class="actions"><button class="noir" data-a="recue-ajouter">Saisir une première offre</button><button data-a="recues-exemple" class="large">Voir avec trois offres fictives</button></div>${coller}`;
  const notes = C.comparer(e.nego, MOI, e.enjeux, offres), r = C.classer(notes), premiere = notes[r[0]], prix = (n: C.Note) => (n.haut - n.bas < 0.5 ? nb(n.bas) : `${nb(n.bas)} à ${nb(n.haut)}`);
  const vides = notes.every((n) => n.detail.every((v) => v === null));
  const nomDe = (id: string) => e.enjeux.find((j) => j.id === id)!.libelle.toLowerCase();
  const geste = (d: C.Demande) => `${x(d.enjeu.libelle)} : ${d.de == null ? "?" : x(M.ecrire({ ...d.enjeu, unite: d.enjeu.type === "nombre" ? "" : d.enjeu.unite }, d.de))} → ${x(M.ecrire(d.enjeu, d.a))}`;
  return `${retour}<h2>${x(verdictComparatif(notes))}</h2>
  ${offres.length > 1 && premiere.recevable && !vides ? `<p class="note">${x(premiere.nom)} reste en tête dans <b>${pc(premiere.tete)}</b> des cas si l'importance de vos critères varie d'environ un tiers.</p>` : ""}
  <ol class="classement"${vides ? " hidden" : ""}>${r.map((k) => {
    const n = notes[k], d = C.demandes(e.nego, MOI, e.enjeux, e.niveaux, offres, notes, k, k === r[0] ? 101 : C.milieu(premiere) + 0.5);
    const l = k === r[0] ? d.alignements : d.suffisent.length ? d.suffisent : d.alignements;
    return `<li${n.recevable ? "" : ' class="ecartee"'}><div class="tete-offre"><b>${x(n.nom)}</b><span class="moi">${prix(n)}<span class="vu"> sur 100</span></span></div><i class="jauge" style="--a:${n.bas}%;--b:${n.haut}%"></i>
      ${n.hors.length ? `<p class="alerte">Dépasse votre limite : ${x(n.hors.map(nomDe).join(", "))}.</p>` : ""}${n.contreparties ? "" : `<p class="alerte">Ne respecte pas l'une de vos contreparties.</p>`}${n.manque.length ? `<p class="note">À lui demander d'abord : ${x(n.manque.map(nomDe).join(", "))}.</p>` : ""}
      ${l.length ? `<details id="dem-${k}"><summary>${k === r[0] ? "Quoi lui demander encore" : d.suffisent.length ? "Un seul de ces gestes met cette offre en tête" : "Où les autres font mieux"}</summary><ul class="puce">${l.slice(0, 4).map((q) => `<li>${geste(q)} <small>+${nb(q.points, 1)}</small></li>`).join("")}</ul></details>` : ""}
      <button data-a="copilote" data-k="${k}">Négocier avec ${x(n.nom)}</button></li>`;
  }).join("")}</ol>
  <div class="defile"><table class="recues"><thead><tr><th scope="col">Enjeu</th>${offres.map((o, k) => `<th scope="col"><input id="rn-${k}" data-a="recue-nom" data-k="${k}" value="${x(o.nom)}" aria-label="Nom de l'offre ${k + 1}" maxlength="60"></th>`).join("")}</tr></thead>
  <tbody>${e.enjeux.map((j, i) => `<tr><th scope="row">${x(j.libelle)}${j.unite ? `<small>${x(j.unite)}</small>` : ""}</th>${offres.map((o, k) => {
    const v = o.valeurs[j.id], hors = notes[k].hors.includes(j.id) ? ' aria-invalid="true"' : "", nom = `aria-label="${x(j.libelle)}, ${x(o.nom)}"`;
    return `<td>${j.type === "choix" ? `<select id="r-${k}-${i}" data-a="recue" data-k="${k}" data-i="${i}" ${nom}${hors}><option value="">Non précisé</option>${toutesOptions(i).map((q) => `<option value="${x(q)}"${q === v ? " selected" : ""}>${x(q)}</option>`).join("")}</select>` : `<input id="r-${k}-${i}" data-a="recue" data-k="${k}" data-i="${i}" inputmode="decimal" autocomplete="off" placeholder="?" value="${typeof v === "number" ? ecrireChamp(Number(v.toFixed(4))) : ""}" ${nom}${hors}>`}</td>`;
  }).join("")}</tr>`).join("")}</tbody>
  <tfoot><tr><td></td>${offres.map((o, k) => `<td><button class="lien rouge" data-a="recue-oter" data-k="${k}" aria-label="Retirer ${x(o.nom)}">Retirer</button></td>`).join("")}</tr></tfoot></table></div>
  <div class="fichiers">${offres.length < C.MAX_OFFRES ? `<button data-a="recue-ajouter">Ajouter une offre</button>` : ""}<button data-a="comparatif">Fiche de décision</button><button data-a="comparatif-csv">Tableau Excel</button></div>
  <details id="coller-recues"><summary>Remplacer par un tableau</summary>${coller}</details>
  <p class="note">La note mesure ce que vous avez déclaré important, rien d'autre : ni le sérieux de l'offrant, ni sa solidité. Dépasser votre objectif ne rapporte pas de points en plus.</p>`;
}

// --- Mes dossiers ---
const jour = (d: string) => { const t = new Date(d); return Number.isNaN(t.getTime()) ? "" : t.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }); };
/** Le dossier ouvert, rappelé dans l'en-tête. */
export const titreDossier = () => (etat.onglet === "depart" ? "" : `<span>${x(etat.projet.titre)}</span>${estDossier() ? "" : " <small>Exemple fictif</small>"}`);
export function mesDossiers(): string {
  const l = dossiers();
  return `${estDossier() ? "" : `<button data-a="garder">Garder cet exemple dans mes dossiers</button>`}
  ${l.length ? `<h3>Mes dossiers</h3><ul>${l.map((d) => `<li><button data-a="reprendre" data-v="${x(d.id)}" aria-current="${d.id === etat.exemple}">${x(d.titre)}<small>${jour(d.date)}</small></button><button data-a="effacer" data-v="${x(d.id)}" aria-label="Supprimer le dossier ${x(d.titre)}">${ICONES.non}</button></li>`).join("")}</ul>` : ""}`;
}

// --- Enjeux ---
const FORCE = ["ne compte pas", "compte à peine", "compte à peine", "compte un peu", "compte un peu", "compte", "compte", "compte beaucoup", "compte beaucoup", "est décisif", "est décisif"];
export const MODELES: Record<string, Partial<EnjeuSaisi>> = {
  "Prix": { unite: "€", ideal: 1000, limite: 700, pas: 10 }, "Délai": { unite: "semaines", ideal: 10, limite: 4, pas: 1 }, "Volume": { unite: "unités", ideal: 500, limite: 100, pas: 50 },
  "Durée": { unite: "mois", ideal: 36, limite: 12, pas: 6 }, "Paiement": { unite: "jours", ideal: 15, limite: 60, pas: 15 }, "Enjeu libre": { unite: "", ideal: 10, limite: 0, pas: 1 },
};
const saisie = (id: string, champ: string, i: number, val: string | number, nom: string, num = true) =>
  `<input id="${id}" data-a="champ" data-c="${champ}" data-i="${i}" value="${x(typeof val === "string" ? val : ecrireChamp(val))}" aria-label="${x(nom)}" ${num ? 'inputmode="decimal"' : 'maxlength="60"'} autocomplete="off">`;
const segment = (action: string, i: number, val: string, choix: [string, string][], nom = "") =>
  `<div class="segment" role="group" aria-label="${x(nom)}">${choix.map(([v, n]) => `<button data-a="${action}" data-i="${i}" data-v="${v}" aria-pressed="${v === val}">${n}</button>`).join("")}</div>`;

const choixSegment = (nom: string, action: string, i: number, val: string, choix: [string, string][], classe = "") => `<div class="champ ${classe}"><span aria-hidden="true">${nom}</span>${segment(action, i, val, choix, nom)}</div>`;

/** L'accueil : partir d'un métier, d'un dossier, d'un exemple ou d'un tableau, jamais d'une page blanche sans le vouloir. */
export function depart(): string {
  const l = dossiers();
  return `<div class="intro"><h2>Que négociez-vous ?</h2>
  <p>Choisissez ce qui s'en approche : les enjeux sont prêts, il reste à mettre vos chiffres. Vous obtenez trois offres qui se valent pour vous, et la réaction de l'autre vous dit ce qui compte pour lui.</p></div>
  ${l.length ? `<section><h3>Reprendre</h3><div class="modeles">${l.slice(0, 3).map((d) => `<button data-a="reprendre" data-v="${x(d.id)}"><b>${x(d.titre)}</b><small>${jour(d.date)}</small></button>`).join("")}</div></section>` : ""}
  <section>${l.length ? "<h3>Commencer</h3>" : ""}<div class="modeles">${Object.entries(MODELES_METIER).map(([k, m]) => `<button data-a="modele" data-v="${k}"><b>${x(m.nom)}</b><small>${x(m.detail)}</small></button>`).join("")}</div>
  <p class="note">Les montants sont des exemples à remplacer, pas des prix de marché.</p></section>
  <section><h3>Autre chose</h3><div class="fichiers"><button data-a="vierge">Partir d'une page blanche</button><button data-a="importer">Ouvrir un fichier</button><button data-a="onglet" data-v="comparer">Comparer des offres reçues</button></div>
  <details id="coller"><summary>Coller un tableau depuis Excel ou Google Sheets</summary><label>Une ligne par enjeu<textarea id="tableau" data-a="tableau" rows="4" spellcheck="false" aria-describedby="aide-tableau" placeholder="Prix ; € ; 18 ; 23 ; 9&#10;Livraison ; jours ; 7 ; 21 ; 6"></textarea></label>
  <p class="note" id="aide-tableau">Colonnes : enjeu, unité, je vise, j'accepte jusqu'à, importance de 0 à 10. En plus, si besoin : arrondi, options séparées par « | ».</p></details></section>
  <section><h3>Voir d'abord un exemple terminé</h3><div class="modeles">${Object.entries(EXEMPLES).map(([k, e]) => `<button data-a="exemple" data-v="${k}"><b>${e.nom}</b><small>${x(e.projet.titre)}</small></button>`).join("")}</div></section>`;
}

export function enjeux(): string {
  const p = etat.projet;
  const total = p.enjeux.reduce((s, e) => s + e.priorite, 0) || 1;
  const carte = (e: EnjeuSaisi, i: number) => {
    const id = `e-${e.id}`;
    const o = e.options.filter((q) => !q.exclue);
    const trajet = e.type === "choix" ? (o.length > 1 ? `Obtenir « ${x(o[0].nom)} » plutôt que « ${x(o[o.length - 1].nom)} »` : "Cet enjeu") : `Passer de ${nb(e.limite, 2)} à ${nb(e.ideal, 2)}${e.unite ? ` ${x(e.unite)}` : ""}`;
    return `<section class="enjeu" id="${id}" aria-label="${x(e.libelle)}">
      <div class="tete-enjeu">${saisie(`${id}-nom`, "libelle", i, e.libelle, "Nom de l'enjeu", false)}<span title="Part de cet enjeu dans vos priorités">${nb((100 * e.priorite) / total)}\u00a0%</span></div>
      ${curseur(`${id}-p`, "priorite", 0, 10, e.priorite, `Importance de ${e.libelle}`, `data-i="${i}" step="0.5" aria-valuetext="${nb(e.priorite, 1)} sur 10, ${FORCE[Math.round(e.priorite)]}"`)}
      <p>${trajet} <b>${FORCE[Math.round(e.priorite)]}</b>.</p>
      ${e.type === "nombre" ? `<div class="duo"><label>Je vise${saisie(`${id}-ideal`, "ideal", i, e.ideal, `${e.libelle}, valeur visée`)}</label><label>J'accepte jusqu'à${saisie(`${id}-limite`, "limite", i, e.limite, `${e.libelle}, limite`)}</label></div>`
        : `<ol class="options">${e.options.map((q, k) => `<li class="${q.exclue ? "exclue" : ""}"><input id="${id}-o${k}" data-a="option" data-i="${i}" data-k="${k}" value="${x(q.nom)}" aria-label="Option ${k + 1}" maxlength="60" autocomplete="off"><button data-a="monter" data-i="${i}" data-k="${k}" aria-label="Je préfère cette option à la précédente" ${k ? "" : "disabled"}>${ICONES.haut}</button><button data-a="exclure" data-i="${i}" data-k="${k}" aria-pressed="${q.exclue}">${q.exclue ? "Refusée" : "Refuser"}</button></li>`).join("")}</ol><p class="note">De votre option préférée à la moins bonne. <button class="lien" data-a="ajouter-option" data-i="${i}">Ajouter une option</button></p>`}
      <details id="${id}-d"><summary>Réglages fins</summary>
        ${e.type === "nombre" ? `<div class="duo"><label>Unité${saisie(`${id}-unite`, "unite", i, e.unite, "Unité", false)}</label><label>Arrondi des offres${saisie(`${id}-pas`, "pas", i, e.pas || "", "Arrondi")}</label></div>
        ${choixSegment("Ma satisfaction progresse", "courbe", i, e.courbe, [["regulier", "Régulièrement"], ["debut", "Surtout au début"], ["fin", "Surtout à la fin"]])}` : ""}
        ${choixSegment("L'autre préfère sans doute", "sens", i, e.autreVeut, [["inverse", "L'inverse de moi"], ["pareil", "La même chose"]])}
        <button class="lien rouge" data-a="supprimer" data-i="${i}">Supprimer cet enjeu</button>
      </details></section>`;
  };
  return `
  <h2>${p.enjeux.length ? "Ce que vous négociez" : "Ajoutez vos enjeux"}</h2>
  <p class="note">${p.enjeux.length ? "Pour chaque enjeu : ce que vous visez, jusqu'où vous acceptez d'aller, et son importance pour vous." : "Au moins deux : c'est en échangeant l'un contre l'autre qu'on trouve de meilleurs accords."}</p>
  <div class="duo"><label class="large">Sujet, visible par le client<input id="titre" data-a="titre" value="${x(p.titre)}" maxlength="90" autocomplete="off"></label>${choixSegment("Votre rôle", "role", 0, p.role, [["vendeur", "Je vends"], ["acheteur", "J'achète"]], "large")}</div>
  ${p.enjeux.map(carte).join("")}
  <div class="puces">${Object.keys(MODELES).map((k) => `<button data-a="ajouter" data-v="${k}">${ICONES.plus}${k}</button>`).join("")}<button data-a="ajouter" data-v="choix">${ICONES.plus}Liste d'options</button></div>
  ${calcul ? `<section class="enjeu"><div class="tete-enjeu"><h3>Quand préférez-vous partir ?</h3><span>${nb(p.reserve)} sur 100</span></div>
    <p>C'est votre <button class="mot" data-mot="réserve">réserve</button> : en dessous, pas d'accord.</p>
    ${curseur("reserve", "reserve", 5, 90, p.reserve, "Réserve : en dessous, vous préférez partir")}
    <p>${exempleReserve()}</p>
    ${formulairePlanB()}</section>
  ${contreparties()}
  <div class="actions"><button class="noir" data-a="onglet" data-v="offres">Voir mes trois offres</button></div>` : blocage && p.enjeux.length ? `<p class="alerte">${x(blocage)}</p>` : ""}`;
}

/** Traduit la réserve en accord concret. */
function exempleReserve(): string {
  const t = plancher();
  if (!t) return "Aucun accord n'atteint ce niveau.";
  return `À ce niveau, vous signeriez encore ceci, mais rien de moins bon : <b>${calcul!.espace.enjeux.map((j) => `${x(j.libelle.toLowerCase())} ${x(M.ecrire(j, t[j.id]))}`).join(", ")}</b>.`;
}

/** Le plan B, dans les mêmes termes que l'accord : c'est lui qui donne une réserve défendable. */
function formulairePlanB(): string {
  const { espace: e } = calcul!;
  const pb = planB();
  const r = etat.projet.reserve;
  const v = pb ? Math.round(pb.valeur) : 0;
  return `<details id="planb"${pb ? " open" : ""}><summary>Mon plan B : ce que j'ai sans cet accord</summary>
    ${pb ? `<div class="duo">${e.enjeux.map((j, i) => `<label>${x(j.libelle)}<select id="pb-${i}" data-a="planb" data-i="${i}">${e.niveaux[i].map((q, k) => `<option value="${k}"${q === pb.termes[j.id] ? " selected" : ""}>${x(M.ecrire(j, q))}</option>`).join("")}</select></label>`).join("")}</div>
    <p>Il vaut <b>${nb(v)}</b> sur 100${v > r ? `, plus que votre réserve : à ${nb(r)}, vous signeriez moins bien que ce que vous avez déjà.` : v < r - 1 ? `. Votre réserve est plus haute : vous préféreriez ce plan B à un accord qui vaut pourtant mieux.` : ", comme votre réserve."}</p>
    ${Math.abs(v - r) > 0.5 && v >= 5 ? `<button data-a="planb-reserve" data-v="${Math.min(90, v)}">Régler la réserve à ${nb(Math.min(90, v))}</button>` : ""} <button class="lien" data-a="planb-oter">Retirer le plan B</button>`
      : `<p>Un concurrent, un autre client, garder la situation actuelle : décrivez-le avec les mêmes enjeux, l'outil en déduit votre réserve.</p><button data-a="planb-creer">Décrire mon plan B</button>`}
  </details>`;
}

const phrase = (c: Record<string, M.Condition>) => x(direCondition(calcul?.espace.enjeux ?? [], c));

function contreparties(): string {
  const p = etat.projet;
  const e = calcul!.espace;
  if (e.n < 2) return "";
  const conditions = (choisi: number) => e.enjeux.map((j, i) => {
    const u = e.uMoi[i];
    const monte = u[u.length - 1] > u[0];
    const l = e.niveaux[i];
    const pas = Math.max(1, Math.round(l.length / 6));
    return `<optgroup label="${x(j.libelle)}">${l.filter((_, k) => j.type === "choix" || k % pas === 0 || k === l.length - 1).map((v) => {
      const si = j.type === "choix" ? v : choisi ? (monte ? { min: v } : { max: v }) : (monte ? { max: v } : { min: v });
      return `<option value="${x(JSON.stringify({ [j.id]: si }))}">${phrase({ [j.id]: si } as Record<string, M.Condition>)}</option>`;
    }).join("")}</optgroup>`;
  }).join("");
  return `<section class="enjeu"><div class="tete-enjeu"><h3>Vos <button class="mot" data-mot="contrepartie">contreparties</button></h3></div>
    ${p.contreparties.length ? `<ul class="liste">${p.contreparties.map((c, i) => `<li><span>Si ${phrase(c.si)}, alors ${phrase(c.alors)}.</span><button class="lien" data-a="oter-contrepartie" data-i="${i}">Retirer</button></li>`).join("")}</ul>` : `<p>Aucune offre ne pourra accorder l'un sans obtenir l'autre.</p>`}
    <details id="cp"><summary>Ajouter une contrepartie</summary><label>Si j'accorde<select id="cp-si"><option value="">Choisir</option>${conditions(0)}</select></label><label>Alors j'obtiens<select id="cp-alors"><option value="">Choisir</option>${conditions(1)}</select></label><button data-a="contrepartie">Ajouter</button></details></section>`;
}

// --- L'autre ---
export function autre(): string {
  if (!calcul) return vide();
  const { croyance: c, espace: e } = calcul;
  const p = etat.projet;
  const n = p.tours.length;
  const k = c.moyenne.indexOf(Math.max(...c.moyenne));
  const max = Math.max(...c.haut);
  const net = n > 0 && c.bas[k] > 1 / e.n;
  return `
  <h2>${n === 0 ? "Vous ne savez encore rien de ses priorités" : net ? `Il semble tenir surtout à : ${x(e.enjeux[k].libelle.toLowerCase())}` : "Aucune priorité ne se détache encore"}</h2>
  <p class="note">${n === 0 ? "Point de départ : chaque enjeu compte autant. Indiquez l'offre qu'il préfère, celle qu'il écarte ou sa contre-offre : l'estimation se resserre." : `Estimation après ${n} ${n > 1 ? "réactions" : "réaction"}. La barre couvre 80 % des hypothèses plausibles.`}</p>
  <div class="poids" role="table" aria-label="Priorités estimées de l'autre">${e.enjeux.map((j, i) => `<div role="row"><span role="cell">${x(j.libelle)}</span><div class="piste" aria-hidden="true"><i class="naif" style="left:${(100 / e.n / max)}%"></i><i class="barre" style="left:${(100 * c.bas[i]) / max}%;width:${(100 * (c.haut[i] - c.bas[i])) / max}%"></i><i class="point" style="left:${(100 * c.moyenne[i]) / max}%"></i></div><b role="cell">${nb(100 * c.moyenne[i])} %<small>${nb(100 * c.bas[i])} à ${nb(100 * c.haut[i])}</small></b></div>`).join("")}</div>
  <p class="note">Trait gris : priorités égales, l'hypothèse sans information.</p>
  ${contradiction()}
  ${n >= 2 && !calcul.coherence?.contredit ? `<p class="${c.evidence < M.SEUIL_HASARD ? "alerte" : "note"}">${c.evidence < M.SEUIL_HASARD ? "Ses réactions ne s'expliquent pas mieux que le hasard. Fiez-vous peu à cette estimation et posez-lui la question." : c.evidence > 4 ? "Ses réactions vont dans le même sens. Cela n'exclut pas qu'il joue un rôle." : "Ses réactions sont compatibles entre elles, sans plus."}</p>` : ""}
  <h3>Sa limite</h3>
  <p class="note">${c.limite.informee ? `Il refuserait sans doute sous ${nb(c.limite.milieu)} sur 100 (de ${nb(c.limite.bas)} à ${nb(c.limite.haut)}).` : "Inconnue. La zone orange de la carte est une hypothèse large, tant qu'il n'a pas répondu « aucune ne convient »."}</p>
  ${n ? `<h3>Ses réactions</h3><ul class="liste">${p.tours.map((t, i) => `<li><span>Série ${i + 1} : ${x([t.preferee != null ? `préfère ${LETTRES[t.preferee]}` : "", t.ecartee != null ? `écarte ${LETTRES[t.ecartee]}` : "", t.aucune ? "aucune ne convient" : "", t.aDiscuter?.length ? `veut parler de ${e.enjeux.filter((j) => t.aDiscuter!.includes(j.id)).map((j) => j.libelle.toLowerCase()).join(" et ")}` : "", t.demande ? `demande ${e.enjeux.map((j) => M.ecrire(j, t.demande![j.id])).join(", ")}` : ""].filter(Boolean).join(", "))}</span><button class="lien" data-a="oter-serie" data-i="${i}">Retirer</button></li>`).join("")}</ul>` : ""}`;
}

/** Ses choix disent une chose, ses demandes une autre : on montre les deux lectures et on laisse trancher. */
function contradiction(): string {
  const k = calcul!.coherence;
  const croire = etat.projet.croire;
  if (!k || (!k.contredit && !croire)) return "";
  const { enjeux } = calcul!.espace;
  const top = (c: M.Croyance) => x(enjeux[c.moyenne.indexOf(Math.max(...c.moyenne))].libelle.toLowerCase());
  const [a, b] = [top(k.selonChoix), top(k.selonDemandes)];
  return `<div class="alerte contradiction"><p><b>Ce qu'il choisit et ce qu'il demande ne racontent pas la même histoire.</b> ${a === b ? `Dans les deux cas, ${a} arrive en tête, mais le reste diverge.` : `Ses choix mettent en avant : ${a}. Ses demandes : ${b}.`} Il peut bluffer, hésiter, ou votre lecture d'un enjeu est à l'envers. Posez-lui la question avant de vous y fier.</p>
    <div class="segment" role="group" aria-label="Ce que l'estimation retient">${([["", "Tout"], ["choix", "Ses choix"], ["demandes", "Ses demandes"]] as const).map(([v, n]) => `<button data-a="croire" data-v="${v}" aria-pressed="${(croire ?? "") === v}">${n}</button>`).join("")}</div></div>`;
}

// --- Fiabilité ---
const n1 = (v: number) => v.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
interface Etape { reactions: number; erreur: number; meilleurQueNaif: number; gain: number; premier: number; couverture: number; alerte: number; contredit: number }
interface Profil { id: string; mode: string; nom: string; groupe: string; detail: string; naif: number; possible: number; etapes: Etape[] }
interface Attaque { ecart: number; naif: number; tours: { tours: number; erreur: number; premier: number }[] }
const R = resultats as unknown as { nb: number; profils: Profil[]; attaques: Attaque[] };

function mini(p: Profil): string {
  const W = 150;
  const HT = 76;
  const X = (r: number) => 6 + (r / 5) * (W - 12);
  const Y = (v: number) => HT - 8 - (v / 22) * (HT - 16);
  const fin = p.etapes[p.etapes.length - 1];
  const d = fin.erreur - p.naif;
  const mot = Math.abs(d) < 0.75 ? "équivalent" : d < 0 ? "mieux" : "moins bien";
  return `<figure><figcaption>${x(p.nom)}</figcaption><svg viewBox="0 0 ${W} ${HT}" role="img" aria-label="${x(p.nom)} : erreur ${n1(fin.erreur)} après 5 réactions, contre ${n1(p.naif)} pour l'hypothèse naïve"><line x1="6" x2="${W - 6}" y1="${Y(0)}" y2="${Y(0)}" class="grille"/><line x1="6" x2="${W - 6}" y1="${Y(p.naif)}" y2="${Y(p.naif)}" class="ref"/><polyline points="${p.etapes.map((e) => `${X(e.reactions)},${Y(e.erreur)}`).join(" ")}"/>${p.etapes.map((e) => `<circle cx="${X(e.reactions)}" cy="${Y(e.erreur)}" r="${e.reactions === 5 ? 4 : 2.2}"><title>${e.reactions} réactions : ${n1(e.erreur)}</title></circle>`).join("")}</svg><p><b>${n1(fin.erreur)}</b> contre ${n1(p.naif)}, ${mot}</p><small>${x(p.detail)}</small></figure>`;
}

export function preuves(): string {
  const l = R.profils.filter((p) => p.mode === "deux");
  const ct = R.profils.filter((p) => p.mode === "contre");
  const v = l.find((p) => p.id === "varie")!;
  const vc = ct.find((p) => p.id === "varie")!;
  const d = ct.find((p) => p.id === "double")!;
  const m = l.find((p) => p.id === "menteur")!;
  const pr = l.find((p) => p.id === "proche")!;
  const e = (p: Profil, n: number) => p.etapes.find((q) => q.reactions === n)!;
  const att = R.attaques.find((a) => a.ecart === 4)!;
  const groupe = (g: string, t: string) => `<h3>${t}</h3><div class="minis">${l.filter((p) => p.groupe === g).map(mini).join("")}</div>`;
  return `
  <h2>Utile face à quelqu'un de sincère, nuisible face à un menteur</h2>
  <p class="alerte">Simulations, pas de vraies négociations : ${nb(R.nb)} négociations fictives par profil.</p>
  <p>Avec un interlocuteur sincère, l'erreur sur ses priorités passe de ${n1(v.naif)} points (hypothèse naïve) à ${n1(e(v, 1).erreur)} après une réaction, ${n1(e(v, 2).erreur)} après deux, ${n1(e(v, 3).erreur)} après trois et ${n1(e(v, 5).erreur)} après cinq. À valeur égale pour vous, l'accord proposé vaut alors ${n1(e(v, 5).gain)} points de plus pour lui, sur ${n1(v.possible)} possibles.</p>
  <p>Si tout compte presque autant pour lui, l'outil n'apporte presque rien : erreur de ${n1(e(pr, 2).erreur)} après deux réactions et ${n1(e(pr, 5).erreur)} après cinq, contre ${n1(pr.naif)} pour l'hypothèse naïve.</p>
  <p>S'il joue de fausses priorités avec constance, l'outil le croit : erreur de ${n1(e(m, 5).erreur)} points, pire que de ne rien estimer. S'il ment pareil dans ses demandes, rien ne le détecte.</p>
  <p>Noter ses contre-offres aide : après deux tours, l'erreur passe de ${n1(e(v, 2).erreur)} à ${n1(e(vc, 2).erreur)} avec quelqu'un de sincère. S'il ne ment que dans ses choix, la contradiction est signalée dans ${nb(100 * e(d, 5).contredit)} % des cas après cinq tours, contre ${nb(100 * e(vc, 5).contredit)} % de fausses alertes.</p>
  <p class="note legende"><i class="t-lui"></i>PARETO, de 0 à 5 réactions <i class="t-ref"></i>Priorités égales. Erreur moyenne par enjeu, en points sur 100 : plus bas, mieux c'est.</p>
  ${groupe("sincere", "Il répond sincèrement")}
  ${groupe("hypothese", "Le modèle se trompe sur lui")}
  ${groupe("trompeur", "Il hésite ou trompe")}
  <h3>Ce que vos offres disent de vous</h3>
  <p>Des offres équivalentes trahissent vos priorités à qui sait qu'elles le sont. Dans le pire cas simulé (il connaît aussi vos bornes), il trouve votre priorité n° 1 dans ${nb(100 * att.tours[0].premier)} % des cas après une série, ${nb(100 * att.tours[1].premier)} % après deux. L'écran client ne dit donc jamais que les offres se valent.</p>
  <h3>Ce que l'outil suppose</h3>
  <ul class="puce"><li>Chaque enjeu compte séparément : pas d'effet croisé, sauf vos contreparties.</li><li>L'autre voit chaque enjeu à l'inverse de vous, sauf si vous indiquez le contraire.</li><li>Sa satisfaction progresse régulièrement entre vos deux bornes.</li><li>La frontière dépend de ses priorités estimées : elle bouge à chaque réaction.</li></ul>`;
}

export function compte(): string {
  if (!calcul) return "";
  const { espace: e, frontiere: f } = calcul;
  const r = etat.projet.reserve;
  let n = 0;
  for (let k = 0; k < e.nb; k++) if (e.x[k] >= r) n++;
  const nd = f.filter((k) => e.x[k] >= r).length;
  return `<b>${nb(n)}</b> accords respectent votre limite. La courbe réunit les <b>${nb(nd)}</b> meilleurs : partout ailleurs, l'un de vous peut gagner sans que l'autre y perde.`;
}

/** La carte, en tableau : les trois offres, puis un échantillon des meilleurs accords au-dessus de la réserve. */
export function tableauCarte(): string {
  if (!calcul) return "";
  const { espace: e, frontiere: f } = calcul, r = etat.projet.reserve;
  const bons = f.filter((k) => e.x[k] >= r), n = Math.min(8, bons.length);
  const choisis = [...new Set(Array.from({ length: n }, (_, i) => bons[Math.round((i * (bons.length - 1)) / Math.max(1, n - 1))]))];
  const ligne = (nom: string, t: M.Termes) => { const v = valeurs(t); return `<tr><th scope="row">${nom}</th><td><b class="moi">${nb(v.moi)}</b></td><td><b class="lui">${nb(v.autre)}</b></td>${e.enjeux.map((j) => `<td>${x(M.ecrire(j, t[j.id]))}</td>`).join("")}</tr>`; };
  return `<table class="accords"><thead><tr><th scope="col">Accord</th><th scope="col">Pour vous</th><th scope="col">Pour l'autre, estimé</th>${e.enjeux.map((j) => `<th scope="col">${x(j.libelle)}</th>`).join("")}</tr></thead><tbody>${etat.lot.map((o, i) => ligne(`Offre ${LETTRES[i]}`, o)).join("")}${choisis.map((k, i) => ligne(`Meilleur ${i + 1}`, M.termesDe(e, k))).join("")}</tbody></table>`;
}

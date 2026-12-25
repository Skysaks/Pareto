import type { Enjeu, Termes, Valeur } from "./types.ts";

/**
 * Tout ce que le client peut voir, et rien d'autre.
 * Ces fonctions ne reçoivent que les termes et les libellés : ni réserve, ni priorités, ni valeur calculée.
 * La non-fuite tient à cette signature, pas à un masquage à l'affichage.
 */
export type Langue = "fr" | "en";
/** Ce que j'ajoute moi-même à la page envoyée. Tout est visible par le client. */
export interface Envoi {
  de?: string;
  /** Où sa réponse arrive. Vide : il copie sa réponse. */
  courriel?: string;
  mot?: string;
  /** AAAA-MM-JJ */
  jusquau?: string;
}
export interface FicheClient {
  langue: Langue;
  titre: string;
  offres: { lettre: string; accroche: string; lignes: { libelle: string; valeur: string }[] }[];
  /** Quatre signes tirés des seules offres montrées : sa réponse dit de quelle série elle parle. */
  reference: string;
  envoi?: Envoi;
}

const MOTS = {
  fr: {
    bas: "au minimum", haut: "au maximum", egal: "Équilibre", formule: "Formule", choix: "Plusieurs formules possibles. Laquelle vous convient le mieux ?", seule: "Notre proposition.",
    valable: "Valable jusqu'au", passee: "Cette date est passée : demandez-nous confirmation avant de vous engager.", prefere: "Celle que je préfère", moins: "Celle qui me convient le moins", aucune: "Aucune ne me convient",
    repondre: "Votre réponse", points: "Points à discuter", mot: "Un commentaire", nom: "Votre nom", envoyer: "Répondre par e-mail", copier: "Copier ma réponse", copie: "Réponse copiée. Collez-la dans un message.", relire: "Voir ma réponse avant de l'envoyer",
    rien: "Cette page n'envoie rien toute seule. Votre réponse ne vous engage pas : elle nous dit par où continuer.", vide: "Choisissez d'abord une formule, ou indiquez un point à discuter.",
    bonjour: "Bonjour,", sujet: "Au sujet de", jePrefere: "Je préfère la formule", jeMoins: "Celle qui me convient le moins :", discuter: "À discuter :", ref: "réf.", imprimer: "Imprimer",
  },
  en: {
    bas: "lowest", haut: "highest", egal: "Balanced", formule: "Option", choix: "Several options are possible. Which one suits you best?", seule: "Our proposal.",
    valable: "Valid until", passee: "This date has passed: please check with us before committing.", prefere: "The one I prefer", moins: "The one that suits me least", aucune: "None of them suits me",
    repondre: "Your reply", points: "Points to discuss", mot: "A comment", nom: "Your name", envoyer: "Reply by e-mail", copier: "Copy my reply", copie: "Reply copied. Paste it into a message.", relire: "See my reply before sending it",
    rien: "This page sends nothing by itself. Your reply does not commit you: it tells us where to go next.", vide: "Pick an option first, or tick a point to discuss.",
    bonjour: "Hello,", sujet: "About", jePrefere: "I prefer option", jeMoins: "The one that suits me least:", discuter: "To discuss:", ref: "ref.", imprimer: "Print",
  },
};
export const mots = (l: Langue) => MOTS[l];

const SYMBOLES = /^[€$£]/;
export function ecrire(e: Pick<Enjeu, "type" | "unite">, v: Valeur, langue: Langue = "fr"): string {
  if (e.type === "choix") return String(v);
  const n = Number(v).toLocaleString(langue === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: 2 });
  if (!e.unite) return n;
  if (langue === "en" && (e.unite === "%" || SYMBOLES.test(e.unite))) return e.unite === "%" ? `${n}%` : `${e.unite[0]}${n}${e.unite.slice(1)}`;
  return e.unite === "%" || SYMBOLES.test(e.unite) ? `${n}\u202f${e.unite}` : `${n}\u00a0${e.unite}`;
}

/** Ordre neutre : par termes, enjeu après enjeu. Il ne dit pas laquelle m'arrange. */
export function ordreNeutre(enjeux: Enjeu[], offres: Termes[]): number[] {
  const cle = (e: Enjeu, v: Valeur) => (e.type === "choix" ? e.domaine.indexOf(v) : Number(v));
  return offres.map((_, i) => i).sort((a, b) => {
    for (const e of enjeux) {
      const d = cle(e, offres[a][e.id]) - cle(e, offres[b][e.id]);
      if (d) return d;
    }
    return a - b;
  });
}

/** Ce qui distingue une offre des autres, en quelques mots, d'après les seuls termes visibles. */
export function accroches(enjeux: Enjeu[], offres: Termes[], langue: Langue = "fr"): string[] {
  const m = MOTS[langue];
  const pris = new Set<string>();
  return offres.map((o, k) => {
    let mieux = { mot: m.egal, id: "", ecart: 0 };
    for (const e of enjeux) {
      const autres = offres.filter((_, i) => i !== k).map((q) => q[e.id]);
      if (!autres.length || pris.has(e.id)) continue;
      let ecart = 0;
      let mot = "";
      if (e.type === "choix") {
        if (!autres.includes(o[e.id])) { ecart = 0.55; mot = `${e.libelle}${langue === "en" ? ":" : " :"} ${o[e.id]}`; }
      } else {
        const v = Number(o[e.id]);
        const bas = Math.min(...autres.map(Number));
        const haut = Math.max(...autres.map(Number));
        if (v < bas) { ecart = (bas - v) / (haut - v); mot = `${e.libelle} ${m.bas}`; }
        else if (v > haut) { ecart = (v - haut) / (v - bas); mot = `${e.libelle} ${m.haut}`; }
      }
      if (ecart > mieux.ecart) mieux = { mot, id: e.id, ecart };
    }
    pris.add(mieux.id);
    return mieux.mot;
  });
}

const SIGNES = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
/** Empreinte courte (FNV-1a) des offres, dans l'ordre montré. Le client a déjà tout sous les yeux : elle ne lui apprend rien. */
export function reference(enjeux: Enjeu[], offres: Termes[]): string {
  let h = 0x811c9dc5;
  for (const c of JSON.stringify(offres.map((o) => enjeux.map((e) => [e.id, o[e.id]])))) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return [0, 5, 10, 15].map((d) => SIGNES[(h >>> d) & 31]).join("");
}

export function ficheClient(titre: string, enjeux: Enjeu[], offres: Termes[], langue: Langue = "fr", envoi?: Envoi): FicheClient {
  const noms = accroches(enjeux, offres, langue);
  return {
    reference: reference(enjeux, offres),
    ...(envoi ? { envoi } : {}),
    langue,
    titre,
    offres: offres.map((o, i) => ({
      lettre: String.fromCharCode(65 + i),
      accroche: noms[i],
      lignes: enjeux.map((e) => ({ libelle: e.libelle, valeur: ecrire(e, o[e.id], langue) })),
    })),
  };
}

const ECHAPPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const echapper = (s: string) => s.replace(/[&<>"']/g, (c) => ECHAPPE[c]);

/** Une réponse collée : la formule préférée, celle qui convient le moins, les enjeux à discuter (rangs). */
export interface Reponse { reference: string; preferee?: number; ecartee?: number; aucune?: true; points: number[] }
/** Lit la ligne « [réf. X7K2 B>A ?2,3] », où qu'elle soit dans le message, même cité ou coupé en fin de ligne. */
export function lireReponse(texte: string): Reponse | null {
  const m = /\[r[ée]f\.\s*([2-9A-Z]{4})\s+([A-C0-])(?:>([A-C]))?(?:[\s>]+\?(\d+(?:,\d+)*))?\s*\]/iu.exec(texte);
  if (!m) return null;
  const rang = (l?: string) => (l && /[A-C]/i.test(l) ? l.toUpperCase().charCodeAt(0) - 65 : undefined), [p, e] = [rang(m[2]), rang(m[3])];
  return { reference: m[1].toUpperCase(), ...(p !== undefined ? { preferee: p } : {}), ...(e !== undefined && e !== p ? { ecartee: e } : {}), ...(m[2] === "0" ? { aucune: true as const } : {}), points: (m[4] ?? "").split(",").filter(Boolean).map((q) => Number(q) - 1) };
}

/**
 * Le seul programme de la page envoyée. Il assemble la réponse et la montre ; il ne peut joindre aucune adresse (CSP).
 * Son empreinte est inscrite dans la page : toute modification oblige à la recalculer (un test le vérifie).
 */
export const SCRIPT_CLIENT = `(function(){
var d=document,b=d.body.dataset,q=function(s){return d.querySelector(s)},l=function(s){return [].slice.call(d.querySelectorAll(s))};
l("[data-js]").forEach(function(x){x.hidden=false});
if(b.jusquau&&new Date(b.jusquau+"T23:59:59")<new Date())q("#passee").hidden=false;
function lire(){
var p=q("input[name=p]:checked"),m=q("input[name=m]:checked"),pts=l("input[name=d]:checked"),mot=q("#mot").value.trim(),nom=q("#nom").value.trim();
if(m&&p&&m.value===p.value)m=null;
if(!p&&!m&&!pts.length&&!mot)return "";
var t=[b.bonjour,"",b.sujet+" "+q("h1").textContent+b.deux];
if(p)t.push("- "+(p.value==="0"?b.aucune:b.prefere+" "+p.value)+".");
if(m)t.push("- "+b.moins+" "+m.value+".");
if(pts.length)t.push("- "+b.discuter+" "+pts.map(function(x){return x.dataset.nom}).join(", ")+".");
if(mot)t.push("",mot);
if(nom)t.push("",nom);
t.push("","["+b.ref+" "+b.reference+" "+(p?p.value:"-")+(m?">"+m.value:"")+(pts.length?" ?"+pts.map(function(x){return x.value}).join(","):"")+"]");
return t.join("\\n");
}
function dire(x){q("#dit").textContent=x}
function maj(){var t=lire();q("#apercu").textContent=t||b.vide;l("section").forEach(function(s){var i=s.querySelector("input[name=p]");s.classList.toggle("choisie",!!i&&i.checked)});dire("")}
d.addEventListener("input",maj);maj();
d.addEventListener("click",function(e){
var a=e.target.closest("button");if(!a)return;
if(a.id==="imprimer"){print();return}
var t=lire();if(!t){dire(b.vide);return}
if(a.id==="mail"){location.href="mailto:"+encodeURIComponent(b.courriel).replace("%40","@")+"?subject="+encodeURIComponent(q("h1").textContent)+"&body="+encodeURIComponent(t.replace(/\\n/g,"\\r\\n"));return}
var fini=function(){dire(b.copie)},secours=function(){q("details").open=true;var s=getSelection(),r=d.createRange();r.selectNodeContents(q("#apercu"));s.removeAllRanges();s.addRange(r);try{if(d.execCommand("copy"))fini()}catch(x){}};
if(navigator.clipboard)navigator.clipboard.writeText(t).then(fini,secours);else secours();
});
})();`;
export const EMPREINTE = "sha256-zJwYJIdOMbbrJFdhgUopvir8aObWFlCC8sStcuxtQKU=";

/** Page autonome à envoyer au client. Il y répond sans compte ni suivi ; sans programme, elle reste lisible et imprimable. */
export function pageClient(f: FicheClient): string {
  const x = echapper, m = MOTS[f.langue], v = f.envoi ?? {}, plusieurs = f.offres.length > 1;
  const date = v.jusquau && /^\d{4}-\d\d-\d\d$/.test(v.jusquau) ? new Date(`${v.jusquau}T12:00:00`).toLocaleDateString(f.langue === "en" ? "en-GB" : "fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "";
  const d = { reference: f.reference, courriel: v.courriel ?? "", jusquau: date ? v.jusquau! : "", bonjour: m.bonjour, sujet: m.sujet, deux: f.langue === "en" ? ":" : " :", prefere: m.jePrefere, moins: m.jeMoins, aucune: m.aucune, discuter: m.discuter, ref: m.ref, vide: m.vide, copie: m.copie };
  const radio = (nom: string, val: string, texte: string) => `<label data-js hidden><input type="radio" name="${nom}" value="${val}"> ${x(texte)}</label>`;
  return `<!doctype html>
<html lang="${f.langue}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src '${EMPREINTE}'; base-uri 'none'; form-action 'none'">
<title>${x(f.titre)}</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}[hidden]{display:none!important}
body{margin:0 auto;max-width:1304px;padding:clamp(24px,6vw,72px);background:#fff;color:#111;font:1.0625rem/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Segoe UI",Roboto,sans-serif}
h1{margin:0 0 .3em;font-size:clamp(1.75rem,5vw,2.875rem);line-height:1.08;letter-spacing:-.025em;font-weight:600;overflow-wrap:anywhere;text-wrap:balance}
header{margin-bottom:2.4em}p{margin:0 0 .6em;max-width:62ch}.gris{color:#4c4c52}.mot{white-space:pre-line;overflow-wrap:anywhere}#passee{font-weight:600}
main{display:block}.formules{display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))}
section{border:1px solid #dcdce0;border-radius:20px;padding:26px;break-inside:avoid;display:flex;flex-direction:column}section.choisie{border-color:#111;box-shadow:inset 0 0 0 1px #111}
h2{margin:0;font-size:1.5rem;font-weight:600;letter-spacing:-.015em}
h2+div{color:#4c4c52;margin:2px 0 20px;min-height:1.5em;overflow-wrap:anywhere}
dl{margin:0 0 auto}dl div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 16px;padding:11px 0;border-top:1px solid #ececef}
dt{color:#4c4c52}dd{margin:0 0 0 auto;font-weight:600;text-align:right;overflow-wrap:break-word;max-width:100%}
label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer}input[type=radio],input[type=checkbox]{width:20px;height:20px;margin:0;flex:none;accent-color:#111}section label:first-of-type{border-top:1px solid #ececef;margin-top:8px;padding-top:8px;font-weight:600}
#reponse{max-width:640px;margin-top:44px;display:grid;gap:18px}fieldset{border:0;margin:0;padding:0}legend,.champ{font-weight:600;padding:0}.champ{display:block}.points{display:flex;flex-wrap:wrap;gap:0 22px}
textarea,input[type=text]{display:block;width:100%;margin-top:6px;border:1px solid #85858c;border-radius:12px;background:#fff;color:#111;font:inherit;font-weight:400;padding:11px 14px;min-height:46px}
.boutons{display:flex;flex-wrap:wrap;gap:10px}button{min-height:48px;padding:0 22px;border:1px solid #111;border-radius:24px;background:#fff;color:#111;font:inherit;font-weight:600;cursor:pointer}button.noir{background:#111;color:#fff}
:focus-visible{outline:3px solid #0a5cff;outline-offset:3px}summary{min-height:44px;display:flex;align-items:center;cursor:pointer;text-decoration:underline;text-underline-offset:3px}#apercu{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;margin:0;padding:16px;background:#f4f4f6;border-radius:12px}
@media print{body{padding:0}#reponse,section label{display:none!important}section.choisie{border-color:#dcdce0;box-shadow:none}}
</style></head><body${Object.entries(d).map(([k, t]) => ` data-${k}="${x(t)}"`).join("")}>
<header><h1>${x(f.titre)}</h1><p class="gris">${plusieurs ? m.choix : m.seule}</p>${v.mot ? `<p class="mot">${x(v.mot)}</p>` : ""}${v.de ? `<p>${x(v.de)}</p>` : ""}${date ? `<p class="gris">${m.valable} ${date}.</p><p id="passee" hidden>${m.passee}</p>` : ""}</header>
<main><div class="formules">${f.offres.map((o) => `<section><h2>${m.formule} ${x(o.lettre)}</h2><div>${x(o.accroche)}</div><dl>${o.lignes.map((l) => `<div><dt>${x(l.libelle)}</dt><dd>${x(l.valeur)}</dd></div>`).join("")}</dl>${plusieurs ? `${radio("p", o.lettre, m.prefere)}${radio("m", o.lettre, m.moins)}` : ""}</section>`).join("")}</div>
<div id="reponse" data-js hidden><h2>${m.repondre}</h2>
${plusieurs ? `<label><input type="radio" name="p" value="0"> ${m.aucune}</label>` : ""}
<fieldset><legend>${m.points}</legend><div class="points">${(f.offres[0]?.lignes ?? []).map((l, i) => `<label><input type="checkbox" name="d" value="${i + 1}" data-nom="${x(l.libelle)}"> ${x(l.libelle)}</label>`).join("")}</div></fieldset>
<label class="champ">${m.mot}<textarea id="mot" rows="3" maxlength="1200"></textarea></label>
<label class="champ">${m.nom}<input type="text" id="nom" maxlength="80" autocomplete="name"></label>
<div class="boutons">${v.courriel ? `<button type="button" id="mail" class="noir">${m.envoyer}</button>` : ""}<button type="button" id="copier"${v.courriel ? "" : ' class="noir"'}>${m.copier}</button><button type="button" id="imprimer">${m.imprimer}</button></div>
<p id="dit" role="status"></p>
<details><summary>${m.relire}</summary><pre id="apercu"></pre></details>
<p class="gris">${m.rien}</p></div></main>
<script>${SCRIPT_CLIENT}</script>
</body></html>
`;
}

import { echapper as x, ecrire, type Bareme, type Condition, type Enjeu, type Mouvement, type Palier, type Replique, type Termes, type Valeur } from "./moteur/index.ts";

/** La fiche de préparation, confidentielle : ce qu'on relit dans le couloir avant d'entrer. Autonome, sans script, prévue pour l'impression. */
export interface Preparation {
  titre: string;
  role: "vendeur" | "acheteur";
  enjeux: Enjeu[];
  /** Par enjeu : ce que je vise, ma limite, son poids de 0 à 100. */
  lignes: { vise: string; limite: string; poids: number }[];
  reserve: number;
  cible: number;
  /** Accord qui vaut juste la réserve. */
  plancher: Termes | null;
  planB: { termes: Termes; valeur: number } | null;
  contreparties: { si: Record<string, Condition>; alors: Record<string, Condition> }[];
  offres: { termes: Termes; moi: number }[];
  paliers: Palier[];
  repliques: Replique[];
  bareme: Bareme;
  questions: string[];
  /** Ce qu'on croit savoir de lui. Vide avant la première réaction. */
  lui: { libelle: string; milieu: number; bas: number; haut: number }[];
}

export const nb = (v: number, d = 0) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });

/** « prix d'au plus 21 € et durée = 24 mois » */
export function direCondition(enjeux: Enjeu[], c: Record<string, Condition>): string {
  return Object.entries(c).map(([id, v]) => {
    const j = enjeux.find((q) => q.id === id);
    if (!j) return "?";
    const nom = j.libelle.toLowerCase();
    if (typeof v !== "object") return `${nom} = ${ecrire(j, v)}`;
    return [v.min != null ? `${nom} d'au moins ${ecrire(j, v.min)}` : "", v.max != null ? `${nom} d'au plus ${ecrire(j, v.max)}` : ""].filter(Boolean).join(" et ");
  }).join(" et ");
}
export const direMouvement = (m: Mouvement) => `${m.enjeu.libelle.toLowerCase()} : ${ecrire({ ...m.enjeu, unite: m.enjeu.type === "nombre" ? "" : m.enjeu.unite }, m.de)} → ${ecrire(m.enjeu, m.a)}`;
/** « délai de paiement 60 jours » */
const direTerme = (m: Mouvement) => `${m.enjeu.libelle.toLowerCase()} ${ecrire(m.enjeu, m.a)}`;
/** La phrase à dire. Elle pose la condition d'abord, et n'explique pas pourquoi l'échange convient. */
export const direReplique = (r: Replique) => `Si nous convenons de ceci : ${r.contre.map(direTerme).join(" et ")}, alors je peux accepter ceci : ${direTerme(r.demande)}.`;
export const direTermes = (enjeux: Enjeu[], t: Termes) => enjeux.map((j) => `${j.libelle.toLowerCase()} ${ecrire(j, t[j.id])}`).join(", ");

const etape = (v: number) => (v >= 100 ? 0 : v >= 10 ? 1 : 2);
/** Une ligne du barème : le geste, ses points, son équivalent. */
export function direGeste(b: Bareme, i: number): { geste: string; points: string; equivalent: string } {
  const g = b.gestes[i];
  const u = (e: Enjeu, v: Valeur) => ecrire(e, v);
  return {
    geste: g.pas !== null ? `${g.enjeu.libelle} : ${u(g.enjeu, g.pas)}` : `${g.enjeu.libelle} : ${g.a} plutôt que ${g.de}`,
    points: nb(g.points, 1),
    equivalent: g.equivalent === null || !b.reference ? "" : u({ ...b.reference }, Number(g.equivalent.toFixed(etape(g.equivalent)))),
  };
}

/** Les questions à poser, d'abord sur ce qu'on ignore le plus. Aucune ne dévoile une préférence. */
export function questions(enjeux: Enjeu[], incertitude: number[], offresFaites: boolean): string[] {
  const tri = enjeux.map((_, i) => i).sort((a, b) => incertitude[b] - incertitude[a]);
  const nom = (i: number) => enjeux[i].libelle.toLowerCase();
  const l = tri.length > 1 ? [`Entre ${nom(tri[0])} et ${nom(tri[1])}, qu'est-ce qui pèse le plus pour vous ?`] : [];
  if (tri.length > 2) l.push(`S'il fallait bouger sur un seul point, ${nom(tri[2])} serait-il le plus simple de votre côté ?`);
  l.push("Qui d'autre doit valider, et sur quels critères ?", "Que se passe-t-il pour vous si rien n'est signé ce mois-ci ?");
  if (offresFaites) l.push("Qu'est-ce qui vous a fait écarter les autres formules ?");
  return l;
}

export function pageFiche(p: Preparation, date: string): string {
  const e = p.enjeux;
  const dire = (t: Termes) => x(direTermes(e, t));
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Préparation confidentielle : ${x(p.titre)}</title>
<style>
:root{color-scheme:light}*{box-sizing:border-box}
body{margin:0 auto;max-width:860px;padding:clamp(20px,5vw,56px);background:#fff;color:#111;font:15px/1.5 -apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Segoe UI",Roboto,sans-serif;font-variant-numeric:tabular-nums}
.conf{display:inline-block;background:#111;color:#fff;font-size:12px;font-weight:600;padding:3px 10px;border-radius:5px}
h1{margin:.5em 0 .1em;font-size:30px;line-height:1.12;letter-spacing:-.022em;font-weight:600;overflow-wrap:anywhere}
h2{margin:30px 0 8px;font-size:18px;font-weight:600;letter-spacing:-.01em}
p{margin:0 0 8px}.gris,small{color:#5d5d62}
.trio{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0 6px}.trio div{border-top:3px solid #0a5cff;padding-top:8px}.trio div:first-child{border-color:#111}.trio div:last-child{border-color:#f0561d}
.trio b{display:block;font-size:28px;font-weight:600;letter-spacing:-.02em;line-height:1.15}
table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:7px 10px 7px 0;border-top:1px solid #e2e2e6;vertical-align:top;overflow-wrap:anywhere}th{font-weight:500;color:#5d5d62;font-size:13px;border:0}td.n,th.n{text-align:right;padding-right:0;white-space:nowrap}
ol,ul{margin:0;padding-left:20px}li{margin:5px 0}section{break-inside:avoid}
.notes{height:130px;border:1px solid #d5d5da;border-radius:10px}
@media print{body{padding:0;font-size:12.5px}h2{margin-top:20px}@page{margin:14mm}}
</style></head><body>
<span class="conf">Confidentiel, à garder pour vous</span>
<h1>${x(p.titre)}</h1><p class="gris">${p.role === "vendeur" ? "Vous vendez" : "Vous achetez"}. Préparé le ${x(date)}. Valeurs de 0 (toutes vos limites) à 100 (tous vos objectifs).</p>
<div class="trio"><div><small>Vous partez sous</small><b>${nb(p.reserve)}</b></div><div><small>Vous visez</small><b>${nb(p.cible)}</b></div><div><small>Votre plan B vaut</small><b>${p.planB ? nb(p.planB.valeur) : "?"}</b></div></div>
${p.plancher ? `<p>Le pire que vous signeriez, par exemple : <b>${dire(p.plancher)}</b>.</p>` : ""}
<p>${p.planB ? `Sans accord ici, vous avez : ${dire(p.planB.termes)}.${p.planB.valeur > p.reserve + 0.5 ? " <b>Il vaut plus que votre réserve : relevez-la.</b>" : ""}` : `Plan B non renseigné. <b>Écrivez ce que vous ferez sans accord</b> : c'est ce qui fixe votre vraie limite.`}</p>
<section><h2>Ce que vous négociez</h2><table><tr><th>Enjeu</th><th>Objectif</th><th>Limite</th><th class="n">Poids</th></tr>${e.map((j, i) => `<tr><td>${x(j.libelle)}</td><td>${x(p.lignes[i].vise)}</td><td>${x(p.lignes[i].limite)}</td><td class="n">${nb(p.lignes[i].poids)} %</td></tr>`).join("")}</table></section>
${p.offres.length ? `<section><h2>Vos offres d'ouverture</h2><table><tr><th></th>${p.offres.map((_, k) => `<th>Offre ${"ABC"[k]}</th>`).join("")}</tr>${e.map((j) => `<tr><td>${x(j.libelle)}</td>${p.offres.map((o) => `<td>${x(ecrire(j, o.termes[j.id]))}</td>`).join("")}</tr>`).join("")}<tr><td><b>Pour vous</b></td>${p.offres.map((o) => `<td><b>${nb(o.moi)}</b></td>`).join("")}</tr></table><p class="gris">Ne dites jamais qu'elles se valent pour vous.</p></section>` : ""}
<section><h2>Si vous devez céder, dans cet ordre</h2><ol>${p.paliers.map((q, i) => `<li><b>${nb(q.moi)}</b> ${i ? x(q.changements.map(direMouvement).join(", ")) : `Ouverture : ${dire(q.termes)}`}${i === p.paliers.length - 1 && i ? " <b>Dernier palier.</b>" : ""}</li>`).join("")}</ol><p class="gris">Chaque palier se paie : demandez quelque chose en échange avant de l'annoncer.</p></section>
${p.repliques.length ? `<section><h2>S'il demande, demandez</h2><table><tr><th>S'il demande</th><th>Demandez en échange</th></tr>${p.repliques.map((r) => `<tr><td>${x(direMouvement(r.demande))}</td><td>${r.contre.length ? `<b>${x(r.contre.map(direMouvement).join(", et "))}</b>` : "Rien ne le compense dans vos limites : refusez, ou cédez en connaissance de cause."}</td></tr>`).join("")}</table></section>` : ""}
<section><h2>Ce que vaut chaque geste, pour vous</h2><table><tr><th>Geste</th><th class="n">Points</th>${p.bareme.reference ? `<th class="n">Soit, en ${x(p.bareme.reference.libelle.toLowerCase())}</th>` : ""}</tr>${p.bareme.gestes.map((_, i) => { const g = direGeste(p.bareme, i); return `<tr><td>${x(g.geste)}</td><td class="n">${g.points}</td>${p.bareme.reference ? `<td class="n">${x(g.equivalent)}</td>` : ""}</tr>`; }).join("")}</table></section>
${p.contreparties.length ? `<section><h2>Vos règles</h2><ul>${p.contreparties.map((c) => `<li>Si ${x(direCondition(e, c.si))}, alors ${x(direCondition(e, c.alors))}.</li>`).join("")}</ul></section>` : ""}
${p.lui.length ? `<section><h2>Ce qui semble compter pour lui</h2><table>${p.lui.map((l) => `<tr><td>${x(l.libelle)}</td><td class="n">${nb(l.milieu)} % <small>(${nb(l.bas)} à ${nb(l.haut)})</small></td></tr>`).join("")}</table><p class="gris">Estimation tirée de ses réactions, à vérifier en lui posant la question.</p></section>` : ""}
<section><h2>À lui demander</h2><ul>${p.questions.map((q) => `<li>${x(q)}</li>`).join("")}</ul></section>
<section><h2>Notes</h2><div class="notes"></div></section>
</body></html>
`;
}

/** Écrit RESULTATS.md, les chiffres des README et les fichiers d'exemple à partir des données. --check : échoue s'ils ne sont pas à jour. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { EXEMPLES } from "../src/exemples.ts";
import { espace } from "../src/moteur/index.ts";
import { MOI, versNego } from "../src/projet.ts";

const url = (p: string) => new URL(`../${p}`, import.meta.url);
const controle = process.argv.includes("--check");
function ecrire(p: string, contenu: string): void {
  if (!controle) { writeFileSync(url(p), contenu); return; }
  if (!existsSync(url(p)) || readFileSync(url(p), "utf8") !== contenu) { console.error(`✗ ${p} n'est pas à jour : npm run publier`); process.exitCode = 1; }
}
const R = JSON.parse(readFileSync(url("simulation/resultats.json"), "utf8"));
const EN: Record<string, string> = {
  varie: "Sincere, varied priorities", contraste: "Sincere, one dominant priority", proche: "Sincere, near-equal priorities", courbes: "Uneven satisfaction (model is wrong)",
  sens: "One issue misread (model is wrong)", hesitant: "Hesitant, 1 reply in 3 random", hasard: "Purely random", prix: "Always picks the best price", menteur: "Consistent liar",
};
const f = (v: number, en: boolean, d = 1) => v.toLocaleString(en ? "en-GB" : "fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (v: number, en: boolean) => `${Math.round(100 * v)}${en ? "" : " "}%`;
const etape = (p: any, n: number) => p.etapes.find((e: any) => e.reactions === n);
const deux = R.profils.filter((p: any) => p.mode === "deux");
const seule = R.profils.filter((p: any) => p.mode === "preferee");

const erreurs = (l: any[], en: boolean) => [
  en ? "| Simulated counterpart | Naive | 1 | 2 | 3 | 5 reactions | Beats naive at 5 |" : "| Interlocuteur simulé | Naïf | 1 | 2 | 3 | 5 réactions | Bat le naïf à 5 |",
  "|---|--:|--:|--:|--:|--:|--:|",
  ...l.map((p) => `| ${en ? EN[p.id] : p.nom} | ${f(p.naif, en)} | ${[1, 2, 3, 5].map((n) => f(etape(p, n).erreur, en)).join(" | ")} | ${pc(etape(p, 5).meilleurQueNaif, en)} |`),
].join("\n");
const gains = (l: any[], en: boolean) => [
  en ? "| Simulated counterpart | 1 | 2 | 3 | 5 reactions | Maximum possible |" : "| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Maximum possible |",
  "|---|--:|--:|--:|--:|--:|",
  ...l.map((p) => `| ${en ? EN[p.id] : p.nom} | ${[1, 2, 3, 5].map((n) => `${etape(p, n).gain >= 0 ? "+" : "−"}${f(Math.abs(etape(p, n).gain), en)}`).join(" | ")} | +${f(p.possible, en)} |`),
].join("\n");
const fuite = (en: boolean) => [
  en ? "| Allowed spread | Naive | 1 set | 2 sets | 3 sets | Top priority found, 1 / 2 sets |" : "| Écart toléré | Naïf | 1 série | 2 séries | 3 séries | Priorité n° 1 trouvée, 1 / 2 séries |",
  "|---|--:|--:|--:|--:|--:|",
  ...R.attaques.map((a: any) => `| ${a.ecart} points | ${f(a.naif, en)} | ${a.tours.map((t: any) => f(t.erreur, en)).join(" | ")} | ${pc(a.tours[0].premier, en)} / ${pc(a.tours[1].premier, en)} |`),
].join("\n");

ecrire("simulation/RESULTATS.md", `# Résultats des simulations

> **Simulations, pas de vraies négociations.** ${R.nb} négociations fictives par ligne, cinq enjeux, graine ${R.graine}. Fichier généré par \`npm run publier\` à partir de \`resultats.json\`.

Chaque négociation reprend un des trois exemples avec mes priorités tirées au sort. L'interlocuteur a des priorités connues du simulateur, cachées au moteur. L'erreur est l'écart absolu moyen par enjeu entre priorité estimée et priorité réelle, en points sur 100. Naïf : tous les enjeux comptent autant.

## Erreur d'estimation, préférée et écartée indiquées

${erreurs(deux, false)}

## Erreur d'estimation, préférée seule

${erreurs(seule, false)}

## Ce que l'autre y gagne, à valeur égale pour moi

Valeur réelle pour lui du meilleur accord proposé selon l'estimation, moins celle du même calcul avec des priorités égales. En points sur 100. Un nombre négatif veut dire que l'estimation a fait du tort.

${gains(deux, false)}

## L'incertitude affichée est-elle honnête ?

Part des vraies priorités qui tombent dans l'intervalle affiché. L'idéal est 80 %.

| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Largeur à 5 |
|---|--:|--:|--:|--:|--:|
${deux.map((p: any) => `| ${p.nom} | ${[1, 2, 3, 5].map((n) => pc(etape(p, n).couverture, false)).join(" | ")} | ${f(etape(p, 5).largeur, false, 0)} points |`).join("\n")}

## L'alerte « pas mieux que le hasard » sert-elle ?

Part des négociations où elle s'affiche. Elle devrait être rare face à un interlocuteur sincère, fréquente face au hasard.

| Interlocuteur simulé | 2 | 3 | 5 réactions |
|---|--:|--:|--:|
${deux.map((p: any) => `| ${p.nom} | ${[2, 3, 5].map((n) => pc(etape(p, n).alerte, false)).join(" | ")} |`).join("\n")}

## Ce que mes offres révèlent de moi

Un interlocuteur sait que mes offres se valent pour moi et connaît mes bornes. Il en déduit mes priorités. Erreur moyenne par enjeu, en points sur 100 : plus elle est basse, plus je suis à découvert.

${fuite(false)}

## Marges d'erreur

Demi-largeur de l'intervalle à 95 % sur l'erreur moyenne après 5 réactions : au plus ${f(Math.max(...R.profils.map((p: any) => etape(p, 5).marge)), false, 2)} point. Toutes les valeurs sont dans \`resultats.json\`.
`);

const P = Object.fromEntries(deux.map((p: any) => [p.id, p]));
const a4 = R.attaques.find((a: any) => a.ecart === 4);
const marche = (en: boolean) => {
  const v = P.varie; const c = P.contraste; const n = (x: number) => f(x, en);
  return en ? [
    `- With a sincere counterpart, the error drops from ${n(v.naif)} to ${n(etape(v, 1).erreur)} after one reaction and ${n(etape(v, 5).erreur)} after five. The estimate beats the naive one in ${pc(etape(v, 5).meilleurQueNaif, en)} of cases. An average gain is expected here, since simulator and model share the same assumptions: the size of the gain is the useful information.`,
    `- At equal value for me, the best deal is worth ${n(etape(v, 2).gain)} more points to them after two reactions, out of ${n(v.possible)} possible. With a dominant priority: ${n(etape(c, 2).gain)} out of ${n(c.possible)}.`,
    `- With irregular satisfaction, which the model does not expect, the error still falls to ${n(etape(P.courbes, 5).erreur)}.`,
  ].join("\n") : [
    `- Avec un interlocuteur sincère, l'erreur passe de ${n(v.naif)} à ${n(etape(v, 1).erreur)} après une réaction et ${n(etape(v, 5).erreur)} après cinq. L'estimation bat l'hypothèse naïve dans ${pc(etape(v, 5).meilleurQueNaif, en)} des cas. Gagner en moyenne est attendu ici, puisque simulateur et modèle partagent les mêmes hypothèses : c'est l'ampleur du gain qui informe.`,
    `- À valeur égale pour moi, le meilleur accord vaut ${n(etape(v, 2).gain)} points de plus pour lui après deux réactions, sur ${n(v.possible)} possibles. Avec une priorité dominante : ${n(etape(c, 2).gain)} sur ${n(c.possible)}.`,
    `- Quand sa satisfaction progresse irrégulièrement, ce que le modèle n'attend pas, l'erreur descend quand même à ${n(etape(P.courbes, 5).erreur)}.`,
  ].join("\n");
};
const echecs = (en: boolean) => {
  const n = (x: number) => f(x, en); const cinq = (k: string) => etape(P[k], 5);
  return en ? [
    `- **Consistent liar.** The tool believes them. Error of ${n(cinq("menteur").erreur)} against ${n(P.menteur.naif)}, and ${n(-cinq("menteur").gain)} points lost for the other side. Nothing in the tool detects it.`,
    `- **Always the best price.** Someone who picks on price out of tactics or habit pushes the estimate to ${n(cinq("prix").erreur)}, worse than naive.`,
    `- **Near-equal priorities.** The naive guess is already right (${n(P.proche.naif)}). The estimate sees contrasts that do not exist and does slightly worse (${n(cinq("proche").erreur)}).`,
    `- **Random reactions.** The error rises to ${n(cinq("hasard").erreur)}. The model widens its uncertainty, but not enough.`,
    `- **The coherence alert is weak.** After five reactions it shows for ${pc(cinq("hasard").alerte, en)} of random counterparts, but also ${pc(cinq("varie").alerte, en)} of sincere ones, and only ${pc(cinq("menteur").alerte, en)} of liars.`,
    `- **The displayed uncertainty is too narrow when one priority dominates.** The "80%" interval then holds the truth ${pc(cinq("contraste").couverture, en)} of the time, against ${pc(cinq("varie").couverture, en)} in the favourable case.`,
  ].join("\n") : [
    `- **Menteur constant.** L'outil le croit. Erreur de ${n(cinq("menteur").erreur)} contre ${n(P.menteur.naif)}, et ${n(-cinq("menteur").gain)} points perdus pour l'autre. Rien dans l'outil ne le détecte.`,
    `- **Tout sur le prix.** Quelqu'un qui choisit au prix par tactique ou par habitude pousse l'estimation à ${n(cinq("prix").erreur)}, pire que le naïf.`,
    `- **Priorités presque égales.** L'hypothèse naïve est déjà juste (${n(P.proche.naif)}). L'estimation voit des contrastes qui n'existent pas et fait un peu moins bien (${n(cinq("proche").erreur)}).`,
    `- **Réactions au hasard.** L'erreur monte à ${n(cinq("hasard").erreur)}. Le modèle élargit son incertitude, mais pas assez.`,
    `- **L'alerte de cohérence est faible.** Après cinq réactions, elle s'affiche pour ${pc(cinq("hasard").alerte, en)} des interlocuteurs au hasard, mais aussi pour ${pc(cinq("varie").alerte, en)} des sincères, et seulement ${pc(cinq("menteur").alerte, en)} des menteurs.`,
    `- **L'incertitude affichée est trop étroite quand une priorité domine.** L'intervalle dit « à 80 % » contient alors la vérité ${pc(cinq("contraste").couverture, en)} du temps, contre ${pc(cinq("varie").couverture, en)} dans le cas favorable.`,
  ].join("\n");
};
const lecture = (en: boolean) => en
  ? `With a 4-point spread, one set reveals little: the error stays close to naive, even though the top priority is found ${pc(a4.tours[0].premier, en)} of the time against 20% by chance. Two sets are almost enough to reveal everything.`
  : `Avec 4 points d'écart, une série en dit peu : l'erreur reste proche du naïf, même si la priorité n° 1 est trouvée ${pc(a4.tours[0].premier, en)} du temps, contre 20 % au hasard. Deux séries suffisent presque à tout révéler.`;

for (const [fichier, en] of [["README.md", false], ["README.en.md", true]] as const) {
  let t = readFileSync(url(fichier), "utf8");
  const pose = (nom: string, v: string) => {
    const re = new RegExp(`(<!-- ${nom} -->)[\\s\\S]*?(<!-- /${nom} -->)`);
    if (!re.test(t)) throw new Error(`${fichier} : repère ${nom} absent`);
    t = t.replace(re, (_, a, b) => `${a}\n${v}\n${b}`);
  };
  pose("erreurs", erreurs(deux, en));
  pose("gains", gains(deux.filter((p: any) => ["varie", "proche", "hesitant", "menteur"].includes(p.id)), en));
  pose("fuite", fuite(en));
  pose("fuite-lecture", lecture(en));
  pose("marche", marche(en));
  pose("echecs", echecs(en));
  ecrire(fichier, t);
}
mkdirSync(url("exemples/"), { recursive: true });
for (const [k, { projet: p }] of Object.entries(EXEMPLES)) {
  const { niveaux } = espace(versNego(p), MOI, Object.fromEntries(p.enjeux.map((e) => [e.id, e.pas])));
  ecrire(`exemples/${k}.nego.json`, JSON.stringify(versNego(p, { niveaux }), null, 2) + "\n");
}
if (!process.exitCode) console.log("✓ RESULTATS.md, README et exemples à jour");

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
  sens: "One issue misread (model is wrong)", hesitant: "Hesitant, 1 reply in 3 random", hasard: "Purely random", prix: "Always picks the best price", menteur: "Consistent liar", double: "Lies in choices only",
};
const f = (v: number, en: boolean, d = 1) => v.toLocaleString(en ? "en-GB" : "fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const pc = (v: number, en: boolean) => `${Math.round(100 * v)}${en ? "" : " "}%`;
const etape = (p: any, n: number) => p.etapes.find((e: any) => e.reactions === n);
const deux = R.profils.filter((p: any) => p.mode === "deux");
const seule = R.profils.filter((p: any) => p.mode === "preferee");
const contre = R.profils.filter((p: any) => p.mode === "contre");
const demandes = R.profils.filter((p: any) => p.mode === "demandes");
const du = (l: any[], id: string) => l.find((p: any) => p.id === id);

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
/** Ce qu'apporte la contre-offre, et ce que la comparaison choix / demandes détecte. */
const apport = (en: boolean) => [
  en ? "| Simulated counterpart | Choices, 2 rounds | + counter-offers, 2 rounds | Choices, 5 rounds | + counter-offers, 5 rounds | Contradiction flagged, 3 / 5 rounds |" : "| Interlocuteur simulé | Choix, 2 tours | + contre-offres, 2 tours | Choix, 5 tours | + contre-offres, 5 tours | Contradiction signalée, 3 / 5 tours |",
  "|---|--:|--:|--:|--:|--:|",
  ...contre.map((p: any) => {
    const s = du(deux, p.id) ?? du(deux, "menteur"); // « double » choisit exactement comme le menteur
    return `| ${en ? EN[p.id] : p.nom} | ${[2, 5].map((n) => `${f(etape(s, n).erreur, en)} | ${f(etape(p, n).erreur, en)}`).join(" | ")} | ${pc(etape(p, 3).contredit, en)} / ${pc(etape(p, 5).contredit, en)} |`;
  }),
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

## Avec les contre-offres de l'autre

À chaque tour, il indique sa préférée et son écartée, puis fait sa propre demande. Une demande sur deux vise un échange, l'autre ancre sur ce qui compte pour lui ; aucune des deux façons n'est celle que suppose le moteur.

${erreurs(contre, false)}

## Contre-offres seules, sans réaction à mes offres

${erreurs(demandes, false)}

## Contradiction entre ses choix et ses demandes

Part des négociations où PARETO signale que les deux ne décrivent pas la même personne. Chez un interlocuteur sincère, c'est une fausse alerte.

| Interlocuteur simulé | 1 | 2 | 3 | 5 tours |
|---|--:|--:|--:|--:|
${contre.map((p: any) => `| ${p.nom} | ${[1, 2, 3, 5].map((n) => pc(etape(p, n).contredit, false)).join(" | ")} |`).join("\n")}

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
    `- **Consistent liar.** The tool believes them. Error of ${n(cinq("menteur").erreur)} against ${n(P.menteur.naif)}, and ${n(-cinq("menteur").gain)} points lost for the other side. Nothing in the tool detects it, unless their counter-offers tell another story.`,
    `- **Always the best price.** Someone who picks on price out of tactics or habit pushes the estimate to ${n(cinq("prix").erreur)}, worse than naive, and to ${n(etape(du(contre, "prix"), 5).erreur)} if their counter-offers do the same.`,
    `- **Near-equal priorities.** The naive guess is already right (${n(P.proche.naif)}), and the tool adds almost nothing: ${n(etape(P.proche, 2).erreur)} after two reactions, ${n(cinq("proche").erreur)} after five, ${n(etape(du(contre, "proche"), 5).erreur)} with counter-offers.`,
    `- **Random reactions.** The error rises to ${n(cinq("hasard").erreur)}. The model widens its uncertainty, but not enough.`,
    `- **The "no better than chance" alert misses a lot.** After five reactions it shows for ${pc(cinq("hasard").alerte, en)} of random counterparts, ${pc(cinq("varie").alerte, en)} of sincere ones and ${pc(cinq("menteur").alerte, en)} of liars.`,
    `- **The displayed uncertainty is too narrow when one priority dominates.** The "80%" interval then holds the truth ${pc(cinq("contraste").couverture, en)} of the time, against ${pc(cinq("varie").couverture, en)} in the favourable case.`,
  ].join("\n") : [
    `- **Menteur constant.** L'outil le croit. Erreur de ${n(cinq("menteur").erreur)} contre ${n(P.menteur.naif)}, et ${n(-cinq("menteur").gain)} points perdus pour l'autre. Rien dans l'outil ne le détecte, sauf si ses contre-offres racontent autre chose.`,
    `- **Tout sur le prix.** Quelqu'un qui choisit au prix par tactique ou par habitude pousse l'estimation à ${n(cinq("prix").erreur)}, pire que le naïf, et à ${n(etape(du(contre, "prix"), 5).erreur)} si ses contre-offres font de même.`,
    `- **Priorités presque égales.** L'hypothèse naïve est déjà juste (${n(P.proche.naif)}) et l'outil n'apporte presque rien : ${n(etape(P.proche, 2).erreur)} après deux réactions, ${n(cinq("proche").erreur)} après cinq, ${n(etape(du(contre, "proche"), 5).erreur)} avec les contre-offres.`,
    `- **Réactions au hasard.** L'erreur monte à ${n(cinq("hasard").erreur)}. Le modèle élargit son incertitude, mais pas assez.`,
    `- **L'alerte « pas mieux que le hasard » en laisse passer beaucoup.** Après cinq réactions, elle s'affiche pour ${pc(cinq("hasard").alerte, en)} des interlocuteurs au hasard, ${pc(cinq("varie").alerte, en)} des sincères et ${pc(cinq("menteur").alerte, en)} des menteurs.`,
    `- **L'incertitude affichée est trop étroite quand une priorité domine.** L'intervalle dit « à 80 % » contient alors la vérité ${pc(cinq("contraste").couverture, en)} du temps, contre ${pc(cinq("varie").couverture, en)} dans le cas favorable.`,
  ].join("\n");
};
const lireApport = (en: boolean) => {
  const n = (x: number) => f(x, en); const c = (id: string, k: number) => etape(du(contre, id), k); const v = P.varie;
  return en ? [
    `- With a sincere counterpart, counter-offers bring the error from ${n(etape(v, 2).erreur)} to ${n(c("varie", 2).erreur)} after two rounds.`,
    `- Someone who hides their priorities when choosing but asks for what they really want is flagged ${pc(c("double", 5).contredit, en)} of the time after five rounds, against ${pc(c("varie", 5).contredit, en)} false alarms with a sincere one.`,
    `- **A liar who lies the same way in both is still invisible** (${pc(c("menteur", 5).contredit, en)}), and more evidence makes it worse: error of ${n(c("menteur", 5).erreur)} against ${n(etape(P.menteur, 5).erreur)} without counter-offers. No computation can tell a consistent lie from different priorities.`,
  ].join("\n") : [
    `- Avec un interlocuteur sincère, les contre-offres ramènent l'erreur de ${n(etape(v, 2).erreur)} à ${n(c("varie", 2).erreur)} après deux tours.`,
    `- Celui qui cache ses priorités quand il choisit mais demande ce qu'il veut vraiment est signalé ${pc(c("double", 5).contredit, en)} du temps après cinq tours, contre ${pc(c("varie", 5).contredit, en)} de fausses alertes avec un sincère.`,
    `- **Le menteur qui ment pareil dans les deux reste invisible** (${pc(c("menteur", 5).contredit, en)}), et plus d'indices aggravent l'erreur : ${n(c("menteur", 5).erreur)} contre ${n(etape(P.menteur, 5).erreur)} sans contre-offre. Aucun calcul ne distingue un mensonge constant de priorités différentes.`,
  ].join("\n");
};
const lecture = (en: boolean) => en
  ? `With a 4-point spread, one set reveals little: the error stays close to naive, even though the top priority is found ${pc(a4.tours[0].premier, en)} of the time against 20% by chance. Two sets are almost enough to reveal everything.`
  : `Avec 4 points d'écart, une série en dit peu : l'erreur reste proche du naïf, même si la priorité n° 1 est trouvée ${pc(a4.tours[0].premier, en)} du temps, contre 20 % au hasard. Deux séries suffisent presque à tout révéler.`;

// Les tableaux complets vivent dans docs/ ; les README n'en gardent que la lecture, bonne et mauvaise.
for (const [fichier, en, complet] of [["docs/METHODE.md", false, true], ["docs/METHOD.en.md", true, true], ["README.md", false, false], ["README.en.md", true, false]] as const) {
  let t = readFileSync(url(fichier), "utf8");
  const pose = (nom: string, v: string) => {
    if (!complet && nom !== "marche" && nom !== "echecs") return;
    const re = new RegExp(`(<!-- ${nom} -->)[\\s\\S]*?(<!-- /${nom} -->)`);
    if (!re.test(t)) throw new Error(`${fichier} : repère ${nom} absent`);
    t = t.replace(re, (_, a, b) => `${a}\n${v}\n${b}`);
  };
  pose("erreurs", erreurs(deux, en));
  pose("gains", gains(deux.filter((p: any) => ["varie", "proche", "hesitant", "menteur"].includes(p.id)), en));
  pose("contre", apport(en));
  pose("contre-lecture", lireApport(en));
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

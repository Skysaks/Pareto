# PARETO — trois offres qui se valent pour vous, différentes pour l'autre

[![CI](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml/badge.svg)](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml)

> **EN** — An offer designer for multi-issue negotiations: three offers of equal value to you, then Bayesian inference of the other side's priorities from their reactions. Pure computation, no AI. Full English version: [README.en.md](README.en.md).

**Démonstration** : [skysaks.github.io/Pareto](https://skysaks.github.io/Pareto/) · fichier autonome : [`dist/pareto.html`](dist/pareto.html) (à télécharger et ouvrir, hors ligne, sans installation).

![PARETO sur ordinateur : la carte des accords, trois offres et leur incertitude](docs/captures/index-bureau.png)

> © 2026 Florian Iglesias — Tous droits réservés. Dépôt public à titre de portfolio uniquement : aucune licence n'est concédée. Voir [LICENSE](LICENSE).

## Le principe

La plupart des calculateurs de négociation raisonnent sur un prix : ma limite, la vôtre, la zone entre les deux. Une vraie négociation porte aussi sur le délai, le volume, la durée, le paiement. Céder sur ce qui me coûte peu et compte beaucoup pour l'autre crée de la valeur, à condition de savoir ce qui compte pour lui.

PARETO applique la méthode MESO (*multiple equivalent simultaneous offers*) : présenter en même temps plusieurs offres équivalentes pour soi. L'autre choisit, et son choix renseigne sur ses priorités.

## Essayer

Trois exemples fictifs sont préremplis : abonnement SaaS, recrutement, prestation. Trois offres s'affichent dès l'ouverture.

1. **Enjeux** : ce que vous visez, ce que vous acceptez au pire, ce qui compte.
2. **Offres** : trois propositions prêtes, ajustables case par case.
3. **Montrer au client** : un écran sans aucune donnée privée. Il touche sa préférée.
4. **Proposer la suite** : même niveau pour vous, mieux ajusté à lui.

| L'écran montré au client | Téléphone |
|---|---|
| ![Trois formules, sans donnée privée](docs/captures/rendez-vous.png) | <img src="docs/captures/index-mobile.png" alt="PARETO sur téléphone" width="260"> |

## La méthode

**Valeur d'un accord.** Somme pondérée : `V = Σ poidsᵢ × utilitéᵢ`, de 0 (toutes mes limites) à 100 (tous mes idéaux). L'importance se règle sur le trajet complet, par exemple « passer de 44 à 62 € », parce qu'un poids n'a pas de sens sans l'écart qu'il mesure.

**Accords possibles.** Le moteur énumère les combinaisons permises par mes limites et mes contreparties, jusqu'à 30 000. Au-delà, il élargit le pas de l'enjeu le plus fin.

**Frontière de Pareto.** Un accord est dominé si un autre fait au moins aussi bien pour les deux et mieux pour l'un. Tri puis balayage unique, vérifié par comparaison de toutes les paires.

**Trois offres.** Parmi les accords à la valeur visée (à l'écart toléré près) et au-dessus de ma réserve, le moteur cherche le trio qui a le plus de chances de contenir une bonne offre pour l'autre, dont le choix apprendra le plus, et qui ne me met pas à la limite partout. Deux offres du trio diffèrent sur au moins deux enjeux, chacun d'un quart de sa plage. Chaque offre est, pour au moins une hypothèse plausible sur l'autre, à 2 points du meilleur accord à ce niveau.

**Déduction bayésienne.** 8 000 hypothèses sur l'autre : ses priorités (loi de Dirichlet uniforme), la netteté de ses choix, sa part de réactions au hasard, sa limite. Chaque réaction repondère ces hypothèses avec un modèle de choix logit :

`P(préfère k) = (1 − h) × exp(U_k / t) / Σ exp(U_j / t) + h / 3`

La part de hasard `h` est estimée elle aussi. Des réactions contradictoires élargissent donc l'incertitude au lieu de créer une fausse certitude. « Aucune ne convient » renseigne sur sa limite.

**La carte.** Deux dimensions, volontairement : il n'y a que deux intérêts à comparer, et la 3D cacherait des points derrière d'autres. La bande orange montre ce qui serait possible si je connaissais ses priorités. Elle rejoint la frontière à mesure que je les apprends.

## Validation

> **Simulations, pas de vraies négociations.** Les interlocuteurs sont des programmes dont on connaît les priorités. Rien ici ne prouve l'efficacité de l'outil face à une personne.

Erreur moyenne par enjeu sur les priorités, en points sur 100. Plus bas, mieux c'est. Naïf : tous les enjeux comptent autant.

<!-- erreurs -->
| Interlocuteur simulé | Naïf | 1 | 2 | 3 | 5 réactions | Bat le naïf à 5 |
|---|--:|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 13,3 | 10,9 | 8,8 | 7,7 | 6,5 | 93 % |
| Sincère, une priorité dominante | 18,8 | 15,8 | 13,0 | 11,2 | 9,4 | 99 % |
| Sincère, priorités presque égales | 5,0 | 5,9 | 6,2 | 6,3 | 6,3 | 35 % |
| Satisfaction irrégulière | 13,0 | 10,9 | 9,1 | 8,1 | 7,1 | 90 % |
| Un enjeu mal compris | 13,1 | 12,3 | 11,1 | 10,5 | 9,9 | 68 % |
| Hésitant | 13,3 | 12,5 | 11,7 | 11,2 | 10,5 | 72 % |
| Au hasard | 13,3 | 14,4 | 15,0 | 15,2 | 15,4 | 31 % |
| Tout sur le prix | 13,3 | 14,3 | 15,7 | 16,9 | 18,7 | 17 % |
| Menteur constant | 13,3 | 16,8 | 18,9 | 20,2 | 21,4 | 1 % |
<!-- /erreurs -->

Ce que l'autre gagne, à valeur égale pour moi, par rapport au calcul naïf :

<!-- gains -->
| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Maximum possible |
|---|--:|--:|--:|--:|--:|
| Sincère, priorités variées | +7,3 | +10,1 | +11,4 | +12,2 | +13,8 |
| Sincère, priorités presque égales | −0,2 | +0,6 | +0,9 | +1,3 | +2,5 |
| Hésitant | +2,3 | +4,0 | +5,2 | +6,9 | +13,8 |
| Menteur constant | −11,7 | −15,9 | −19,4 | −22,3 | +13,8 |
<!-- /gains -->

### Ce qui marche

<!-- marche -->
- Avec un interlocuteur sincère, l'erreur passe de 13,3 à 10,9 après une réaction et 6,5 après cinq. L'estimation bat l'hypothèse naïve dans 93 % des cas. Gagner en moyenne est attendu ici, puisque simulateur et modèle partagent les mêmes hypothèses : c'est l'ampleur du gain qui informe.
- À valeur égale pour moi, le meilleur accord vaut 10,1 points de plus pour lui après deux réactions, sur 13,8 possibles. Avec une priorité dominante : 16,3 sur 22,3.
- Quand sa satisfaction progresse irrégulièrement, ce que le modèle n'attend pas, l'erreur descend quand même à 7,1.
<!-- /marche -->

### Ce qui ne marche pas

<!-- echecs -->
- **Menteur constant.** L'outil le croit. Erreur de 21,4 contre 13,3, et 22,3 points perdus pour l'autre. Rien dans l'outil ne le détecte.
- **Tout sur le prix.** Quelqu'un qui choisit au prix par tactique ou par habitude pousse l'estimation à 18,7, pire que le naïf.
- **Priorités presque égales.** L'hypothèse naïve est déjà juste (5,0). L'estimation voit des contrastes qui n'existent pas et fait un peu moins bien (6,3).
- **Réactions au hasard.** L'erreur monte à 15,4. Le modèle élargit son incertitude, mais pas assez.
- **L'alerte de cohérence est faible.** Après cinq réactions, elle s'affiche pour 69 % des interlocuteurs au hasard, mais aussi pour 25 % des sincères, et seulement 23 % des menteurs.
- **L'incertitude affichée est trop étroite quand une priorité domine.** L'intervalle dit « à 80 % » contient alors la vérité 59 % du temps, contre 84 % dans le cas favorable.
<!-- /echecs -->

## Vos offres parlent aussi de vous

Le mode rendez-vous retire du document la réserve, les priorités et les valeurs calculées. Le test est strict : changer tous les réglages privés en gardant les mêmes offres produit un fichier client **identique à l'octet près**.

Il reste une fuite qu'aucun code ne peut fermer. Des offres équivalentes révèlent les priorités de leur auteur à qui sait qu'elles sont équivalentes. Pire cas simulé, où l'autre connaît aussi mes bornes :

<!-- fuite -->
| Écart toléré | Naïf | 1 série | 2 séries | 3 séries | Priorité n° 1 trouvée, 1 / 2 séries |
|---|--:|--:|--:|--:|--:|
| 2 points | 9,9 | 9,3 | 1,6 | 0,7 | 38 % / 94 % |
| 4 points | 9,9 | 9,4 | 2,3 | 1,2 | 42 % / 94 % |
| 8 points | 9,9 | 9,4 | 3,6 | 2,1 | 46 % / 94 % |
<!-- /fuite -->

<!-- fuite-lecture -->
Avec 4 points d'écart, une série en dit peu : l'erreur reste proche du naïf, même si la priorité n° 1 est trouvée 42 % du temps, contre 20 % au hasard. Deux séries suffisent presque à tout révéler.
<!-- /fuite-lecture -->

D'où deux règles : l'écran client ne dit jamais que les offres se valent, et l'application le rappelle dès la deuxième série. Augmenter l'écart toléré atténue la fuite sans la supprimer.

## Hypothèses et limites

- **Enjeux indépendants.** La valeur est additive. Seules les contreparties (« si paiement mensuel, alors 24 mois minimum ») lient deux enjeux.
- **L'autre veut l'inverse de moi**, enjeu par enjeu, sauf indication contraire. Se tromper là-dessus dégrade nettement l'estimation.
- **Sa satisfaction progresse régulièrement** entre mes deux bornes. Ce qu'il désirerait au-delà est invisible.
- **La frontière est estimée.** Elle dépend de ses priorités supposées et bouge à chaque réaction.
- **Sa limite est une hypothèse** tant qu'il n'a pas refusé un lot entier.
- **Préférer n'est pas accepter.** L'outil ne donne aucune probabilité de signature.
- **Deux parties seulement**, et pas de conseil juridique ou financier.
- **Tests automatiques sur Chromium** (bureau et mobile émulé) ; Safari et Firefox ne sont pas couverts par la CI.
- **Sur un appareil partagé**, la saisie reste dans le stockage local du navigateur. L'appui long pour quitter le mode rendez-vous évite les maladresses, pas la curiosité.

Des expériences avec de vrais négociateurs existent sur la méthode MESO elle-même : Leonardelli, Gu, McRuer, Medvec et Galinsky, « Multiple equivalent simultaneous offers (MESOs) reduce the negotiator dilemma », *Organizational Behavior and Human Decision Processes*, 152, 2019. Elles ne portent pas sur cet outil.

## Format nego/1

PARETO lit et écrit le format commun à MANDAT et DÉBRIEF, sans clé ajoutée. Les trois exemples ont été acceptés par le contrôle de mandat de MANDAT, qui en tire le même nombre d'accords autorisés que PARETO. Les points que le format laisse ouverts, et la lecture retenue : [docs/FORMAT.md](docs/FORMAT.md). L'export contient la réserve : son nom de fichier porte la mention `confidentiel`.

## Construire et tester

Node 22 (voir `.nvmrc`). Aucune dépendance d'exécution ; TypeScript, esbuild et Playwright ne servent qu'au développement.

```bash
npm ci
npm run dev        # http://localhost:5173, reconstruit à chaque modification de src/
npm run build      # src/ → dist/pareto.html (fichier unique, police embarquée)
npm run verify     # aucune ressource externe, budget de taille, aucune donnée personnelle
npm test           # typage, moteur, format, non-fuite, parcours bureau et mobile
npm run simuler    # 1 000 négociations par profil, environ 15 minutes sur 2 cœurs
npm run publier    # chiffres des README et exemples, à partir des résultats
npm run captures   # régénère docs/captures/
```

La CI rejoue tout à chaque push, simulations exceptées : `dist/` et les chiffres publiés doivent correspondre exactement aux sources, sinon elle échoue.

## Structure du dépôt

```
src/
  index.html            gabarit : en-tête, coquille de l'interface, feuilles et point d'entrée
  moteur/               calcul pur : valeur, accords, frontière, offres, inférence, nego/1, fiche client
  projet.ts             de la saisie en langage courant vers nego/1, et retour
  exemples.ts           trois situations fictives
  ui/                   interface, sans framework
  styles/ fonts/        feuilles de style, police Inter (woff2, sous-ensemble latin)
dist/pareto.html        fichier construit, autonome
simulation/             interlocuteurs simulés, mesures, résultats
exemples/               les trois exemples au format nego/1
scripts/                build, vérification, serveur de développement, captures, site GitHub Pages
tests/                  moteur, format, non-fuite, intégrité du build, parcours de bout en bout
docs/                   architecture, format, captures, licence de la police
```

Détail des modules et des calculs : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Sécurité et confidentialité

Tout se calcule dans le navigateur, rien n'est envoyé. Les situations d'exemple sont fictives. Signalement des failles : [SECURITY.md](SECURITY.md).

## Licence

© 2026 Florian Iglesias — Tous droits réservés ([LICENSE](LICENSE)). La police Inter reste sous SIL Open Font License 1.1 ([docs/licences/](docs/licences/)). Contributions : [CONTRIBUTING.md](CONTRIBUTING.md).

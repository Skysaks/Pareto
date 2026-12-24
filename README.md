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
4. **Il propose autre chose ?** Notez sa contre-offre : elle affine l'estimation et se compare à ses choix.
5. **Proposer la suite** : même niveau pour vous, mieux ajusté à lui.

| L'écran montré au client | Téléphone |
|---|---|
| ![Trois formules, sans donnée privée](docs/captures/rendez-vous.png) | <img src="docs/captures/index-mobile.png" alt="PARETO sur téléphone" width="260"> |

## La méthode

**Valeur d'un accord.** Somme pondérée : `V = Σ poidsᵢ × utilitéᵢ`, de 0 (toutes mes limites) à 100 (tous mes idéaux). L'importance se règle sur le trajet complet, par exemple « passer de 44 à 62 € », parce qu'un poids n'a pas de sens sans l'écart qu'il mesure.

**Accords possibles.** Le moteur énumère les combinaisons permises par mes limites et mes contreparties, jusqu'à 30 000. Au-delà, il élargit le pas de l'enjeu le plus fin.

**Frontière de Pareto.** Un accord est dominé si un autre fait au moins aussi bien pour les deux et mieux pour l'un. Tri puis balayage unique, vérifié par comparaison de toutes les paires.

**Trois offres.** Parmi les accords à la valeur visée (à l'écart toléré près) et au-dessus de ma réserve, le moteur cherche le trio qui a le plus de chances de contenir une bonne offre pour l'autre, dont le choix apprendra le plus, et qui ne me met pas à la limite partout. Deux offres du trio diffèrent sur au moins deux enjeux, chacun d'un quart de sa plage. Chaque offre est, pour au moins une hypothèse plausible sur l'autre, à 2 points du meilleur accord à ce niveau.

**Déduction bayésienne.** 8 000 hypothèses sur l'autre : ses priorités (très contrastées, quelconques ou presque égales, à parts égales), la netteté de ses choix, sa part de réactions au hasard, sa limite. Chaque réaction repondère ces hypothèses avec un modèle de choix logit :

`P(préfère k) = (1 − h) × exp(U_k / t) / Σ exp(U_j / t) + h / 3`

La part de hasard `h` est estimée elle aussi. Des réactions contradictoires élargissent donc l'incertitude au lieu de créer une fausse certitude. « Aucune ne convient » renseigne sur sa limite.

**Contre-offres.** Ce que l'autre demande lui-même renseigne aussi. PARETO compare sa demande à une soixantaine d'autres accords qui me coûteraient à peu près autant : pourquoi celui-là ? Même modèle de choix, supposé deux fois moins net.

**Contradictions.** Ses choix et ses demandes sont expliqués ensemble, puis séparément. Si deux séries de priorités sans rapport rendent mieux compte de l'ensemble qu'une seule (au moins deux fois), PARETO le signale et laisse décider à quoi se fier : tout, ses choix, ou ses demandes.

**La carte.** Deux dimensions, volontairement : il n'y a que deux intérêts à comparer, et la 3D cacherait des points derrière d'autres. La bande orange montre ce qui serait possible si je connaissais ses priorités. Elle rejoint la frontière à mesure que je les apprends.

## Validation

> **Simulations, pas de vraies négociations.** Les interlocuteurs sont des programmes dont on connaît les priorités. Rien ici ne prouve l'efficacité de l'outil face à une personne.

Erreur moyenne par enjeu sur les priorités, en points sur 100. Plus bas, mieux c'est. Naïf : tous les enjeux comptent autant.

<!-- erreurs -->
| Interlocuteur simulé | Naïf | 1 | 2 | 3 | 5 réactions | Bat le naïf à 5 |
|---|--:|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 13,3 | 11,1 | 9,1 | 7,9 | 6,7 | 95 % |
| Sincère, une priorité dominante | 18,8 | 16,1 | 13,2 | 11,3 | 9,1 | 99 % |
| Sincère, priorités presque égales | 5,0 | 5,5 | 5,5 | 5,2 | 4,8 | 56 % |
| Satisfaction irrégulière | 13,0 | 11,2 | 9,3 | 8,3 | 7,2 | 92 % |
| Un enjeu mal compris | 13,1 | 12,1 | 11,2 | 10,6 | 10,1 | 68 % |
| Hésitant | 13,3 | 12,6 | 11,8 | 11,3 | 10,6 | 75 % |
| Au hasard | 13,3 | 14,0 | 14,6 | 14,7 | 14,8 | 34 % |
| Tout sur le prix | 13,3 | 14,1 | 15,8 | 17,7 | 20,2 | 14 % |
| Menteur constant | 13,3 | 16,1 | 18,3 | 19,6 | 20,9 | 1 % |
<!-- /erreurs -->

Ce que l'autre gagne, à valeur égale pour moi, par rapport au calcul naïf :

<!-- gains -->
| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Maximum possible |
|---|--:|--:|--:|--:|--:|
| Sincère, priorités variées | +6,9 | +9,9 | +11,0 | +12,2 | +13,8 |
| Sincère, priorités presque égales | −0,1 | +0,5 | +1,0 | +1,5 | +2,5 |
| Hésitant | +2,1 | +4,2 | +5,3 | +7,1 | +13,8 |
| Menteur constant | −10,1 | −15,2 | −18,6 | −20,9 | +13,8 |
<!-- /gains -->

### Ce que changent ses contre-offres

Même mesure d'erreur. À chaque tour, l'interlocuteur réagit aux trois offres, puis fait sa propre demande.

<!-- contre -->
| Interlocuteur simulé | Choix, 2 tours | + contre-offres, 2 tours | Choix, 5 tours | + contre-offres, 5 tours | Contradiction signalée, 3 / 5 tours |
|---|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 9,1 | 6,9 | 6,7 | 5,6 | 2 % / 7 % |
| Sincère, une priorité dominante | 13,2 | 9,4 | 9,1 | 6,5 | 2 % / 6 % |
| Sincère, priorités presque égales | 5,5 | 5,6 | 4,8 | 5,8 | 7 % / 15 % |
| Satisfaction irrégulière | 9,3 | 7,3 | 7,2 | 6,0 | 4 % / 10 % |
| Un enjeu mal compris | 11,2 | 8,9 | 10,1 | 8,3 | 20 % / 28 % |
| Hésitant | 11,8 | 9,2 | 10,6 | 7,2 | 17 % / 28 % |
| Au hasard | 14,6 | 14,6 | 14,8 | 14,6 | 16 % / 17 % |
| Tout sur le prix | 15,8 | 18,4 | 20,2 | 22,1 | 1 % / 2 % |
| Menteur constant | 18,3 | 21,5 | 20,9 | 24,6 | 4 % / 7 % |
| Ment sur ses choix seulement | 18,3 | 14,0 | 20,9 | 13,9 | 80 % / 95 % |
<!-- /contre -->

<!-- contre-lecture -->
- Avec un interlocuteur sincère, les contre-offres ramènent l'erreur de 9,1 à 6,9 après deux tours.
- Celui qui cache ses priorités quand il choisit mais demande ce qu'il veut vraiment est signalé 95 % du temps après cinq tours, contre 7 % de fausses alertes avec un sincère.
- **Le menteur qui ment pareil dans les deux reste invisible** (7 %), et plus d'indices aggravent l'erreur : 24,6 contre 20,9 sans contre-offre. Aucun calcul ne distingue un mensonge constant de priorités différentes.
<!-- /contre-lecture -->

### Ce qui marche

<!-- marche -->
- Avec un interlocuteur sincère, l'erreur passe de 13,3 à 11,1 après une réaction et 6,7 après cinq. L'estimation bat l'hypothèse naïve dans 95 % des cas. Gagner en moyenne est attendu ici, puisque simulateur et modèle partagent les mêmes hypothèses : c'est l'ampleur du gain qui informe.
- À valeur égale pour moi, le meilleur accord vaut 9,9 points de plus pour lui après deux réactions, sur 13,8 possibles. Avec une priorité dominante : 16,2 sur 22,3.
- Quand sa satisfaction progresse irrégulièrement, ce que le modèle n'attend pas, l'erreur descend quand même à 7,2.
<!-- /marche -->

### Ce qui ne marche pas

<!-- echecs -->
- **Menteur constant.** L'outil le croit. Erreur de 20,9 contre 13,3, et 20,9 points perdus pour l'autre. Rien dans l'outil ne le détecte, sauf si ses contre-offres racontent autre chose.
- **Tout sur le prix.** Quelqu'un qui choisit au prix par tactique ou par habitude pousse l'estimation à 20,2, pire que le naïf, et à 22,1 si ses contre-offres font de même.
- **Priorités presque égales.** L'hypothèse naïve est déjà juste (5,0) et l'outil n'apporte presque rien : 5,5 après deux réactions, 4,8 après cinq, 5,8 avec les contre-offres.
- **Réactions au hasard.** L'erreur monte à 14,8. Le modèle élargit son incertitude, mais pas assez.
- **L'alerte « pas mieux que le hasard » en laisse passer beaucoup.** Après cinq réactions, elle s'affiche pour 33 % des interlocuteurs au hasard, 4 % des sincères et 3 % des menteurs.
- **L'incertitude affichée est trop étroite quand une priorité domine.** L'intervalle dit « à 80 % » contient alors la vérité 73 % du temps, contre 89 % dans le cas favorable.
<!-- /echecs -->

## Vos offres parlent aussi de vous

Le mode rendez-vous retire du document la réserve, les priorités et les valeurs calculées. Le test est strict : changer tous les réglages privés en gardant les mêmes offres produit un fichier client **identique à l'octet près**.

Il reste une fuite qu'aucun code ne peut fermer. Des offres équivalentes révèlent les priorités de leur auteur à qui sait qu'elles sont équivalentes. Pire cas simulé, où l'autre connaît aussi mes bornes :

<!-- fuite -->
| Écart toléré | Naïf | 1 série | 2 séries | 3 séries | Priorité n° 1 trouvée, 1 / 2 séries |
|---|--:|--:|--:|--:|--:|
| 2 points | 9,9 | 9,2 | 1,7 | 0,7 | 48 % / 95 % |
| 4 points | 9,9 | 9,2 | 2,5 | 1,1 | 50 % / 94 % |
| 8 points | 9,9 | 9,2 | 3,8 | 2,0 | 54 % / 93 % |
<!-- /fuite -->

<!-- fuite-lecture -->
Avec 4 points d'écart, une série en dit peu : l'erreur reste proche du naïf, même si la priorité n° 1 est trouvée 50 % du temps, contre 20 % au hasard. Deux séries suffisent presque à tout révéler.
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
npm run simuler    # 1 000 négociations par profil, environ une heure sur 2 cœurs
npm run publier    # chiffres des README et exemples, à partir des résultats
npm run captures   # régénère docs/captures/
```

La CI rejoue tout à chaque push, simulations exceptées : `dist/` et les chiffres publiés doivent correspondre exactement aux sources, sinon elle échoue.

## Structure du dépôt

```
src/
  index.html            gabarit : en-tête, coquille de l'interface, feuilles et point d'entrée
  moteur/               calcul pur : valeur, accords, frontière, offres, inférence, contre-offres, nego/1, fiche client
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

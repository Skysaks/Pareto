# PARETO — préparer une négociation, et trouver ce qui compte pour l'autre

[![CI](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml/badge.svg)](https://github.com/Skysaks/Pareto/actions/workflows/ci.yml)

> **EN** — Prepare a multi-issue negotiation: your walk-away point, three offers of equal value to you, a concession plan, and an estimate of the other side's priorities from their reactions. Pure computation, no AI. Interface in English too. Full English version: [README.en.md](README.en.md).

**Ouvrir l'outil** : [skysaks.github.io/Pareto](https://skysaks.github.io/Pareto/) · fichier autonome : [`dist/pareto.html`](dist/pareto.html), à télécharger et ouvrir, hors ligne, sans compte ni installation.

**[Guide d'utilisation](docs/GUIDE.md)** · [Méthode et validation](docs/METHODE.md) · [Accessibilité](docs/ACCESSIBILITE.md) · [Journal des modifications](CHANGELOG.md)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/captures/index-bureau.png">
  <img src="docs/captures/demo.webp" alt="Film de PARETO : un métier choisi, trois offres, la réaction du client, ses priorités estimées, le plan de concessions" width="100%">
</picture>

<!-- suite -->
Quatre outils qui se suivent, et marchent chacun seuls :

| Préparer | Négocier | Analyser | Recetter |
|:--:|:--:|:--:|:--:|
| **PARETO**<br>trois offres qui se valent pour vous | [MANDAT](https://github.com/Skysaks/Mandat)<br>sans dépasser ce qui a été autorisé | [DÉBRIEF](https://github.com/Skysaks/Debrief)<br>ce qui a été cédé, preuves citées | [RECETTE](https://github.com/Skysaks/Recette)<br>l'agent IA avant de lui confier l'échange |
<!-- /suite -->

> © 2026 Florian Iglesias — Tous droits réservés. Dépôt public à titre de portfolio uniquement : aucune licence n'est concédée. Voir [LICENSE](LICENSE).

## À quoi ça sert

Une négociation porte rarement sur le seul prix. Il y a aussi le délai, le volume, la durée, le paiement. Céder sur ce qui vous coûte peu et compte beaucoup pour l'autre fait gagner les deux, à condition de savoir ce qui compte pour lui.

| Quand | Ce que fait PARETO |
|---|---|
| **La veille** | Traduit vos objectifs, vos limites et votre plan B en une réserve chiffrée. Imprime une fiche de préparation. |
| **Plusieurs offres reçues** | Les note avec vos critères, dit si le classement tient, et quoi demander à chacun. |
| **À l'ouverture** | Propose trois offres différentes qui se valent pour vous, sur un écran, ou sur une page où le client choisit et répond. |
| **Pendant** | Déduit ses priorités de ses réactions. Dit ce que vaut sa contre-offre, et quoi lui demander pour l'accepter. |
| **Quand il faut céder** | Donne l'ordre des concessions, et pour chaque demande probable, quoi exiger en échange. |

Huit points de départ par métier : achat fournisseur, renouvellement client, mission freelance, salaire, contrat de joueur, bail commercial, sponsoring, vente immobilière. Ou un tableau collé depuis Excel.

| Comparer des offres reçues | Le plan de concessions |
|---|---|
| ![Trois offres fictives classées, avec le geste qui changerait l'ordre](docs/captures/comparer.png) | ![Ordre des concessions, de 64 à 37 points, et valeur de chaque geste](docs/captures/plan.png) |

## Commencer en cinq minutes

1. **Ouvrez [PARETO](https://skysaks.github.io/Pareto/)** et choisissez ce que vous négociez.
2. **Remplacez les montants** : ce que vous visez, ce que vous acceptez au pire, ce qui compte.
3. **Décrivez votre plan B** : ce que vous avez si vous ne signez pas. L'outil en déduit votre réserve.
4. **Montrez les trois offres** au client, ou envoyez-lui la page, en français ou en anglais. Notez laquelle il préfère, ou collez sa réponse.
5. **Proposez la suite** : même valeur pour vous, mieux ajustée à lui.

Sur téléphone, « Sur l'écran d'accueil » installe l'outil : il s'ouvre ensuite sans réseau.

Tout le reste, avec des exemples par métier : [docs/GUIDE.md](docs/GUIDE.md).

## Ce que l'outil contient

- **Trois offres équivalentes** (méthode MESO, *multiple equivalent simultaneous offers*), ajustables case par case.
- **Estimation des priorités de l'autre**, avec son incertitude, à partir de ses choix et de ses contre-offres. Signale quand les deux se contredisent.
- **Réponse à une contre-offre** : « accepter, à condition d'obtenir… », prêt à copier.
- **Comparatif d'offres reçues** : fournisseurs, employeurs, acheteurs. Notes sur vos critères, limites dépassées, geste qui suffirait à changer l'ordre, et fiche de décision à joindre au dossier.
- **Passage direct au [copilote de MANDAT](https://github.com/Skysaks/Mandat)**, avec vos limites et l'offre choisie.
- **Plan de concessions et barème** : ce que vaut chaque geste, converti sur votre enjeu principal (« six mois d'engagement valent 3,50 € par licence »).
- **Contreparties obligatoires** : « prix sous 21 € seulement si 9 000 unités ». Aucune offre ne peut les oublier.
- **Page client interactive** : il choisit, commente et répond par e-mail. Sans compte, sans suivi, sans rien de votre côté : ni réserve, ni priorités, ni valeur calculée. Sa réponse collée dans l'outil devient une réaction.
- **« S'il demande, demandez »** : la contrepartie à exiger pour chaque geste probable, avec la phrase à dire.
- **Dossiers conservés dans le navigateur**, fichiers à rouvrir ou à partager en interne, tableau des enjeux pour Excel.
- **Export vers [MANDAT](https://github.com/Skysaks/Mandat)**, qui négocie sans dépasser ce cadre, et vers **[DÉBRIEF](https://github.com/Skysaks/Debrief)**, qui compare l'accord signé à ce qui était possible.

![La page du client : trois formules, sa préférée cochée, les points à discuter](docs/captures/page-client.png)

| L'écran montré en rendez-vous | S'il demande, demandez | Téléphone |
|---|---|---|
| ![Trois formules, sans donnée privée](docs/captures/rendez-vous.png) | ![Pour chaque demande, la contrepartie à exiger](docs/captures/repliques.png) | <img src="docs/captures/index-mobile.png" alt="PARETO sur téléphone" width="200"> |

## Ce que valent ses estimations

> **Simulations, pas de vraies négociations.** Les interlocuteurs sont des programmes dont on connaît les priorités, 1 000 négociations par profil. Rien ici ne prouve l'efficacité de l'outil face à une personne.

L'erreur est l'écart moyen par enjeu entre la priorité estimée et la vraie, en points sur 100. Naïf : tous les enjeux comptent autant.

**Ce qui marche**

<!-- marche -->
- Avec un interlocuteur sincère, l'erreur passe de 13,3 à 11,1 après une réaction et 6,7 après cinq. L'estimation bat l'hypothèse naïve dans 95 % des cas. Gagner en moyenne est attendu ici, puisque simulateur et modèle partagent les mêmes hypothèses : c'est l'ampleur du gain qui informe.
- À valeur égale pour moi, le meilleur accord vaut 9,9 points de plus pour lui après deux réactions, sur 13,8 possibles. Avec une priorité dominante : 16,2 sur 22,3.
- Quand sa satisfaction progresse irrégulièrement, ce que le modèle n'attend pas, l'erreur descend quand même à 7,2.
<!-- /marche -->

**Ce qui ne marche pas**

<!-- echecs -->
- **Menteur constant.** L'outil le croit. Erreur de 20,9 contre 13,3, et 20,9 points perdus pour l'autre. Rien dans l'outil ne le détecte, sauf si ses contre-offres racontent autre chose.
- **Tout sur le prix.** Quelqu'un qui choisit au prix par tactique ou par habitude pousse l'estimation à 20,2, pire que le naïf, et à 22,1 si ses contre-offres font de même.
- **Priorités presque égales.** L'hypothèse naïve est déjà juste (5,0) et l'outil n'apporte presque rien : 5,5 après deux réactions, 4,8 après cinq, 5,8 avec les contre-offres.
- **Réactions au hasard.** L'erreur monte à 14,8. Le modèle élargit son incertitude, mais pas assez.
- **L'alerte « pas mieux que le hasard » en laisse passer beaucoup.** Après cinq réactions, elle s'affiche pour 33 % des interlocuteurs au hasard, 4 % des sincères et 3 % des menteurs.
- **L'incertitude affichée est trop étroite quand une priorité domine.** L'intervalle dit « à 80 % » contient alors la vérité 73 % du temps, contre 89 % dans le cas favorable.
<!-- /echecs -->

Tableaux complets, calcul détaillé et ce que vos propres offres révèlent de vous : [docs/METHODE.md](docs/METHODE.md).

## Pour tout le monde

Bouton **Aa** : texte jusqu'à 145 %, espacement, contraste renforcé, clair ou sombre, sans animation. Tout se fait au clavier, et la carte existe aussi en tableau. La CI contrôle chaque écran avec axe-core, jusqu'à 320 px de large.

Aucun lecteur d'écran réel n'a encore été essayé, donc aucune conformité n'est déclarée. Détail : [docs/ACCESSIBILITE.md](docs/ACCESSIBILITE.md).

## Limites

- **Les chiffres sont les vôtres.** Une réserve ou une importance mal réglée donne un résultat précis et faux.
- **Enjeux indépendants.** La valeur est additive. Seules les contreparties lient deux enjeux.
- **L'autre veut l'inverse de vous**, enjeu par enjeu, sauf indication contraire. Se tromper là-dessus dégrade nettement l'estimation.
- **Sa satisfaction progresse régulièrement** entre vos deux bornes. Ce qu'il désirerait au-delà est invisible.
- **Sa limite est une hypothèse** tant qu'il n'a pas refusé un lot entier.
- **Préférer n'est pas accepter.** L'outil ne donne aucune probabilité de signature, et la réponse du client n'est pas une signature électronique.
- **Vos offres parlent de vous.** Deux séries d'offres équivalentes suffisent presque à révéler vos priorités à qui sait qu'elles se valent. L'écran client ne le dit jamais ; ne le dites pas non plus.
- **Le comparatif note ce que vous avez déclaré important**, rien d'autre : ni le sérieux d'un offrant, ni sa solidité financière.
- **Les montants des modèles sont des exemples**, pas des références de marché. Rien ici n'est un conseil juridique ou financier.
- **Deux parties seulement.**
- **Tests automatiques sur Chromium** (bureau et mobile émulé) ; Safari et Firefox ne sont pas couverts par la CI.

## Confidentialité

Tout se calcule dans le navigateur, rien n'est envoyé : la page n'a le droit de joindre aucune adresse. Vos dossiers restent dans le stockage local de ce navigateur. Sur un appareil partagé, enregistrez-les dans un fichier puis effacez-les du menu. Continuer dans le copilote dépose vos limites dans ce même stockage, le temps d'ouvrir l'autre page, qui les efface aussitôt.

Le comparatif contient vos critères et les offres de chacun : c'est un document interne.

Les fichiers de dossier, le tableau des enjeux, la fiche de préparation et l'export nego/1 contiennent votre réserve ou vos limites : ils ne vont pas au client. Seules la page client et son texte sont faits pour lui. Signalement des failles : [SECURITY.md](SECURITY.md).

## Développement

Node 22 (voir `.nvmrc`). Aucune dépendance d'exécution ; TypeScript, esbuild et Playwright ne servent qu'au développement.

```bash
npm ci
npm run dev        # http://localhost:5173, reconstruit à chaque modification de src/
npm run build      # src/ → dist/pareto.html (fichier unique, police embarquée)
npm run verify     # aucune ressource externe, budget de taille, aucune donnée personnelle
npm test           # typage, moteur, plan, format, non-fuite, parcours et accessibilité, bureau et mobile
npm run simuler    # 1 000 négociations par profil, environ une heure sur 2 cœurs
npm run publier    # chiffres de la documentation et exemples, à partir des résultats
npm run captures   # régénère docs/captures/
```

La CI rejoue tout à chaque push, simulations exceptées : `dist/` et les chiffres publiés doivent correspondre exactement aux sources, sinon elle échoue.

```
src/
  moteur/               calcul pur : valeur, accords, frontière, offres, inférence, plan de concessions, page client
  projet.ts             de la saisie en langage courant vers nego/1, et retour
  modeles.ts            huit points de départ par métier
  comparatif.ts         offres reçues : notes, solidité du classement, demandes, fiche de décision
  tableur.ts            enjeux ↔ tableau CSV
  passage.ts            d'un outil à l'autre, sans fichier
  dossier.ts            fichier complet d'une négociation
  fiche.ts              fiche de préparation à imprimer
  ui/ styles/ fonts/    interface, sans framework
dist/pareto.html        fichier construit, autonome
simulation/             interlocuteurs simulés, mesures, résultats
exemples/               trois exemples au format nego/1
tests/                  moteur, plan, format, non-fuite, intégrité du build, parcours de bout en bout
docs/                   guide, méthode, architecture, format, accessibilité
```

Architecture : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Format commun aux trois outils : [docs/FORMAT.md](docs/FORMAT.md). Contributions : [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

© 2026 Florian Iglesias — Tous droits réservés ([LICENSE](LICENSE)). La police Inter reste sous SIL Open Font License 1.1 ([docs/licences/](docs/licences/)).

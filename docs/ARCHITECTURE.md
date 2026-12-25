# Architecture

PARETO est une application monopage en TypeScript, sans dépendance d'exécution, livrée en un seul fichier HTML.

## De `src/` à `dist/`

```
src/index.html ──┐
src/styles/*.css ├─ scripts/build.mjs ──► dist/pareto.html (autonome)
src/fonts/*.woff2┤     • <link rel="stylesheet"> → <style> (url() des polices → data:font/woff2)
src/ui/main.ts ──┘     • <script src> → modules assemblés par esbuild, non minifiés
```

- `npm run build -- --check` reconstruit en mémoire et compare octet par octet avec `dist/` ; la CI échoue au moindre écart.
- `scripts/lib.mjs` porte aussi les contrôles : ressources externes et données personnelles.

## Trois couches, un seul sens

```
src/ui/  ──►  src/projet.ts  ──►  src/moteur/
interface     saisie ↔ nego/1     calcul pur
```

Le moteur ignore l'interface et le langage courant. Il ne reçoit que du nego/1.

| Fichier | Rôle |
|---|---|
| `moteur/types.ts` | le format commun nego/1 |
| `moteur/valeur.ts` | utilité d'une valeur, valeur d'un accord, contreparties |
| `moteur/accords.ts` | énumération des accords permis, en tableaux typés, 30 000 au plus |
| `moteur/frontiere.ts` | accords non dominés ; bande d'incertitude de la frontière |
| `moteur/inference.ts` | nuage de 8 000 hypothèses sur l'autre, repondéré à chaque réaction |
| `moteur/contre.ts` | lecture d'une contre-offre, comparaison entre ses choix et ses demandes |
| `moteur/offres.ts` | choix du trio d'offres |
| `moteur/plan.ts` | barème des gestes, paliers de concession, ripostes à une contre-offre, répliques à préparer |
| `moteur/nego.ts` | contrôle d'un fichier importé, arrondi des poids |
| `moteur/client.ts` | écran et page client, lecture de sa réponse. N'importe que des types : la réserve et les poids n'y entrent pas. La page n'exécute qu'un programme, dont l'empreinte figure dans sa CSP ; elle ne peut joindre aucune adresse |
| `projet.ts` | ce que la personne saisit, et sa conversion en nego/1 dans les deux sens |
| `modeles.ts`, `tableur.ts` | points de départ par métier ; enjeux ↔ tableau CSV, cellules désamorcées |
| `dossier.ts` | fichier complet `pareto/dossier-1`, relu champ par champ |
| `fiche.ts` | fiche de préparation confidentielle, sans script |
| `ui/etat.ts` | état, calculs, annulation, sauvegarde locale |
| `ui/carte.ts` | la carte : nuage sur canevas, repères et poignées en SVG |
| `ui/panneaux.ts` | l'accueil, les cinq sections et la carte en tableau, en fonctions qui renvoient du HTML |
| `ui/rdv.ts` | mode rendez-vous : remplace le contenu de la page, ne le masque pas |
| `ui/affichage.ts`, `ui/ecran.js` | aide, définitions et réglages d'affichage ([détail](#affichage-et-accessibilité)) |
| `ui/dom.ts` | mise à jour du document par comparaison, sans toucher au champ en cours de saisie |

## Ce qui se passe à chaque modification

1. `modifier()` applique le changement au projet.
2. L'espace des accords n'est réénuméré que si les enjeux ou les contreparties ont changé.
3. La croyance sur l'autre est recalculée depuis zéro à partir de toutes les réactions. L'ordre n'a donc aucun effet et retirer une réaction suffit à l'annuler.
4. Le générateur cherche trois nouvelles offres, triées dans un ordre neutre.
5. La carte glisse de l'ancienne estimation vers la nouvelle : tout le nuage se déforme, parce que chaque point dépend des priorités supposées de l'autre.

Aucun hasard à l'exécution : la graine est fixe, la même saisie donne toujours les mêmes offres.

## Le choix des trois offres

Parmi les accords à la valeur visée, on garde ceux qui sont à 2 points du meilleur pour au moins une hypothèse plausible. Le trio retenu maximise une note :

`valeur attendue de sa meilleure offre + 0,3 × pire offre + 43 × information attendue − malus`

L'information est le recul attendu de l'entropie quadratique du choix. Le malus croît quand une offre touche plusieurs de mes limites. Recherche gloutonne depuis trois départs, puis échanges tant que la note monte : c'est une bonne solution, pas une garantie d'optimum. Les coefficients sont des choix de conception, pas des valeurs apprises.

Quand l'estimation devient très précise, il arrive que moins de trois accords soient à 2 points du meilleur. La tolérance passe alors à 5, puis à 12 points.

## Contre-offres et contradictions

Une contre-offre est convertie en réaction : sa demande, face à une soixantaine d'accords de valeur voisine pour moi (à 2 points près, ou les 60 plus proches). Elle entre dans la même inférence, avec un choix supposé deux fois moins net.

`coherence()` calcule trois croyances : selon ses choix, selon ses demandes, selon les deux. Le rapport `P(tout) / (P(choix) × P(demandes))` compare une seule série de priorités à deux séries sans lien. Sous 0,5, l'interface affiche la contradiction. Un mensonge tenu partout donne un rapport élevé : il n'est pas détectable ainsi.

## Page hôte

Une page qui intègre PARETO peut fournir `globalThis.paretoHote.enregistrer(nom, contenu)` pour remplacer le téléchargement du navigateur. Sans elle, téléchargement classique.

## Tests

| Fichier | Vérifie |
|---|---|
| `tests/moteur.test.ts` | frontière comparée à la force brute, propriétés du générateur et de l'inférence |
| `tests/format.test.ts` | clés exactes de nego/1, aller-retour, plafond de MANDAT, fichiers hostiles |
| `tests/client.test.ts` | non-fuite à l'octet près, échappement, empreinte du programme, lecture des réponses |
| `tests/resultats.test.ts` | les chiffres des README et de `RESULTATS.md` viennent de `resultats.json` |
| `tests/e2e/anglais.*` | chaque écran en anglais, retour exact au français, fichiers et nombres anglais |
| `tests/build.test.mjs` | `dist/` à jour, autonome, complet, sans donnée personnelle |
| `tests/e2e/app.spec.mjs` | ouverture hors ligne, largeur, parcours décrits dans `build.config.json`, bureau et mobile |
| `tests/e2e/parcours.spec.ts` | mode rendez-vous, fichiers, gestes, cas limites |

## Le plan de concessions

`paliers` part de l'accord visé et descend vers la réserve en trois étapes : 50 %, 80 % puis 100 % de l'écart. À chaque palier, il choisit parmi les accords permis celui qui est estimé le meilleur pour l'autre en changeant peu de choses, sous une contrainte : aucun enjeu ne revient en arrière. Sans elle, le plan reprenait parfois une concession déjà faite, ce qu'aucun négociateur ne peut défendre. Les proportions sont un choix de conception.

`ripostes` cherche, à partir d'une contre-offre, les plus petits changements qui la ramènent au niveau visé, ou à défaut au-dessus de la réserve.

## Comparer des offres reçues

`comparatif.ts` note chaque offre avec le même calcul que le reste, de 0 (toutes mes limites) à 100 (tous mes objectifs). Trois règles :

- **une valeur absente n'est pas inventée** : la note devient une fourchette, de la limite à l'objectif sur cet enjeu ;
- **une limite dépassée écarte l'offre**, au lieu de lui retirer des points qu'un bon prix rattraperait ;
- **dépasser l'objectif ne rapporte rien**, sinon un seul critère extrême emporterait tout.

La solidité refait le classement sur 2 000 jeux de poids, chacun multiplié par une loi log-normale d'écart type 0,35, avec une graine fixe. Le 0,35 et le seuil de 70 % sont des choix de conception.

## D'un outil à l'autre

PARETO, MANDAT et DÉBRIEF en ligne partagent le site `skysaks.github.io`, donc le même stockage. `passage.ts`, identique dans les trois dépôts, y dépose un contenu, change de page, et l'autre outil le lit puis l'efface. Un dépôt vaut cinq minutes et pour un seul destinataire. Rien ne passe par l'adresse de la page. Ailleurs, un fichier prend le relais.

`scripts/site.mjs` rend la version en ligne installable : manifeste, icônes, et un cache qui ne sert que hors ligne.

## Deux langues

Le français est la langue des sources. `ui/langue.ts`, identique dans les quatre dépôts, traduit ce qui s'affiche à partir de `src/langues/en.json` : un observateur remplace les textes et les attributs lus par une synthèse vocale au moment où la page change. Le reste du code n'en sait rien.

- **Des clés à trous.** « {} cédés, dont {} sans rien en retour. » couvre tous les montants ; les trous sont traduits à leur tour, les nombres passent au format anglais.
- **Rien d'oublié.** `scripts/textes.mjs` relève chaque texte visible des sources. `npm run verify` échoue s'il manque une traduction, ou s'il y en a une de trop. Les tests ouvrent ensuite chaque écran en anglais et y cherchent du français.
- **Une adresse par langue.** `?lang=en` ou `?lang=fr` ; sinon le dernier choix, sinon la langue du navigateur.

Les modèles, les exemples et leurs options changent de langue avec l'écran ; ce que la personne a écrit, jamais. La page du client a sa propre langue, choisie à part.

## Affichage et accessibilité

`ui/ecran.js`, `ui/affichage.ts`, `styles/20-affichage.css` et `tests/e2e/a11y.mjs` sont identiques dans PARETO, MANDAT, DÉBRIEF et RECETTE.

- **Tailles en `rem`.** Le réglage de la page et celui du navigateur agissent donc sur tout, dessins compris (`echelleTexte`).
- **Des classes à la place des requêtes de largeur.** Une `@media (max-width)` ignore la taille du texte : à 145 %, un écran de 1 280 px n'en vaut plus que 880. `ecran.js` pose sur `<html>` les classes `e340` à `e1180` en divisant la largeur par l'échelle du texte. Il s'exécute dans l'en-tête, après les styles, pour éviter un premier affichage faux.
- **`--bord` et `--trait` (ou `--filet`).** Le premier entoure ce qui se manipule et tient 3:1 sur le fond ; le second ne fait que séparer.
- **Le focus après un rendu.** `rendre` ne remplace que ce qui change, donc le focus reste en place ; `aller` le pose sur le titre quand l'écran change.

Ce qui est vérifié, et ce qui ne l'est pas : [ACCESSIBILITE.md](ACCESSIBILITE.md).

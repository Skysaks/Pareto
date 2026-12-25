# Journal des modifications

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/). Versions datées.

## [1.6.0] — 2026-12-25

### Ajouté

- **Interface complète en anglais** : écrans, messages, aide, fichiers produits et format des nombres. Elle suit la langue du navigateur ; bouton **FR / EN** en haut, ou dans **Aa** sur téléphone.
- La page du client suit la langue de l'écran tant qu'aucune n'est choisie.
- [Guide d'utilisation en anglais](docs/GUIDE.en.md), captures et démonstration filmée dans les deux langues.
- Dans **Aa**, « Les quatre outils » : un lien vers chacun.
- Formulaires de signalement et de suggestion, en français et en anglais.

### Corrigé

- Vider un champ, continuer, puis annuler ne casse plus la page.

## [1.5.0] — 2026-12-25

### Ajouté

- La **[page du client](docs/GUIDE.md#la-page-du-client)** répond : il choisit la formule qu'il préfère, celle qui lui convient le moins, les points à discuter, et envoie sa réponse par e-mail ou la copie. Votre nom, un mot, une date de validité. Aucun compte, aucun suivi, aucune adresse joignable depuis la page.
- « Coller sa réponse écrite » : sa réaction se range toute seule. Une réponse à une autre série est refusée.
- **« S'il demande, demandez »** : pour chaque enjeu, le geste probable et la contrepartie qui vous laisse au même niveau, avec la phrase à dire. Dans le plan et dans la fiche à imprimer.
- **Chercher une action** : Cmd ou Ctrl + K, ou depuis le bouton Aa sur téléphone.

## [1.4.0] — 2026-12-24

### Ajouté

- Bouton **Aa** : taille et espacement du texte, contraste renforcé, couleurs, animations, étapes d'utilisation et définitions des mots du métier. Réglages communs à PARETO, MANDAT et DÉBRIEF en ligne.
- Accueil « Que négociez-vous ? » : huit métiers, vos derniers dossiers, trois exemples terminés, tableau à coller.
- La carte des accords en tableau, avec un échantillon des meilleurs accords.
- L'écran client se ferme aussi sans appui long, avec une confirmation.
- Contrôles d'accessibilité dans la CI (axe-core, 320 px, texte à 145 %, contraste renforcé, clavier seul) et [état des lieux](docs/ACCESSIBILITE.md).

### Modifié

- Les onglets suivent l'ordre du travail : enjeux, offres, l'autre, plan, fiabilité. Le nom du dossier s'affiche en haut.
- Carte plus simple au premier regard : fourchettes et hypothèses derrière « Montrer les incertitudes ». Sur téléphone, elle s'ouvre à la demande.
- Le menu est une vraie fenêtre, au clavier comme au doigt.
- Contours des champs et curseurs plus contrastés, textes plus grands, cibles d'au moins 44 px au doigt.

## [1.3.0] — 2026-12-24

### Ajouté

- Comparer des offres reçues : notes sur vos critères, limites dépassées, solidité du classement, geste qui changerait l'ordre, fiche de décision et tableau Excel.
- « Continuer dans le copilote » : vos limites, et l'offre choisie, passent dans MANDAT sans fichier.
- Réception des enjeux de la négociation précédente depuis DÉBRIEF.
- Version en ligne installable sur téléphone et utilisable hors ligne.

### Modifié

- Modèle « Achat fournisseur » : le prix est en « €/unité », pour que DÉBRIEF réclame la quantité au lieu de sous-estimer le coût.

## [1.2.0] — 2026-12-24

### Ajouté

- Onglet Plan : ordre des concessions jusqu'à la réserve, valeur de chaque geste convertie sur l'enjeu principal, questions à poser.
- Fiche de préparation confidentielle, à imprimer.
- Plan B décrit avec les mêmes enjeux : la réserve s'en déduit.
- Réponse à une contre-offre : ce qu'il faut demander en échange pour l'accepter, prêt à copier.
- Huit points de départ par métier, et import d'un tableau collé ou d'un CSV. Export du tableau des enjeux.
- Dossiers conservés dans le navigateur et fichier complet à rouvrir, réactions comprises.
- Page et texte pour le client en anglais.
- Guide d'utilisation, et méthode séparée du README.

### Corrigé

- Ouvrir un fichier remplace le dossier au lieu de le mélanger au précédent.

## [1.1.1] — 2026-12-24

### Corrigé

- Téléphone : les onglets inactifs étaient trop pâles pour être lus au soleil.
- Le panneau ouvert défile au clavier.

## [1.1.0] — 2026-12-24

### Ajouté

- Contre-offres : on note ce que l'autre propose, le moteur s'en sert pour estimer ses priorités, la carte l'affiche.
- Contradiction entre ses choix et ses demandes : PARETO la signale et laisse choisir à quoi se fier.
- Simulations : contre-offres avec ou sans réactions, et un dixième profil qui ment sur ses choix mais pas sur ses demandes.

### Modifié

- Hypothèses de départ plus larges : priorités très contrastées, quelconques ou presque égales, et part de hasard jusqu'à la totalité.
- L'alerte « pas mieux que le hasard » s'affiche sous un rapport de 0,5 au lieu de 1. Après cinq réactions, les fausses alertes sur un interlocuteur sincère passent de 25 à 4 %. En contrepartie, elle ne repère plus que 33 % des interlocuteurs au hasard, contre 69 %.
- Tous les chiffres publiés sont recalculés, avec les mêmes graines que la 1.0.0.

### Ce que ça change dans les simulations, après cinq tours

- Contre-offres notées, interlocuteur sincère : erreur de 5,6 points, contre 6,5 en 1.0.0 sans elles. Avec une priorité dominante : 6,5 contre 9,4.
- Sans contre-offre, les nouvelles hypothèses de départ aident aux extrêmes (priorités presque égales : 4,8 contre 6,3 ; dominante : 9,1 contre 9,4) et coûtent un peu au cas courant (6,7 contre 6,5).
- L'intervalle « à 80 % » contient la vérité 73 % du temps quand une priorité domine, contre 59 %.
- Un menteur constant trompe toujours l'outil, et davantage si l'on note ses contre-offres.

### Corrigé

- Moins de trois offres proposées quand l'estimation devenait très précise.

## [1.0.0] — 2026-12-23

### Ajouté

- Moteur TypeScript sans dépendance : accords possibles, contreparties, frontière de Pareto, trois offres de valeur presque égale.
- Déduction bayésienne des priorités de l'autre, avec incertitude affichée et réactions annulables.
- Carte interactive des accords : réserve et valeur visée à glisser, bande d'incertitude, offres et détail de chaque point.
- Mode rendez-vous et fichier client sans aucune donnée privée.
- Import et export au format nego/1, lisible par MANDAT.
- Trois exemples fictifs : abonnement SaaS, recrutement, prestation.
- Simulations de validation : neuf profils d'interlocuteurs, 1 000 négociations chacun, échecs compris.
- Tests unitaires, parcours bureau et mobile, CI et publication GitHub Pages.

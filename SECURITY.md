# Sécurité / Security policy

## Signaler une faille

Merci de **ne pas ouvrir d'issue publique** pour un problème de sécurité.

Signale-le en privé sur GitHub : **Security → Report a vulnerability** sur ce dépôt. Indique ce qui est
touché, comment le reproduire et l'impact attendu. Accusé de réception sous 7 jours ; merci de laisser un
délai raisonnable pour corriger avant toute divulgation.

*Please report vulnerabilities privately through GitHub's "Report a vulnerability" button, never in a
public issue.*

## Périmètre

Dans le périmètre : toute fuite de la réserve, des priorités ou d'une valeur calculée vers l'écran ou le
fichier client, l'import d'un fichier nego/1 hostile, `dist/pareto.html`.
Limites connues et documentées, hors périmètre : ce que des offres équivalentes révèlent par elles-mêmes
(voir le README) et l'accès physique à un appareil déjà déverrouillé. Hors périmètre aussi : la plateforme
d'hébergement et les failles de dépendances déjà suivies en amont.

## Ce qui est déjà en place

- **L'écran client ne reçoit que les termes et les libellés** : les fonctions qui le produisent n'ont pas accès au
  reste, et l'interface privée est retirée du document, pas masquée. Changer tous les réglages privés en gardant
  les mêmes offres redonne le même fichier à l'octet près (testé).
- **Politique de sécurité (CSP) dans le fichier lui-même** : la page ne peut ni charger ni envoyer quoi que ce soit.
- **Aucune requête réseau à l'ouverture**, police comprise. Le build et la CI échouent si une ressource externe
  réapparaît.
- **Fichiers importés contrôlés avant usage** : schéma, bornes, tailles, identifiants interdits. Tout texte saisi ou
  importé est échappé avant affichage.
- **Dossier, tableau, fiche de préparation et mandat exporté contiennent la réserve ou les limites** : `.gitignore` les
  exclut. Une cellule de tableau qui commencerait par une formule est désamorcée.
- **Aucun secret dans le code** ; `npm run verify` cherche jetons et adresses à chaque push.
- **Aucune dépendance d'exécution** ; quatre dépendances de développement à version exacte, contrôlées par
  `npm audit` en CI. Actions GitHub épinglées par empreinte SHA, jeton de CI en lecture seule.

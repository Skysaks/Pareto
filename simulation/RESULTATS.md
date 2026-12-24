# Résultats des simulations

> **Simulations, pas de vraies négociations.** 1000 négociations fictives par ligne, cinq enjeux, graine 1000. Fichier généré par `npm run publier` à partir de `resultats.json`.

Chaque négociation reprend un des trois exemples avec mes priorités tirées au sort. L'interlocuteur a des priorités connues du simulateur, cachées au moteur. L'erreur est l'écart absolu moyen par enjeu entre priorité estimée et priorité réelle, en points sur 100. Naïf : tous les enjeux comptent autant.

## Erreur d'estimation, préférée et écartée indiquées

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

## Erreur d'estimation, préférée seule

| Interlocuteur simulé | Naïf | 1 | 2 | 3 | 5 réactions | Bat le naïf à 5 |
|---|--:|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 13,3 | 11,6 | 10,3 | 9,3 | 8,3 | 92 % |
| Sincère, une priorité dominante | 18,8 | 16,8 | 14,9 | 13,3 | 11,3 | 98 % |
| Sincère, priorités presque égales | 5,0 | 5,5 | 5,5 | 5,4 | 5,2 | 48 % |
| Satisfaction irrégulière | 13,0 | 11,6 | 10,4 | 9,6 | 8,5 | 89 % |
| Un enjeu mal compris | 13,1 | 12,4 | 11,8 | 11,3 | 10,7 | 69 % |
| Hésitant | 13,3 | 12,8 | 12,2 | 11,9 | 11,3 | 70 % |
| Au hasard | 13,3 | 13,8 | 14,3 | 14,5 | 14,8 | 34 % |
| Tout sur le prix | 13,3 | 13,9 | 14,7 | 15,8 | 17,8 | 21 % |
| Menteur constant | 13,3 | 15,4 | 17,0 | 18,2 | 19,7 | 2 % |

## Avec les contre-offres de l'autre

À chaque tour, il indique sa préférée et son écartée, puis fait sa propre demande. Une demande sur deux vise un échange, l'autre ancre sur ce qui compte pour lui ; aucune des deux façons n'est celle que suppose le moteur.

| Interlocuteur simulé | Naïf | 1 | 2 | 3 | 5 réactions | Bat le naïf à 5 |
|---|--:|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 13,3 | 9,3 | 6,9 | 6,1 | 5,6 | 93 % |
| Sincère, une priorité dominante | 18,8 | 13,2 | 9,4 | 7,6 | 6,5 | 99 % |
| Sincère, priorités presque égales | 5,0 | 5,3 | 5,6 | 5,8 | 5,8 | 43 % |
| Satisfaction irrégulière | 13,0 | 9,3 | 7,3 | 6,5 | 6,0 | 93 % |
| Un enjeu mal compris | 13,1 | 10,4 | 8,9 | 8,3 | 8,3 | 77 % |
| Hésitant | 13,3 | 10,8 | 9,2 | 8,1 | 7,2 | 91 % |
| Au hasard | 13,3 | 14,1 | 14,6 | 14,6 | 14,6 | 35 % |
| Tout sur le prix | 13,3 | 15,3 | 18,4 | 20,2 | 22,1 | 12 % |
| Menteur constant | 13,3 | 18,0 | 21,5 | 23,1 | 24,6 | 0 % |
| Ment sur ses choix seulement | 13,3 | 13,9 | 14,0 | 14,0 | 13,9 | 36 % |

## Contre-offres seules, sans réaction à mes offres

| Interlocuteur simulé | Naïf | 1 | 2 | 3 | 5 réactions | Bat le naïf à 5 |
|---|--:|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 13,3 | 11,0 | 8,8 | 7,3 | 6,8 | 91 % |
| Sincère, une priorité dominante | 18,8 | 15,7 | 12,7 | 10,8 | 8,9 | 98 % |
| Sincère, priorités presque égales | 5,0 | 4,5 | 4,5 | 4,9 | 6,1 | 39 % |
| Satisfaction irrégulière | 13,0 | 10,8 | 8,7 | 7,2 | 6,8 | 91 % |
| Un enjeu mal compris | 13,1 | 10,8 | 8,8 | 7,3 | 6,7 | 90 % |
| Hésitant | 13,3 | 11,0 | 8,8 | 7,3 | 6,8 | 91 % |
| Au hasard | 13,3 | 13,6 | 14,0 | 14,1 | 14,2 | 39 % |
| Tout sur le prix | 13,3 | 13,9 | 15,1 | 16,2 | 18,8 | 19 % |
| Menteur constant | 13,3 | 15,6 | 18,1 | 20,3 | 23,5 | 0 % |
| Ment sur ses choix seulement | 13,3 | 11,0 | 8,8 | 7,3 | 6,8 | 91 % |

## Contradiction entre ses choix et ses demandes

Part des négociations où PARETO signale que les deux ne décrivent pas la même personne. Chez un interlocuteur sincère, c'est une fausse alerte.

| Interlocuteur simulé | 1 | 2 | 3 | 5 tours |
|---|--:|--:|--:|--:|
| Sincère, priorités variées | 0 % | 2 % | 2 % | 7 % |
| Sincère, une priorité dominante | 0 % | 2 % | 2 % | 6 % |
| Sincère, priorités presque égales | 0 % | 2 % | 7 % | 15 % |
| Satisfaction irrégulière | 0 % | 2 % | 4 % | 10 % |
| Un enjeu mal compris | 1 % | 9 % | 20 % | 28 % |
| Hésitant | 1 % | 9 % | 17 % | 28 % |
| Au hasard | 2 % | 13 % | 16 % | 17 % |
| Tout sur le prix | 0 % | 0 % | 1 % | 2 % |
| Menteur constant | 0 % | 1 % | 4 % | 7 % |
| Ment sur ses choix seulement | 7 % | 56 % | 80 % | 95 % |

## Ce que l'autre y gagne, à valeur égale pour moi

Valeur réelle pour lui du meilleur accord proposé selon l'estimation, moins celle du même calcul avec des priorités égales. En points sur 100. Un nombre négatif veut dire que l'estimation a fait du tort.

| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Maximum possible |
|---|--:|--:|--:|--:|--:|
| Sincère, priorités variées | +6,9 | +9,9 | +11,0 | +12,2 | +13,8 |
| Sincère, une priorité dominante | +10,9 | +16,2 | +18,2 | +20,3 | +22,3 |
| Sincère, priorités presque égales | −0,1 | +0,5 | +1,0 | +1,5 | +2,5 |
| Satisfaction irrégulière | +6,3 | +8,6 | +9,8 | +10,9 | +13,4 |
| Un enjeu mal compris | +10,8 | +15,0 | +18,1 | +20,6 | +25,7 |
| Hésitant | +2,1 | +4,2 | +5,3 | +7,1 | +13,8 |
| Au hasard | −3,3 | −4,1 | −4,4 | −4,3 | +13,8 |
| Tout sur le prix | −3,8 | −7,0 | −9,1 | −10,8 | +13,8 |
| Menteur constant | −10,1 | −15,2 | −18,6 | −20,9 | +13,8 |

## L'incertitude affichée est-elle honnête ?

Part des vraies priorités qui tombent dans l'intervalle affiché. L'idéal est 80 %.

| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Largeur à 5 |
|---|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 85 % | 87 % | 89 % | 89 % | 26 points |
| Sincère, une priorité dominante | 62 % | 67 % | 71 % | 73 % | 26 points |
| Sincère, priorités presque égales | 98 % | 97 % | 96 % | 95 % | 26 points |
| Satisfaction irrégulière | 85 % | 86 % | 87 % | 87 % | 26 points |
| Un enjeu mal compris | 81 % | 80 % | 78 % | 74 % | 25 points |
| Hésitant | 79 % | 76 % | 76 % | 75 % | 29 points |
| Au hasard | 74 % | 67 % | 63 % | 61 % | 30 points |
| Tout sur le prix | 75 % | 66 % | 59 % | 48 % | 26 points |
| Menteur constant | 63 % | 51 % | 45 % | 38 % | 26 points |

## L'alerte « pas mieux que le hasard » sert-elle ?

Part des négociations où elle s'affiche. Elle devrait être rare face à un interlocuteur sincère, fréquente face au hasard.

| Interlocuteur simulé | 2 | 3 | 5 réactions |
|---|--:|--:|--:|
| Sincère, priorités variées | 3 % | 4 % | 4 % |
| Sincère, une priorité dominante | 3 % | 2 % | 2 % |
| Sincère, priorités presque égales | 2 % | 3 % | 6 % |
| Satisfaction irrégulière | 3 % | 4 % | 4 % |
| Un enjeu mal compris | 4 % | 5 % | 7 % |
| Hésitant | 7 % | 11 % | 19 % |
| Au hasard | 11 % | 20 % | 33 % |
| Tout sur le prix | 3 % | 3 % | 1 % |
| Menteur constant | 2 % | 3 % | 3 % |

## Ce que mes offres révèlent de moi

Un interlocuteur sait que mes offres se valent pour moi et connaît mes bornes. Il en déduit mes priorités. Erreur moyenne par enjeu, en points sur 100 : plus elle est basse, plus je suis à découvert.

| Écart toléré | Naïf | 1 série | 2 séries | 3 séries | Priorité n° 1 trouvée, 1 / 2 séries |
|---|--:|--:|--:|--:|--:|
| 2 points | 9,9 | 9,2 | 1,7 | 0,7 | 48 % / 95 % |
| 4 points | 9,9 | 9,2 | 2,5 | 1,1 | 50 % / 94 % |
| 8 points | 9,9 | 9,2 | 3,8 | 2,0 | 54 % / 93 % |

## Marges d'erreur

Demi-largeur de l'intervalle à 95 % sur l'erreur moyenne après 5 réactions : au plus 0,43 point. Toutes les valeurs sont dans `resultats.json`.

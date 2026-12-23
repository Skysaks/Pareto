# Résultats des simulations

> **Simulations, pas de vraies négociations.** 1000 négociations fictives par ligne, cinq enjeux, graine 1000. Fichier généré par `npm run publier` à partir de `resultats.json`.

Chaque négociation reprend un des trois exemples avec mes priorités tirées au sort. L'interlocuteur a des priorités connues du simulateur, cachées au moteur. L'erreur est l'écart absolu moyen par enjeu entre priorité estimée et priorité réelle, en points sur 100. Naïf : tous les enjeux comptent autant.

## Erreur d'estimation, préférée et écartée indiquées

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

## Erreur d'estimation, préférée seule

| Interlocuteur simulé | Naïf | 1 | 2 | 3 | 5 réactions | Bat le naïf à 5 |
|---|--:|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 13,3 | 11,5 | 10,1 | 9,2 | 8,0 | 90 % |
| Sincère, une priorité dominante | 18,8 | 16,6 | 14,7 | 13,2 | 11,4 | 96 % |
| Sincère, priorités presque égales | 5,0 | 5,8 | 6,1 | 6,2 | 6,3 | 35 % |
| Satisfaction irrégulière | 13,0 | 11,5 | 10,2 | 9,3 | 8,2 | 89 % |
| Un enjeu mal compris | 13,1 | 12,5 | 11,8 | 11,2 | 10,5 | 67 % |
| Hésitant | 13,3 | 12,8 | 12,3 | 11,9 | 11,3 | 69 % |
| Au hasard | 13,3 | 14,0 | 14,5 | 14,9 | 15,4 | 31 % |
| Tout sur le prix | 13,3 | 14,1 | 15,0 | 15,7 | 17,0 | 22 % |
| Menteur constant | 13,3 | 15,9 | 17,7 | 18,9 | 20,3 | 1 % |

## Ce que l'autre y gagne, à valeur égale pour moi

Valeur réelle pour lui du meilleur accord proposé selon l'estimation, moins celle du même calcul avec des priorités égales. En points sur 100. Un nombre négatif veut dire que l'estimation a fait du tort.

| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Maximum possible |
|---|--:|--:|--:|--:|--:|
| Sincère, priorités variées | +7,3 | +10,1 | +11,4 | +12,2 | +13,8 |
| Sincère, une priorité dominante | +11,5 | +16,3 | +18,9 | +20,6 | +22,3 |
| Sincère, priorités presque égales | −0,2 | +0,6 | +0,9 | +1,3 | +2,5 |
| Satisfaction irrégulière | +5,9 | +8,4 | +10,0 | +11,0 | +13,4 |
| Un enjeu mal compris | +11,9 | +16,6 | +19,6 | +21,9 | +25,7 |
| Hésitant | +2,3 | +4,0 | +5,2 | +6,9 | +13,8 |
| Au hasard | −4,2 | −5,2 | −5,7 | −6,1 | +13,8 |
| Tout sur le prix | −4,1 | −6,8 | −8,7 | −10,4 | +13,8 |
| Menteur constant | −11,7 | −15,9 | −19,4 | −22,3 | +13,8 |

## L'incertitude affichée est-elle honnête ?

Part des vraies priorités qui tombent dans l'intervalle affiché. L'idéal est 80 %.

| Interlocuteur simulé | 1 | 2 | 3 | 5 réactions | Largeur à 5 |
|---|--:|--:|--:|--:|--:|
| Sincère, priorités variées | 82 % | 83 % | 84 % | 84 % | 24 points |
| Sincère, une priorité dominante | 54 % | 56 % | 58 % | 59 % | 23 points |
| Sincère, priorités presque égales | 98 % | 96 % | 94 % | 90 % | 26 points |
| Satisfaction irrégulière | 81 % | 82 % | 82 % | 82 % | 24 points |
| Un enjeu mal compris | 77 % | 75 % | 72 % | 68 % | 22 points |
| Hésitant | 76 % | 72 % | 71 % | 69 % | 26 points |
| Au hasard | 69 % | 61 % | 57 % | 53 % | 27 points |
| Tout sur le prix | 70 % | 60 % | 52 % | 43 % | 23 points |
| Menteur constant | 60 % | 49 % | 42 % | 35 % | 23 points |

## L'alerte « pas mieux que le hasard » sert-elle ?

Part des négociations où elle s'affiche. Elle devrait être rare face à un interlocuteur sincère, fréquente face au hasard.

| Interlocuteur simulé | 2 | 3 | 5 réactions |
|---|--:|--:|--:|
| Sincère, priorités variées | 33 % | 29 % | 25 % |
| Sincère, une priorité dominante | 34 % | 30 % | 25 % |
| Sincère, priorités presque égales | 34 % | 36 % | 36 % |
| Satisfaction irrégulière | 37 % | 34 % | 29 % |
| Un enjeu mal compris | 40 % | 36 % | 32 % |
| Hésitant | 48 % | 51 % | 55 % |
| Au hasard | 55 % | 61 % | 69 % |
| Tout sur le prix | 37 % | 31 % | 21 % |
| Menteur constant | 33 % | 28 % | 23 % |

## Ce que mes offres révèlent de moi

Un interlocuteur sait que mes offres se valent pour moi et connaît mes bornes. Il en déduit mes priorités. Erreur moyenne par enjeu, en points sur 100 : plus elle est basse, plus je suis à découvert.

| Écart toléré | Naïf | 1 série | 2 séries | 3 séries | Priorité n° 1 trouvée, 1 / 2 séries |
|---|--:|--:|--:|--:|--:|
| 2 points | 9,9 | 9,3 | 1,6 | 0,7 | 38 % / 94 % |
| 4 points | 9,9 | 9,4 | 2,3 | 1,2 | 42 % / 94 % |
| 8 points | 9,9 | 9,4 | 3,6 | 2,1 | 46 % / 94 % |

## Marges d'erreur

Demi-largeur de l'intervalle à 95 % sur l'erreur moyenne après 5 réactions : au plus 0,39 point. Toutes les valeurs sont dans `resultats.json`.

# Format nego/1

PARETO lit et écrit le format commun à MANDAT et DÉBRIEF, sans clé ajoutée. Le format laisse des points ouverts. Voici la lecture retenue, la même que celle de MANDAT.

| Point | Lecture |
|---|---|
| `domaine` d'un nombre | deux valeurs : intervalle `[min, max]`. Trois ou plus : liste fermée, croissante |
| `si` et `alors` | par enjeu, une valeur exacte ou `{ "min", "max" }`, bornes incluses. Si tout `si` est vrai, tout `alors` doit l'être |
| `limites` | bornes des nombres seulement |
| option d'un choix sans utilité | refusée par cette partie, jamais proposée |
| `positions` | celle de l'autre est facultative à la lecture. Absente, PARETO la suppose inverse de la mienne |
| `utilites` | hors des points donnés, la valeur de l'extrémité la plus proche |

## Ce que PARETO écrit

- **`parties`** : `moi` et `autre`. Ma position a la source `declare`, la sienne `estime`.
- **`domaine` des nombres en liste fermée**, aux arrondis choisis dans l'outil. Un intervalle obligerait MANDAT à explorer lui-même une grille plus fine : avec cinq enjeux, il dépasse son plafond de 250 000 combinaisons et refuse le mandat. Conséquence : une offre adverse entre deux arrondis (51,50 € quand la liste contient 51 et 52) est hors domaine.
- **`coups`** : pour chaque série qui a reçu une réaction, trois `offre` puis un `refus` par offre écartée.
- **Sa contre-offre** est écrite comme une `offre` de `autre`. Comme les autres coups, elle n'est pas reprise à la réimportation : l'estimation repart de zéro.
- **La préférence de l'autre n'est pas dans `coups`.** Le format n'a pas ce type, et préférer n'est pas accepter. Elle se lit dans ses `poids` estimés.
- **`reserve` de l'autre** : une estimation, voire une simple hypothèse tant qu'il n'a pas refusé un lot entier.

L'arrondi, la valeur visée et l'écart toléré sont propres à PARETO et ne sont pas exportés. À la réimportation, les listes fermées sont conservées ; la valeur visée et l'écart reprennent leur valeur par défaut.

Exemples : [`exemples/`](../exemples).

# Le garage (chantier 14) : où j'en suis

Branche de travail du compte en ligne. Rien ici n'est en ligne ; c'est le compte du PC qui assemble. La consigne est dans le cerveau de Kiki (`CHANTIER-GARAGE.md`).

## Le socle du vélo (étape 2, fait)
- **Ce qui ne bouge jamais** : la selle, les pédales, le guidon. Tout le reste se mesure à partir d'eux (`coureur/velopop.js`), donc le coureur est toujours bien assis.
- **Chaque roue a sa taille** (`TAILLES`, 33,6 ou 25,4 cm de rayon), `ROUES.av` et `ROUES.ar` : rayon, largeur, axe, places. Aucune longueur n'est écrite pour une roue de 33,6 cm. `coureur.js` fait tourner chaque roue à sa vitesse
  (`userData.rayons`).
- **L'avant** (`AVANTS`) : fourche fine, suspendue, ou deux roues. À deux roues, chacune monte et descend au bout de son bras (`bras_l`, `bras_r`) : quand le vélo penche, elles penchent avec lui et restent posées par terre.
- **Un accessoire par emplacement** (`PIECES.extras.lieux`) : le dernier choisi prend la place.
- **Ce qui est gardé** : `bulle_vestiaire_v1` garde son format ; tout emplacement nouveau va dans `bulle_garage_v1`. Seules `lireTenue` et `ecrireTenue` (`code/cycliste/figurine.js`) y touchent.
- **Le trait noir d'un pneu** a sa propre forme, plus simple (`contourPneu`) : 960 triangles de moins par roue, même contour. La tenue de base passe de 39 121 à 37 201.

## Les essais
- `python tests/melanges.py [N]` : toutes les pièces deux à deux, puis N vélos au hasard ; rien dans un pneu (même fourche enfoncée ou vélo penché), rien dans les pieds, 90 cm de large au plus ; puis les mains et les pieds
  avec chaque guidon. À lancer dès qu'on touche au vélo, avec `tests/poids.py`.
- `outils/studio.py` : photographier un vélo ou une tenue, de près et de dos à la distance du jeu.

## Fichiers touchés hors du dossier du cycliste (pour l'assemblage)
- `code/ecrans/menu.js` et `code/course/ami.js` : un mot chacun, `lireReglage(CLE_TENUE_BULLE, null)` devient `lireTenue()`.

## Pas vérifié
- La vitesse sur l'écran du vélo : à mesurer par le compte du PC, avec deux roues avant et la tenue la plus lourde.
- `coureur/adversaires.gz` n'est pas refait : il le sera une seule fois, à la fin.

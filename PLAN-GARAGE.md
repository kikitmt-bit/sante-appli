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

## Les pièces du vélo (étape 3, faites ; Kiki n'a pas encore choisi)
Une famille = un fichier, une pièce = une ligne ou un petit bloc dans ce fichier. En ajouter ou en retirer une ne demande rien ailleurs. Une pièce retirée, encore gardée sur un appareil, redevient celle de base.

| Fichier de `coureur/` | Ce qu'il y a dedans |
|---|---|
| `cadres.js` | dix cadres, en plus de celui de route (dans `velopop.js`) |
| `roues.js` | dix roues ; `voile` : ce qui s'efface à grande vitesse |
| `guidons.js` | dix guidons ; chacun dit où vont les mains et comment elles se tournent (`mains`, `dos`), et où se pose la sonnette (`cloche`) |
| `selles.js` | sept selles |
| `accessoires.js` | douze accessoires, plus le bidon, la sonnette et la petite sacoche. `lieu` : un seul par emplacement ; `porte` : vient avec un porte-bagages ; `attache(…)` : ce qui se fixe sur le vélo a le droit d'y toucher |
| `finitions.js` | sept peintures. Elles travaillent sur les formes déjà faites, donc vont sur tous les cadres et toutes les fourches |

- Les pneus (sept sortes, quatre largeurs), les avants (six) et le compteur restent dans `velopop.js`.
- **Le reflet, le caméléon et la rouille** passent par `motif` (`code/cycliste/matieres.js`), le même calcul que le flanc des pneus : aucune opération de plus par point.
- **Le moulin à vent** tourne avec la vitesse, au plus un tour et demi par seconde.
- **Le corps est plus léger, sans changement visible** (984 points différents sur 1,8 million, sur les bords) : le trait d'encre du tronc et des mollets a moins d'étages, le buste n'est plus fait sous le short ni sous l'écharpe, l'épaule n'a plus ce qui est enfermé dans la manche.
- **Le poids** : la tenue de base passe de 37 201 à 33 587 triangles ; la plus lourde possible, avec sept accessoires et la rouille, 46 847 (47 000 au plus). `tests/poids.py` ne prenait pas toujours l'accessoire le plus lourd de chaque emplacement : corrigé.

## Les essais
- `python tests/melanges.py [N]` : toutes les pièces deux à deux (3 092 paires), puis N vélos au hasard, toutes les peintures sur tous les cadres ; plusieurs fenêtres à la fois ; rien dans un pneu (même fourche enfoncée ou vélo penché), rien dans les pieds, 90 cm de large au plus ; puis les mains et les pieds
  avec chaque guidon. À lancer dès qu'on touche au vélo, avec `tests/poids.py`.
- `outils/studio.py` : photographier un vélo ou une tenue, de près et de dos à la distance du jeu.

## Fichiers touchés hors du dossier du cycliste (pour l'assemblage)
- `code/ecrans/menu.js` et `code/course/ami.js` : un mot chacun, `lireReglage(CLE_TENUE_BULLE, null)` devient `lireTenue()`.

## Pas vérifié
- La vitesse sur l'écran du vélo : à mesurer par le compte du PC, avec deux roues avant et la tenue la plus lourde.
- Les peintures brillante, caméléon et rouillée sur la vraie carte graphique du vélo (elle distingue `mediump` et `highp`) : regarder si le reflet ne pétille pas.
- `DESSIN` (`code/ecrans/menu.js`) n'est pas encore monté : il le sera une seule fois, à la fin, pour que la photo du menu se refasse.
- `Figurine.controler` est périmé (il signale des contacts voulus) : à revoir avec les habits.
- `coureur/adversaires.gz` n'est pas refait : il le sera une seule fois, à la fin.

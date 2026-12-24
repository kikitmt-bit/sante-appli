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

## Les habits (étape 4, faits ; Kiki n'a pas encore choisi)
- **`coureur/habits.js`** : tout ce qui se porte. **La coupe et le dessin du haut se choisissent à part** : `HAUTS` (huit coupes) et `MOTIFS` (quinze dessins), toute coupe va avec tout dessin. Puis `BAS`, `CHAUSSETTES`, `CHAUSSURES`, `GANTS`, `PLUS`.
  **`coureur/chapeaux.js`** : `COIFFES` et `LUNETTES`. Chaque fichier explique son vocabulaire en tête ; `etabli` (`figurine.js`) donne de quoi poser une forme sur le tissu (`forme`, `rond`, `bande`, `lame`, `ruban`…).
- **Un petit plus par endroit** (`lieu` : le dos, le cou) : le dernier choisi prend la place. Avant, le dossard et le sac à dos pouvaient aller ensemble ; plus maintenant.
- **Un pan de tissu qui vole** (`voile`) : l'écharpe, les bouts du bandeau ; il part avec le vent de la vitesse, et n'a pas de trait d'encre (il resterait en l'air).
- **Moins lourd, sans changement visible** : ce qui est à plat sur le tissu (dessins, boutons, montures : `PLAT`) n'a plus son propre trait d'encre, il était caché sous celui du tissu (186 points différents sur 2,3 millions) ; le tissu et ses dessins ne sont
  plus fabriqués sous la salopette, un sac ou un dossard (`cache`). La tenue de base passe de 33 587 à 32 915 triangles ; la plus lourde possible : 46 952 (47 000 au plus). **Il ne reste donc presque plus de marge** : une pièce plus lourde que la plus lourde de son emplacement demande d'alléger ailleurs.
- **Corrigé en passant** : la tache noire sur la joue avec le casque de route (la sangle passait par le visage), le short trop bouffant, la poignée qui traversait la main nue. `Figurine.controler`, périmé, est retiré : `tests/habits.py` le remplace.

## Le fantôme (étape 6, faite ; Kiki n'a pas encore choisi)
- **`coureur/fantomes.js`** : trois garde-robes de fantôme (`liseres`, `autrefois`, `drap`), toutes blanches, avec un liseré bleu pâle qui luit la nuit (`luit`, `matieres.js`). Même physique, même route, jamais transparent. Tant que Kiki n'a pas choisi, le fantôme reste celui de toujours.
- La garde-robe est gardée dans `bulle_fantome_v1` (`GARDEROBE`, `fantome.js`) ; `?fantome=liseres|autrefois|drap` pour essayer.
- Quatre pièces de plus au vestiaire, nées des personnages : caisse de livreur, cape, boyau de rechange, chignon ; puis l'étui à guitare. `drap()` (`figurine.js`) fait une nappe à deux faces ; une cape ondule, et son trait d'encre avec elle.

## Les rencontres (étapes 7 et 8, faites ; Kiki n'a pas encore choisi ses 4 ou 5)
- **`code/course/gens.js`** : qui, quand, à quelle allure. Environ une sortie sur trois, un des huit habitués ; une sur dix, un engin (la trottinette le jour, la mobilette la nuit) ; jamais les deux, jamais le même deux fois de suite (`bulle_rencontres_v1`).
  Pour en retirer un : effacer sa ligne dans `GENS`. Pour le voir : `?rencontre=odette` (gilbert, marcel, sami, lucie, titi, augustin, nino, trottinette, mobilette) ; `?rencontre=0` : personne.
- **Un habitué est un adversaire comme un autre** : même physique, sa place compte. Sa force est tirée au départ et fixée quand il arrive ; Gilbert et Nino craquent un temps décidé d'avance après t'avoir passé. Aucun élastique.
- **Un engin est hors course** (`hors`) : ni place, ni tableau. Il se double comme les autres.
- **Leur fichier (240 à 400 Ko) n'est lu que s'ils sont tirés** : `coureur/gens-….gz`, faits par `python atelier/adversaires.py gens [nom …]`. Les fiches sont dans `atelier/adversaires.py` (`GENS`, `ENGINS`), les engins et leurs gestes dans `atelier/adversaires.js` (`ENGINS`, `GESTES_ENGIN`) : le cycliste du jeu
  se pose tout seul sur l'engin, qui a les mêmes prises qu'un vélo. Les refaire si le cycliste change.
- **Deux à l'écran, toujours** : une rencontre a sa place réservée (`aLEcran`), les autres attendent hors de vue.
- **Corrigé en passant** : les plus tranquilles s'arrêtaient net au milieu d'une côte raide (la physique du jeu ne tient pas sous 4 km/h) ; ils montent maintenant au pas (`AU_PAS`).
- Le moteur de la mobilette (`sonMoteur`) : fabriqué par le code, coupé avec les bruitages. **Personne ne l'a encore écouté** : seul son niveau est vérifié (plus discret que le vent).

## Les essais
- `python tests/habits.py [N] [--voir]` (~45 s) : toute coupe avec tout dessin, chaque pièce, puis N tenues au hasard ; une pièce avalée par une autre se voit au nombre de points qu'il en reste.
- `python tests/melanges.py [N]` : toutes les pièces deux à deux (3 092 paires), puis N vélos au hasard, toutes les peintures sur tous les cadres ; plusieurs fenêtres à la fois ; rien dans un pneu (même fourche enfoncée ou vélo penché), rien dans les pieds, 90 cm de large au plus ; puis les mains et les pieds
  avec chaque guidon. À lancer dès qu'on touche au vélo, avec `tests/poids.py`.
- `python tests/page.py rencontres` (~30 s) : dix sorties de sept minutes, une par rencontre, puis 20 000 tirages.
- `outils/studio.py` : photographier un vélo ou une tenue, de près et de dos à la distance du jeu.

## Fichiers touchés hors du dossier du cycliste (pour l'assemblage)
- `code/ecrans/menu.js` et `code/course/ami.js` : un mot chacun, `lireReglage(CLE_TENUE_BULLE, null)` devient `lireTenue()`.

## Pas vérifié
- La vitesse sur l'écran du vélo : à mesurer par le compte du PC, avec deux roues avant et la tenue la plus lourde.
- Les peintures brillante, caméléon et rouillée sur la vraie carte graphique du vélo (elle distingue `mediump` et `highp`) : regarder si le reflet ne pétille pas.
- `DESSIN` (`code/ecrans/menu.js`) n'est pas encore monté : il le sera une seule fois, à la fin, pour que la photo du menu se refasse.
- L'écharpe et le bandeau qui volent : regardés en images fixes, pas en mouvement sur le vélo.
- `coureur/adversaires.gz` n'est pas refait : il le sera une seule fois, à la fin.

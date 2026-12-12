# Pathetico, le nouveau monde : le plan (phase 0b, 8 décembre 2026)

Kiki veut un monde beau à vélo : une belle lumière, une ambiance, une architecture variée, des grands moments, de la diversité et du
vivant. Ce plan prend la suite des lots 3, 4 et 5 de `riviere/PLAN-PATHETICO.md` (architecture, grands moments, vie) et les remplace.
La direction artistique est dans `riviere/MONDE-DA.md` (phase 0a, faite).

Pour démarrer une phase : « Pathetico monde : phase N ». Claude relit ce fichier et `MONDE-DA.md`, propose le plan court de la phase,
attend l'accord de Kiki, et note l'état ici à la fin. Une phase par conversation si besoin : à la fin de chaque phase, ce fichier et
`CLAUDE.md` sont à jour, pour qu'une autre conversation reprenne sans rien perdre.

## Ce qu'on garde, ce qui ne bouge pas
- **On garde** : les routes, les trottoirs, les pistes cyclables, les chemins de terre, les embranchements, la ville libre (`zone.js`,
  `zone_plan.js`), le lien avec le vélo (Bluetooth, câble, vitesses, banc d'essai), le menu, les records, le fantôme, le coureur et le
  vélo des lots 2 à 2e, le vestiaire.
- **Jamais de Pokémon à vélo.** Le rameur et le marcheur elliptique ne doivent pas casser.
- **Plusieurs vélos** : deux vélos doivent pouvoir rouler côte à côte partout, triporteur compris ; un passage étroit reste court. Un
  contrôle refuse un niveau qui ne respecte pas ces règles (phase 2). Le budget garde la place de 3 ou 4 cyclistes à l'écran.
- **Le style (Kiki, 8/12)** : la fin d'après-midi est l'ambiance de référence ; le plein jour un cran moins saturé ; la brume dorée
  rare ; la nuit de temps en temps, en ville. **Le monde reste du côté du coureur** : jamais plus réaliste que lui (tête un peu carrée,
  mollets à facettes). Ni nuages photographiques ni eau trop parfaite.

## Les règles de Kiki, pour chaque phase
- Chaque phase est **mesurée sur le vrai vélo** (un tour complet, deux fois, machine chaude : 30 images/s tenues, moins de 1 %
  d'images en retard) et **regardée image par image** (`riviere/outils/inspecter.py`, la douane du décor) avant de lui être montrée.
- **La netteté passe avant la fluidité** : jamais d'effet qui clignote ou change au hasard d'une image à l'autre ; aucun sinus dans un
  shader (la carte graphique du vélo, un Mali-G52, renvoie 0 pour un sinus d'un grand nombre).
- **Branche à part** (`pathetico-monde`, worktree `.claude/worktrees/pathetico-monde`) ; on enregistre à la fin de chaque phase ; rien
  en ligne ni dans `main` sans lui demander.
- Dépôt public : jamais de donnée, de jeton, ni d'image qui ne soit pas à nous. Des références, on garde les ingrédients, jamais les
  objets ni les images.

## Ce que coûte le monde sur le vélo (phase 0b, mesuré le 8/12)
Sur la scène d'essai de la phase 0a (`/monde/essais/`, fin d'après-midi), sur l'écran du vélo (Mali-G52, monde à 1920 × 1080).

**La méthode.** Le vélo n'a pas de chronomètre de carte graphique, et ses images par seconde sont arrondies à la fréquence de son écran
(~58 Hz : une image dure 17,2 ms, ou 34,4, jamais entre les deux). Alors on dessine le monde **10 fois par image** (`&charge=10`), caméra
arrêtée (`&fige=1`), sans plafond (`&ips=60`), et on éteint les morceaux un par un sans recharger (`&mesure=1`, `__montrer`, `__mesurer`) ;
ce qu'on gagne, divisé par 10, est le prix d'un morceau. Six endroits du tour (place, rue de l'escalier, quai, halage, chêne, retour),
l'écran refroidi sous 44 °C entre deux. Essayé et refusé : chronométrer un seul dessin en relisant un pixel (31 ms au lieu de 3, et
très bruité : entre deux dessins, la carte graphique ralentit).

**Ce que coûte un dessin du monde** (ms par image, les six endroits) :

| Morceau | Coût | Triangles | Dessins |
|---|---|---|---|
| Le terrain | 0,33 à 0,70 | 28 000 à 60 000 | 20 à 38 |
| Les routes et la place | 0 à 0,15 | 14 000 à 47 000 | 3 à 13 |
| Les bâtiments | 0 à 0,17 | 0 à 31 000 | 3 à 9 |
| Le fer forgé | 0 à 0,17 | ~1 000 | 0 à 6 |
| Les arbres | 0 à 0,39 | 8 000 à 61 000 | 2 à 19 |
| Objets, ouvrages, eau, lointain, ciel, effets | dans le bruit (± 0,1) | | |
| **Le cycliste** | **1,2** | 24 000 | 22 |
| Tout le monde, cycliste compris | 2,8 à 3,9 | 119 000 à 259 000 | 66 à 128 |

Ce qu'on en tire :
- **le décor entier ne coûte que 1,5 à 2,7 ms** : la lumière cuite dans les sommets rend chaque pixel presque gratuit ;
- **ce qui compte, c'est le nombre de dessins** (~0,02 ms chacun), presque pas le nombre de triangles (jusqu'à 330 000 mesurés) ;
- **le cycliste est le morceau le plus cher** : 1,2 ms de carte graphique à lui seul (22 dessins, un squelette qui plie ses 24 000
  triangles à chaque image), autant que tout le décor, **et 1,9 ms de processeur pour ses gestes** (pédalage, mains, corps : mesuré sur
  le vélo, `avancer` passe de 2,2 ms avec 1 cycliste à 7,9 ms avec 4). Un cycliste complet = **~3 ms par image** ;
- le reste d'une image (l'étalonnage plein écran, Chrome, le jeu) : ~13,5 ms, fixe ; **revu au lot 4 de Bulle (12/12, `riviere/MOTEUR.md`, « Ce que coûte une image
  de Bulle ») : dans Bulle, ce « fixe » n'existe pas** (ni étalonnage ni passe d'après) ; le processeur (~14 ms par image) travaille en même temps
  que la carte graphique (~20 ms à 800 MHz, dont ~3,5 ms quoi qu'on dessine : la composition de Chrome) ;
- **la finesse coûte peu** : un monde en 1280 × 720 au lieu de 1920 × 1080 ne gagne pas de temps mesurable sur le dessin du monde, et ~2 ms
  sur l'image entière. **On garde la pleine finesse** (la netteté d'abord, règle de Kiki) ; la richesse se paie en dessins, pas en pixels.
- le chargement de la scène d'essai sur le vélo : 17 s, dont 5,1 s pour les nuages.

**Vérifié sur de vrais tours** (deux tours complets chacun, plafond de 30) : avec 1 cycliste, 29,1 images/s, 0 à 0,1 % en retard
(18 ms par image sans plafond) ; **avec 4 cyclistes complets, raté** : 28,3 images/s, 4,9 % puis 4,6 % d'images en retard (27 ms par
image sans plafond, écran à 56 °C).

## Le budget
**Mis à jour au lot 4 de Bulle (12/12, mesuré sur le vélo au petit col, plafond 30)** : la carte graphique limite (pleine à 60 images/s) ;
marges à 30 images/s : **une passe plein écran de plus (~2,7 ms de carte graphique) tient, deux non** (3,5 % d'images montrées en retard) ;
**+720 dessins** tiennent ; le processeur a **+16 ms** de marge. Le modèle ci-dessous (en temps d'image sans plafond) reste une bonne
règle pour comparer deux décors entre eux ; la vraie limite se mesure avec `velo-ecran/diag.py --marge`.
Une image du vélo = **13,5 ms fixes + 0,7 ms de fond + 0,02 ms par dessin du décor + ~2,9 ms par cycliste complet**. À 30 images/s, une
image a 33,3 ms ; **le budget est de 25 ms écran frais**, pour encaisser la chaleur (vers 55 °C la carte graphique passe de 800 à 560 MHz)
et une image plus lourde que les autres. Concrètement :
- **le décor** : au plus ~300 dessins à l'écran (aujourd'hui 45 à 110) et au plus 400 000 triangles (au-delà, rien n'est mesuré). Il
  reste beaucoup de place pour enrichir le monde, à condition de **fusionner** : un bâtiment, une rue, un bosquet = des triangles rangés
  dans le même sac par tuile, jamais un dessin par objet ;
- **les cyclistes** : ton coureur complet (~2,9 ms), et **chaque autre cycliste doit coûter au plus ~1,3 ms** pour que 3 ou 4 tiennent :
  version simple dès quelques mètres (moins de dessins), gestes calculés moins souvent quand il est loin (une image sur deux ou trois),
  pas de cinématique inverse fine au loin. C'est un travail à part entière (phase 1 pour la mesure, phase 4 pour la vie).

Le chargement : **viser moins de 30 s** sur le vélo pour un niveau entier (Kiki : 30 s à 1 min, si la barre avance). Les nuages (5,1 s)
se calculent pendant que le monde se construit, et une fois pour toutes par ambiance (gardés sur l'appareil).

**L'outil qui refuse un niveau trop lourd** : `python riviere/outils/budget.py` (15 s sur le PC). Il pose la caméra du jeu tous les 10 m
le long du parcours, dessine, lit ce que la carte graphique reçoit vraiment (triangles et dessins, après le tri de ce qui est hors
champ : `window.__releve`), en déduit le temps sur le vélo, et refuse le niveau (code 1) au premier endroit hors budget, en disant où.
Scène d'essai avec 1 cycliste : au pire 270 000 triangles et 93 dessins, 18,5 ms : accepté ; avec 4 cyclistes complets : ~26,5 ms,
refusé (comme sur le vrai vélo). `--coureurs N` pour le nombre de cyclistes. Test : `tests/test_budget_monde.py`.

**Refaire les mesures** quand le rendu change (shader, cycliste, étalonnage) : `&mesure=1&charge=10&fige=1&ips=60&t=<mètres>`, puis
`__montrer("<morceau>", false); __mesurer(8)` → `window.__banc` (morceaux : terrain, route, objets, ouvrages, batiments, fer, arbres,
eau, loin, ciel, effets, coureur) ; `&coureurs=N` ajoute des cyclistes (côte à côte, puis 8 m devant). Mettre à jour `MODELE` dans
`budget.py` et le tableau ci-dessus.

## Le choix technique (recommandé par Claude, à valider par Kiki)
**Le monde cuit entre dans le vrai Pathetico** (et non l'inverse) : on garde tout ce qui décide *où* sont les choses, on change *comment*
elles sont dessinées. Pourquoi : la ville libre (`zone.js`, `zone_plan.js`), la piste, le décor posé par règles, le menu, les records,
le fantôme, le vélo et ses capteurs sont déjà là et marchent ; Kiki veut les garder. Une deuxième page de jeu (comme Échappée Belle) les
referait en double et finirait mise de côté.

Ce qui change, seulement à vélo d'abord (un interrupteur `CUIT` dans `moteur/depart.js`, `?cuit=0|1` pour comparer) :
1. **La lumière cuite dans les sommets**, à la construction (comme la scène d'essai) : chaque `Forme` (forme.js) a déjà, par sommet, sa
   position, sa normale et sa couleur ; à la fin d'une forme, la couleur reçoit le ciel, le sol, le soleil, l'ombre des creux et
   l'**ombre portée** (une grille d'occupation au mètre, trois rayons vers le soleil). Le sol de la ville (`zone_dessin.js`) et le
   terrain (`terrain.js`) pareil, avec des sommets au mètre près des bâtiments (ombres nettes).
2. **Une étape de plus au chargement**, avant le terrain : la grille d'occupation, remplie d'après ce que la ville a posé
   (`remplirZone` connaît déjà la place, la taille et la hauteur de chaque maison, mur, arbre). Le sol peut alors recevoir l'ombre des
   maisons avant qu'elles ne soient dessinées.
3. **Un matériau unique pour le monde** (`MAT_CUIT` : la couleur et la brume calculées par sommet ; le pixel ne fait qu'une lecture)
   à la place de `MAT_MONDE` (motifs et lumière par pixel) ; le contour, la passe du héros net et le monde en 540 deviennent inutiles à
   vélo (tout est à pleine finesse) ; l'étalonnage de la scène d'essai en fin d'image.
4. **Le ciel, l'eau, les effets de la scène d'essai** (ciel peint une fois avec ses nuages, eau sans sinus, halos et reflets de nuit,
   éclat du soleil) remplacent ceux d'`ambiance.js` à vélo ; les ambiances suivent le choix de Kiki (fin d'après-midi par défaut).
5. **Le kit du nouveau monde** : de nouvelles recettes dans `contenu/objets/` (façades à galeries, boutiques, église, pont de pierre,
   quai, bateau…), faites en `Forme` et rangées dans les sacs par tuile (un dessin par tuile et par matériau, jamais un par objet).
6. **Le cycliste** est éclairé comme le monde (même soleil, même ambiance). **Les autres cyclistes** coûtent au plus ~1,3 ms chacun :
   version simple (`figurineLoin` existe déjà dans Pathetico) et gestes calculés moins souvent quand ils sont loin.

Le rameur et le marcheur elliptique ne passent pas par `CUIT` : rien ne change pour eux (contrôlé par images avant / après, et
`__empreinteMonde`). Ils pourront l'adopter plus tard (le lot 8 de `PLAN-PATHETICO.md`).

Le risque principal : **le temps de chargement** (la cuisson des ombres est un calcul par sommet ; aujourd'hui Pathetico met 47 à 54 s
sur le vélo). La phase 1 le mesure dès le début ; si besoin, la grille d'ombre se calcule par tuile pendant qu'on roule déjà (comme les
tronçons), ou à plus gros grain au loin.

## Les phases
### Phase 0a — La direction artistique sur images (faite le 7-8/12)
Voir `MONDE-DA.md`. Kiki a choisi la fin d'après-midi.

### Phase 0b — La mesure, le budget, l'outil, le choix technique (faite le 8/12)
Ce fichier (« Ce que coûte le monde », « Le budget », « Le choix technique »), `riviere/outils/budget.py`, `tests/test_budget_monde.py`,
les mesures de `/monde/essais/` (`&mesure=1`, `&charge=N`, `&coureurs=N`, `__montrer`, `__mesurer`, `__releve`, `__pieces`).

### Phase 1 — Les 500 m parfaits (Opus 5.5, effort très élevé)
Dans le vrai Pathetico, à vélo : l'interrupteur `CUIT` et ses six points ci-dessus, sur **un circuit de 500 m** dessiné pour l'occasion
(`outils/zones/`, par `zone.py`) : un bout de ville (la place, une rue, le quai), un pont, un bout de campagne. But : aussi beau que la
scène d'essai, mais dans le jeu, avec le menu, les records, le fantôme, le vélo relié.
- `budget.py` passe sur le vrai jeu (le même `window.__releve` dans Pathetico) ;
- **les autres cyclistes à ~1,3 ms** (version simple, gestes moins souvent au loin), mesurés sur le vélo avec 3 cyclistes autour de toi :
  sans ça, deux vélos côte à côte ne tiennent pas dans le budget ;
- **l'essai de style demandé par Kiki** : nuages et eau « en aplats » (2 ou 3 tons nets, bords francs), à côté de la version actuelle,
  sur images, pour qu'il choisisse ;
- le temps de chargement mesuré sur le vélo, étape par étape ;
- avant de montrer : un tour complet deux fois sur le vélo, machine chaude (30 images/s, < 1 % en retard), `inspecter.py`, la douane.

**La séparation des jeux (Kiki, 8/12, avant la phase 1).** Le jeu de vélo devient un jeu à part : il tourne sur l'écran du vélo,
faible, alors que le rameur et le marcheur elliptique tournent sur le téléphone et le PC, puissants. Kiki : « on peut les séparer
totalement si c'est plus utile ». Donc **ne plus se gêner pour garder le rameur et le marcheur identiques** : le vélo a sa propre
page (sa propre liste de modules dans `page.py` ou un assembleur à lui) ; il reprend tels quels les fichiers qui ne changent pas (ville
libre, piste, menu, records, fantôme, Bluetooth et câble, coureur), et **copie dans un dossier à lui** ceux qu'il doit transformer
(rendu, forme, terrain, sol de la ville, ambiance…), au lieu d'y glisser un interrupteur `CUIT`. Le rameur et le marcheur gardent les
anciens fichiers et ne bougent pas : plus besoin de contrôles avant / après pour eux. Claude choisit le découpage le plus simple.
(« Cuit » veut dire : la lumière et les ombres calculées une fois au chargement et peintes sur chaque sommet, au lieu d'être
recalculées 30 fois par seconde.)

**Le plan court de la phase 1 (8/12, ordre revu avec Kiki : les risques d'abord ; effort « extra »)** :
1. **la page du vélo à part** (voir ci-dessus), qui marche comme aujourd'hui sur « La boucle des Quais » (`velo-quais`) ;
2. **la lumière cuite sur ce circuit existant** : grille d'occupation avant le terrain, lumière et ombres cuites dans les sommets
   (formes, sol de la ville, terrain), un seul matériau, ni contour, ni monde en 540, ni passe du héros ; **et tout de suite le
   temps de chargement mesuré sur le vélo, étape par étape** (< 30 s visés) : c'est le plus gros risque, à savoir avant le reste ;
3. **l'essai nuages et eau « en aplats »** sur `/monde/essais/`, contre la version actuelle, sur images de l'écran du vélo : Kiki
   choisit avant qu'on branche le ciel et l'eau (pour ne les brancher qu'une fois) ;
4. le ciel, l'eau, l'étalonnage et les effets de `/monde/essais/` dans la page du vélo, fin d'après-midi par défaut, version choisie ;
5. le circuit de 500 m (outil de la ville libre, sur le modèle de `outils/zones/velo_quais.py`) : la place et son marché, la rue qui
   descend et l'escalier, le quai et ses façades, le pont de pierre, un bout de chemin au bord de l'eau et de campagne ; deux de front ;
6. les premières recettes du kit (façades à galeries, boutiques, quai, pont de pierre, platanes, réverbères, escalier) ; **et les matières du sol « en aplats »** (Kiki, 8/12, après
   avoir choisi les nuages et l'eau en aplats : « pour les textures de la route, du trottoir, surtout de l'herbe, à voir pour rendre le
   truc beaucoup moins lisse ») : 2 ou 3 tons nets par matière, bords francs lissés sur un pixel, rien qui scintille au loin, à lui
   montrer sur images avant de les garder ;
7. les autres cyclistes à ~1,3 ms (version simple au loin, gestes moins souvent) : **but chiffré : toi + 3 cyclistes autour, 30
   images/s tenues et < 1 % en retard sur un tour chaud** ;
8. `budget.py` sur le vrai jeu, deux tours chauds sur le vélo, `inspecter.py`, la douane, puis seulement montrer à Kiki.

**Phase 1, étapes 1 et 2 faites (8/12)** :
1. **La page du vélo à part** : `page.page(..., velo=True)` (serveur d'essai : `?jeu=velo`, circuit `velo-quais` par défaut). Le vélo
   prend les fichiers du dossier `riviere/moteur_velo/` à la place de ceux de `moteur/` qui ont le même nom (aujourd'hui `rendu.js`,
   `forme.js`, `terrain.js`, `zone_dessin.js`, `immobile.js`), plus les siens (`cuisson.js`, juste après `immobile.js` :
   `VELO_EN_PLUS` de `page.py`). Interdit d'y copier un fichier que le moteur sans dessin relit (outils, zone, piste, plan, zone_plan,
   zone_rame, champ : `page.py` refuse). Le rameur, le marcheur et le jeu en ligne (`pathetico.py`) n'ont pas changé : **le jeu en
   ligne ne prend pas encore la page du vélo** (à décider avec Kiki quand on publiera).
2. **La lumière cuite** (`moteur_velo/cuisson.js`, `?cuit=0` = l'ancien rendu pour comparer) : à la fin du chargement (étape
   « immobile »), avant de figer le monde :
   - **la grille des ombres** : une grille tournée vers le soleil, des cases de 75 cm (`?cuit_case=`), sur la piste et 70 m autour ;
     chaque case note de quelle hauteur à quelle hauteur quelque chose y bouche le soleil (maisons, arbres, ponts, murs, forêt :
     `FAIT_OMBRE`), puis un seul balayage depuis le soleil en tire, pour chaque case, la tranche de hauteur qui est à l'ombre ; gardée
     comme une petite image (2,6 millions de cases) ;
   - **chaque sommet du monde fixe** (formes, sol de la ville, terrain) reçoit deux couleurs déjà éclairées, au soleil et à l'ombre :
     le ciel (plus clair vers le haut), le rebond chaud du sol, le soleil doré de la fin d'après-midi (32°, 18° de haut), le creux au
     pied des murs et des objets posés ; le sol de la ville prend ses couleurs dans le même hasard doux que son shader (sans le grain fin,
     plus petit qu'un sommet) ; le bord ondulé des chemins de terre est gardé par sommet (`aBord`) ;
   - **en jeu**, un seul matériau (`MAT_CUIT`) : près de la caméra (moins de 45 à 70 m), chaque pixel relit l'ombre dans l'image
     (bords nets, même au milieu d'un grand triangle) ; plus loin, l'ombre du sommet ; la brume par sommet. Ni contour, ni monde en 540,
     ni passe du héros : **le monde est dessiné à la pleine finesse de l'écran (1920 × 1080)**, le coureur avec lui. Plus d'ombres
     « en galette » sous les objets (`ombre()` de forme.js ne fait rien). Aucun sinus, rien au hasard d'une image à l'autre.
   - **La fluidité** (à l'arrêt, sans plafond, au bois de la Garenne, l'endroit le plus lourd) : 34 à 36 images/s, l'ancien rendu 33 à 35
     (en 960 × 540 avec contour) : la pleine finesse ne coûte rien de plus. La première version de l'ombre au pixel en coûtait 13 ms
     (27 images/s) : refaite plus légère (`CUIT_FS`). Pas encore mesurée sur un tour entier (étape 8).
   - Pas encore : le ciel, l'eau et l'étalonnage de `/monde/essais/` (étape 4) ; l'eau, la piste et ce qui bouge gardent leurs
     matériaux d'avant ; le coureur n'a pas d'ombre portée (comme depuis le lot 2e).

**Le chargement sur le vélo, mesuré le 8/12** (« La boucle des Quais », le vrai menu, monde construit derrière, secondes) :

| | Terrain | Ville (plan) | Décor | Immobile (dont cuisson) | Envoi | **Total** |
|---|---|---|---|---|---|---|
| Sans lumière cuite, 1er chargement | 12,7 | 6,8 | 13,2 | 2,9 | 1,0 | **37,0** |
| Sans lumière cuite, ensuite | 1,3 | 9,2 | 13,8 | 2,8 | 0,9 | **30,2** |
| Avec, 1er chargement | 12,7 | 6,8 | 12,5 | 7,1 (4,4) | 0,9 | **40,3** |
| Avec, ensuite | 1,4 | 9,1 | 13,5 | 7,0 (4,1) | 0,8 | **34,0** |

La cuisson coûte ~4 s sur le vélo : la grille des ombres 1,6 à 1,7 s (4 millions de points posés), le sol sous la grille 0,2 s, le
balayage 0,5 s, les 913 000 sommets 1,9 s (sur le PC : 0,9 s en tout). « Ensuite » = le terrain relu dans le cache de l'appareil (il
ne sert que si l'adresse est la même). **Les 30 s ne sont pas tenus (34 s)**, mais la lumière cuite n'en est pas la cause principale :
le décor (13 à 14 s) et la ville (7 à 9 s) d'aujourd'hui pèsent le plus, et ce sont eux que les étapes 5 et 6 refont. Pistes si besoin :
la cuisson des sommets dans un fil à part (Web Worker), la grille à 1 m au loin, garder le monde cuit d'un jour à l'autre sur l'appareil.
Un des quatre premiers chargements a pris 68 s (le premier après le changement de page ; cause pas trouvée) : à surveiller.

**Phase 1, étapes 4 à 6 (8/12)** :
4. **Le grand air sur la page du vélo** (version B, choisie par Kiki) : le ciel peint une fois (nuages en aplats calculés dans un fil
   à part), les couronnes de relief, la lueur dorée vers le soleil dans la brume, l'éclat du soleil, l'eau en aplats
   (`moteur_velo/eau.js`), l'ambiance fixée à la fin d'après-midi (`moteur_velo/ambiance.js`) ; **l'étalonnage de l'essai sans passe à
   part** : dessiner le monde dans une image puis la recopier étalonnée coûtait ~3 ms sur le vélo (au bois, sans plafond : 30-32
   images/s au lieu de 33-37) ; la même formule est maintenant appliquée là où elle coûte le moins : au sommet pour le monde cuit et
   les couronnes, une fois pour toutes pour le ciel (ses couleurs au chargement, ses nuages dans leur fil ; il couvre tout l'écran : au
   pixel il coûtait ~4 images/s au bois), au pixel seulement pour l'eau, le coureur et les petits matériaux (`etalGA`, `etalPx`,
   `etalGATout` de `moteur_velo/rendu.js`) ; le vignetage, lui, est calculé **à chaque sommet** (`vigSommet` : sa place sur l'écran,
   mêlée d'un coin à l'autre du triangle) : le voile posé sur tout l'écran coûtait ~3 ms, le même calcul au pixel dans chaque matériau
   ~5 ms ; écart avec le calcul au pixel : 1 à 2 niveaux de couleur sur 255. Mêmes couleurs que la passe (contrôlé sur le PC, image par
   image). Pour mesurer : `?etal=0` (rien), `?etal_cuit=0` (pas sur le monde cuit), `?etal_px=0` (pas au pixel), `?etal_sans=eau,coureur,…`
   (pas sur ces objets), `?vig=0` (sans vignetage), `?vig=pixel`, `?vig=voile` (les anciens). **Leçon de l'écran du vélo** (une carte
   graphique à un seul cœur, 1920 × 1080) : chaque opération faite à chaque pixel coûte ~0,15 ms ; ce qui peut l'être se calcule au
   sommet ou une fois pour toutes. **L'ordre de dessin du sol** (`ORDRE_SOL` : le sol de la ville, puis l'herbe, le sol lointain, le
   terrain dessous ; `?ordre_sol=0` pour comparer) : +1 à 2 images/s (la carte graphique du vélo écarte déjà seule une partie des pixels
   cachés). **Fluidité au bois sur le vélo** (images comptées sur 2 × 20 s, sans plafond, chaud) : 31,0-31,6 images/s, 36,3-36,4 sans
   l'étalonnage (`?etal=0`) : il coûte encore ~4,5 ms, trop (le budget est de 25 ms par image) ; **à alléger avant l'étape 7**. Où il
   part (même vue, même mesure) : sans l'étalonnage au pixel (`?etal_px=0`) 35,1 images/s (~3,5 ms), au sommet et dans le ciel il ne
   coûte que ~0,7 ms ; sans lui sur l'eau seule 33,9 (~2,3 ms), sur le coureur seul 33,8 (~2,4 ms ; c'est pourtant un petit bout de
   l'écran), sur les particules et les halos rien de mesurable. **La suite** : étalonner une fois pour toutes les quelques tons de l'eau
   en aplats avant de les mêler, et les couleurs du coureur à ses sommets.
   Piège : un commentaire `//` dans le texte d'un shader avale la fin de sa ligne (tout le monde était dessiné à l'ombre).
5. **« Le tour du bourg »** (`velo-bourg`, 548 m de décor en boucle, dessin : `riviere/outils/zones/velo_bourg.py`, puis
   `python riviere/outils/zone.py velo-bourg` ; ouvert par défaut par `?jeu=velo` du serveur d'essai) : la rue Haute et la place du
   Marché (fontaine, boutiques), la rue qui descend vers la rivière, le quai des Façades (galeries, promenade et platanes au bord de
   l'eau), le pont de pierre à trois arches, le chemin de halage sous les saules, le pont de bois, la route des champs (blés,
   tournesols, meule, panneau « LE BOURG »). Hauteur 3,6 à 8,5 m, pente la plus forte 8,8 %, 36 m au plus sans rien, 137 000
   triangles de décor, 1 174 objets, 888 arbres au loin ; chaussées de 5,4 à 6,2 m (deux de front). Pas encore : l'escalier (une rue
   en escalier ne se prend pas à vélo : il sera posé à côté), la halle couverte du marché, l'église.
6. **Le kit, premier lot, et le sol en aplats** : la façade à galeries (`contenu/objets/monde-bourg.js`, style de rue `"galeries"`,
   voir `MONDE-DA.md`) ; le quai, le pont de pierre, les platanes et les réverbères sont ceux qui existaient (à refaire s'ils détonnent) ;
   **le sol en aplats à l'essai** (`?sol=aplats`, voir `MONDE-DA.md`), coût sur le vélo (sans plafond) : au halage 37,2 → 28,8 images/s
   (~8 ms, l'herbe remplit l'écran), sur le quai 44,3 → 35,8 (~5 ms) ; à alléger encore si Kiki le choisit. **Kiki choisit sur images** (A : le sol
   uni, B : en aplats) : `riviere/outils/planches/monde-1-sol-planche.jpg`, `monde-1-bourg-planche.jpg`, `monde-1-bourg-*-{A,B}.jpg`
   (hors dépôt, prises sur l'écran du vélo).

### Phase 2 — Le kit et les grands moments, avec une vitrine (Opus 5.5, effort très élevé)
Les pièces d'architecture (styles de ville : le bourg de pierre, les galeries en fer, le port…), les lieux qui font une ville (place,
marché, église, café, pont), la campagne (champs, haies, vergers, ferme, grand arbre), et les grands moments (le belvédère, l'escalier,
le pont, le quai et son bateau, la descente vers la rivière…), chacun passé à la douane et au budget. **Le contrôle « deux de front »** :
partout la place de deux vélos côte à côte (triporteur compris), un passage étroit reste court, sinon le niveau est refusé. Une vitrine :
un circuit qui montre tout le kit.

### Phase 3 — Le niveau entier, 3 à 5 km
Un vrai parcours varié, puis le générateur (« Créer un circuit », le circuit du jour) qui pioche dans le kit, refusé s'il sort du budget.

### Phase 4 — La vie
Des habitants, d'autres cyclistes, des bêtes, ce qui roule, ce qui bouge (fumée, drapeaux, linge, fontaines), dans la même langue que
le coureur, dans le budget (un cycliste ou un habitant animé coûte cher : versions simples au loin).

## État
- 7-8/12 : phase 0a faite (`MONDE-DA.md`) ; Kiki choisit la fin d'après-midi ; règle « le monde reste du côté du coureur ».
- 8/12 : phase 0b faite (mesures, budget, `budget.py`, choix technique). Kiki a validé le choix technique et dit « Oui, phase 1 » ; 
  8/12 (soir) : Kiki décide de séparer le jeu de vélo des autres et accepte le plan court revu (ci-dessus), en effort « extra » ;
  il reprend dans une nouvelle conversation (« Pathetico monde : phase 1 »). Branche `pathetico-monde`, pas dans `main`, rien en ligne.
- 8/12 (phase 1) : étapes 1 et 2 faites (la page du vélo à part, la lumière cuite sur `velo-quais`, le chargement mesuré : 34 s
  ensuite, 40 s la première fois, dont ~4 s de cuisson). **Arrêt pour montrer à Kiki** (images avant / après prises sur l'écran du
  vélo : `riviere/outils/planches/monde-1-cuit-*.jpg`, hors dépôt). Ensuite : l'étape 3 (nuages et eau « en aplats », Kiki choisit).
- 8/12 (phase 1) : Kiki dit « Oui, étape 3 ». **Étape 3 faite** : nuages et eau « en aplats » sur `/monde/essais/` (`&nuages=aplats`,
  `&eau=aplats`, détails dans `MONDE-DA.md`), à côté de la version actuelle, pris sur l'écran du vélo (fin d'après-midi, trois vues :
  le chemin de halage, la rivière vue du pont, la rivière face au soleil) : `riviere/outils/planches/monde-1-aplats-*.jpg` (hors dépôt).
  Les nuages en aplats se calculent un peu plus vite au chargement (4,7 s au lieu de 5,2 s sur le vélo). L'eau en aplats coûte ~2 ms
  de plus par image là où elle remplit l'écran (vue face au soleil, sans plafond, 20 s : 40,9 → 37,9 images/s ; sans conséquence à
  30 images/s, il reste ~10 ms de marge). **Arrêt : Kiki choisit**
  (A, B, ou les nuages de l'un et l'eau de l'autre) ; ensuite l'étape 4 branche la version choisie dans la page du vélo.
- 8/12 (phase 1) : **Kiki choisit B** (nuages et eau en aplats ; plus tard les matières du sol aussi, étape 6). **Étape 4 branchée, pas finie** :
  ciel peint une fois (nuages en aplats calculés dans un fil à part), couronnes de relief, lueur dorée vers le soleil dans la brume, éclat
  du soleil, étalonnage de l'essai (`?etal=0` pour comparer), eau en aplats (`moteur_velo/eau.js`), ambiance fixée à la fin d'après-midi
  (`moteur_velo/ambiance.js`). Vu sur le PC (aucune erreur). Chargement sur le vélo : 34,1 s ensuite (comme avant : les nuages, 7 s dans
  leur fil, ralentissent le terrain de ~2 s), 68,6 s le premier après le changement de page (le même cas inexpliqué qu'avant). **Reste** :
  la fluidité au bois avec et sans étalonnage et les images sur l'écran du vélo (mesure interrompue par la limite d'utilisation), les tests,
  l'herbe très saturée à revoir ; puis les étapes 5 à 8.
- 8/12 (phase 1, suite) : **étapes 4, 5 et 6 (premier lot) faites**. Étape 4 : l'étalonnage et le vignetage placés là où ils coûtent le
  moins (sommet, une fois pour toutes, pixel seulement pour l'eau, le coureur et les petits matériaux), l'ordre de dessin du sol ; au
  bois, sans plafond, 31 images/s (36 sans étalonnage) : **encore ~4,5 ms de trop, à trouver avant l'étape 7**. Étape 5 : « Le tour du
  bourg » (`velo-bourg`). Étape 6 : la façade à galeries, et le sol en aplats à l'essai (allégé de 10 à 29 images/s au halage, il coûte
  encore 5 à 8 ms). **Kiki choisit B (8/12 au soir : « je préfère le sol en aplats, mais s'il consomme beaucoup, je suis un peu embêté ») : le sol en aplats par défaut sur la page du vélo (`?sol=uni` pour comparer), à alléger** ; images sur `riviere/outils/planches/monde-1-sol-planche.jpg` et
  `monde-1-bourg-planche.jpg` (hors dépôt, prises sur l'écran du vélo). Ensuite : alléger l'étalonnage (et le sol B s'il est choisi),
  puis l'étape 7 (les autres cyclistes à ~1,3 ms) et l'étape 8 (le tour entier mesuré deux fois).
- 9/12 (phase 1, suite ; **nouvelle méthode de Kiki** : mesurer surtout sur le PC ; sur le vélo, une seule mesure courte à la fin d'un
  lot, quelques endroits fixes, 20 s chacun, annoncée avant avec sa durée, jamais quand il roule ; à la fin, onglets d'essai fermés,
  retour au Menu perso, `adb forward/reverse --remove-all` ; montrer quelque chose à chaque arrêt, **toujours à côté de l'ancien
  Pathetico**). Ordre : 1) trois sols sur images, il choisit ; 2) alléger jusqu'à 30 images/s partout avec marge (l'étalonnage de l'eau
  et du coureur calculé une fois, le sol choisi) ; 3) lui permettre d'essayer « Le tour du bourg » en roulant ; 4) étapes 7 et 8.
  **1) fait** : la version C, `?sol=pixels` (`SOL_PIXELS` de `moteur_velo/cuisson.js`, voir `MONDE-DA.md`) : le grain de l'ancien
  Pathetico (les touffes de `DETAIL`, 9,4 cm la case, lues sans lissage ; grain et cailloux sur la terre ; bord des chemins en escalier
  de pixels), dans la lumière du nouveau monde ; une seule lecture d'image par pixel, sans condition. Planches prises **sur le PC**
  (1920 × 1080, 5 endroits du tour du bourg, l'ancien Pathetico en `leger=1` comme sur le vélo) :
  `riviere/outils/planches/monde-1-sol3-planche.jpg` et `monde-1-sol3-zoom.jpg` (hors dépôt ; images une à une dans `planches/sol3/`).
  **Arrêt : Kiki choisit A, B ou C** ; seule la version choisie sera mesurée.
- 9/12 : **Kiki choisit C** (« les grains de pixels, ça donne une vraie identité au jeu », à condition de ne pas coûter plus) : **C par
  défaut sur la page du vélo** (`?sol=aplats` : B, `?sol=uni` : A). Mesuré sur le PC (Adreno 685, la vraie carte graphique, 1920 × 1080,
  le monde redessiné 40 fois puis relu, 4 endroits, médiane de 3-4) : au-dessus du sol uni, **B +0,8 à 1,1 ms, C +0,3 à 0,45 ms** (C
  coûte moitié moins que B). L'effacement au loin calculé par une droite de la distance au lieu d'une dérivée à chaque pixel (les
  dérivées coûtent cher sur le Mali) : plein jusqu'à 5,3 m, effacé à 17 m ; vérifié en comparant deux images à 5 cm d'écart : il bouge
  moins que la version à dérivée partout. Sur le vélo, B coûtait 5 à 8 ms : C devrait coûter environ la moitié (à mesurer une fois, à la
  fin du lot 2-3).
- **Idée de Kiki (9/12) : le même grain de pixels sur le cycliste**, encore « pas très bien intégré au reste de la DA ». Faite pendant
  l'étape 2, avec son étalonnage calculé une fois (ses couleurs cuites à ses sommets), montrée sur images à côté de l'actuel.
- 9/12 : **2) fait sur le PC, pas encore mesuré sur le vélo** :
  - **le coureur cuit** (`COUREUR_CUIT` de `moteur_velo/cuisson.js`, branché par `eclairerCoureur` de `contenu/montures/figurine.js`
    seulement sur la page du vélo ; `?perso=0` : l'ancien) : le corps et les pièces du vélo quittent l'ancien matériau du monde (tout au
    pixel : paliers, six lampes, motif, puis l'étalonnage) pour la lumière cuite du monde calculée à chaque sommet (même ciel, même
    rebond, même soleil de fin d'après-midi, même haut adouci), **l'ombre des maisons et des arbres relue dans l'image d'ombre** (il
    passe à l'ombre d'un platane comme le sol ; avant, il restait au soleil), la brume, l'étalonnage et le vignetage ; le pixel ne lit
    que **le grain de pixels** demandé par Kiki (le motif `DETAIL` sans lissage, fixé au corps, cases de 3 cm, ± 8 %, effacé de 12 à 25 m ;
    `?grain_t=` en mètres, `?grain_c=` la force, 0 = sans). Planche : `riviere/outils/planches/monde-1-coureur-planche.jpg` (hors dépôt :
    l'ancien Pathetico, le coureur d'avant, cuit sans grain, grain fin 3 cm, grain franc 5 cm). Sur le PC le coût ne bouge pas (sa carte
    graphique dessine les pixels bien plus vite que celle du vélo ; vérifié : la mesure « ?etal_sans=coureur » du 8/12 ne retirait bien
    que le coureur et son vélo) ; le gain attendu est sur le vélo (l'étalonnage du coureur au pixel y coûtait ~2,4 ms) ;
  - **l'eau étalonnée au sommet** (`moteur_velo/eau.js`, `?eau_etal=pixel` : l'ancienne façon) : ses tons (fond, reflet du ciel, rides,
    éclat du soleil, écume, brume) étalonnés et vignettés à chaque sommet, le pixel ne fait que les mêler ; image identique sur le PC
    (écart seulement sur un trait près de la berge au loin) ; sur le PC −0,05 à −0,08 ms ; sur le vélo, l'étalonnage de l'eau au pixel
    coûtait ~2,3 ms ;
  - les endroits les plus lourds du tour du bourg sur le PC : la place du marché (0-40 m, 5,1-5,6 ms) et le pont de bois (440 m, 4,8) ;
    le halage (330 m) était le pire sur le vélo à cause du sol B. **La mesure courte sur le vélo** (à demander à Kiki quand le vélo est
    libre, ~6 min) : 20, 160, 330 et 440 m, 20 s chacun sans plafond, l'ancien réglage (`?sol=aplats&perso=0&eau_etal=pixel`) puis le
    nouveau ; ensuite onglets fermés, Menu perso, `adb forward/reverse --remove-all`.
  - **mesuré sur le vélo (9/12, la mesure courte, ~6 min)** : sans plafond, caméra arrêtée, 20 s par endroit, l'ancien réglage (sol B,
    coureur et eau d'avant) puis le nouveau (sol C, coureur cuit, eau au sommet) : place 36,5 → 39,6 images/s, quai 35,1 → 38,4,
    halage 28,6 → 30,6, pont de bois 29,4 → 30,3 (écran à 49 °C puis 52-53 °C : le nouveau mesuré plus chaud, donc un peu désavantagé).
    **Gagné : 1 à 3 images/s partout ; mais au halage et au pont de bois on est juste à 30 sans plafond : pas encore la marge voulue**
    (viser ~36, soit ~5 ms de moins à ces deux endroits). Pistes : ce qu'il y a à l'écran au halage et au pont (les saules, l'eau qui
    remplit l'écran, le sol C de près), mesurées sur le PC morceau par morceau avant de revenir sur le vélo. Serveur d'essai sur une autre
    porte que 8780 (`PORT_PC=8790`, un ancien serveur occupait 8780) ; ensuite onglets fermés, Menu perso, `adb forward/reverse --remove-all`.
  - **Alléger le halage et le pont (9/12, Kiki : « je te fais confiance », alléger d'abord)** : quatre économies, **même image** (comparée pixel
    à pixel aux mêmes endroits ; seuls les bords des nuages bougent de moins d'un pixel), mesurées sur le PC en image doublée (3840 × 2160, pour
    qu'il soit limité par ses pixels comme le vélo ; le PC à 1080 ne voit presque rien) :
    - **le ciel cuit** (`CUIT_CIEL` de `moteur_velo/rendu.js`, `?ciel=calcul` : l'ancien) : le fond du ciel (dégradé, brume du bas, lueur et disque
      du soleil) peint une fois par la carte graphique dans une image (2048 × 512, de −6° à 70°), la direction de chaque pixel venue des sommets
      de la sphère : deux lectures par pixel au lieu d'atan, asin et deux puissances ; ciel seul : 2,4 → 1,7 ms ;
    - **le ciel après le monde** (`CIEL_APRES`, `?ciel_apres=0`) : chaque matériau du monde marque ses pixels (stencil), puis le ciel ne se peint
      que sur les pixels restés vides (avant : tout l'écran, puis recouvert aux deux tiers) ;
    - **l'eau** (`?eau_bruit=calcul` : l'ancienne) : ses rides lues dans une image de bruit cuite au chargement (512 × 512, une lecture au lieu
      de 16 hasards), un seul `fwidth` au lieu de quatre ; eau seule au pont −0,8 ms ;
    - **l'ombre au pixel seulement où elle peut changer** (`OMBRE_TRI` de `cuisson.js`, `?ombre_tri=0`) : à la cuisson, chaque triangle regarde
      les cases de l'image d'ombre qu'il touche (élargies du balancement du vent pour les arbres) ; toutes au soleil, ou toutes à l'ombre et ses
      sommets aussi : le pixel ne relit rien ; 47 % des sommets en profitent ; vérifié sur 486 000 points pris dans les triangles : 0 écart ;
    - en tout, image doublée sur le PC : place 14,9 → 12,8 ms, quai 14,3 → 12,4, halage 13,2 → 10,8, pont 14,9 → 13,0.
    **Mesuré sur le vélo (9/12, la mesure courte)** : sans plafond, caméra arrêtée, 20 s par endroit, avant (`?ciel=calcul&ciel_apres=0&
    eau_bruit=calcul&ombre_tri=0`, écran à 47 °C) puis après (51 °C : désavantagé) : place 39,3 → 42,8 images/s, quai 37,4 → 39,6, **halage
    30,9 → 37,5, pont de bois 30,3 → 37,3**. **La marge visée (~36 sans plafond) est atteinte partout** ; images en retard au 9e décile :
    51-69 ms → 34-52 ms. Reste à le vérifier en roulant (un tour entier, étape 8) et à proposer l'essai en roulant à Kiki (point 3).
  - **3) l'essai en roulant, préparé (9/12, Kiki : « Oui, prépare-le »)** : pour essayer « Le tour du bourg » en roulant, une adresse d'essai à part sur Cloudflare (l'aperçu gratuit de
    la branche, protégé par la même connexion), une tuile dans le Menu perso ; le vrai Pathetico ne change pas. À faire seulement avec son
    accord (rien en ligne sans lui).
    Fait : `python riviere/outils/pathetico.py --monde <dist>/monde` fabrique la page du vélo de cette branche (« Le tour du bourg »,
    toujours au départ : `force`, le circuit choisi au menu n'est jamais gardé, sinon il passerait au vrai Pathetico, même adresse) avec son
    sol pré-calculé (`preparer_sols.cjs` lit la version de la page du vélo et prend les fichiers de `moteur_velo/`) ; vérifiée sur le PC
    (`pathetico_essai.py`, `/monde/?machine=velo&leger=1` : le sol arrive de `/monde/sols/`, le vrai Pathetico garde son circuit). Côté
    `main`, sur `main` : la tâche
    `pathetico.yml` fabrique `/monde/` depuis `origin/pathetico-monde` (sans jamais bloquer la publication ; republier :
    `gh workflow run pathetico.yml --ref main`), tuile « Tour du bourg (essai) » du Menu perso
    (`https://pathetico.pages.dev/monde/?machine=velo&cable=1&menu_perso=1`), appli fabriquée. **Fait avec l'accord de Kiki (9/12)** : branche
    envoyée, `main` 111405d (publication réussie, `/monde/` et son sol en ligne), Menu perso installé sur le vélo (tuile vue à l'écran).
    Reste : le tour de Kiki en roulant. La page d'essai n'est refaite que par `gh workflow run pathetico.yml --ref main` (ou un envoi sur `main`).
  - **4) Le tour de Kiki en roulant (9/12) et l'identité d'abord.** Son avis : bien moins flou, peu de scintillement (sauf des fenêtres à
    gauche juste après la place : ⚑), mais 25 images/s en roulant en ville et au début (les mesures à l'arrêt disaient 37-42) ; surtout
    « pas de charisme, pas d'identité, de la 3D de base : une maison, c'est un cube avec un toit », « pas envie de jouer dans ce niveau ».
    Kiki : « l'identité d'abord ». Fait : **l'architecture en trois styles, à l'essai** (`contenu/objets/monde-style.js`, `?archi=`,
    sans rien : comme avant), chacun d'après une de ses références : `conte` (Sea of Thieves : rez-de-chaussée de pierre, étages à
    colombages qui avancent sur la rue et se décalent, grands pignons sur rue aux tuiles en rangées qui s'affaissent, cheminées tordues,
    oriels, enseignes pendues, jardinières, linge), `belle` (Expédition 33 : pierre crème à refends, corniches, portes-fenêtres à
    balcons de fer, toit de zinc à la Mansart et lucarnes, devantures peintes, stores rayés), `sud` (la Nouvelle-Orléans : planches à
    clin de couleur, galeries sur poteaux au plafond bleu ciel, fougères suspendues, guirlandes d'ampoules, volets à persiennes) ; des
    pigeons, des vélos garés, des pots ; une halle et trois étals sur la place (`halle_marche`, `etal_place` dans `velo_bourg.py`,
    rien sans `?archi=`). Triangles du niveau : 322 000 → 507 000 (conte) à 584 000 (sud), pas encore mesuré sur le vélo.
    Planches : `riviere/outils/planches/monde-styles-planche.jpg` et `monde-styles-facades.jpg` (hors dépôt). **Kiki choisit**
    (ou un mélange) ; ensuite : la vie (passants, animaux), le style étendu au quai et au reste, puis la fluidité mesurée en roulant.
5.  **La DA à part du pays (9/12)**. Kiki, devant les trois styles : « exactement le même style sur les 3, juste l'architecture » ; il veut une DA
    qui se reconnaisse et qu'on applique à n'importe quel pays (« un niveau en Allemagne, en France, au Texas, au Japon, et que la DA suive »).
    Donc deux couches : **le pays** = ce qu'on dessine (recettes, `?archi=`, à étendre par pays) ; **la DA** = la façon de dessiner, la même
    partout. Premier essai de DA par une passe sur toute l'image (couleur + profondeur, `DA_GLSL` de `moteur_velo/rendu.js`, `?da=`, sans : rien
    ne change) : `ligne` (ligne claire de BD : aplats à deux tons, encre noire aux silhouettes, plis et fenêtres, couleurs claires), `peinte`
    (touches de pinceau par un filtre de Kuwahara, lumière dorée et ombres bleu-violet), `pixel` (avec `&h=270` : gros pixels, palette de 24
    couleurs faite pour le jeu, contour d'un pixel), `aquarelle` (papier, pigment au bord des taches, bords qui tremblent, trait de crayon).
    Planche `riviere/outils/planches/monde-da-planche.jpg` (hors dépôt, place et halage, à côté d'aujourd'hui). Coût sur le vélo pas mesuré :
    `ligne` et `pixel` légères, `aquarelle` moyenne, `peinte` trop chère telle quelle (100 lectures par pixel). **Kiki choisit une direction** ;
    ensuite la DA ira aussi dans les matières (palette, lumière cuite, ciel) et pas seulement dans la passe, puis un deuxième pays pour vérifier
    qu'elle suit.
    **Kiki choisit la ligne claire (9/12)** (« ça donne une cohérence à peu près à tout », à condition que le cycliste et le vélo soient d'une
    qualité exceptionnelle ; l'herbe trop verte : plus tard). Fait : `?da=ligne` par défaut sur la page du vélo (`?da=0` : sans) ; les sombres
    restent sombres (le cuissard et les pneus viraient au bleu vif), paliers doux de deux ou trois tons ; avec la ligne claire, le sol uni par
    défaut (le bord en escalier du sol C s'encrait en dents de scie : `?sol=pixels` pour revenir) et le coureur sans grain (`?grain_c=`) ; le
    trait entre deux couleurs seulement à moins de ~30 m. Coût sur le PC : +0,4 à +1 ms par image ; sur le vélo pas mesuré (une passe de plus sur
    toute l'image, ~19 lectures par pixel : à mesurer, à alléger si besoin). Planche `riviere/outils/planches/monde-ligne-claire-planche.jpg`.
    Reste vu sur les images : les rangs de blé et les roseaux encrés en gribouillis au second plan, des taches sur la route en dégradé (pont de
    bois), et surtout **le cycliste et le vélo à porter au niveau de la DA** (prochain chantier).
    **Le cycliste en héros de BD (9/12)** : le coureur cuit marque ses pixels (alpha 0,5, `COUREUR_CUIT` de cuisson.js) ; la passe d'encre lui
    donne un contour épais tout autour (8 lectures sur un petit cercle, la profondeur relue seulement à son bord) et des traits intérieurs plus fins
    que le décor (un bras devant le maillot) ; sur lui, pas de paliers de la passe ni de trait entre deux couleurs : il a ses propres aplats, au
    soleil et à l'ombre, la limite décidée au pixel (le ciel ne le dégrade plus de haut en bas). Avec une DA, plus de passe du héros (sur l'écran
    léger du vélo, il aurait été dessiné après l'encre, donc sans trait). Coût sur le PC, ligne claire entière : +1,7 à 2 ms par image par
    rapport à sans DA ; **sur le vélo pas mesuré : c'est le risque** (une passe de ~25 lectures par pixel à 1920 × 1080 sur la Mali). Planche
    `riviere/outils/planches/monde-ligne-claire-heros.jpg` (aujourd'hui, ligne claire d'avant, ligne claire + héros). Pas encore regardé : la
    danseuse, l'arrêt pied à terre, le fantôme (voile transparent, sans son trait).
- **6. Une image cible, puis le cel shading (9/12, au soir)** : Kiki, découragé (« il n'y a aucune DA », la journée de filtres « a servi à
    rien »), trois références de jeux en cel shading. **Méthode changée** : une image cible d'abord (trois captures propres du jeu redessinées par
    ChatGPT avec une consigne écrite par Claude : `riviere/outils/planches/monde-cible-*.jpg`, `monde-cible-chatgpt-*.webp`,
    `monde-cible-consigne.txt` ; planche `monde-cible-planche.jpg`), puis on s'en approche, le cycliste d'abord, puis tout le monde d'un coup
    (mêmes règles partout), comparé à la cible, une mesure sur le vélo à la fin. Leçon : ChatGPT a gardé nos formes ; ce qui fait la cible, c'est
    la lumière en deux tons francs, une palette adoucie (vert sauge, ardoise, crème), des ombres franches bleutées, un trait fin sur le cycliste
    seul ; la ligne claire d'hier faisait l'inverse (couleurs saturées, encre partout). **Le cycliste en cel shading, par défaut sur la page du
    vélo** (`DA_CEL` de cuisson.js ; `?da=ligne` l'ancienne, `?da=0` sans) : plus aucune passe sur l'image ; ses deux tons nets (soleil / ombre),
    éclaircis vers un blanc chaud pour les couleurs claires ; **son trait fin** (`TRAIT` : une coque retournée sous chaque pièce du coureur et du
    vélo, poussée de 2 px à l'écran pour 1 080 de haut, `?trait=`, normales lissées pour qu'elle ne se fende pas ; elle suit les os, la
    visibilité et les détails au loin ; jamais dans l'ombre ni le fantôme) ; **son ombre revient**, nette et bleutée (`?ombre=0` sans). Coût sur
    le PC (mesure bruitée) : +0,5 à 1 ms par image ; pas mesuré sur le vélo. Planches `monde-cel-1-cycliste.jpg` (avant, maintenant, cible) et
    `-zoom.jpg`. **Retouches de Kiki (9/12 : « la rigueur », le trait net qui ne mange jamais un petit élément, parfois simplifié)** : la coque du trait reculée de 4 cm en profondeur seulement (même place à l'écran) : une pièce collée à une autre (le flanc crème sur le pneu, la jante, les bouts du guidon, la manche) ne la recouvre plus, le guidon est blanc uni avec son trait, le flanc se voit sur les deux roues ; pas de trait sur la chaîne, la cassette, les chapes ni les pièces fines ; trait de 2 px ; peau plus pâle ; **maillot rouge uni par défaut** (`motif: "uni"` de `velo/jeu/figurine.js`, l'écharpe reste au vestiaire). Planche `monde-cel-2-cycliste-zoom.jpg` (jeu, cible). Pas encore regardés : la danseuse, l'arrêt pied à terre, le fantôme. **Deuxième passe (9/12, Kiki : le rouge et la peau plus beaux chez ChatGPT, le trait élégant qui sait où se poser, des facettes et un trait pixelisé)** : au soleil, la vraie couleur de la pièce (à peine teintée par le soleil), à l'ombre la même plus sombre et bleutée, sans étalonnage ni vignetage, les couleurs claires un peu éclaircies ; le corps éclairé par des normales lissées (le modèle est en facettes plates : la limite ombre / lumière suivait les triangles) et cette limite lissée sur un pixel ; le vélo garde ses normales (les tubes du guidon se zébraient) ; **les coutures** (`coutures` de cuisson.js) : le bord de chaque habit (col, bout des manches, bas du cuissard, gants) et la limite entre deux couleurs du corps (pas sur la tête), un ruban fin de 1,3 px à l'écran (`?couture=`, 0 : sans) sur les mêmes os, le tissu qui flotte compris, un seul dessin de plus. Ce qui reste une limite : le trait du contour n'est pas lissé (pas d'anticrénelage : trop cher sur le vélo), et la silhouette garde les facettes du modèle (bras en prismes). Coût sur le PC (bruité) : +0,6 à 2 ms par image ; pas mesuré sur le vélo. Planches `monde-cel-3-cycliste-zoom.jpg`, `monde-cel-3-coutures.png`. **Le monde aux couleurs de la cible (9/12, « Oui, le monde »)** : une correction de couleur ajustée par moindres carrés (polynôme du second degré par couleur, `celT` de `moteur_velo/rendu.js`) entre nos trois captures et leurs versions par ChatGPT, appliquée après l'étalonnage, au sommet pour le monde (herbe vert sauge, chemin ocre, arbres plus doux, sombres relevés), ni sur le cycliste ni sur le ciel (`?cel_couleurs=0` : sans) ; plus de vignetage (`?vig=1` pour le remettre) ; près de la caméra, l'ombre portée franche, bord lissé sur un pixel (au loin elle reste douce : franche, elle suivait les grands triangles). Mesuré sur le PC : aucune différence de coût. Planche `monde-cel-4-monde.jpg` (avant / maintenant / cible). **La ville (9/12, « Oui, la ville »)** : le plus gros écart venait du soleil : chez ChatGPT, il éclaire les façades et les trottoirs de face ; on roulait face au soleil. Avec le cel shading, le soleil est par défaut derrière nous et plus haut (212°, 28°, `SOLEIL_CEL` de `moteur_velo/rendu.js`, `?soleil=az,él` pour un autre) et moins doré (#FFE7C4 au lieu de #FFD99A, `?soleil_c=RRGGBB`) : façades et trottoirs au soleil, ciel bleu devant, chemins moins orangés ; la chaussée bleu nuit et le trottoir crème (`couleurZone` de cuisson.js ; mesurés : chaussée 78/93/116 contre 71/87/109 pour la cible). Planche `monde-cel-5-ville.jpg` (avant / maintenant / cible). Le soleil est fixe dans le monde : sur une boucle, on l'a aussi parfois de face.
    **Mesuré sur le vélo (9/12, la mesure courte, sans plafond, caméra arrêtée, 20 s par endroit ; avant = `?da=0&sol=pixels`, l'état mesuré le matin)** : place 41,4 → 32,1 images/s, s 160 38,9 → 33,4, **halage 36,9 → 30,3**, pont de bois 35,9 → 30,7 ; processeur 11,4-12,2 → 13,6-14,7 ms par image (écran 40-44 °C). **La marge (~36) est perdue.** Coupables, mesurés au halage : sans l'ombre du cycliste (`?ombre=0`) 35,1, sans son trait ni ses coutures (`?trait=0&couture=0`) 36,4 (écran plus chaud) : chacun coûte ~5 images/s. **Allégé (9/12, Kiki : « on peut faire un jeu joli sans l'ombre », garder le trait noir mais le réduire au maximum, on ne voit jamais le cycliste de face en course)** : plus d'ombre portée du coureur (`?ombre=1` la rend) ; à la place une tache bleu nuit sous le vélo, un seul petit dessin (`tacheCoureur` de `contenu/montures/figurine.js`, `?tache=0`) ; les ombres du décor restent (cuites au chargement, gratuites en roulant) ; le trait seulement sur ce qui fait la silhouette (le corps, les deux pneus, le cadre, la fourche et le guidon : 5 coques au lieu de ~14), celui du corps calculé sur sa version simplifiée (`?trait_tout=1` : l'ancien) ; le coureur dessiné d'un seul côté de ses faces (`?faces=2` : les deux). À l'œil : presque rien ne change (planche `monde-cel-6-allege.jpg`, avant / après). **Mesuré sur le vélo (9/12, sans plafond, caméra arrêtée, 20 s par endroit ; matin = `?da=0&sol=pixels` → lourd = le cel shading d'avant l'allègement → allégé)** : place 42,6 → 31,1 → **44,8**, s 160 39,1 → 33,0 → **45,1**, halage 37,2 → 29,8 → **40,6**, pont de bois 37,1 → 29,9 → **41,2** images/s ; processeur 11,3-12,1 → 14-15,5 → 10,6-12,1 ms ; images en retard au 9e décile 34-52 → 52-86 → 34-52 ms ; écran 42-44 → 47 → 49-50 °C (l'allégé, le plus chaud, est désavantagé). **Le cel shading allégé est plus rapide que l'état du matin, la marge (~36) est largement atteinte.** Reste : un tour en roulant (étape 8).
    **L'essai de Kiki en roulant (9/12, deux tours sur la page d'essai en ligne)** : « pour la première fois, on a vraiment un personnage » ; cycliste et vélo très bien, net, « ça fait bien jeu vidéo », bon compromis avec la puissance du vélo : **base du cycliste validée** (petits ajustements possibles plus tard). ~29 images/s tenues ; quelques chutes au premier tour, presque plus au second (à comprendre : quelque chose qui se prépare la première fois qu'on le voit). La tache sous le vélo : un ovale trop convenu (une forme moins banale, ou rien : détail). **La suite voulue : repenser l'architecture** (plus de maisons « Pokémon de l'époque » : des bâtiments jolis, cohérents, d'un vrai thème, pensés pour ce style et donc moins gourmands). Idée de Kiki écartée après discussion : des bâtiments en façades plates « décor de cinéma » (le décor entier coûte 1,5 à 2,7 ms sur le vélo, mesuré en phase 0b ; le coût est par pixel et par dessin, pas par face ; gardée pour des panoramas lointains).
    **Les chutes du premier tour, trouvées et corrigées (9/12)** : deux tours automatiques sur le PC (`?leger=1`, comme sur le vélo), en notant ce qui part à la carte graphique et les images lentes, puis le profileur de Chrome sur l'image lente : (1) la copie de secours du rapport du vélo, chaque minute (`journalJambes`, jeu/capteurs.js) : elle relisait tout le journal et écrivait la date par `toLocaleString`, qui charge les règles de la langue la première fois (60 ms d'un bloc sur le PC à la première minute, au mètre 342) → les totaux tenus au fil de l'eau (`JAMBES.st`), la date écrite à la main (`dateRapport`), la copie faite dans un moment creux (`requestIdleCallback`) ; (2) le fantôme, fabriqué et préparé au passage de la ligne (121 à 153 ms sur le PC) → fabriqué et dessiné une fois avec le coureur dès qu'il est prêt, au chargement (`construireFantome`, `prechaufferCoureur` de contenu/montures/figurine.js). Après : plus aucune image au-dessus de 40 ms au premier tour sur le PC ; au deuxième tour, un à-coup isolé (~70 ms) qui ne revient pas d'un essai à l'autre (le ménage de la mémoire). Pas encore vérifié sur le vélo.
    **Le premier pays : l'Allier (9/12, Kiki).** Après l'essai du cycliste, Kiki veut une architecture neuve, d'un vrai thème. Thèmes proposés : la Nouvelle-Orléans, un bord de mer japonais, la campagne française ; il choisit de commencer par **sa campagne, le Bourbonnais et l'Auvergne** (celle qu'il connaît le mieux, et la meilleure pour comparer avec l'ancien). Décidé avec lui : un thème = un **pays** qu'on peut changer ; pour les essais on garde **seulement le tracé** du « Tour du bourg » (route, rivière, pont), chaque pays dessine son propre paysage autour (peu de bâtiments à la campagne, une rue dense à la Nouvelle-Orléans). Images cibles de ChatGPT (dans la conversation qui connaît le style du cycliste, d'après deux captures du tracé vidé de tout bâtiment) : une planche de 9 bâtiments, une de 12 végétaux, une de 15 petits objets et animaux, trois scènes (l'entrée du bourg, la place, le bord de la rivière) : `riviere/outils/planches/allier-chatgpt-*` et `allier-cible-*` (hors dépôt). **Lot 1 fait (9/12) : le kit**, `contenu/objets/monde-allier.js` : maison de bourg en briques à losanges, maison en pierre de Volvic, ferme bourbonnaise, grange à colombages, église romane, café-tabac, boulangerie, lavoir couvert, platane, chêne, peuplier (des boîtes et des toits à deux pans, de grands aplats ; les couleurs de base plus sombres que la cible, car le soleil cuit les éclaircit et les jaunit) ; les enseignes peintes (`K.etiquette` accepte {fond, encre, police}) ; un banc d'essai caché, « Le banc du kit de l'Allier » (`allier-kit`, `outils/zones/allier_kit.py`), et la planche côte à côte `allier-kit-1-planche.jpg` (hors dépôt). **Au passage, tous les arbres de la page du vélo** : la lumière cuite mettait toute la couronne dans sa propre ombre (vert olive) ; le feuillage (ce que le vent fait bouger) est lu 2,6 cases plus près du soleil et garde l'ombre de ses sommets (`cuireMaille`) ; son ombre portée ne change pas. **Lot 2 fait (9/12, « Oui, pose-le ») : « Le tour de l'Allier »** (`velo-allier`, `outils/zones/velo_allier.py`, même tracé que le Tour du bourg, 548 m) : un petit bourg (la Grand'Rue, la place de l'Église avec l'église au fond, le monument aux morts, la fontaine, quatre platanes, le café-tabac et la boulangerie ; des maisons de briques et de pierre de lave, pas serrées), le quai et ses platanes, puis la campagne : le lavoir, une haie de bocage taillée (des trous pour voir les Charolaises), la ferme et sa grange, des chênes, la route des peupliers et ses poteaux, une croix de chemin, le panneau « LES VERNES ». Rien n'est posé tout seul le long des rues (style « rien » partout) : tout le pays est dans les objets du dessin. Nouvelles recettes : vache, haie, poteau, croix, monument, fontaine ; la promenade d'une rivière peut prendre une recette entière comme arbre (`"arbres": "allier_platane"`, zone_plan.js). Coût estimé pour le vélo (triangles et dessins relevés tous les 10 m, modèle de budget.py) : 18,8 ms en moyenne, 19,4 au pire (le Tour du bourg : 19,0 et 20,1), prêt en ~5 s sur le PC. Planche avant / après : `riviere/outils/planches/allier-tour-1-avant-apres.jpg` (hors dépôt ; le panneau y paraît blanc : un défaut de la capture, il est écrit dans le jeu). Mis sur la tuile d'essai du vélo le 9/12 avec l'accord de Kiki (`pathetico.py --monde` s'ouvre sur lui, le Tour du bourg reste au menu) ; pas encore essayé par Kiki ; les arbres restent un peu à facettes.
    **Son essai (9/12) : on sent la campagne, la fluidité tient ; mais le bourg est trop vide et irréaliste** (des maisons posées dans l'herbe, sans allée, sans cour, sans parking à côté de la boulangerie ; deux maisons identiques ; des maisons trop marquées, pierre noire, briques rouges) et **les arbres sont très moches**. Puis il apporte un plan de conception fait avec Claude, « La boucle des deux ponts » (un bourg fictif du Bourbonnais vu du ciel, ~3 km : la place, le pont du bourg, la départementale et sa fourche en Y vers la ferme, le chemin entre les haies, le halage et le lavoir, le petit pont, le retour par le bocage) et son prompt (« donne une adresse à chaque objet » : une porte donne sur un trottoir ou une allée, un portail sur une cour…). Décidé avec lui : la méthode est la bonne (le réseau d'abord, la boucle inscrite dedans) ; **on ne roule que sur la boucle conseillée** (choisir son chemin : bien plus tard, peut-être) ; plus court que 3 km. **Première passe faite (9/12) : « La boucle des deux ponts »** (`velo-deux-ponts`, `outils/zones/velo_deux_ponts.py`, 1 202 m, de 3,4 à 11 m, pente 8,9 % au plus) : tout le réseau est dessiné, même ce qu'on ne prend pas (l'école, les jardins, la ruelle, la départementale qui file vers l'est, le hameau, la piste de rive, le lavoir en amont du halage) ; le bourg en volumes avec le kit actuel ; haies jamais dans un virage ni sur un carrefour (`coudes`). La région `allier` (`contenu/biomes/allier.json`, hérite de kanto-plan) : sans cerisiers, arbres roux ni pommiers (une liste héritée se fusionne : mettre 0). Coût estimé pour le vélo : 19,2 ms en moyenne, 20,4 au pire (sous 25), prêt en ~8 s sur le PC. Planche : `riviere/outils/planches/deux-ponts-1-volumes.jpg` (hors dépôt). Mise sur la tuile d'essai du vélo le 9/12 avec son accord (`pathetico.py --monde`), pour juger le parcours en roulant avant l'habillage. **La scène pilote (9/12, d'après un conseil de ChatGPT apporté par Kiki : un seul endroit, la fourche en Y de la ferme, deux changements activables à part, comparés au même point)** : **`?sols=1`** : l'accotement des routes de campagne de 20 cm à 1,4 m qui s'élargit et se resserre en douceur (`ACCOT` de `moteur/zone.js`, au lieu d'un ruban de 30 cm), l'herbe en grands aplats d'un ton par parcelle (`tonParcelle` de `moteur_velo/cuisson.js`, d'après la `nature` du dessin), un portail de pré ouvert avec un large gravier devant (`allier_portail`) ; **`?vege=1`** : les cimes éclairées d'un seul bloc en deux tons nets d'après le vrai soleil (`alCime`, `alTouffes` de `contenu/objets/monde-allier.js`), le chêne asymétrique (`allier_chene_a`) à la place des arbres « à étages » de Kanto, la haie basse taillée. Sans eux : rien ne change. Trois parcelles posées autour de la fourche dans `velo_deux_ponts.py`. Temps d'image réellement mesurés sur le PC (1920 × 1080, 60 images d'affilée à chaque point, 265-345 m, deux passages) : avant 3,1 ms, sols 3,2-3,3, végétation 3,2-3,3, les deux 3,2-3,6 : l'écart reste dans le bruit ; triangles du monde 614 k → 669 k ; pas encore mesuré sur le vélo. Planche `riviere/outils/planches/deux-ponts-pilote-fourche.jpg` (hors dépôt). Kiki décide quoi étendre au reste du jeu.

### Le monde nu (décidé le 9/12 avec Kiki ; à lire d'abord pour « Pathetico monde : le monde nu »)
Son avis sur la scène pilote : ça va dans le bon sens mais « pas encore foufou » ; l'accotement orange comme du sable est bizarre (il veut un mélange de gravier et d'herbe) ; la végétation change à peine ; **les haies sont très moches : ne plus y passer de temps**. Surtout, sa direction : **avec seulement la route, l'herbe, les chemins, la rivière, la lumière et le cel shading, on doit déjà avoir envie de rouler** ; arbres, maisons, portails = du bonus, remis plus tard, petit à petit. On avance par petites étapes : le cycliste est validé, maintenant le monde nu.
Le lot, sur le tracé de « La boucle des deux ponts » :
1. Un interrupteur qui éteint tout le décor posé (arbres, maisons, haies, poteaux, bêtes) : regarder honnêtement la base seule. Capture depuis la selle, puis **une image cible demandée à ChatGPT par Kiki** d'après cette capture (même route de campagne de l'Allier, sans arbre ni maison : routes, accotements, fossé, relief, champs, rivière, dans ce style).
2. Trois routes qui se reconnaissent : la **route principale** (large, lisse, ligne pointillée au milieu), la **départementale** après le croisement (plus étroite, pas ou peu de ligne, bords grignotés, légèrement vallonnée et un peu cabossée, elle continue au loin), le **chemin de terre** à droite (deux traces de roues, l'herbe au milieu).
3. Des transitions vraies : accotement de gravier gris mêlé d'herbe par taches, largeur variable (`ACCOT` de la scène pilote), jamais une bande orange nette ; bord du goudron irrégulier ; chemin de terre fondu dans le pré.
4. Du relief hors de la route (la route reste roulable, sa pente ne change pas) : un fossé le long de la route par endroits, un talus qui monte d'un côté, un champ en légère pente ou en contrebas de l'autre, le terrain qui ondule au loin.
5. La rivière et ses berges dans le même esprit.
Méthode : avant / après au même point (comme `deux-ponts-pilote-fourche.jpg`), temps d'image mesurés sur le PC ; une seule mesure courte sur le vélo à la fin, **en demandant d'abord à Kiki si le vélo est libre**. Ensuite : les parcelles (allée, cour en gravier, portail, muret, jardin à l'arrière, parking de la boulangerie), des maisons toutes différentes (un fabricant à la place des modèles fixes), les arbres refaits ; une planche de ChatGPT demandée à Kiki (une rue de bourg du Bourbonnais vue à hauteur d'homme). Idée de Kiki : le trait peint dans l'habit au lieu d'une pièce en plus ; c'est ce qu'on avait essayé d'abord pour les coutures (une couleur par sommet), raté sur les bandes fines ; les coutures en ruban ne coûtent qu'un dessin ; le contour, lui, dépend de l'angle de vue et ne peut pas être peint.
**Étape 1 faite (9/12, attend l'image cible de Kiki)** : `?nu=1` sur la page du vélo (`MONDE_NU` de `moteur/decor.js`, appliqué dans `poserPlan` de `moteur/plan.js`) : aucun objet posé d'une ville dessinée (arbres, maisons, haies, poteaux, bêtes, roseaux, rangs de blé), seuls restent les ponts et le bord des quais (`garde_corps`, `parapet_quai`) ; le sol, les routes, l'eau, le relief lointain inchangés ; sans `?nu=1`, rien ne change. Outils refaits et gardés : **`python riviere/outils/selle.py --tag nom --points 75,295 [--extra "&nu=1"]`** (captures depuis la selle à 1920 × 1080 et temps d'une image sur le PC : médiane de 60 images, chacune attendue jusqu'au bout, donc plus long que le chiffre en jeu mais comparable d'un essai à l'autre ; sortie `riviere/outils/planches/selle/`, hors dépôt) et **`selle_planche.py`** (la planche avant / après). Mesuré sur le PC : aujourd'hui 10,5 à 14,2 ms, monde nu 4,9 à 6,2 ms (103 à 189 dessins → 86 à 136). Planche `riviere/outils/planches/monde-nu-1-planche.jpg`, captures pour ChatGPT `monde-nu-selle-75|295|670.jpg` et la consigne `monde-nu-consigne.txt` (hors dépôt). Constat honnête : nu, c'est vide et plat ; la route principale (ligne pointillée) existe déjà dans le bourg, la départementale et la route du bocage sont identiques à elle sans ligne, l'accotement est la bande orange, le chemin de terre une bande ocre nette, le terrain presque plat, la rivière une bande bleue sans berge.

**Image cible reçue (9/12)** : trois images de ChatGPT par Kiki (`riviere/outils/planches/monde-nu-cible-1|2|3.webp`, hors dépôt) ; son avis : « il n'y a rien, c'est vide, et pourtant c'est beau, on a envie de rouler » (relief, routes un peu imparfaites, une trajectoire) ; la route trop lisse ; sur la petite route, des formes qui se répètent tous les 3 m (à éviter chez nous).

**Étape 2 faite (9/12, validée par Kiki : « on garde »)** : le genre d'une route de campagne (`genre` d'une voie sans trottoir, `moteur/zone.js` : `GRIGNOTE`, `ACCOT_GENRE` ; sans `genre`, rien ne change : les autres circuits sont comme avant). **« principale »** (départementale, pont du bourg) : ligne pointillée au milieu, bord du goudron « parfait à 95 % » (11 cm au plus, en ondulations lentes : Kiki, seules les rues à trottoir sont droites), accotement de gravier gris ardoise proche de la route, 35 cm à 1,2 m ; **« petite »** (ferme, bocage, ruelle, école, hameau) : bords grignotés (jusqu'à 40 cm), accotement continu d'au moins 30 cm, d'une couleur entre le gris et le vert (Kiki : les plaques grises détachées et carrées faisaient bizarre), plaques de goudron reprises (`zone_mailles.js`, type 18 : carrés, bandes au bord, tranchées en travers, chacune tirée au sort, jamais à intervalle fixe ; rares sur la principale) ; le gravier est un champ à part (`D.r`, type 17, `couleurZone` de `moteur_velo/cuisson.js`), plus jamais la bande orange (la terre : `D.ct`) ; **chemin de terre** : `lt` = la largeur de terre visible (2 m pour un chemin de 2,8), `traces` = un nombre (largeur de la bande d'herbe, 1,6 m) : deux traces de roues, l'herbe au milieu. Temps d'image sur le PC : dans le bruit de la mesure (5,5 à 7,5 ms, avant comme après). Planches : `riviere/outils/planches/selle/nu1-*` (avant), `nu3-*`, `nu4-*` (après). `selle.py --racine` : mesurer une version d'avant tirée par `git archive`. Piège : un commentaire `//` dans une ligne qui continue après casse la page (la page retire les fins de ligne commentées) : `/* … */`. Remarques notées pour la suite : l'herbe du milieu du chemin est plus jaune que le pré ; mesurer quand le PC ne sert à rien d'autre (Kiki regardait une vidéo : 14 ms au lieu de 6).

**Étapes 3, 4 et 5 faites (9/12, validées par Kiki : « on garde »)** :
- **3, le chemin de terre** (une voie à `lt`, `zone_mailles.js` types 19 et 20, `couleurZone` de `moteur_velo/cuisson.js`) : l'herbe du milieu du même vert que le pré (`Z.tonHerbe`) ; la terre **marron**, une teinte un peu différente par chemin (son numéro passe dans `aU.x`), des taches de boue ; **bord net et ondulé, sans dégradé** (Kiki : un dégradé vers l'herbe faisait flou, « plus beau quand il est bien dessiné »). Idée de Kiki pour plus tard : d'autres chemins plus gris, avec des pierres.
- **4, le relief** (`"relief": {"sauf": [[x, z, r]]}` d'une zone, `relief` de `moteur/zone.js`) : rien à moins de 85 cm du bord d'une voie (la route garde sa pente : vérifié en travers de chaque route) ; fossés rares (un bruit lent), fond à ~1,9 m du bord, jusqu'à 1 m, l'herbe du fond un peu plus sombre (`Z.fosseEn`) ; prés en talus ou en contrebas (± 2,2 m) ; ondulations au loin (± 3,5 m sur ~70 m) ; plat près de l'eau et dans les cercles `sauf` (le bourg ; Kiki : certains bourgs pourront avoir un peu de relief) ; le relief près des voies a sa propre trame d'un mètre (`RTR` : la distance aux voies y est lue dans la trame fine de 2 m, rien à revoter ; la trame fine l'aurait étalé jusque sur la chaussée), et la sous-couche grise descend à 1,2 m (elle perçait dans les fossés) ; `?relief=0` et `?boue=0` pour comparer. Pas de lumière forcée pour le faire ressortir (Kiki : selon le soleil de chaque niveau). **Chargement** : sur le PC 6,0 → 7,0 s (sans `RTR`, une trame fine d'un mètre : 7,8 s) ; **mesuré sur le vélo (9/12, monde nu, `ips=60`, à l'arrêt)** : deuxième chargement 16,5 → 17,2 s (premier : 30,1 → 37,6 s, l'ancien a peut-être profité d'un cache d'avant) ; images/s sans plafond 58,2 / 57,8 / 56,7 → 57,8 / 57,0 / 55,5 (mètres 230, 470, 670). Vélo rangé ensuite.
- **5, la rivière** : l'eau de « La boucle des deux ponts » remontée de 2,0 à 2,6 m (le halage était un petit mur de 1,45 m, raide, invisible depuis la selle ; route : pente la plus forte 8,9 → 8,8 %) ; la ligne de l'eau ondule (`ond` de `solBerge`) ; une bande de terre mouillée au ras de l'eau (`zone_mailles.js`, type 21). **Peu visible depuis la selle** : les galets, touffes et roseaux de l'image cible viendront avec le décor.
Planches : `riviere/outils/planches/selle/` (`nu7`, `nu8` : chemins et fossés ; `av5` / `nu9`, `nu10` : la rivière). Temps d'image sur le PC : dans le bruit (5 à 8 ms). La page d'essai `/monde/` s'ouvre en monde nu (`?nu=0` : le décor). Ensuite : le décor sur cette base.

### Le monde aux règles du cycliste (9/12, au soir : `?monde=bd`)
**Son essai en roulant du monde nu (9/12) : un rejet** (« les transitions entre types de chemins, c'est horrible ; on s'est éloigné du style du cycliste ») : le cycliste est en aplats, deux tons, couleurs franches, trait noir ; le décor était en lumière douce, en dégradés, terne, sans trait. Leçon : je n'avais regardé que le milieu des routes, jamais un carrefour ; toujours une image de carrefour. **Décidé avec Kiki : on applique au décor exactement les règles du cycliste, et rien d'autre.** Quatre essais sur images, puis publié sur la page d'essai `/monde/` (`?monde=0` sans) :
- **aucun dégradé** : une couleur par surface (`bdPlat` de `moteur_velo/cuisson.js`), deux tons au soleil ou à l'ombre décidés au sommet puis au pixel (`sh = step(.5, sh)`), une couleur par parcelle et par triangle (`BD_AIRE`, `herbe` de `zone_mailles.js`), le terrain au-delà du bourg aux mêmes aplats, la brume par paliers nets et grise (plus de bande vert fluo ni de dégradé brun à l'horizon) ;
- **des couleurs franches mais naturelles** : la correction de couleur du cycliste (`celT`) est coupée pour le décor (elle ramène tout vert à l'olive) ; un « vert fluo » refusé par Kiki ; vert d'herbe `[.31, .48, .19]`, route bleu nuit ;
- **le trait d'encre, plus fin quand la voie est plus petite** : grande route sans gravier, une bande d'encre de 8 cm entre la route et l'herbe (`ACCOT_GENRE` → −0,12) ; petite route : son accotement gris-vert et son trait (~3 cm) ; un chemin : le contour de l'accotement, qui passe sous tout le chemin (`gr` de `zone.js`, courbe de 1,5 m au débouché) : **au carrefour le trait tourne avec le chemin**, la terre n'a pas de trait à elle ; le trait vient de `vB.x` seul, `vB.y` dit les points ;
- **au débouché d'un chemin** : 1 m de gris, puis la terre arrive en **points d'affiche** sur 1,6 m (trame de 25 cm à 45°, `vXZ`, `CUIT_FS`) ; l'herbe du milieu d'un chemin ondule, change de largeur et se défait en points sur 20 cm (`zone_mailles.js`) ;
- **le cycliste roule dans la trace de droite** d'un chemin (`decale` .68 au chemin des haies, .6 au halage dans `velo_deux_ponts.py` ; .68 au halage le faisait rouler sur un jardin) : **le tracé du circuit change, ses records repartent de zéro**.
Temps d'image sur le PC : 5 à 8 ms, comme avant. Pas mesuré sur le vélo. Reste : le ciel et les montagnes peintes gardent leur dégradé ; au loin, la limite d'un champ fait des escaliers (les triangles) ; des chemins marron-gris à pierres plus tard.

### Le style d'un pays par le moteur (10/12 : la feuille de style)
**But (Kiki)** : le style de ses images de ChatGPT fait par le moteur, pour qu'il s'applique tout seul à n'importe quelle route, et demain à d'autres pays (Nouvelle-Orléans, Japon) sans tout refaire. Avec `?monde=bd`.
- **Une feuille de style par pays** : `contenu/styles/<pays>.json` (lue par `page.py` → `STYLES`, choisie par `styleMonde()` de `moteur/outils.js` : `?style=`, sinon `style` du niveau, sinon son `biome`, sinon `allier`). `"herite": "allier"` = ne réécrire que ce qui change. Elle dit : chaussées des deux genres de route, accotements, reprises, terre des chemins (une teinte par chemin), terre mouillée, aires (forêt, blé), **le pré en bandes** (`pre.bandes` = distances à la voie ou à l'eau la plus proche où la couleur change, `pre.couleurs` une de plus, `ondule` = les limites ondulent de quelques mètres), **le fossé** (couleur, côté dans le sens du cycliste, de `de` à `a` mètres du bord de l'accotement, `trous`, genres de route ; jamais près d'un carrefour ni d'une eau), **la berge** (plus foncée à moins de `largeur` m de l'eau et `hauteur` m au-dessus d'elle ; une petite colline parallèle au chemin, côté opposé à l'eau, `colline*`), le sol au loin, l'eau, la brume, les vallons du relief, la végétation (combien de mètres de bord par plante, ses couleurs). Toutes les couleurs sont celles de l'écran avant la lumière.
- **Le sol peint par des règles** (`herbeBD` de `moteur/zone_mailles.js`) : chaque triangle d'herbe est coupé net aux limites des bandes, du fossé et de la berge (aucune tache isolée, aucun dégradé), une couleur par morceau ; la distance vient de `Z.emEn` (trames de `zone.js`). La bande de bord de l'eau (`bordEau`, type 2) prend la couleur de la berge (`bdPlat` de `moteur_velo/cuisson.js`). Plus de taches au pixel dans l'herbe (le bloc `vbd` du shader est retiré).
- **La végétation en vraies images plates** (`vegetationBD` de `moteur_velo/zone_dessin.js`) : une petite planche dessinée une fois par le code (deux touffes, deux roseaux, deux galets ; deux tons, bord net, sans trait), des quadrilatères debout toujours tournés vers la caméra, très peu (touffes au bord de l'herbe d'une petite route et d'un chemin, roseaux et petits tas de galets sur la berge), un dessin par lot de 40 m, vus jusqu'à 70 m. `?touffes=0` sans, `?touffes=3d` celles de l'essai 6.
- **Le contrôle** : `python riviere/outils/controle_style.py --tag X [--style essai] [--racine <autre dossier riviere>]` : une image tous les 20 m du tour, mesure les **taches isolées** (petite région entourée d'une seule couleur, cerclée de rouge sur la planche), les **dégradés** (rampes de 1 à 6 niveaux) et les couleurs **hors palette** (teinte loin de toutes celles de la feuille), puis `riviere/outils/planches/controle/<tag>/planche.jpg` (hors dépôt). Test `tests/test_styles.py` (chaque feuille complète, couleurs valables, bandes dans l'ordre).
- **La preuve** : « La boucle des deux ponts » (`velo-deux-ponts`, `&nu=1&monde=bd`) refaite sans rien de propre au circuit ; une 2e feuille `contenu/styles/essai.json` (« un automne sec », `?style=essai`) change tout le pays sans une ligne de code.
- **Mesuré sur le PC (10/12)** : contrôle du tour entier (61 images) : 6 petites taches (essai 6 : 8), hors palette 0,10 % (0,11 %), « dégradés » 0,48 % (0,23 % : surtout les limites entre deux bandes de pré très proches, que l'outil compte comme une marche de quelques niveaux, et les ponts) ; temps d'image 5 à 6 ms avec ou sans les plantes (essai 6 : 6 à 7), +8 dessins, chargement +0,5 s pour les plantes. Pas mesuré sur le vélo. Planche à côté des cibles : `style-moteur-a-cote-des-cibles.jpg` (notes de la session, hors dépôt). Reste : roseaux et galets encore peu visibles depuis le chemin de l'eau, l'accotement de la grande route reste uni (la cible le montre en gravier), le fossé disparaît près d'un carrefour (voulu) donc peu visible à 425 m.
- **Retours de Kiki après son essai en roulant (10/12 : « très prometteur, un réel style », la campagne nue agréable, le relief vallonné « malin et joli »), faits le même jour** :
  - **un seul goudron** pour toutes les routes (`chaussee.couleur` ; la largeur, l'accotement et l'usure disent grande ou petite route), qui fonce ou s'éclaircit de 4,5 % au plus sur ~450 m (`derive`, `derive_m`) ;
  - **rebouchages** : une plaque tous les 180 à 420 m sur la grande route, 6 à 26 m sur la petite (`reprises.pas`), plus proches du goudron ;
  - **règle du réseau** (`parcoursVelo`, tous les circuits à vélo, générateur compris : 6 jours de circuit du jour sur 6 sans échec) : un chemin de terre ne part jamais d'une rue à trottoirs ; « le chemin des jardins » de `velo_deux_ponts.py` est goudronné ;
  - **plus d'ombres portées** avec `?monde=bd` (`OMBRES_PORTEES` de `cuisson.js`, `?ombres=1` pour les remettre) : ni grille au chargement (~1,7 s de moins sur le vélo), ni ombre relue au pixel ; le versant d'une colline loin du soleil garde ses deux tons, plus doux ;
  - **ce qui apparaissait au loin** : « La boucle des deux ponts » est rangée parmi les longs circuits (`sorte`), dont le sol détaillé (routes, accotements, bandes du pré) n'était dessiné qu'à moins de 135 m (88 m sur le vélo), puis une version simplifiée : avec `?monde=bd`, le sol détaillé se voit jusqu'à la brume (+50 dessins au pire endroit sur le PC, ~1 ms sur le vélo, pas mesuré) ; le dernier palier de brume, tout au fond, en fondu court ; les plantes jusqu'à 110 m ;
  - **les outils** : `controle_style.py --carrefours` (une image 12 m avant chaque carrefour traversé), `selle.py --racine` (photographier une version d'avant), `outils/surgit.py` (deux images à 50 cm d'écart : ce qui change brutalement près de l'horizon ; brouillé dans les virages, à améliorer).
  Planche : `routes-ombres-avant-apres.jpg` (notes de la session, hors dépôt). Temps d'image sur le PC : 6 à 10 ms (avant 5 à 6) avec le sol détaillé partout ; à mesurer sur le vélo.
- **Ses 5 signalements du tour suivant (10/12), chacun devenu une règle du moteur** (pas une retouche du circuit) :
  - **le sol n'a plus de ton d'ombre** avec `?monde=bd` sans ombres portées (chaussée, bords du pont, herbe, collines : la « tache » foncée d'un versant, la bande noire au bord du tablier) ; les ouvrages (parapets, piles) gardent deux tons, beaucoup plus proches ;
  - **une couleur qui dérive selon l'endroit sur la carte, pas selon la voie** (`bdDerive` de `cuisson.js`) : deux routes, ou deux chemins, qui se touchent ont exactement la même couleur ;
  - **une seule terre** pour tous les chemins (`terre` : {couleur, derive, derive_m} dans la feuille de style ; une liste de teintes marche encore) ;
  - **pas d'accotement le long d'un chemin de terre** : il n'existe qu'à son débouché sur une route, à 4 m au plus (`grT` de `zone.js`), pour que la terre s'y efface en points ;
  - **la bande d'herbe du milieu suit les raccords** : au bout d'un chemin à traces qui débouche sur un autre, elle s'arrête 5 m avant et rejoint celle de l'autre chemin par une courbe, du côté où va le parcours (des deux côtés s'il n'y passe pas ; `zone_mailles.js`) ;
  - **une route goudronnée ne part jamais du côté d'un chemin de terre** (`parcoursVelo`) : elle part d'une autre route ; qu'un chemin prolonge une route qui finit reste permis (les générateurs le font, c'est la vraie campagne) ; `"exceptions": ["route_depuis_chemin"]` dans la zone laisse passer « La boucle des deux ponts » (la route du bocage part du halage), gardée telle quelle à la demande de Kiki.
- **Ses 3 signalements suivants (10/12, 12 h), aussi en règles du moteur** :
  - **plus de bosse au trottoir d'en face d'un carrefour** : une voie qui s'arrête sur une autre n'influence plus rien au-delà du milieu de celle-ci (un demi-plan, `tee` de `zone.js`) ; le raccord reste arrondi de son côté ;
  - **la ligne pointillée d'une route principale continue** quand une petite route ou un chemin en part ; elle ne s'arrête que si la principale finit là ou qu'une autre principale la traverse ;
  - **au raccord de deux chemins, que de l'herbe au milieu** : la bande s'élargit de moitié au milieu du virage, et le coin entre la courbe et le croisement est en herbe.

### Le petit col, premier essai (10/12, Kiki : « est-ce qu'on se rend compte de la hauteur ? »)

Circuit caché `velo-col` (« Le petit col », `outils/zones/velo_petit_col.py`, `&riviere=velo-col`) : 1 539 m, de 0 à 44 m,
deux épingles (rayon 12 m), pente la plus forte 8,9 %, contrôle sans défaut ; 9 à 12 ms par image sur le PC (comme le plat).
Nouveau dans le moteur : `"monts"` d'une zone (`zone.js`, `montEn`) = des montagnes ajoutées au sol loin des voies
(à plus de 45 m), pour qu'un col ait des sommets autour ; sans `monts`, rien ne change.
Vu sur images (`planches/selle/col-*.png`) : la hauteur se sent au col et dans la descente (vallée dans la brume en bas),
pas dans les lacets : on ne voit pas la route d'en dessous, une épingle ressemble à un virage doux, la pente se lit peu.
Pistes proposées à Kiki : talus raide entre deux lacets, murets et bornes côté vide, caméra qui garde l'horizon plus droit en côte, un col plus haut.
Puis (10/12, « fais les 4 au mieux et publie ») : col plus haut (54 m, pentes ×1,22, 10,9 % au plus ; montagnes deux fois plus hautes),
caméra du vélo qui ne suit plus la pente qu'à 12 % avec `?monde=bd` (la route se voit monter devant soi : `camera.js`),
règle des glissières côté vide (`zone_plan.js`, gardées par `?nu=1`) écrite mais elles n'apparaissent pas encore (à chercher : `hauteur` au moment du remplissage ?) ;
talus entre lacets pas fait. La page d'essai `/monde/` ouvre maintenant « Le petit col » (`pathetico.py --monde`).
**Essai de Kiki en roulant (10/12) : « globalement très bien, très agréable, on ressent beaucoup plus la côte »** (caméra et vide à gauche : à garder et pousser).
Ses signalements, à faire : 1) un voile blanc devant nous, face à la montagne, qui avance avec nous et découvre la montagne petit à petit (mètres 1525, 343 : la brume ou la limite de vue, très moche) ;
2) au mètre 770 (col) et 1480 (avant la ligne) : un renfoncement à gauche avant le virage à droite, là où deux voies se raccordent bout à bout en angle (doit être une route continue) ;
3) moins grave : dans l'herbe des pentes, des formes en pics (m 103), en hexagones (m 509), des taches vert vif dans le kaki (m 770) ; les bandes en vagues qui suivent le relief (m 593) sont le modèle ;
4) pour le décor plus tard : une glissière (ou un parapet) d'un seul tenant qui suit la route et sa pente, pas des bouts de 5 m posés à la suite.
Corrigés le 10/12 : le voile blanc = la brume par paliers nets (`cuisson.js`) : maintenant progressive entre les paliers, plus aucune marche ;
le renfoncement = deux voies raccordées bout à bout en angle (40-54°) : le col et l'arrivée redessinés pour se raccorder presque dans l'axe.
À faire en règle du moteur : un raccord bout à bout en angle devrait devenir une courbe tout seul (essayé à la main : un col trop redressé fait des « cassures » au contrôle).

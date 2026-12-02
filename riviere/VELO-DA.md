# Pathetico Vélo : la direction artistique « Grand Air » (phase 0, 2/12)

Livrable de la phase 0 du plan graphique (`riviere/VELO-GRAPHISMES.md`). Ne concerne que le **mode vélo** (le rameur et le marcheur
restent Pokémon). Les 3 scènes d'essai : `riviere/da/index.html`, servie par `python riviere/serveur.py` à `/da/?scene=1|2|3`
(voir « La page d'essai » en bas).

## Les choix de Kiki (2/12)
- **Pas de Pokémon** dans le mode vélo (ni dans le panier, ni dans le décor).
- **Le cycliste** : carte blanche, plus de dresseur ; ce qui compte, ce sont **de belles animations de pédalage**.
- **Un minimum réaliste** : plus tard, des circuits tirés d'un **tracé GPS** (la vraie route qu'il va rouler) ; la DA doit pouvoir
  reproduire une vraie route à partir des données (relief, OpenStreetMap).
- Beau, « effet waouh », fluide, **pensé pour la carte graphique du vélo** (Mali-G52 MC2, Chrome 158, Android 10).
- Montrer sans gros chantier : 3 petites boucles, pas un circuit entier.

## L'idée en une phrase
Une **illustration de voyage à vélo** : des formes simples à facettes, de grands dégradés de ciel, un lointain qui bleuit et pâlit
couche après couche, une lumière d'heure précise (matin doré, midi net, coucher rose). Esprit Firewatch / Alto's Odyssey / Lonely
Mountains, mais avec des **objets de vraie route française** (marquage, bornes, poteaux, parapets, platanes, villages).

## Pourquoi ce style va bien avec le vélo (la thèse technique)
Le vélo freine sur deux choses : le **nombre de sommets** et les **calculs par pixel** (`VELO-GRAPHISMES.md`, « Ce qu'on sait »).
« Grand Air » est construit pour ne presque rien demander au pixel :
1. **La lumière est cuite dans la couleur des sommets**, une fois, à la construction (soleil, ciel, sol, occlusion au pied des objets).
   Rien n'est éclairé à chaque image.
2. **La brume est calculée par sommet** : perspective atmosphérique (le loin prend la couleur de l'air), **lueur côté soleil**
   (l'air se dore vers le soleil), **brume basse** dans les creux le matin. C'est elle qui donne la profondeur et le « waouh ».
3. **Le pixel du monde ne fait qu'une chose** : sortir la couleur reçue. Aucune texture, aucun bruit, aucun sinus (piège de la Mali).
4. **Le monde à la pleine finesse de l'écran** (1080 : mesuré, ça tient ; voir « Mesures »), dans une cible puis une seule passe qui fait
   l'étalonnage et le vignetage ; le cycliste par-dessus. Si un jour il faut de la marge, les facettes et les dégradés supportent très bien
   un monde en 540 agrandi (`?monde=540`).
5. **Peu de géométrie** : facettes franches (un arbre = 2 à 4 volumes), terrain en maillage de 8 m aux sommets partagés (dégradés
   doux), tout rangé par tuiles de 256 m (ce qui est hors du champ n'est pas envoyé), rien au-delà de la brume sauf les couronnes
   du lointain (300 colonnes chacune).
6. **Seules exceptions par pixel**, petites et bornées : le ciel (un dégradé et le soleil), la mer (reflet du soleil, scintillement
   par hasard H21), l'ombre douce du cycliste.

## La palette (une par heure ; chaque région garde ses matières)
| | Ciel (haut → horizon) | Soleil | Air (brume) | Ombres (ambiance) | Étalonnage |
|---|---|---|---|---|---|
| **Petit matin** (scène 1) | `#6E8CC6` → `#F3CFA6` pêche | `#FFE3B4`, bas (9°) | lilas `#C9C0CF`, brume basse crème `#F2E2D2` | bleu `#9FB0D8` / brun `#6B5A48` | chaud, un peu levé dans les ombres |
| **Midi en montagne** (scène 2) | `#2D69C4` profond → `#A7CBEA` | `#FFF6E2`, haut (58°) | bleu clair `#AFC6DF`, peu dense | bleu ciel `#9DBBE6` | net, froid, saturé |
| **Coucher** (scène 3) | indigo `#343873` → orange `#FF9D62` | `#FFC98A`, rasant (6°), au-dessus de la mer | rose-brique `#D99887` | rose `#D0A6A6` / brun | rose dans les ombres, vignette marquée |

Matières de la route (pour toutes les régions) : enrobé gris-bleu `#4E5158`–`#5D5F66`, accotement gravillons plus clair, talus vert
de la région ; marquage blanc `#EDEDE4` (rives continues, axe 3 m / 10 m : la règle française).
Couleurs des régions : bocage (champs or, vert, labours bruns, haies vert sombre, ardoise grise, crépi crème) ; Alpes (alpage vert
tendre, roche gris chaud, neige blanc bleuté, sapins vert noir, mélèzes vert jaune, chalet bois) ; Estérel (roche rouge `#A9503A`,
garrigue olive, pins parasols, cyprès, villas crème aux tuiles `#C0603F`, mer bleu nuit et reflet doré).
Le cycliste : maillot rouge corail `#E5473A` à bande blanche, cuissard noir, casque blanc, vélo bleu nuit : il ressort sur les trois.

## Les règles de la DA
- **Une scène = une heure.** Le ciel, l'air, les ombres et l'étalonnage viennent ensemble de l'heure ; la région ne donne que les
  matières. Cela fait des combinaisons (région × heure) sans rien dessiner de plus.
- **Trois plans, toujours** : la route et ses objets nets ; le milieu (arbres, maisons) qui commence à prendre l'air ; le lointain
  en couronnes de silhouettes de plus en plus pâles (3 couches). C'est ce qui donne la profondeur sans géométrie.
- **Formes simples, silhouettes lisibles** : chaque objet se reconnaît à sa silhouette à 100 m (platane, sapin, pin parasol, cyprès,
  clocher). Pas de petits détails qui scintillent une fois agrandis.
- **Le réalisme vient des objets de la route, pas des matières** : bornes kilométriques (jaune = départementale), poteaux, parapets
  en pierre côté vide, jalons à neige, glissière côté mer, alignements de platanes, villages serrés au bord de la route.
- **La lumière raconte l'heure** : un soleil bas dore l'air quand on roule vers lui et allonge le contraste ; à midi, tout est net.
- **Pas de rupture de netteté** (retour de Kiki du 2/12 sur le chemin de terre) : aucun détail qui disparaît d'un coup ; le détail
  est dans la forme et la couleur, il ne « s'efface » pas avec la distance, seule la brume le fait.
- **Jamais de musique** (plan, phase 5) ; le son viendra du vent et des pneus.

## Le cycliste (fini le dresseur)
Un coureur sur route, à facettes, net à la taille de l'écran, posé **à chaque image par cinématique inverse** :
- les pieds suivent les pédales, la **cheville joue** (talon bas en haut du coup de pédale, pointe basse en remontant) ;
- les genoux suivent une petite ellipse (légèrement en dedans en descendant) ; le bassin roule d'un côté à l'autre, le dos respire,
  la tête reste stable ; les mains sur les cocottes, coudes souples en dehors ;
- **en côte (pente > 5,5 %) : en danseuse**, debout au-dessus du pédalier, cadence plus basse, **le vélo balance sous lui** pendant que
  le corps reste droit ; le passage assis ↔ debout est fondu (pas de saut) ;
- roues à jante haute, rayons « flous » (disque pâle) et quelques rayons qui tournent ; le guidon braque dans les virages ; le vélo
  se penche dans les courbes selon la vitesse ; une ombre douce au sol, du côté opposé au soleil ;
- la vitesse suit la pente (plus lent en montée), la caméra suit derrière avec un léger retard.
Reste à faire (phase 5 ou plus tôt si Kiki le veut) : sa vitesse et sa cadence lues sur le vélo, une tenue au choix, la sueur/le
souffle en effort, le passage des vitesses.

## Le budget chiffré par image (écran du vélo, 30 images/s visées = 33 ms)
Mesuré sur le vélo le 2/12 avec les 3 scènes (`/da/?banc=20`, écran frais < 42 °C) : voir « Mesures » plus bas.
| Poste | Budget | Pourquoi |
|---|---|---|
| Triangles dessinés par image (monde) | **≤ 150 000** (les scènes : 64 000 à 150 000) | le jeu actuel en dessine ~370 000 (1,12 million de sommets) |
| Sommets en mémoire (tout le circuit) | ≤ 1,5 million | construction rapide, mémoire de l'écran (1,8 Go) |
| Dessins (draw calls) | ≤ 120 | pas un frein mesuré, mais on garde des tuiles |
| Calcul par pixel du monde | **une lecture de couleur** ; ciel, mer et ombre seuls à calculer | le 2e frein mesuré (7 ms pour le bruit du sol) |
| Lectures d'image par pixel | **0 dans le monde**, 1 dans la passe finale (étalonnage, vignette) | |
| Passe finale (agrandir, étalonner, vignette) | 1 passe plein écran | l'étalonnage à part coûtait +4,2 ms |
| Cycliste | ~5 000 triangles, éclairage par sommet (Lambert) | il reste net à 1080 |
| Construction de la scène | < 3 s | le jeu actuel : ~50 s |
| Marge à garder | 30 % (≥ 10 ms libres) ; mesuré : > 15 ms libres en 1080 | la chaleur (bridage à 55 °C), les phases 3 à 5 (voir loin, vitesse) |

## Pensé pour le GPS (les futurs circuits « vraie route »)
Tout ce que la scène utilise se tire de données qu'on sait lire (`riviere/outils/gpx.py`, `osm.py`) :
- **la route** = le tracé GPX lissé (déjà : l'altitude de la route est le relief lissé, pentes de vraie route) ;
- **le relief** = un modèle de terrain (IGN RGE ALTI / SRTM), maillage de 8 m près de la route, plus lâche au loin ;
- **le sol** = l'occupation des sols d'OpenStreetMap (champs, forêts, prés, eau) → les couleurs de la palette ;
- **les objets** = OSM (bâtiments → maisons à facettes de la bonne taille, alignements d'arbres, murets) + des règles (bornes tous les km,
  parapets côté vide, poteaux) ;
- **le lointain** = les couronnes tirées du vrai relief (phase 3 : « panorama tiré du vrai relief ») ;
- **l'heure** = au choix (ou l'heure réelle de la sortie).

## La page d'essai (`riviere/da/index.html`)
Une page seule (three.js r128, ~700 lignes), sans le jeu : chaque scène est une boucle de ~1,8 km construite en 1 à 3 s, le
cycliste roule tout seul. Adresses (serveur d'essai du PC, `python riviere/serveur.py`, vu du vélo par `adb reverse tcp:8780 tcp:8780`) :
- `/da/?scene=1|2|3` ; bouton « Scène suivante › » ; toucher l'écran = plein écran ;
- `&propre=1` sans texte ; `&vue=cote` caméra à côté du coureur (le pédalage) ; `&vue=haut` vue de dessus sans brume ;
- `&t=450` départ à 450 m de la boucle ; `&fige=1` cycliste arrêté ; `&ips=60` sans plafond ; `&charge=2` le monde dessiné deux fois
  (mesurer la marge quand l'écran plafonne) ; `&banc=20` 20 s de mesure → `window.__banc` ; `&monde=540` hauteur du monde.
- Scène 1 « Le bocage au petit matin » (Allier) : champs en damier, haies, chênes, alignement de platanes, village et clocher,
  poteaux, brume basse dorée. Scène 2 « Le col à midi » (Alpes) : alpage, sapins et mélèzes, rochers, parapet côté vide, jalons à neige,
  chalets, sommets enneigés au loin. Scène 3 « La corniche au coucher » (Estérel) : falaise et mer qui scintille, pins parasols,
  cyprès, villas, glissière côté mer, roche rouge.

## Mesures (écran du vélo, 2/12)
Banc de 20 s par scène (`&banc=20`), écran frais au départ (41-42 °C), Chrome du vélo en plein écran 1920 × 1080. L'écran tourne à ~58 Hz :
58 images/s = le plafond de l'écran, la carte graphique n'est donc jamais le frein.
| Scène | Triangles du monde par image | Sans plafond, monde en 540 | Monde dessiné 2 fois (`charge=2`) | **Monde en 1080 (pleine finesse)** | À 30 images/s, monde en 1080 |
|---|---|---|---|---|---|
| 1 Bocage | 106 000 – 118 000 | 58,2 | 58,0 (0,3 % en retard) | — | — |
| 2 Col (la plus lourde) | 152 000 – 154 000 | 58,1 | 57,8 (0,6 %) | **57,6 (0,9 %)** | **29,1, 0,2 % en retard**, 48 °C à la fin |
| 3 Corniche (mer par pixel) | 70 000 | 58,1 | 58,0 (0,2 %) | **58,0 (0,2 %)** | — |
Comparaison : le mode vélo actuel du jeu, monde en 540, fait 39,9 images/s sans plafond et 28,6-29,0 à 30 (0,3-1,1 % en retard, ~51 °C).
**Ce que ça veut dire** : avec « Grand Air », le monde coûte moins de ~8 ms par image même à la **pleine finesse de l'écran** ; on peut donc
**abandonner l'agrandissement** (plus de monde en gros pixels, plus de régulateur de finesse) et garder plus de la moitié de l'image (> 15 ms)
pour voir plus loin (phase 3), les effets de vitesse (phase 5) et le détail des vrais circuits. La page est réglée en 1080 par défaut
(`?monde=540` pour comparer). Construction d'une scène : 1 à 3 s sur le PC (le vélo : pas mesuré à part, la page est prête en quelques secondes).
Captures et vidéos (hors dépôt) : `riviere/outils/planches/da/` (`planche-da-velo.jpg`, 9 images, `velo-bocage.mp4`, `velo-danseuse.mp4`,
`velo-corniche.mp4` : enregistrées sur l'écran du vélo par `adb shell screenrecord`).
Pièges vus en route : `pointerdown` ne suffit pas pour le plein écran sur un écran tactile (Chrome veut `pointerup`/`click`) ; ne jamais
attendre le refroidissement avec une scène encore ouverte (elle dessine et chauffe : garer d'abord, `velo-ecran/ouvrir.sh --garer`) ; le
Chrome sans fenêtre du PC rend parfois noir après une dizaine de pages d'affilée (rien à voir avec la page : la refaire seule).

## Retour de Kiki sur les images et vidéos (2/12)
Aimé : la lumière, les arrière-plans, le passage du premier plan au lointain (le col : l'herbe puis la montagne petit à petit), la route.
Pas aimé : les parapets en marches d'escalier (un bloc posé tous les 2 m au lieu d'un mur continu qui suit la pente), les arbres (feuillage
qui ne touche pas le tronc), les maisons vides, un monde triste, sans animation ni décor, le cycliste pas beau (torse « tonneau ») et animé
bizarrement, surtout en danseuse. Il veut savoir si c'est un prototype ou la direction, et la vision pour la suite avant de continuer.
Ce qui est la direction : la lumière, l'air, les trois plans, la route, la technique (budget). Ce qui était des bouche-trous : les objets,
les arbres, les maisons, le cycliste et son animation, l'absence de vie.

## Ce qui n'est pas encore fait / à décider
- Brancher « Grand Air » dans le vrai mode vélo (un circuit) : c'est le vrai travail des phases suivantes ; la page d'essai prouve le
  style et le budget, elle ne remplace pas le moteur (`riviere/moteur`).
- Les objets de vraie route à compléter (panneaux, ronds-points, ponts, tunnels, carrefours) quand on fera un circuit GPS.
- Sur le PC et la tablette : rien ne change (le mode vélo seulement).

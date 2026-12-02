# Pathetico Vélo : le plan graphique (2/12)

Plan décidé avec Kiki le 2/12. But : faire du mode vélo de Pathetico (dossier `riviere/`, three.js r128) un jeu exceptionnel sur
**l'écran du vélo DKN** (Android 10, MT8168, carte graphique Mali-G52 MC2, Chrome 158), un peu plus réaliste que les modes rameur et
marcheur elliptique (qui restent Pokémon).
À côté : `riviere/VELO-PLAN.md` (brancher le vélo : FTMS, câble, accueil) et `riviere/MOTEUR.md`, « L'écran léger » (ce qui est déjà fait
pour la fluidité, mesures et outils).

## Décision de Kiki (2/12, après la phase 0) : un nouveau jeu de vélo, pensé pour ce vélo
**On repart de la DA « Grand Air » (`riviere/VELO-DA.md`, `riviere/da/`) et on recrée tout**, au lieu d'adapter l'ancien jeu (pensé pour le
rameur et la tablette). Pensé vélo dès le départ, comme Zwift : sensation de vitesse, pentes qu'on sent, d'autres cyclistes qui doublent,
jouer contre un ami en réseau, un monde vivant, et surtout **des circuits générés depuis un vrai tracé GPS** (OpenStreetMap + altitude),
décorés tout seuls et fidèlement. **Le temps n'est pas un critère** (2 semaines, 1 mois…) : on vise un résultat exceptionnel qui tourne sur
l'écran du vélo, toujours construit pour sa puissance (budget de `VELO-DA.md`). **On commence par le personnage** : un beau coureur en 3D
avec du caractère, des animations fidèles, visible à 360° dans un menu, habillable (casques, tenues, chaussures, gants, vestes… à gagner).
**Niveaux très longs (Kiki, 2/12)** : il faut pouvoir faire un circuit de 75 km ou plus (rares, mais possibles), sans limite. Piste : comme la
route est une ligne connue d'avance, le monde est **construit par tronçons le long du chemin** (quelques kilomètres autour du coureur, le
suivant fabriqué pendant qu'on roule, l'ancien jeté derrière), à partir de données préparées à l'avance (tracé, relief, décor posé) : la
mémoire et la carte graphique ne voient jamais que les tronçons proches, quelle que soit la longueur du circuit.
**Outil : Blender** (décision de Kiki : « on fait du bon boulot ») pour les modèles 3D (personnage, vélo, habits, objets), piloté par
script par Claude, exporté en glTF pour three.js, chaque modèle passant la « douane » du budget (triangles, couleurs dans les sommets,
pas de transparence, essai sur le vélo). Installé le 2/12 : Blender 5.2.5 LTS pour ARM, portable, `C:/Users/kikit/Android/blender-5.2.5-windows-arm64`
(`blender.exe -b --factory-startup --python script.py -- …` : ~20 s pour démarrer). Pas de film de Kiki : les références viennent d'images de cyclistes.
Les phases 1 à 8 ci-dessous concernaient l'ancien rendu : remplacées par le plan du nouveau jeu (à écrire au démarrage, avec l'accord de Kiki).

## Pour démarrer une phase (n'importe quel compte)
1. Ouvrir une **conversation neuve** dans le dossier `sante-appli` (Claude Code, PC de Kiki).
2. Choisir le **modèle et l'effort** de la phase (tableau ci-dessous) dans le sélecteur de l'appli, AVANT d'écrire le message.
3. Écrire : « Vélo graphismes : phase N ». Claude lit ce plan, rappelle la phase en trois lignes (but, mesure, ce qu'on fait si c'est
   raté) et attend l'accord de Kiki.
4. Une conversation par lot ; chaque lot mesuré sur le vrai vélo (`velo-ecran/ADB.md`, `velo-ecran/banc.sh`, `riviere/outils/mesures.js`).
5. À la fin : mettre à jour « État des phases » ici, `riviere/MOTEUR.md` (« L'écran léger ») et le paragraphe du vélo DKN de `CLAUDE.md`.

| Phase | En bref | Modèle | Effort |
|---|---|---|---|
| 0 | La direction artistique du vélo (palette, règles, budget par image, 3 scènes d'essai) | Opus 5.5 | élevé (contre-expertise Fable 5.2 si on hésite) |
| 1 | Les gains techniques « gratuits » (sommets rangés et compressés, anticrénelage, netteté, étalonnage, cadence) | Opus 5.5 | très élevé |
| 2 | Le précalcul (ombres et occlusion dans les sommets, monde gardé dans Chrome, circuit du jour préparé la nuit) | Opus 5.5 | très élevé |
| 3 | Voir loin (visibilité par tronçon, versions simplifiées au loin, panorama tiré du vrai relief ; viser 600 m) | Opus 5.5 | très élevé |
| 4 | Le kit de construction (bâtiments modulaires, fenêtres à intérieur, arbres en panneaux, images compressées) | Opus 5.5 | élevé |
| 5 | La sensation de vitesse (flou des bords, caméra vivante, son, résistance selon le vent et le sol) | Opus 5.5 | élevé |
| 6 | Des niveaux pensés pour le moteur (écrans naturels, points de vue, rythme, régions vélo réalistes) | Opus 5.5 | très élevé |
| 7 | Le jeu d'entraînement (séances structurées, test de seuil, rivaux et aspiration, puis rouler à deux) | Opus 5.5 | élevé |
| 8 | Ambitieux : séparer Pathetico Vélo ; changer de moteur seulement si 1 à 3 plafonnent | à décider | — |
| — | Petites retouches (une couleur, un réglage) | Sonnet 5.5 | moyen |
| — | Un lot bloqué deux fois | Opus 5.5 | maximal |

## Ce que veut Kiki
- Un **jeu de vélo exceptionnel**, beau et fluide sur l'écran du vélo : réalisme stylisé et lumineux (dans l'esprit de Firewatch,
  Lonely Mountains: Downhill, Alto's Odyssey), pas du photoréalisme ; un peu plus réaliste que le rameur et le marcheur (Pokémon).
- 30 images/s qui tiennent (son verdict du 2/12 : « le bon compromis »), sans à-coups, une séance entière sans que l'écran chauffe.
- **Carte blanche** sur les délais et la physique du vélo ; **pas** sur le rendu du PC et de la tablette (rien n'y change sans images
  avant / après et son accord).
- À trancher avec lui (phase 0) : garder les Pokémon à vélo ou non ; le cycliste = son dresseur ou un cycliste stylisé.

## Ce qu'on sait (mesuré sur le vélo, 1-2/12)
| | Mesure | Conséquence |
|---|---|---|
| Le frein | la carte graphique, par le **nombre de sommets** (3,17 → 1,12 million : 42,7 → 54,5 images/s sans plafond) | moins de géométrie, mieux rangée |
| Le 2e frein | les **calculs par pixel** (le bruit procédural du sol : ~7 ms par image) | le détail vient d'images lues une fois ou de précalculs |
| Pas un frein | le nombre de dessins (70 à 150 par image), la taille de l'image (2,6 fois plus petite : +34 % seulement) | |
| Aujourd'hui | monde en 960 × 540 (régulateur jusqu'à 640 × 360), héros net à 1080, contour, sans ombres ni forêt en masse, brume à 260 m | |
| Résultat | 30 images/s stables (29,0, 0,5 % d'images en retard), ~50 °C ; sans plafond ~46 | marge faible pour ajouter du détail |
| Chaleur | à 55 °C l'écran bride sa carte graphique (800 → 560 MHz) | toujours mesurer frais (< 42 °C), limiter à 30 |
| Chargement | ~50 s (le sol de la ville 25 s, le terrain 12 s) | précalculer, garder le monde |
| Piège | la Mali-G52 renvoie 0 pour tout sinus d'argument > ~500 000 | jamais de hasard par sinus : `H21_GLSL` |
| Pas possible | WebGPU (Android 10) ; une appli native ne soulage pas la carte graphique | on reste dans Chrome et three.js |

**La thèse** : le détail doit venir d'**images lues une fois** ou de **précalculs**, pas de la géométrie ni de longs calculs par pixel. Le
chemin du vélo est connu d'avance : tout ce qui dépend de lui (ce qu'on voit, les ombres, le lointain) peut se calculer avant.

## Le plan par phases

### Phase 0 — La direction artistique du vélo (Opus 5.5, effort élevé)
Réalisme stylisé et lumineux : formes simples, dégradés, atmosphère, perspective atmosphérique (le lointain bleuit et pâlit), palette par
région et par heure. Livrable : `riviere/VELO-DA.md` (palette, règles, **budget chiffré par image** : sommets, ms par passe, lectures
d'image par pixel) et **3 scènes d'essai jouées sur le vélo**. Contre-expertise de Fable 5.2 si on hésite. À trancher avec Kiki : Pokémon
gardés ou non à vélo ; cycliste = dresseur ou cycliste stylisé.

### Phase 1 — Les gains « gratuits » (Opus 5.5, effort très élevé)
Six lots, un interrupteur chacun (`?…=0|1`), sur l'écran léger seulement sauf s'ils sont exacts partout, chacun mesuré sur le vélo :
1. **Triangles réordonnés** pour le cache des sommets de la carte graphique (à la manière de meshoptimizer : `optimizeVertexCache`,
   `optimizeVertexFetch`), à l'étape « immobile » du chargement ; le monde identique (même empreinte, à l'ordre près).
2. **Sommets compressés** : positions sur 16 bits (par bloc), normales et couleurs sur 8 bits, là où c'est exact à l'œil.
3. **Anticrénelage MSAA 4×** sur la cible de rendu (WebGL2 : tampon multiéchantillonné puis copie), compatible avec le contour.
4. **Agrandissement net** : une passe de netteté de type RCAS (FSR 1, licence MIT) à l'agrandissement 540 → écran (`?nettete=0|1`).
5. **Étalonnage par table de couleurs** (LUT 3D en petite image) dans la passe finale : d'abord neutre (image identique au bit près),
   puis 2 ou 3 ambiances à montrer à Kiki (le choix final viendra de la phase 0).
6. **Cadence régulière** : 30 images/s parfaitement espacées sur l'écran à 60 Hz (une image sur deux), mouvements interpolés.

### Phase 2 — Le précalcul (Opus 5.5, effort très élevé)
- L'ombre du soleil et l'occlusion ambiante **écrites dans la couleur des sommets** au chargement (les ombres reviennent sur l'écran
  léger, sans passe d'ombre à chaque image).
- Le monde construit **gardé dans la mémoire de Chrome** (IndexedDB) : le 2e chargement en quelques secondes.
- Le circuit du jour **préparé la nuit** (ce qui se transporte : votes du sol, décor posé).

### Phase 3 — Voir loin (Opus 5.5, effort très élevé)
- **Visibilité calculée d'avance** par tronçon de 20 m du chemin (ce qui est caché derrière une colline ou une maison n'est pas dessiné).
- **Versions simplifiées par blocs** au-delà de 150 m.
- **Panorama de fond tiré du vrai relief** (une image du lointain, recalculée de loin en loin).
- Viser **600 m de vue** (260 aujourd'hui).

### Phase 4 — Le kit de construction (Opus 5.5, effort élevé)
- Bâtiments **modulaires** sur une seule image de matières (« trim sheets »).
- Fenêtres **à intérieur** (« interior mapping » : une pièce dessinée derrière la vitre, sans géométrie).
- Arbres en **panneaux** et **imposteurs** au loin.
- Images compressées **ETC2 / ASTC** (lues directement par la carte graphique).
- Matières **faites par le code puis figées** en images (jamais recalculées à chaque pixel).

### Phase 5 — La sensation de vitesse (Opus 5.5, effort élevé)
- Flou de vitesse sur les bords de l'écran, caméra vivante (petites vibrations selon le sol, roulis).
- Le son : vent, roue libre, pneus selon le sol (goudron, pavés, terre) ; **jamais de musique**.
- La résistance selon le vent, les pavés, l'abri derrière un fantôme (aspiration).

### Phase 6 — Des niveaux pensés pour le moteur (Opus 5.5, effort très élevé)
- Des **écrans naturels** tous les 200-300 m (un virage, une colline, une rangée d'arbres qui cachent la suite : moins à dessiner).
- Des **points de vue mis en scène** (on découvre la vallée en sortant d'un bois).
- Un rythme pensé pour l'entraînement (plats, côtes, relances).
- Des régions vélo réalistes : Provence / Ventoux, Alpes, littoral, Vichy.
- Une **fiche de budget** par circuit (sommets au pire endroit, images/s au banc).

### Phase 7 — Le jeu d'entraînement (Opus 5.5, effort élevé)
Séances structurées, test de seuil (FTP), rivaux et aspiration, puis rouler à deux (`riviere/PLAN.md`, étape 19).

### Phase 8 — Ambitieux (à décider)
Séparer Pathetico Vélo du reste. **Pas de changement de moteur pour l'instant** (Android 10 : pas de WebGPU ; une appli native ne
règle pas le frein de la carte graphique) : un essai limité dans le temps seulement si les phases 1 à 3 plafonnent.

## La méthode
- **Une conversation par lot**, mesure sur le vrai vélo (jamais seulement sur le PC).
- Chaque essai dit avant : l'hypothèse, ce qu'on garde si c'est réussi, ce qu'on fait si c'est raté.
- **Règle d'arrêt** : 3 essais ratés sur une idée → on la note ici et on passe à la suivante.
- Chaque technique a son interrupteur ; rien ne change sur le PC ni la tablette sans l'accord de Kiki (images avant / après dans
  `riviere/outils/planches/`, hors dépôt).
- Mesurer frais (< 42 °C), attentes limitées à 25 min ; `cdp.py` ne touche jamais l'onglet du vrai jeu.
- Sonnet 5.5 effort moyen pour les retouches ; effort maximal seulement si un lot bloque deux fois.

## État des phases
- **Phase 0 : faite (2/12), en attente de l'avis de Kiki sur les images et les vidéos.** La DA « Grand Air » : `riviere/VELO-DA.md` (palette par heure,
  règles, budget chiffré, cycliste, GPS) ; 3 scènes d'essai jouées sur le vélo : `riviere/da/index.html` (`/da/?scene=1|2|3`). Choix de Kiki : plus de
  Pokémon à vélo, un cycliste stylisé (plus de dresseur) aux belles animations, un minimum réaliste pour des circuits tirés d'un tracé GPS.
  **La découverte** : lumière cuite dans les sommets + brume par sommet + pixel qui ne calcule rien = le monde coûte < 8 ms sur le vélo, **même à la
  pleine finesse de l'écran** (scène la plus lourde, 1080 : 57,6 images/s sans plafond ; à 30 : 29,1 et 0,2 % en retard). Conséquence pour la suite :
  le plan des phases 1 à 4 (gagner des millisecondes sur l'ancien rendu) compte moins que **refaire le mode vélo dans ce style** ; à décider avec Kiki.
  Avant la phase 0, Kiki avait choisi sur images (2/12) l'ambiance « ciné » (allumée) et l'agrandissement net (trop cher dans l'ancien rendu ;
  sans objet si le monde est dessiné à la finesse de l'écran).
- **Phase 1 : faite (2/12)**. Détail et mesures : `riviere/MOTEUR.md`, « L'écran léger », « Phase 1 du plan graphique du vélo ».
  **La découverte** : depuis le monde en 540 (étape 4), au départ du circuit, ce sont **les pixels** qui fixent le rythme de la carte graphique, plus
  les sommets (elle fait les deux en parallèle : l'image prend le temps du plus lent). Monde en 360 : 23,8 → 17,7 ms ; couleurs du monde simplifiées :
  → 18,2 ms. Pour la suite : tout ce qui coûte par pixel compte double (phases 3 à 5).

  | Lot | Résultat sur le vélo (ms par image sans plafond, au départ) | Décision |
  |---|---|---|
  | 1. Triangles rangés (Tipsify) | 13 % de coins en moins en théorie, **rien** sur le vélo (la carte calcule chaque coin distinct une fois) | éteint (`?ordre=1`) |
  | 2. Positions sur 16 bits (grille de 1/512 m, sans fente) | à l'arrêt 23,9 → 20,5 au départ ; **en roulant, presque rien** (banc 42,4 → 42,8 images/s) ; normales et couleurs sur 8/16 bits : rien | gardé (`?compact=0` pour l'ôter) |
  | 3. MSAA 4× / 2× | +23 ms, +10,8 avec une seule résolution : Chrome n'offre pas la résolution dans la carte | refusé |
  | 3 bis. FXAA (bords lissés, à la finesse du monde) | **+1,6** ; banc 42,4 → 39,8 images/s sans plafond ; à 30 : 0,3 → 0,6 % d'images en retard | gardé, puis **éteint après le tour de Kiki** (personnages en pixels « en aquarelle », voiture floue au loin ; `?aa=1`) |
  | 4. Agrandissement net (lissage + RCAS de FSR 1) | +4,8 (la plus belle image) ; en roulant à 30 : 9,2 % d'images en retard ; versions économiques : l'image du simple lissage | **choisi par Kiki, laissé éteint** (trop cher aujourd'hui ; `?nettete=1`) |
  | 5. Étalonnage par table (LUT 16³) | **+0,8** ; table neutre identique au bit près (la table garde l'écart, pas la couleur) ; en roulant à 30 : 1,1 % d'images en retard | **« ciné » choisie par Kiki, allumée** (`?lut=0` pour aucune) |
  | 6. Cadence régulière | déjà régulière : 99,4 % des images à 2 battements pile (34,4 ms : l'écran tourne à ~58 Hz) | rien à changer |

  Images pour Kiki (hors dépôt) : `riviere/outils/planches/velo-aa-avant-apres.png`, `velo-nettete-depart.png`, `velo-nettete-bois.png`,
  `velo-etalonnage-8.png` (départ), `-800.png` (bois), `-1500.png`, `-2600.png`.
  **Bilan en roulant (banc d'un tour)** : sans plafond 42,4 → 39,9 images/s (le FXAA coûte, les positions 16 bits ne rendent presque rien en roulant) ;
  à 30 images/s, le vrai jeu : 29,0 → 28,6, 0,3 → 0,6 % d'images en retard, ~51 °C. Donc **la phase 1 n'a pas donné de marge** : elle apporte les
  bords lissés, deux options d'image à choisir, et des outils de mesure. La marge viendra des phases 2 et 3 (moins à dessiner par pixel et au loin).
  Leçon : le temps d'une image à l'arrêt ne prédit pas le jeu en roulant ; toujours confirmer par un banc d'un tour, deux fois.
  **Avec les choix de Kiki (FXAA, positions 16 bits, « ciné »)** : à 30 images/s, 28,9 images/s et 1,1 % d'images en retard (avant la phase 1 : 29,0
  et 0,3 %). **Tour de Kiki (2/12)** : fluidité correcte ; FXAA éteint (personnages en pixels « en aquarelle », voiture floue au loin) ; reste pour la
  phase 0 : le chemin de terre net à nos pieds et flou au second plan (effacement des graviers fins, `fin()` de plan_dessin.js), une rupture à éviter.
  Idée notée pour plus tard (phase 2 ou 4) : le décor à facettes porte 1,4 sommet par triangle (chaque face a ses coins à elle) ; des normales tirées
  de la position dans le shader permettraient de partager les coins d'un cube (24 → 8), mais le frein est aujourd'hui aux pixels.
- Phases 2 à 8 : à faire.

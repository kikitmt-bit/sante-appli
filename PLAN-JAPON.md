# Le parcours japonais (chantier 15) : le plan

**État (25/12, 5 h 30) : construit en entier, mesuré sur l'écran du vélo, en ligne depuis 4 h 24 (Kiki, 25/12 : « publier le niveau quand tu veux »). Deuxième envoi au matin : bouts de murs et de glissières, érables rouges, durée du menu. Reste son avis après l'avoir roulé.**
Mesuré du départ à l'arrivée, deux cyclistes, 45 km/h : 29,1 images/s en moyenne (le plafond), 28,6 au plus bas (1450 m), calcul 9,4 ms, carte graphique 77 % en moyenne et 99 % dans les bambous (27 M de tours par image), 0 erreur.
Style à atteindre : `essai-japon/image-essai.jpg` du cerveau (validée par Kiki). Les croquis de la page ne jugent que la route et les points de vue.

## Ce que Kiki veut
- Un monde riche et détaillé, chaque plan soigné, une balade exceptionnelle de A à Z. Ne pas se presser.
- Assez court (15 à 20 min), un peu de dénivelé, une récompense en haut. **On roule à gauche.**
- Ses priorités (24/12, soir) : « des décors magnifiques, des détails partout, une diversité, des beaux lieux, des belles architectures, des belles routes ».
- Pas de personne ni d'animal ajoutés sans demander (les animaux = chantier 16, l'autre compte).
- Dépôt public : jamais d'image de la vidéo, de coordonnée GPS ni de donnée ici.

## Le tracé (en mètres depuis le départ)
5,2 km, 836 m au départ, 921 m au tunnel, 902 m à l'arrivée, +86 m, 7,7 % au plus raide, −7 % en descente. 18 min à 120 W, 15,5 à 150 W, 20,8 à 100 W (85 kg vélo compris).
La rive du premier lac, le vieux tunnel et le relief viennent de la vraie route ; le village est rapproché, la montée redessinée, le « hameau plat » d'après le tunnel supprimé.

| Mètre | Moment | Vu dans la vidéo | À construire |
|---|---|---|---|
| 0-200 | 1. La petite gare du lac | ajout | quai, hortensias, train rouge et crème qui part avec toi, entre route et lac |
| 265 | 2. Le passage à niveau | ajout | le train coupe la route et entre dans la montagne à droite ; la barrière se relève devant toi |
| 460-580 | la route file vers la grande montagne, tête dans les nuages | 19:30 | nuages devant elle |
| 601 | 3. Le vieux tunnel taillé dans la roche (48 m) | 21:50 | bouches en pierres du pays avec une arche, lierre, roche brute dedans, sortie sur le lac |
| 480-1180 | 4. L'ancienne route brun-rouge au ras de l'eau, érables, garde-corps noir | 21:20 | reflets, feuilles au-dessus de la route |
| 1215 | 5. La cabane du pêcheur sur pilotis | ajout | passerelle, barques |
| 1430-1660 | 6. Le passage dans les bambous | ajout | tiges hautes des deux côtés, rayures de soleil sur la route |
| 1700-1905 | le pré en fleurs (ajouté le 24/12 au soir) | ajout | cosmos, marguerites et boutons d'or des deux côtés, la montagne et le pont rouge devant |
| 1939 | 7. Le pont rouge et les rizières pleines d'eau | ajout | terrasses, reflets du ciel |
| 2207-2567 | 8. Le village | 24:50, 26:10 | tuiles, murets, potagers, épicerie, abri de bus en tôle, miroir orange, fils |
| 2609-2888 | le vallon de thé (ajouté le 24/12 au soir) | ajout | des haies rondes qui suivent la route, dans le creux du lacet, et sur la grande pente au-dessus |
| 2742 | 9. Le virage au sol rouge (premier lacet) | 27:20 | mur de pierre, miroir |
| 3039 | 10. Le belvédère | ajout | trouée à droite : toits, rizières, tout le premier lac |
| 3238 | deuxième lacet, sous les cèdres | 28:10 | |
| 3419 | 11. **Le portail rouge = l'image validée** | 26:20 | lac et village en bas à GAUCHE, portail, escalier, hortensias à droite, sommet de la montagne dans l'axe ; replat jusqu'à 3687 |
| 3690-4030 | 12. La rampe aux lanternes (6 %, jusqu'à 7,7) | 30:40 pour les murs moussus | cèdres, lanternes de pierre |
| 4034-4199 | 13. Le tunnel orange (165 m) | 30:05 | lampes qui défilent |
| 4310 | 14. Le lac d'en haut, la montagne entière et son reflet | 32:00 | descente vers l'eau |
| 4856 | 15. La vieille maison à colombages, petit restaurant | 33:00 | lanternes allumées |
| 5203 | 16. L'arrivée au ponton, montagne en face, bandeau à damier | 35:20 | barques |

## Le fil conducteur
La grande montagne se fait attendre : dans les nuages au départ, son sommet au portail, entière à la sortie du tunnel. **Une seule lumière du départ à l'arrivée**, celle de l'image validée (Kiki, 24/12 : un ciel qui passe du bleu au doré en un tunnel de vingt secondes, « un peu abrupt »). Plus tard peut-être, une lumière qui avance très lentement sur toute la sortie : à lui proposer sur image, jamais d'office.

## Les points de vue déjà réglés (à garder en construisant)
- Le portail : la route y va vers le sud-ouest, l'œil est à ~896 m ; la branche du belvédère doit rester à 861-869 m et le sol entre les deux sous une ligne de −15 %, sinon le village et le lac disparaissent (premier tracé : le lac était derrière l'épaule).
- Le belvédère regarde à droite (est, sud-est), arbres écartés jusqu'au lac.
- Le lac est toujours à gauche au bord de l'eau : c'est pour ça que rouler à gauche est si agréable ici.

## Les fichiers de la maquette (hors dépôt)
Dans un dossier à part, sur le PC : `parcours.py` (tracé et profil), `terrain.py` (le sol, les deux lacs), `maquette.py` (objets, arbres), `web/maquette.js` (three.js), `rendu.py` + `vues.json` (les vues), `gouache.py` (l'air de croquis), `visi.py <mètre>` (la carte de ce qu'on voit), `donnees.py` et `page/` (la page). Copie des scripts dans le cerveau, `projets/bulle-b/japon/`.

## Les étapes
1. Tracé, profil, moments : **accepté le 24/12**.
2. Dans le vrai moteur, 400 m autour du portail (3230 à 3690) au plus près de l'image validée, en roulant à gauche ; capture à côté de l'image. Montrer à Kiki.
3. Le mesurer sur le vélo (« vélo libre ? » d'abord), avec deux cyclistes : 30 images/s, ~200 000 triangles au plus.
4. Le reste, morceau par morceau, dans l'ordre où il se voit le plus : village et rizières, sortie du tunnel et lac d'en haut, ancienne route et vieux tunnel, bambous, gare et train, rampe et tunnel, arrivée. Chaque morceau regardé tous les 10 m avant de passer au suivant.
5. Rouler à gauche partout (peloton, dépassements par la droite, caméra, panneaux, phare), réglage du circuit, les deux autres circuits inchangés.
6. Le son, l'image du menu, la mesure finale, puis la mise en ligne avec son accord.

## Comment c'est fait (24/12)
- **Fabriquer** : `python atelier/japon.py [--essai] [0 … 8] [images]` (deux morceaux à la fois, ~2 min la paire ; sans numéro : les neuf), puis `python outils/alleger.py japon [0 … 8] [--essai]` (30 s par morceau) : il roule tout le parcours et retire ce qui ne se voit jamais. Les deux, toujours : sans le second, deux fois trop de triangles. Il regarde à toutes les allures (à 45 km/h, la caméra recule et s'ouvre : on voit plus haut) ; `--controle` compare ensuite, tous les 28 m, le décor allégé et l'original : une grosse tache = un trou (24/12 : des bouts de montagne manquaient à vive allure, vus dans le film). `--essai` : fichiers moins serrés. Toujours refabriquer ensemble deux morceaux voisins si l'on change un tirage au sort.
- **Regarder** : `python outils/japon_voir.py dossier 3374 …` (une image par mètre), `python outils/japon_film.py film.webm`, `python outils/japon_accueil.py` (l'image du menu et sa vignette). Rouler : `python fabriquer.py`, puis `dist/japon/`.
- **Vérifier** : `python tests/japon.py [train course doubler passage libre]`. `libre` pèse l'image à 22 et à 43 km/h. Lancer les essais avec `PYTHONUTF8=1` quand on les écrit dans un journal, et un seul à la fois : PC chargé, `oubli` et `choix` de la voie verte ratent faute de temps.
- **Les fichiers** : `japon_pays.py` (la route, le relief, les lacs, ce qui borde la route), `japon_roules.py` (les neuf morceaux), `japon_sol.py` (l'image du sol, les ombres), `japon_nappe.py` (route, pays, lointain, eau), `japon_semis.py` (où poussent les arbres), `japon_arbres.py`, `japon_vert.py` (arbres, herbe, fleurs), `japon_ciel.py` (nuages, montagne), `japon_planche.py` et `japon_motifs.py` (les dessins des feuillages et des ouvrages), `japon_bati.py` (les outils pour bâtir), `japon_lieux.py` (gare, village, auberge…), `japon_moments.py` (train, tunnels, pont, portail, ponton…), `japon_riz.py`, `japon_the.py` ; dans le jeu, `code/monde/japon.js` (les matières) et `japon_vie.js` (le train, les barrières, les sons, les adversaires).
- **Ce qui est tiré au sort est attaché à la chose** (`Alea` : à l'arbre, à la touffe, au point du sol), jamais au morceau : sinon tout change de couleur d'un coup au passage d'un morceau au suivant (30 % de l'image avant, moins de 2 % après).
- **Les 20 derniers mètres de `route.bin` sont l'élan**, juste avant le départ (LONG = 5248, l'arrivée est à 5203).
- **Rouler à gauche** : `JAPON` de `fabriquer.py`. Les adversaires suivent le réglage des Options, comme au petit col ; ils attendent à la barrière quand le train passe et mettent pied à terre au ponton.
- **Le poids** : un cycliste, 95 000 à 111 000 triangles en moyenne, 159 000 au plus (les bambous) ; deux cyclistes tiennent donc sous 200 000. Un arbre du bord de route perd quatre bouquets sur dix passé 240 m (`fins` de `japon_vert.py`).
- **Les pièges rencontrés** : une nappe s'éclaire d'après le sens de ses faces (`dedans` de `Bati.grille`) : à l'envers, un bord devient blanc à l'ombre. Le sol fait une rampe d'un rang à l'autre : une marche nette (bout du quai, bouche de tunnel) demande deux rangs serrés, derrière le mur (`rangs` de `japon_nappe.py`). Un bouquet de cèdre touche toujours ceux d'en dessous (`cimes`).
- **Rien ne clignote** : `python outils/japon_scintille.py [0 … 8]` (1 min 30 par morceau) décale la caméra de 2 mm et peint en rose ce qui change en paquet (`dist/scintille/`). Le 24/12, il a trouvé le creux de la glissière, le fond de l'abribus, les bouches du grand tunnel (deux faces au même endroit) et les grilles des caniveaux (barreaux en travers, plus fins qu'un point). Règle : deux faces proches s'écartent d'au moins 2 cm, et un motif fin suit la route au lieu de la couper.
- **Les bruits** (`japon_vie.js`) : la cloche du passage à niveau, le roulement du train et ses « ta-tam » sur les joints des rails, faits sans fichier. Mesurés seulement (volume), jamais écoutés par Kiki.
- **Ce que coûtent les feuilles** (mesuré sur l'écran du vélo, 25/12). Sa carte graphique fait au plus ~27 millions de tours par image à 30 images/s. Une carte de feuillage est vide à 70 % : chaque point vide coûte quand même. La première version ralentissait dans les bambous (21 à 25 images/s, 34 M, dont 15 pour les feuilles). Trois remèdes, image inchangée à l'œil : chaque dessin de la planche est découpé au plus près (`japon_contours.py`, le plus petit polygone à n coins) ; les bouquets sont rangés du plus proche au plus lointain, par carreaux de 16 m (`ranger` de `japon_vert.py`, `cle` et `rang` de `Paquet.maille`), pour que ce qui est devant cache ce qui est derrière ; `alleger.py` compte pour chaque carte ce qu'elle montre et ce qu'elle coûte, et retire celles qui ne se voient presque jamais ; puis il repasse partout, avec et sans elles, et remet toutes celles dont le départ laisserait voir autre chose qu'une feuille (`TROU` ; sans ce deuxième passage, des cimes flottaient dans le ciel au-dessus du vieux tunnel : seul `--controle` l'a vu). Résultat dans les bambous : trois fois moins de feuilles peintes.
- **Trouver ce qui ralentit** : `python outils/japon_surpeint.py [page] 1480,3270` (sur le PC : combien d'écrans de feuilles et d'herbe sont peints) ; `python outils/velo/detail.py --libre dist/japon 1480,3270` (sur l'écran du vélo : images/s et millions de tours, en éteignant une matière à la fois).
- **Le vent** (`SOUFFLE` de `japon.js`) : l'herbe penche de la pointe, un bouquet tourne à peine ; calculé aux sommets, éteint à 55 m (plus loin, un mouvement plus fin qu'un point pétillerait).
- **Les murs et leur rigole** : la marche de terre commence 6 cm derrière le pied du mur, et le sol passe 20 cm sous le caniveau (`bande` de `japon_pays.py`, `col` de `japon_nappe.py`) ; sinon il bouche la rigole et remonte sur les pierres. Une glissière faite en plusieurs fois ne plonge qu'à ses vrais bouts (`debut`, `fin`).
- **Un passage paraît vide** : des arbres posés un par un (`RIVE` de `japon_semis.py`), du côté du soleil (à gauche presque partout) pour que leur ombre traverse la route ; des massifs (`massifs` de `japon_lieux.py`) ; la densité des fleurs par mètre (`fleuri` de `japon_sol.py`).
- **L'essayer sur le PC sans vélo** : `python outils/velo/visite.py --pc --page dist/japon` affiche une adresse : on avance comme dans une vidéo, avec pause, vitesse et saut.

## Les finitions du 25/12, au matin
- **Rien ne s'arrête en l'air** : à ses deux vrais bouts, une glissière s'enfonce dans le sol en 7 m (`plonge`, `japon_bati.py`), et un mur de pierre descend jusqu'au sol en 9 m (`mur`, `japon_pays.py`) ; avant, il restait une marche de terre lisse de 60 cm. Pour les voir : une photo tous les 40 m du parcours entier, pas seulement les beaux endroits.
- **Quatre érables rouges** sur l'ancienne route (`ROUGES`, `japon_semis.py`), un à la fois, vers 749, 870, 1002 et 1112 m : ce passage de 500 m se répétait. Aucun coût, ce sont des arbres qui y étaient déjà.
- **La durée au menu** (« ≈ 16 min ») : `allure` dans `circuit.json`, 5,4 m/s ici à cause des côtes ; les autres circuits gardent 7,5 m/s.

## La chasse aux défauts du 30/12
Ce qui a été trouvé, les causes et les contrôles : `PLAN.md`, « LE JAPON », et `METHODE.md`, partie 3. L'ordre complet, 25 minutes : `python atelier/japon.py` (11 min), `python outils/alleger.py japon` (en deux moitiés, avec un `--page=` chacune : 3 min), `python outils/couches.py japon` (10 min ; il éclaircit l'herbe et refait les listes de ce qui se voit), `python fabriquer.py`, puis `trous_sol.py`, `trous.py`, `pieds.py`, `sauts.py`, `apparait.py`, `roulage.py` et `tests/japon.py`.
- **Une maison du village** se pose sur le sol mesuré sous elle (`terrain`, `japon_lieux.py`), avec un socle de pierre jusqu'au point le plus bas ; plus de plancher dans le vide.
- **Le bord du sol** : la bande de la route, celle de 8 à 12 m et le pays partagent les mêmes rangs (`couture`, `japon_nappe.py`). Changer l'un sans l'autre ouvre des jours.
- **La fin de la route**, 25 m après l'arrivée, est arrondie et posée sur la rive (`fin`, `pays`).

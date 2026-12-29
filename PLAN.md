# Bulle B : la suite

Cycliste peint · Ombres plus lisibles, maillot pétrole et plis préparés dans la texture existante. Sur PC, fichier de 31 582 à 18 644 octets, sans dessin ni triangle supplémentaire. Pas de surcoût reproductible sur quatre vues fixes du prototype. Version isolée sur 10d2aef, circuits et chargement inchangés. Toutes les pages construites, démarrage du col vérifié sur PC. Fluidité sur le vélo non mesurée.

Kiki écrit « Bulle B : chantier N ». Un seul chantier à la fois : plan court, son accord, faire, montrer, noter ici.
Avis donné à Kiki (21-22/12) : lien avec le vélo 8/10, image 7/10, **jeu 3/10** : il manque surtout une raison de repartir et un moment fort à l'arrivée.

| N | Chantier | État |
|---|---|---|
| 1 | Le vrai essai sur le vélo : résistance et rapports | validé le 22/12 |
| 2 | Le décor de base, les bords de la route | fait le 22/12 (« bien mieux »), en ligne le 22/12 au soir ; le 22/12 au soir : nouvelles silhouettes d'arbres, plaine vallonnée, buissons en pente, barrière sans trait noir (en ligne le 22/12 au soir) |
| 2 bis | Le nouveau circuit : un seul pont, carrefours, lacets | première version en ligne le 22/12 au soir ; la version à un pont et les règles d'un circuit : en ligne le 22/12, tard ; avis de Kiki sur le vélo attendu |
| 3 | Un jeu indépendant et léger | fait, en ligne et mesuré sur l'écran du vélo le 22/12 au soir ; la correction des images en retard (ci-dessous) est en ligne depuis le 22/12 au soir |
| 4 | La montée comme un défi : le col en 3 ou 4 morceaux, l'écart avec le fantôme, un but tiré de ses dernières sorties (jamais un seuil fixe) | |
| 5 | La planche de BD à l'arrivée : 4 ou 5 vrais moments, ses chiffres, un album au menu | |
| 6 | L'écran de course : trois chiffres lisibles à un mètre, les watts et l'écart plutôt que la vitesse en côte | tout a le lettrage du menu (l'écran de course le 27/12, pas encore en ligne) ; reste la place des chiffres : un croquis d'abord |
| 7 | Les sensations : après une dizaine de sorties, régler d'après les relevés ; caméra et danseuse au bon moment | |
| 8 | Des lieux dont on se souvient : un repère fort par morceau, images cibles validées d'abord | |
| 9 | Le son : pneus, chaîne, déclic, vent, cloche au sommet ; jamais de musique, coupable | |
| 10 | Un monde vivant : des adversaires sur la route | étape 1 faite le 23/12 (cyclistes allégés, tirage au sort, trois de front), mesurée sur l'écran du vélo le 23/12 (29,1 images/s, même avec le fantôme en plus), en ligne le 23/12 (`ecddcbb`), avis de Kiki en roulant attendu ; étape 2 faite le 23/12 (le tableau de course), mesurée sur l'écran du vélo le 23/12 (29,1 images/s avec ou sans), en ligne le 23/12 (`2a41917`), avis de Kiki en roulant attendu ; étape 3 : régler d'après ses vraies sorties |
| 11 | Rouler à deux, avec l'ami | en ligne, pas encore essayé pour de vrai |
| 12 | L'heure et la saison : quatre moments, la neige, la vraie heure | fait et mis en ligne dans la nuit du 23/12, avis de Kiki attendu |
| 13 | La voie verte de Vichy à Saint-Yorre, d'après une vidéo et un tracé GPS | proposé le 23/12 : `PLAN-VOIE-VERTE.md` ; d'abord un essai, la première minute |

**Le sommet du petit col reste nu (Kiki, 23/12).** Essayés sur images et vidéo : un passage entre deux murs de basalte (« on ne sait pas ce qu'ils foutent là »), un lac, une forêt serrée. Refusés : un petit col, en haut, c'est souvent sec et vide. Ne rien poser là sans qu'il le demande ; s'il change d'avis, la forêt.

## LA VERSION 1.0 (Kiki, 28/12 au soir) : quatre niveaux, plus aucun nouveau, on peaufine
« J'arrête de créer des niveaux. Le stade final, c'est que tous les niveaux, avec le cycliste actuel, soient agréables, jouables, sans perte d'images, que tout soit nickel. » Les niveaux de la 1.0 : le petit col, la voie verte (le long de l'Allier), le Japon, l'île grecque. Kiki n'a pas vraiment roulé dessus depuis qu'ils ont été refaits. ChatGPT a arrêté : Claude a la main.
**Un niveau est fini quand** (la même liste pour les quatre) :
1. **Rien n'apparaît sous les yeux** : herbe et arbres sont déjà là quand on les regarde ; un passage d'un morceau de décor au suivant ne se voit pas (`outils/apparait.py`, et `passages` de l'outil du circuit).
2. **Fluide sur l'écran du vélo**, du départ à l'arrivée, deux cyclistes : 29 images/s, 5 accrocs de 0,1 s au plus par tour de 3 min, images en retard : 8 % au plus visés (`outils/velo/tour.py --libre --calme`).
3. **Rien ne cloche à l'image** : tout le parcours regardé tous les 25 m, à toutes ses heures.
4. **Le jeu entier marche** : départ, chrono, records, fantôme, adversaires, photos de fin (ses essais, plus `page.py`).
5. **Kiki l'a roulé** et n'a plus de drapeau à poser. C'est ce qui clôt un niveau, pas les mesures.
| Ordre | Chantier | Où l'on en est |
|---|---|---|
| 1 | Le petit col | herbe et passages corrigés sur le PC (28/12) ; reste le vélo, puis en ligne |
| 2 | L'état des lieux sur le vélo : les trois autres niveaux, le même soir | jamais fait avec le cycliste actuel ; une demi-heure, sans pédaler |
| 3 | Le Japon | le plus chargé (carte graphique 87 %) ; l'herbe apparaît à 61 m |
| 4 | La voie verte | la plus longue ; l'herbe apparaît vers 60 m |
| 5 | L'île grecque | la plus légère ; l'herbe apparaît vers 58 m ; trois lumières à refaire ensemble |
| 6 | Le tour du jeu : menu, options, réglages, fin de sortie, à deux, premier lancement | en dernier, quand les niveaux ne bougent plus |
Un chantier = une conversation, une seule mise en ligne, une sortie de Kiki avant le suivant. **Jusque-là, rien de neuf** : ni niveau, ni mode, ni pièce de vestiaire ; les idées se notent (L'échappée, l'album, la poursuite) et attendent la 1.0.

## LA NUIT DU 29/12 (feuille de route ; cocher au fur et à mesure, c'est ce qui permet de reprendre après une coupure)
Kiki, 29/12 vers 0 h 45, avant de se coucher : « le vélo est libre », « carte blanche », enchaîner des vérifications et de l'optimisation, un meilleur piqué, « ajuster l'angle de caméra, le niveau de zoom ». Puis, élargi : « les records, pour l'instant, je m'en fous », une route trop lourde peut être modifiée, la résistance aussi s'il y a un bug (« a priori c'est bien configuré, c'est agréable ») ; « d'autres techniques de jeux vidéo, des astuces d'affichage, pour avoir le jeu le plus ambitieux possible par rapport à la puissance du vélo » ; « mon critère principal, c'est de la qualité ». **Priorité de la nuit : fluidité impeccable et image la plus nette. Limites : rien en ligne** (aucun envoi de `bulle-b-jeu`), pas de nouveau contenu ; une route ne change que si une mesure le demande, la résistance que pour un vrai bug. **Le vélo : cette nuit seulement, jusqu'à 7 h**, câble et ventilateur coupés, tout refermer après chaque mesure ; après 7 h, redemander. Un réglage de caméra ou de netteté qui change l'image se montre à Kiki en avant / après et attend son choix. Un commit local après chaque étape.
- [x] 1. Vélo, petit col, de 1230 m, 50 s : images en retard 9,2 % (ancien), 16,0 (28/12), **14,6 (nouveau)** ; accrocs 0, 3, 2 ; 29,1 images/s partout. **La cause est trouvée : la carte graphique est à 94-96 % à 690 et 1560 m** (26 millions de tours par image, 27 au plus ; 23,5 à 1290 m). Détail (`outils/velo/detail.py`, à ±0,7 M) : image vide 5,9 ; feuilles 4,9 à 6,6 ; herbe 3,5 à 5,8 ; cyclistes 2,2 à 2,6 ; sol 1,7 ; le reste moins. **Points peints ~15 M, triangles ~5 M** (essai `petit`). La définition est déjà celle de l'écran (1080) ; à 900 (`moyen`), 3,6 M de moins seulement. **C'est la découpe qui coûte** : sans elle, herbe -3,5 à -3,9 M, feuilles -1,7 à -3,7 (la carte graphique ne sait pas d'avance ce qu'une plante découpée cache). En cours : peindre d'abord le cœur plein de chaque touffe et bouquet, sans découpe (même géométrie, coins rentrés dans le shader), puis la plante entière, rejetée où le cœur est déjà peint.
- [x] 2. Vélo, état des lieux des trois autres niveaux avec le cycliste actuel : images/s, accrocs, images en retard, carte graphique, d'un bout à l'autre. **Fait** ( `dist/mesures/nuit-japon.log`, `nuit-grece.log`, `nuit-voie.log`). Japon, 410 s : 29,1 images/s, 7,0 % en retard, 10 accrocs d'une centaine de ms. Grèce, 320 s : 29,1 images/s, 8,5 % en retard, 7 accrocs. Voie verte, 555 s : 29,1 images/s, **0,6 % en retard**, 4 accrocs : c'est la cible.
- [ ] 3. Le piqué : d'où vient le flou sur l'écran du vélo (définition réelle, lissage, textures au loin), deux ou trois réglages comparés en image et en coût.
- [ ] 4. La caméra : deux ou trois cadrages (distance, hauteur, angle), leur image et leur coût.
- [x] 5a. **Les couches** (`outils/couches.py`, `ANNEAUX` de `blocs.js`, `?couches=0` : sans) : ne plus dessiner les plantes cachées derrière d'autres, distance par distance. Vélo : 690 m 26,2 -> 24,4 M de tours, 1290 m 22,9 -> 22,4, 1560 m 24,9 -> 23,4 ; 0,1 % de points changés au plus. À repasser après chaque `alleger.py` (1 min), puis `fabriquer.py`.
  **Essayé sans aucun gain** (retiré) : peindre d'abord le cœur plein des plantes ; moins de nombres par point dans l'herbe ; grossir et réunir les petits bouquets lointains. **Appris** : la carte graphique calcule tous les coins entre le plus petit et le plus grand numéro d'un ordre de dessin : un seul coin perdu loin des autres coûte des millions de tours. L'herbe au-delà de 30 m ne coûte presque rien ; les feuilles entre 100 et 200 m coûtaient 2,5 à 3,5 M.
- [ ] 5c. **Le bon moment** (29/12, la vraie cause des images en retard) : l'écran prend l'image à heure fixe, toutes les 17,2 ms ; prête pile à cet instant, elle passe tantôt avant, tantôt après. `tour.py --trames` donne l'attente de chaque image prête : il la faut vers 8 à 18 ms (elle va de 4,5 à 21,7), la voie verte est à 17. **Commencer l'image 8 ms plus tard en Grèce (`?retard=8`) : 10,9 -> 1,5 % de retards** ; au col (déjà vers 10), retarder empire. 1 million de tours = 1,24 ms. Impossible à savoir dans la page (pas de minuteur de la carte graphique sur ce vélo, la barrière `fenceSync` n'est lue qu'à l'image suivante). Donc : une table par niveau, mesurée sur le vélo (l'attente mètre par mètre à `retard` = 0), et le jeu retarde de 0 à 8 ms ; au-delà de 10 ms, des images se perdent.
- [ ] 5b. **Les bords lissés par la carte graphique** (`?msaa=1` : la toile en quatre échantillons, les plantes en `alphaToCoverage`) : bien plus net sur le PC ; `MOTEUR.md` de `main` l'avait refusé, mais dans une image à part, jamais sur la toile. Mesures : `nuit-msaa.log`, `nuit-msaa-coeurs.log`.
- [ ] 5. Les techniques, choisies d'après 1 et 2, une à la fois, mesurées sur le vélo, gardées seulement si le gain se voit : ce qui coûte à chaque point (matières simplifiées au loin), ce qui se peint pour rien (ordre, profondeur d'abord), les arbres lointains en une seule image, une définition qui s'adapte seule dans les passages lourds (la netteté d'abord : jamais sous ce qu'on a aujourd'hui), la régularité des images (retards d'une trame).
- [ ] 6. S'il reste du temps : l'herbe qui apparaît vers 60 m au Japon (`outils/apparait.py` ne lit que le petit col), dans un commit à part.
- [ ] 7. Le bilan du matin : tableau des quatre niveaux, page avant / après, ce que Kiki a à choisir.

## Repeindre le petit col (27-28/12, Kiki : « Le résultat est super, je souhaite tout le col », puis « Oui, branche-le ») : FAIT DANS LE JEU, PAS EN LIGNE (branche `petit-col-repeint`, sur le PC, jamais envoyée)
**REPRENDRE ICI (nuit du 28 au 29/12)** : le petit col est fini et branché dans le jeu, **pas en ligne**. ChatGPT a arrêté ; ses corrections et son cycliste peint (en ligne, `2eec5c9`) sont réunis ici. Kiki l'a essayé : « très beau, la décoration est bien garnie », mais l'herbe et certains arbres apparaissaient sous ses yeux. C'est corrigé, sur le PC :
- **L'herbe** : au bord de la route, une touffe ne poussait qu'entre 15 et 38 m devant ; maintenant entre 56 et 79 m, et jusqu'à 190 m pour les grandes, sur 20 m. Une touffe sur cinq en moins partout (l'idée de Kiki) paie la distance. La règle est écrite à deux endroits, à changer ensemble : `jherbe` de `code/monde/col.js` et `herbe()` d'`atelier/col_vert.py`. `outils/apparait.py`, 20 endroits : 5 044 points qui changent tous les 3 m → **692**.
- **Les arbres** : ils changeaient de forme et de couleur en passant d'un morceau de décor au suivant. `finesses()` d'`atelier/col_vert.py` donne aux deux morceaux le même arbre, pour ce qu'on a devant soi jusqu'à 450 m. Points qui changent au passage, avant → après (décor allégé) : 330 m 37 097 → 15 118 ; 625 m 24 439 → 7 506 ; 880 m 4 612 → 3 513 ; 1100 m 12 538 → 6 743 ; 1530 m 24 189 → 3 069 ; 1850 m 51 113 → 9 448 ; 2150 m 13 525 → 5 836. Ce qui reste est un poudroiement au loin : plus aucun arbre entier.
- **Le coût, sur le PC** : 3 % de triangles en plus, 3 % de feuillage peint en moins, les fichiers aussi lourds. L'herbe vue plus loin faisait passer les ordres de dessin de 201 à 233 par image ; `SAUT = 120` (`col.js`, petit col seulement) les ramène à **140** (84 points changent sur 921 600). Au vélo, le nombre d'ordres n'avait pas d'effet sur les images en retard : c'est une marge de calcul, pas une promesse.
- **L'outil d'allègement avait deux défauts, corrigés pour tous les circuits** : un décor entier plus gros que l'allégé ne se lisait plus (`recompter`), et le contrôle comparait deux ciels tirés au hasard. Contrôle du 28/12 au soir : 240 vues, 0,03 à 0,09 %.
- **Mesuré sur le vélo le 28/12 après-midi, avant ces corrections** (tour entier, 45 km/h, deux cyclistes, `--calme`, trois fois) : 29,2 images/s ; accrocs de 0,1 s 3 par tour (17 le matin, 4 à l'ancien) ; images montrées une trame trop tard **10,1 à 10,6 %** (ancien 5,4 ; visé 8). Carte graphique de 1230 à 1730 m : 87 % en moyenne, 99 au plus, comme le Japon en ligne (10,4 % en retard). Pour situer : le petit col en ligne le 23/12 était à 9,1 % ; la voie verte à 8 à 11, puis 1,1 une fois allégée.
- **Essayé pour rien sur le vélo** (branches `lot4` et `lot5` de la copie de ChatGPT, pas reprises) : charger le décor après le dessin, tout charger d'avance, écarter les carreaux hors champ, oublier la profondeur. Reste, sans preuve, le temps que la carte graphique met à peindre : ce que coûte chaque matière de ce col n'a jamais été mesuré là-bas.
Dans l'ordre :
1. Demander « vélo libre ? » à Kiki (dix minutes, sans pédaler). PC au repos.
2. `python -u outils/velo/tour.py --libre --calme --trames --de 1230 --sec 50 avant=dist/col-avant matin=dist/col-28 nouveau=dist` : l'ancien (`10d2aef`), le nouveau d'avant ces corrections, celui d'aujourd'hui. Puis `python -u outils/velo/detail.py --libre dist 690,1290,1560 jfeuilles,jherbe,jsol,jloin,jbati,ciel,cyclistes,filtre,grain` : ce que coûte chaque matière.
3. Alléger ce qui coûte le plus, image inchangée ; remesurer. Ou, si Kiki le préfère, en ligne tel quel.
4. En ligne : `git fetch`, vérifier que `origin/bulle-b-jeu` est toujours un ancêtre, `git push origin HEAD:bulle-b-jeu`, `gh workflow run pathetico.yml --ref main`, puis **lire le journal de l'étape « Bulle B »** (elle a le droit d'échouer sans que le reste devienne rouge). Partent avec : les plantes de la voie verte, le lettrage de l'écran de course, le chargement plus doux de tous les circuits. Refermer le vélo, noter ici, dans CLAUDE.md et dans le cerveau.
L'image cible a été acceptée le 27/12 à 12 h 28 (`projets/bulle-b/petit-col/image-cible.jpg` du cerveau). Les 2 197 m sont à ce niveau, à toutes les heures (après-midi d'été, matin brumeux, couchant, nuit, neige, averses), avec les bêtes et leurs trois prés clos : c'est maintenant le décor de la vraie page du petit col. Même route (`route.bin`, sauf sa 8e colonne : l'ombre des nouveaux arbres sur le cycliste), mêmes pentes, même résistance, mêmes records, même caméra, même cycliste. L'ancien décor (`niveau/`, `ambiances/`) reste : les autres circuits y prennent les images qu'ils n'ont pas.
- **Refaire le décor, dans cet ordre** (ne jamais toucher à `atelier/*.py` pendant que l'atelier tourne) :
  1. `python atelier/col.py` (5 à 6 min ; `--morceaux=3,4` pour deux morceaux, `--sols` pour les sols et les ciels seulement) écrit `dist/col-brut/` et `ambiances-col/`. Ce qui vaut pour tout le tour est gardé dans `dist/col-garde/` et refait seulement si son code change. 2. `python outils/col_essai.py page` : la page d'essai, `dist/col-repeint/`. 3. `python atelier/vie_lieux.py petit-col --page=dist/col-repeint` (3 min) : où se posent les bêtes ; **avant** d'alléger. 4. `python outils/alleger.py col 0 2 4 6 --page=col-1` et, en même temps, `col 1 3 5 --page=col-2` (5 min) : le décor du jeu, `niveau-col/` ; puis `python outils/alleger.py col --controle --part=0/2` et `--part=1/2`. 5. Si la vue du menu a changé : `python outils/images_menu.py --page=dist/col-repeint` et `python outils/vie_menu.py dist/col-repeint`. 6. `python fabriquer.py`, puis les essais.
- **Regarder** : `python outils/col_essai.py dossier 930 945` (une page, deux photos), `dossier tour=25` (tout le tour), `dossier passages` (ce qui change quand on passe d'un morceau au suivant, au même instant), `dossier scintille` (ce qui clignote), `surpeint` (ce que la carte graphique peint pour rien) ; `--leger` : le décor allégé ; `--prete` : la page déjà faite, pour en lancer deux à la fois.
- **Qui fait quoi** (`atelier/`) : `col_lieux.py` ce qui borde la route, mètre par mètre (bois, prés, genêts, murets, barrières, vues) : c'est là qu'on change un endroit ; `col_roules.py` les sept morceaux ; `col_pays.py` le relief et les routes ; `col_semis.py` les arbres ; `col_sol.py` et `col_nappe.py` le sol, les carrefours, le pays au loin ; `col_vert.py` l'herbe et le feuillage ; `col_bati.py` murs, barrières, pont, bornes, pancartes ; `col_clos.py` les trois prés clos et leur herbe rase ; `col_ciel.py`, `col_planche.py`, `col_motifs.py` les dessins ; `col_heures.py` les ciels des autres heures ; `col.py` l'ensemble. Ils se servent des outils du Japon (`japon_*.py`) sans les changer. Dans le jeu : `code/monde/col.js` (les matières), `code/monde/col_heures.js` (les heures), ajoutés par `fabriquer.py` à la page du petit col seulement.
- **Les autres heures** : l'atelier peint l'après-midi, soleil et ombre compris, et note à côté, sur chaque sommet, la part de soleil reçue l'après-midi et au couchant, et s'il regarde le ciel (la neige y tient) ; `col_heures.js` enlève la lumière de l'après-midi et met celle de l'heure. Seul le sol a ses images : `clair` (sans lumière : brume, nuit, averses), `soir`, `neige`. Ce qui est peint en blanc (traits, bornes) a sa propre ombre (`peintJ`) : sans elle, un trait à l'ombre l'après-midi virait à l'orange au couchant.
- **Le premier morceau commence 7 m avant le départ** (40 m avant la ligne) : c'est le seul qui est là quand on s'élance. Avant (28/12), on roulait huit secondes dans le mauvais, sans herbe.
- **Les règles trouvées en chemin** : on change de morceau là où la vallée est cachée (1100 et pas 1180) ; un arbre sur une seule carte a la clarté et la taille du même arbre dessiné en entier, sinon il « saute » ; le pays au loin reprend le vrai sol du col, réduit ; un épicéa se défait en parapluies au-delà de 55 m, il passe alors sur une carte ; l'herbe se compte au mètre carré de pente, pas vue d'en haut ; un arbre seul au loin garde son tronc. **L'herbe, ce qui coûtait le plus** : une touffe clairsemée se peint à vide et ne cache rien, donc des touffes bien pleines, à brins fins ; peintes avant le sol (rang -1 dans `herbe()`), elles évitent d'en peindre la moitié, et l'image est la même ; au loin, de moins en moins de touffes ; quatre portées et des carreaux de 8 m, pour que celles de devant passent les premières. À essayer aussi au Japon, où l'herbe se peint après le sol (rang 2 dans `japon_vert.py`) : à mesurer sur le vélo.
- **Mes choix, à dire à Kiki** : des murets de pierre et des barrières en bois à la place de la glissière en métal, aux mêmes endroits ; un soleil d'été (236°, 31° de haut) au lieu de la fin d'après-midi ; trois prés clos pour les troupeaux (à droite vers 370 m, au fond de la vallée vers 1850 m, derrière les frênes à droite du départ). Aucun bâtiment, aucune curiosité, personne au bord de la route ; le sommet reste sec, vide et nu.
- **Mesures sur le PC** : 100 000 triangles par image en moyenne avec un cycliste, 144 000 au plus (1555 m), 28 dessins ; avec un troupeau, 120 000 à 217 000 et 33 à 38 dessins ; feuilles et herbe repeignent 1,65 écran en moyenne, 2,2 au plus (1305 m ; au Japon, qui tient 29 images/s : 1,9 au plus). Le décor : sept morceaux de 5 Mo, 45 Mo avec ses images, plus 18 Mo pour les autres heures ; on ne lit que l'heure choisie, et deux ou trois morceaux à la fois. Contrôle de l'allègement (28/12) : 240 vues, la plus grosse tache fait 150 points sur 518 000 (des nuages qui ont avancé). Passages d'un morceau à l'autre : rien ne se voit. Un tour entier à 45 km/h, le décor lu et oublié en roulant (28/12, PC au calme) : 30 images/s, aucune image de plus de 70 ms, chaque morceau prêt à temps. Le plus gros morceau fait 19 Mo déplié (Japon 26, île 30). Sur le vélo : « La fluidité », deux lignes plus bas.
- **La page de Kiki** (privée, adresse dans le cerveau partagé) : on se promène dans tout le col sans pédaler, à toutes les heures, et des endroits avant / après. La refaire après une retouche : `python fabriquer.py`, les photos (`photos.py`, dans le dossier d'essais de la conversation du 28/12), `python dist/col-vues/outils/page_col.py dist/col-vues/outils/lieux.json`, puis l'essayer avec `voir_page.py grand telephone debout` (sur le PC, hors de git).
- **La fluidité, mesurée sur le vélo le 28/12 au matin** (un tour entier à 45 km/h, deux cyclistes, `tour.py --libre --calme`, la page en ligne puis la nouvelle) : 29,1 images/s toutes les deux, calcul 10,6 → 9,1 ms, chargement 7 → 11 s, aucune erreur ; mais images montrées une trame trop tard 5,4 → **15,4 %**, accrocs de 0,1 s 4 → **17** par tour (surtout 4 à 5 s, puis 11 à 13 s après un passage). L'ancien petit col est d'un seul bloc : rien ne se charge en roulant. Les circuits en morceaux déjà en ligne en ont davantage (en 34 s : Japon 6 à 9, voie verte 5, île 5 ; le nouveau petit col 3 à 4). Pour refaire l'ancien : `git archive 10d2aef code coureur menu niveau ambiances niveau-voie-verte page.html page.css fabriquer.py`, puis son `page(…)`.
- **Les causes, corrigées sur le PC le 28/12 (tous les circuits en profitent ; à remesurer sur le vélo)** : 1. **Les ordres de dessin** : un par carreau d'herbe ou de feuillage, 494 par image en moyenne et 919 au pire, contre 31 à l'ancien. Les carreaux qui se suivent partent ensemble (`listerTrie`, `blocs.js`) : 176 et 262, la même image au point près. 2. **La mémoire** : chaque morceau en demandait 35 Mo, ce qui amenait un grand ménage du navigateur, puis un autre huit secondes plus tard. Deux jeux de places servent maintenant à tour de rôle (`JEUX`, `suite.js` ; les tailles, `PLACES`, sont notées par `fabriquer.py`) : plus rien n'est demandé en roulant, et en 45 s et trois ou quatre changements de décor, aucun grand ménage, ou un petit (8 ms). 3. **Le gros travail** (déplier le paquet, découper l'image du sol) se fait sur un second fil (`aide`, `suite.js`), et rien ne part à la carte graphique par plus de 256 Ko par image. 4. **Les trois pancartes**, rangées dans chacun des sept morceaux, repartaient à chaque passage (2 Mo d'un coup) sans que l'ancienne soit rendue : une seule fois maintenant (`pancarte`, `monde.js`).
  Vérifié sur le PC : les données arrivent entières, octet pour octet, sur les quatre circuits ; mêmes listes de carreaux ; décor suivant prêt en 5 à 6 s ; réseau coupé, fichier tronqué ou second fil interdit : rattrapé tout seul. `python outils/roulage.py dossier` compte tout ça (ordres par image : petit col 198 de 681 à 1580 m, Japon 75, île 46, voie verte 32). Reste possible : `?saut=360` (104 ordres au lieu de 198 ; jusqu'à 1 500 points changent sur 2 millions, la plus grosse tache fait 33 × 15 points, à l'horizon), ou ranger les carreaux « de proche en proche » dans les fichiers. Mes outils de comparaison sont sur le PC, hors de git : `dist/col-vues/outils/fluidite/` (`meme_pc.py` : la même image, au même instant, avec l'ancienne règle et la nouvelle ; `donnees_pc.py` ; `pannes_pc.py` ; `essais.sh` et `suite.sh` lancent les essais deux par deux, leurs journaux vont dans le dossier `S` écrit en tête : le changer).
- **Le chargement en roulant, plus doux (28/12, pour tous les circuits en morceaux ; jamais mesuré sur le vélo)** : l'autre conversation avait compté sur le vélo 5 à 9 à-coups de 0,1 s en 34 s sur la voie verte, le Japon et l'île, aucun sur l'ancien petit col, d'un seul bloc ; le nouveau est en morceaux. Trois causes trouvées sur le PC ralenti six fois, corrigées dans `suite.js` et `vie.js` : 1. chaque tableau d'un morceau partait par un dessin dans une petite image à part (53 à 208 par morceau) : il part maintenant sans rien dessiner ; 2. le paquet déplié (19 à 30 Mo) était recopié d'un trait : il est lu, déplié et rangé par petits bouts, une tranche par image (`lireMonde`) ; 3. une espèce de bête faisait trois dessins à part : elle est dessinée avec l'image du jeu, loin sous terre. Sur trois changements de morceau, PC ralenti : images de plus de 80 ms, 7 ou 8 avant, 2 ou 3 après ; dans un Chrome sans l'outil d'essai, qui recopie tout ce que la page lit, 3 avant (dont 2 de 130 ms), aucune après. Ça ne suffisait pas : « Les causes », juste au-dessus.
- **Les essais (nuit du 28 au 29/12, sur ce code-ci, nouveau cycliste compris)** : les neuf de `node` et 84 des 85 parties avec image, les quatre circuits compris. Seul `vestiaire temps` dépasse son seuil (157 ms par choix pour 150) : l'ancienne page en fait autant le même soir (160), c'est ce PC. `habits.py` tire des tenues au hasard : il peut rater une fois sur un rien (casque « route » et lunettes « autrefois »), le relancer.
- **Pièges** : le PC a 7,7 Go de mémoire et 2 à 4 Go libres sur le disque, une seule fabrication lourde à la fois, deux pages de jeu au plus ; le nom `COL` existe déjà dans le jeu, d'où `AUVERGNE` dans `col.js` ; un commentaire `//` dans le texte d'un shader l'éteint sans rien dire ; une boucle se reconnaît à ce que `M_ARRIVEE` n'existe pas (`vie/temps.js`, `menu_vie.js`, `pluie.js`, `vie.js`) : ne jamais le définir pour le petit col.

## L'audit du jeu entier (27/12, Kiki : « Lance tout », audit, petits défauts corrigés, trois idées de fun ; rien en ligne) : fait, PAS EN LIGNE (branche `audit-jeu`)
Regardé : plus de 500 images par la vraie caméra (petit col tous les 25 m et ses autres heures, voie verte et Japon tous les 40 m, l'île et ses trois lumières), tous les écrans. Rien de cassé. **Le petit col a pris du retard** : à côté du Japon et de l'île, il fait prototype.
**Corrigé** (petit col, voie verte, écran de course ; le Japon et l'île : regardés, pas touchés) :
- L'herbe, les fleurs, la fougère : dessinées par le code (`atelier/herbes.py`). Avant, chaque touffe finissait par un bord droit. L'herbe sèche est de la paille, plus de l'orange ; de la paille aussi sous la neige (`neige` d'`ambiances.py` reconnaît le vert à `g > b × 1,4`).
- Les gros arbres : le tronc s'évase (`souche`), des brins à l'ombre cachent la ligne nette avec le pré (`pieds`). **Chaque arête d'un tronc est aussi un contour à lisser** : à 15 côtés, les contours doublaient (156 000 à 281 000) ; 10 côtés à moins de 16 m, 6 au-delà.
- Les bouleaux : le tronc se redresse vers sa cime, son bout ne sort plus du feuillage. Sur la voie verte, les marques de l'écorce (`s.marques`) n'étaient jamais posées : elles le sont, sans contour.
- Le trait plein d'un carrefour suit la courbe de la route (`ruban` de `niveau.py`).
- La voie verte : la dalle sous le viaduc a la largeur du chemin et plus de joints ; le saule n'a plus de bord coupé droit ; la terrasse du club a le ton du chemin.
- L'écran de course : le lettrage du menu (Barlow, chiffres de même largeur), un peu plus grand, à la même place.
Le petit col : 122 000 triangles par image en moyenne avant, 125 000 après, autant de dessins (37 endroits). Tous les essais passent (`page.py` en entier, voie verte, Japon, île, bêtes, et les sept de `node`). **À mesurer sur le vélo avant de mettre en ligne**, quand Kiki dit qu'il est libre.
**Ce qui reste, dans l'ordre conseillé** : 1. repeindre le petit col au niveau du Japon et de l'île (fait et branché, juste au-dessus) ; 2. la place des chiffres de l'écran de course (chantier 6), un croquis d'abord ; 3. le tunnel du Japon vers 600 m (de grandes facettes), après sa sortie avec les drapeaux ; 4. les finitions de l'île (faites, en ligne le 27/12).
La page avant / après, avec les croquis : son adresse est dans le cerveau partagé (`projets/bulle-b/`).
**Trois idées en croquis, rien n'est codé** (à part de « L'échappée », le mode que Kiki creuse sur papier) : l'album (la photo de chaque bête et de chaque habitué croisé se range à sa place ; les cases vides disent quand revenir ; les rencontres restent aussi rares), la balade du jour (un circuit, une heure, un petit défi, un tampon), la poursuite (Marcel part devant, son avance est fixée une fois d'après les sorties, jamais d'élastique). Conseillé : l'album d'abord. À éviter : gagner des pièces du vestiaire en roulant, un classement, ce qui clignote.
Pièges : `node` n'est pas dans le PATH de ce PC (celui de playwright convient : `…/site-packages/playwright/driver`) ; `numba` n'est pas installé, `atelier/vie_lieux.py` ne tourne donc pas ici (pas besoin tant qu'arbres, haies et relief ne bougent pas) ; une chose à la fois : la voie verte et le jeu ouvert ensemble ne tiennent pas dans la mémoire.

## Les adversaires (23/12, Kiki : « créer un peu de vie », « fais un gros focus sur les adversaires allégés, tu as carte blanche »)
Ce qu'il veut : au plus trois cyclistes à l'écran, trois de front possibles (celui qui double, ou on se serre), un tirage au hasard (jamais les mêmes, au même endroit, au même rythme), certains qu'on double facilement, d'autres
impossibles à suivre, d'autres dans sa moyenne. Plus tard, sur des balades de 10 à 20 km : de petits groupes, des échappatoires.
1. **Fait** : l'adversaire allégé et la façon de se doubler (`CLAUDE.md`, « Les adversaires »). Simulé à 130 W, sept minutes : 3 à 5 cyclistes vus, autant de dépassements, dans les deux sens.
2. **Fait le 23/12** : le tableau à droite, comme sur le croquis : ma place sur 12, le premier devant, le premier derrière, mon record ; les écarts en secondes, « dans ta roue » tout près. À la fin de la sortie, une ligne dit la place et les dépassements. Coupable.
3. Régler les allures et les distances sur ses vraies sorties. La mesure sur le vélo montre qu'il y a la place pour un troisième adversaire (`VUS`) ; laissé à deux, car Kiki veut trois cyclistes au plus en temps normal, lui compris.

## Ses huit captures du 23/12, toutes corrigées (carte blanche, mise en ligne accordée)
1. **Trait noir des cyclistes au loin** : il s'affine avec la distance et pâlit (`TRAIT_LOIN` de `code/cycliste/matieres.js`), pour tous. Points qui changent fort d'une image à l'autre : comme avant.
2. **La bosse au pont** (68 m) : les autres cyclistes suivaient la hauteur du terrain et non celle de la route : ils plongeaient de 40 cm aux deux bouts du pont. Vingt sauts par tour → aucun. Le coup de guidon pour s'écarter est trois fois plus doux.
3. **La pointe des chemins de terre** (539 m) : la couleur du goudron s'étirait le long de l'herbe sur un mètre, et le lissage du bord peignait deux points de terre sur la route. Le chemin s'ouvre maintenant franchement au bord de la route (`POINTE` de
   `relief.py`), son bord y est relu tous les 6 cm (`affiner`, `accrocher` de `niveau.py`). Vaut pour tous les chemins.
4. **Le puy de Dôme** (1 016 m) : refait d'après sa photo (`atelier/sommet.py`) : antenne, anneau, mât, tour ronde, paraboles, bâtiment bas. La nuit : la couronne rouge, quelques fenêtres, et la lampe de l'antenne qui s'allume toutes les trois secondes.
   Les couleurs de jour sont supposées : la photo est de nuit.
5. **La borne devant la pancarte** (1 128 m) : à un carrefour, chaque borne à bande rouge est au milieu de l'arrondi (`securite`).
6. **La lune** : trois aplats, un croissant d'ombre, des cratères ronds, deux anneaux pâles. **La nuit** : environ un huitième plus sombre.
7. **Un phare pour chacun** : adversaires, fantôme, ami (`lueurDevant` de `phare.js`). Le même faisceau que le mien, posé sur la route comme un tapis de lumière : un seul dessin pour tous, 0,07 ms de calcul pour un cycliste, 0,26 pour trois (PC ralenti comme le vélo). Celui qui
   arrive par derrière éclaire la route avant de se montrer. **Mesuré sur l'écran du vélo le 23/12**
   (400 premiers mètres, deux adversaires devant) : 29,1 images/s sans leurs phares, avec, et avec un troisième phare juste derrière moi ; calcul 11,6 / 11,8 / 12,2 ms ; carte graphique 60 à 66 %, l'écart se perd dans la variation d'une mesure à l'autre. Rien à limiter la nuit.
   Le tour entier dans le pire cas (deux adversaires, le fantôme et un phare derrière, de nuit) : 29,1 images/s, calcul 13,7 ms, carte graphique 64 %, 99 % au plus haut.
   Un passage de la montée a de petits trous, avec ou sans ces phares : voir « Le passage de 420 à 565 m ».
8. **Les captures du ⚑** : la vraie finesse de l'écran (1920 × 1080, avant 640 × 360), ~90 Ko, serrées à côté du jeu ; sans réseau, les plus vieilles perdent leur image, jamais leur endroit.
Contrôles ajoutés à `tests/page.py` : `nuit` (phares, lampe, signalements) et, dans `adversaires`, personne ne saute.

## Le passage de 420 à 565 m (23/12, Kiki : « Oui, allège-le ») : allégé, image identique, mesuré sur le vélo, en ligne (29d6b67)
- **Vu sur l'écran du vélo** (60 s, `--calme`) : l'image se fige un dixième de seconde 1 fois de jour et 3 fois de nuit avec deux adversaires, 7 ou 8 fois de nuit avec le fantôme en plus. Presque tous ces trous tombent entre 420 et 565 m (d'abord noté 440 à
  660 : la mesure commence 4 s plus tôt que je ne le croyais). Une partie peut venir de la mesure elle-même.
- **Cause la plus probable** : les triangles. À cet endroit, 200 000 à 235 000 par image, contre 65 000 à 185 000 avant ; la surface peinte et le calcul, eux, n'y sont pas plus grands. À 460 m, 186 000 triangles de décor envoyés, 30 000 visibles.
- **Fait** : `atelier/visibilite.py`. Triangles par image (cycliste compris) : à 440 m 231 000 → 131 000, à 500 m 218 000 → 109 000, à 540 m 202 000 → 88 000 ; le pic du tour, vers 1 400 m, 288 000 → 221 000. Moins de feuillages à trier aussi.
- **Contrôle** : `tests/page.py visibilite` : la même image au point près, avec et sans, à trois vitesses (200 endroits de jour le 23/12, 49 à chaque passage) ; aussi 97 endroits de nuit et 49 sous la neige. De nuit, figer d'abord la lampe du puy de Dôme (`CIEL.feu`) : elle clignote entre les deux images et fait croire à une faute.
- Essayé puis retiré : ne lisser que les crêtes qui nous tournent le dos (2 000 à 5 000 triangles de moins, un calcul deux fois plus long).
- **Mesuré sur le vélo** (23/12, « Vélo libre » ; nuit, deux adversaires et le fantôme, 60 s = les 750 premiers mètres, `--calme`, la nouvelle en dernier) : trous de 6 trames **8 → 0** (l'ancienne version en avait déjà 7 et 8 la nuit d'avant) ; images
  en retard à l'écran 9,8 → 2,0 % ; calcul 14,1 → 13,6 ms, et 95 % des images sous 20,7 ms au lieu de 24,1 ; 29,1 images/s des deux côtés ; chargement 16 → 12 s (la nouvelle passe en second, une partie peut venir de là).
- **Pas mesuré** : la suite du tour, dont 900, 1 400 et 1 750 m, où le gain en triangles est plus petit. S'il y reste des trous : les troncs au loin (47 000 triangles à 1 400 m).

## Le cycliste allégé (23/12, Kiki : « plus le jeu est fluide, plus on peut mettre de décor, de vie, de joueurs », carte blanche) : fait, mesuré sur le vélo le 23/12, en ligne le 23/12
- **Triangles à chaque image** : sa tenue jaune et son vélo 51 200 → 32 500 ; avec le casque de foot US 60 000 → 35 000 ; un adversaire de près 16 000 → 13 000 (refaits avec le nouveau code, 400 Ko de moins à charger) ; toute l'image 166 000 → 138 000.
  Écart d'image à la caméra du jeu : 0,1 % des points. Les gestes sont identiques à 0,2 mm près ; leur calcul passe de 2,2 à 1,6 ms (PC ralenti comme l'écran du vélo). Le calcul total d'une image ne bouge presque pas : le dessin en prend les deux tiers.
- **Vestiaire** : pièces gag retirées, sauf le casque de foot US, refait. Les prochaines une par une, avec `tests/poids.py` et l'accord de Kiki.
- **Boire et s'étirer** : au calme seulement (`momentCalme`) ; sur le petit col, surtout au départ et au sommet. Un geste ne coûte presque rien ; la règle évite surtout qu'il tombe au milieu d'un dépassement.
- **L'écran de course** : déjà sobre (quatre mises à jour par seconde, seulement ce qui change, ni flou ni animation permanente) : rien retiré. Mesuré sur le vélo, il coûtait pourtant environ un cinquième du travail de la carte graphique : ses cadres couvrent un sixième de
  l'écran, mais le navigateur les collait sur une seule couche transparente plein écran. Chaque cadre a maintenant la sienne (`will-change` dans `page.css`) : un tiers de ce coût en moins (−7 % en tout), image inchangée.
- **Mesuré sur l'écran du vélo (23/12)**, avant → après : calcul d'une image 14,3 → 11,6 ms avec un deuxième cycliste complet (deux fois, dans les deux ordres), 12,0 → 10,9 ms avec deux adversaires ; carte graphique inchangée (les
  triangles en moins ne se voient pas : c'est la surface à peindre qui la charge) ; 29,1 images/s partout, de nuit aussi, 0 à 0,1 % en retard. La marge gagnée est donc du côté du processeur : elle sert aux cyclistes et aux gestes, pas au décor.
- **Les allures des adversaires** : quatre vraies sorties rejouées contre 40 tirages chacune : autant de dépassements dans les deux sens, place d'arrivée au milieu. Rien n'est changé. Le rapport de sortie dit maintenant la place et chaque
  dépassement (mètre, allure, force) : les prochaines sorties le montreront sans simulation.

## Les règles du moment (Kiki, 22/12 au soir)
On arrête le code et la fluidité. On améliore le jeu par sa route et sa DA, **pas encore par le décor** : ni cabane, ni joli bâtiment. Ordre : le fantôme (fait), la base du paysage
validée une dernière fois (montagnes, bas-côtés, herbe, buissons, arbres, diversité), la route qui passe sur elle-même. Aucune porte fermée sur les arbres (3D ou 2D).

## Le nouveau petit col (22/12 au soir)
Accord de Kiki : changer le circuit, records et fantôme à zéro, un pont, une petite boucle plate en bas, des routes qui continuent sans nous, de nouvelles silhouettes d'arbres, du relief dans la plaine.
Le tour : la grande route de la vallée (pointillés, vallons) ; à droite au panneau « Le Petit Col » ; la montée ; **le lacet noué** (on passe sous un pont à trois arches, on tourne, on repasse dessus 9 m plus
haut) ; le balcon et sa barrière ; l'épingle des bois, où un chemin continue dans la forêt ; sous le mont ; **le col** (la route des crêtes continue tout droit, on tourne à droite devant le volcan) ; la descente ;
un pont au-dessus de la route de la vallée ; **la petite boucle** autour d'un grand chêne ; le stop, et on repasse sous le pont. 2 328 m, +68 m, 6 à 9 % en montée, −9 % au plus raide en descente.
Le décor est entièrement refabriqué par `atelier/` (avant : relu depuis l'ancienne version). Plus riche et plus léger : 135 000 triangles par image en moyenne au lieu de 169 000, 30 dessins au lieu de 33.
**Pas encore mesuré sur l'écran du vélo.**

## La finition du petit col (matin du 23/12, demande de Kiki : « un travail de finition ») : fait, en ligne le 23/12 au matin (`3038994`), avec son accord
Page montrée : « Bulle B : la finition du petit col ». Même tracé, même clé `17ycpbk`.
- **Décor** : la trace de terre sur le goudron en face des deux carrefours (le fondu « entrée de chemin » ne vaut plus que près d'un chemin) ; bord de route lissé partout ; six touffes sorties de la route ; glissières : profil fermé
  (les poteaux dépassaient au travers), bouts qui descendent sur 4,8 m, dessus qui pâlit de 40 à 80 m (il pétillait).
- **Écrans** : « Top chrono » effacé par la pause ; film de fin : « Ta pointe de vitesse » (et non « Ton plus gros effort »), tête et roues dans l'image de côté. Images du menu refaites.
- **Fluidité** : les montagnes, l'éclat et le ciel se peignent du plus proche au plus lointain : 111 % de l'écran au lieu de 130 ; couleurs sur 16 bits à chaque point. Image identique (six endroits, cinq ambiances). **Sur le PC, aucun gain
  mesurable** (3,03 contre 3,09 ms par image : du bruit). **À mesurer sur le vélo** : `outils/velo/tour.py`, l'ancienne et la nouvelle, avec l'accord de Kiki.
- **Mesuré sur le vélo le 23/12** (deux cyclistes, 1920 × 1080, 45 km/h ; ancienne → nouvelle) : carte graphique 69 → 64 % (tour entier), 70 → 66 % (1 min, ordre inverse), 77 → 70 % la nuit ; images montrées en retard 7,4 → 6,1 %, 7,6 → 6,7 %, 10,7 → 9,5 % ;
  29,1 images/s partout (le plafond), calcul inchangé (14 ms). Des trous de 6 trames (un dixième de seconde) apparaissent pendant `tour.py`, dans les deux versions : surtout ses relevés (sans eux, 1 en 54 s ; 28/12 : un circuit en morceaux en fait 3 à 9 en 34 s même sans eux) ; les autres tombent entre 420 et 565 m (voir « Le passage de 420 à 565 m »).
- Pesé puis laissé : ne pas dessiner au loin les branches plus fines qu'un demi-point (4 % des triangles seulement). La glissière du col finit dans une courbe très douce : conforme à la règle.
- Contrôles : tour entier regardé dans les cinq ambiances (tous les 75 m), menu, options, vestiaire, départ, ligne, fin, film ; les huit essais de `tests/page.py` et les essais Node bons.
- **Trouvé juste après la mise en ligne, corrigé, PAS en ligne** : ouvrir le menu entre l'appel de l'écran et le calcul de l'image (`APRES`, `code/course/jeu.js`) laissait une image se calculer au menu : le cycliste y gardait
  une légère teinte (3 à 4 %). Partira avec la prochaine mise en ligne.
- Vu et laissé : une petite branche noire qui sort d'un feuillage au mètre 1613.

## L'heure et la saison (nuit du 22 au 23/12, demande de Kiki : « les 4 moments, la version neige », et un bouton au menu)
Mode d'emploi : CLAUDE.md, « L'heure et la saison ». La fin d'après-midi est restée la même, au point près (comparée à la version en ligne sur six endroits), et reste le choix par défaut.
- **Au menu** : cinq petites vues du même pont et une horloge, à gauche de « Rouler » ; la grande image change tout de suite, le monde en quelques secondes sans recharger la page. Toutes les images du menu sont refaites (l'ancienne datait d'avant le pont de pierre).
- **La nuit** : le phare suit la route dans les virages ; un feu rouge sous la selle de chaque cycliste, le fantôme et l'ami compris. **La neige** : elle tient sur ce qui est à plat (parapets, glissières, grosses branches), la route est dégagée.
- **À deux** : chacun voit l'ambiance qu'il a choisie.
- L'ambiance est notée dans les signalements et dans le rapport de sortie.
- Contrôles : les tours entiers regardés (une image tous les 55 m, quatre ambiances), vestiaire, film de fin, fantôme, passage de la ligne ; scintillement comparé à l'après-midi (nuit 0,2 fois, brume 0,9, couchant 1,15, neige 1,5 : des herbes sombres sur du blanc) ; l'essai `ambiances`.
- **Mesuré sur l'écran du vélo** (deux cyclistes, 1920 × 1080, 45 km/h, le premier demi-kilomètre) : 29,1 images par seconde partout ; carte graphique 69 % du temps en ligne aujourd'hui, 72 % l'après-midi, 69 % la brume, 71 % le couchant,
  70 % la neige, 78 % la nuit (le phare). Refait sur la version mise en ligne (pont refait) : 29,1 images par seconde, 75, 72 et 79 % (après-midi, neige, nuit). Chargement 14 à 15 s. Images montrées en retard : 8 à 9 % (9,1 % en ligne), 10,8 % la nuit.
- Changer de moment au menu : 0,6 à 1 s sur l'écran du vélo, sans recharger ; captures de cet écran regardées (menu, nuit, neige, couchant, brume).
- **Trouvé sur ces captures** : une ligne verte en travers de la route à l'entrée du pont (le contrôle d'avant n'avait regardé que la sortie). Le tablier recouvre maintenant la route de 2 cm, d'un pilier à l'autre
  (`ouvrages.py`), et le goudron prend peu à peu sa teinte en approchant (`peindre_nappe`) : plus rien à voir, dans les deux sens. Un pont se regarde toujours **à l'entrée et à la sortie, dans les deux sens**.
- Pas fait : la pluie (à part, plus tard), un tirage au hasard.
- **Idée de Kiki, mise de côté (23/12)** : si la nuit devient trop lourde, foncer encore un peu le paysage et afficher moins d'éléments au loin, puisqu'on ne les voit pas. Foncer seul n'allège rien : c'est ne plus dessiner
  ce qui est loin du phare qui compte. Pas utile aujourd'hui (70 % de la carte graphique la nuit).

## Les 9 drapeaux du 22/12 au soir : corrigés et en ligne le 23/12
- **Le pont** : la route continue 1 m sous le tablier (`Ligne.bord`), qui a les mêmes bords un peu plus sombres qu'elle : plus de ligne en travers ni de triangle vert. Les pointillés étaient justes (3 m de trait, 5 m de vide, à 1 mm près partout).
- **Les entrées de chemin** : le bord de la route file tout droit (`FONDU`, plus de vague), et le « léger creux » venait des chemins, qui descendaient dès le bord et tiraient sur le goudron : `raccorder` pour eux aussi, et un chemin ne pèse
  plus rien sur le goudron (`relief.py`). `regles` contrôle toute la largeur de la route.
- **Glissières et bornes** : une règle générale, dans CLAUDE.md (`securite` et `controle` d'`ouvrages.py`) ; bornes rondes à sommet pointu, argentées dans les virages, rouges aux entrées.
- **Le triangle noir** (juste devant lui, au pied du col, deux sorties de suite) : jamais vu sur le PC (450 images à la suite, chaque couche éteinte à part, deux moteurs graphiques comparés). Cause probable, corrigée : une pièce de vélo cachée
  (`NULLE` de `cycliste/matieres.js`) était réduite au point (0, 0, 0, 0), dont chaque carte graphique fait ce qu'elle veut, avec un trait noir autour ; les rayons se cachent et reviennent vers 35 km/h, donc au pied du col. **Vérifié
  sur le vélo le 23/12** : près de 3 000 images à la suite au pied du col (m 270 à 355, 30 à 41 km/h, seul puis avec un ami qui passe devant), aucun triangle, ni dans cette version ni dans celle d'avant : jamais reproduit, donc pas
  prouvé non plus. S'il revient, un ⚑ tout de suite.
- **Les épaules** : le deltoïde et le trapèze du cycliste repris, sur le cycliste d'aujourd'hui ; tout le reste inchangé (Kiki, 23/12).
- Kiki ne sait plus ce que montrait le drapeau 2 (m 165). Dans une page de revue, ne plus entourer le sujet : le rond le cachait.
Même tracé, même clé `17ycpbk` : les records restent. 176 700 triangles par image en moyenne (170 600 avant), 31 dessins comme avant ; fluidité pas mesurée sur le vélo.

## Le trait fin, les pneus, les coutures (23/12, demandé par Kiki ; en ligne le 23/12)
- **Le trait** du cycliste et du vélo : 1,15 pixel au lieu de 2 (`matiereTrait`).
- **Les pneus** (`pneuG`, `coureur/velopop.js`) : une seule peau ronde, le flanc est peint dessus (`motif`, `FLANC` de `matieres.js`) et s'efface dans le noir quand il est plus fin qu'un point.
  Avant, un second anneau orange dépassait de 2 mm : des tirets qui tournaient avec la roue. Noms justes : Noirs, Flancs caramel (celui de Kiki), Flancs crème, De couleur, À crampons.
- **Les rayons et la valve** s'effacent dans leur voile dès 21 km/h (37 avant) ; cassette et moyeux aux vraies normales.
- **Les coutures** : deux triangles mal reliés faisaient les pointillés ; deux coutures collées n'en font plus qu'une (`uneSeule`) ; les poches n'ont plus de pied caché dans le tissu.
- **Les bornes** (`borne`, `atelier/ouvrages.py`) : chapeau presque plat (5 cm pour 10 de rayon), bord arrondi, corps droit jusqu'en haut, d'après la photo de Kiki ; avant, un cône de 17 cm.
- Points qui changent d'une image à l'autre, roue seule qui tourne : 23 à 285 selon le pneu, maintenant 2 à 8. Mesuré sur le PC ; pas encore sur l'écran du vélo.

## Le cycliste vivant (26/12, Kiki : « Carte blanche, mouvement, effort et ombres, plus une image pour les cheveux ») : EN LIGNE le 26/12, après mesure sur le vélo
Trois points, tous gardés par Kiki le 26/12 : les ombres, l'effort, le mouvement (`CLAUDE.md`, « Le cycliste, son vélo, ses gestes »). Les adversaires, les habitués et les images du vestiaire sont refaits d'après lui.
Rejoué sur de vraies sorties : avant, l'effort montré restait presque toujours le même ; après, il va du calme au bout des forces.
Sur trois coiffures proposées en image, Kiki a pris le dégradé (« Tout, coiffure 3 ») : il est au vestiaire, Visage, Cheveux. Tête nue, il pèse 300 triangles de plus que la mèche, sur 145 000 par image ; sous un casque, 200. La caricature n'a pas été demandée.
**Mesuré sur l'écran du vélo** (la première minute de montée, 45 km/h, tête nue avec le dégradé ; ancienne version, puis nouvelle) : 29,1 images/s partout. Deux cyclistes complets : calcul 10,8 puis 11,0 ms ; avec deux adversaires en plus : 12,7 puis 12,9 ms.
Carte graphique : 54 % des deux côtés. **Un seul passage par version ne suffit pas pour elle** : elle a varié de 10 à 14 % sans raison ; quatre relevés sur place, les deux versions en alternance, ont donné le même chiffre. Reste : l'avis de Kiki en roulant.
Revenir en arrière : `git checkout 271ec8a -- code coureur`, puis publier ; ni les records ni les réglages ne bougent (une tenue avec le dégradé reprendrait la coiffure courte).

## Le cycliste : on ne change rien d'autre pour l'instant (Kiki, 22/12 au soir)
Essayés et mis de côté, chacun sur sa branche locale : le trait fin, l'ombre douce, les épaules et les mollets repris (`bulle-b-cycliste` ; Kiki les trouvait mieux, à lui redemander) ; les visages
(`bulle-b-visage` : refusés ; « une tête en V, un cou tout petit » de dos). La prochaine fois : les visages TÊTE NUE, sans casque ni lunettes, et avec SA tenue (cheveux bruns, sans casque, maillot jaune uni,
cuissard noir, vélo blanc), de dos d'abord ; garder la forme de tête et le cou d'aujourd'hui.
À corriger alors : la sangle de serrage du casque fait le tour par l'intérieur de la tête et ressort sur les joues (réparé sur `bulle-b-cycliste`).

## Les 14 drapeaux du 22/12, le pont, les bouleaux : faits, en ligne le 22/12, tard
Page « Bulle B : le pont, les bouleaux, les chemins » (avant : « tes retours, et les ponts »). Ce qui a changé dans l'atelier :
- **Le 360 à l'arrivée** : `at()` de route.js faisait glisser le cap vers 0 sur le dernier mètre (`CAP_FIN`) ; essai `python tests/page.py ligne`.
- **Droite, cassure, droite** (821 m tout droits sur 1 941) : `arrondie` donne à un virage doux (rayon > 30) toute la place, et courbe un peu les bouts de plus de 46 m ; il en reste 130 m.
- **Bosses au bord** : les morceaux d'une même route n'en font qu'un (`fondu`) ; `bosses` de niveau.py arrête la fabrication si la largeur saute de plus de 12 cm en un mètre hors carrefour.
- **Carrefours** : une route qui part, part d'équerre (`embranchement`), coins en quart de cercle (6,5 m ; 3,5 m pour un chemin) ; trait d'axe et « cédez le passage » sur toute la voie qui arrive. Au col, la route des
  crêtes part à gauche, la nôtre est la principale.
- **Chemins de terre et marquage** : à fleur de route (5 m de goudron, puis 50 cm : encore trop enfoncé, Kiki) ; pointillés sans trou devant les chemins ni les carrefours. Les règles valables pour tout circuit sont dans CLAUDE.md, « Les règles d'un circuit » ; `carrefours`, `pointilles`, `marques`, `entrees` et `regles` de niveau.py les appliquent à toutes les routes. Un peu d'herbe entre les deux traces (`traces`).
- **Glissières** plus longues, bouts enterrés, un poteau tous les 3,4 m ; **balises** blanches à bande rouge dehors dans les virages sans glissière. **Buissons** : ombre dessous, touffes au pied, aucun sur un talus raide.
- Kiki : rien à changer au 3 ; au 11, ne sait plus ; le 6 est une bonne idée (un chemin qui part dans la forêt).
**Le pont (croquis accepté par Kiki, fait)** : les deux anciens ponts sont partis (« on n'y croit pas » : passer dessous puis dessus pour rien). Un seul pont de pierre, une arche, où la route de la vallée passe sur un
ruisseau et sa promenade, juste après le départ. Règles de Kiki : jamais un pont sans raison, jamais dessus puis dessous dans la foulée, une arche dégagée. Un lacet à gauche remplace le nœud, un dernier lacet la petite
boucle. Tour : 2 197 m, +67 m, −9,7 à +9,3 %, clé `17ycpbk`.
- `trace.py` : `RUISSEAU` est une ligne comme une autre (`sorte` « eau »), `PROMENADE` le suit à 5 m ; `pays()` coupe V de part et d'autre du tablier. `relief.py` : `eau(x, z)`, la berge est courte.
- L'eau : des couleurs dans les sommets (rive sombre, milieu clair) et des reflets en amande, par petits groupes. Jamais une file au milieu : ça faisait une route bleue. Rien ne bouge, rien ne clignote.
- Le tablier est au-dessus du ruisseau : il ne doit pas lire la peinture du sol d'en dessous. `aSoleil.a` = 255 l'envoie sur le coin de chemins.webp, une route au soleil (matieres.js, peinture.py).
**Les bouleaux** (`Semis.bouleau` de foret.py) : fût blanc et fin, pied noir crevassé, marques en amande, chevron sous chaque branche, souvent deux troncs. Cime remontée pour qu'on voie le tronc. Les marques ne passent pas par
`aretes` (elles alourdissaient le monde de 0,4 Mo pour rien).
Contrôles du 22/12 au soir : tour regardé en entier, essais de page et Node bons, `bosses` vide. Pas essayé sur le vélo, pas de mesure de fluidité ; monde.gz 4 137 Ko (avant 3 501).
**Mis en ligne en une seule fois** le 22/12, tard, avec l'accord de Kiki (`dd12db6` ; records et fantôme repartis de zéro). Pas encore mesuré sur le vélo.

**Les boutons du guidon, un appui long pour autre chose : non, pour l'instant.** Essai de Kiki (23/12) : rester appuyé sur + fait défiler les rapports (6, 7, 8, 9…). Le vélo répète donc l'appui tout seul, avec les mêmes écarts que des appuis à
la main : on ne peut pas distinguer « il tient » de « il tape vite », et tenir sert déjà à passer plusieurs vitesses. Une sonnette ou une info devra passer par autre chose (+ et − ensemble, à essayer).

## Chantier 3 : ce qui a été fait (22/12)
Mesuré sur le PC (processeur ralenti deux fois, 1920 × 1080, deux cyclistes, les deux versions en alternance) :

| | avant | maintenant |
|---|---|---|
| page | 2 906 Ko | 325 Ko |
| tout ce qui est chargé, compressé | 7,1 Mo | 5,0 Mo |
| prêt à rouler | 20 à 22 s | 4 à 5 s |
| mémoire | 204 à 245 Mo | 47 à 50 Mo |
| calcul du jeu par image | 3,0 à 3,4 ms | 1,7 à 3,1 ms |

L'image est la même (0,00 à 0,06 % de points différents en réglages du vélo), sauf ce qui a été corrigé : le fantôme roule sur la route (il était dans l'herbe), départ
doux sur un Tacx (il bondissait à 12 km/h), film sans plans vides, annonces, fin et options avec le lettrage du menu, le menu montre la vraie route. Ces deux premiers défauts existent aussi dans Bulle.
Pas repris : le second circuit, les raretés du ciel (avion, montgolfière).

Mesuré sur l'écran du vélo (`outils/velo/tour.py`), un tour entier à deux cyclistes, 1920 × 1080, 45 km/h :

| | avant | maintenant |
|---|---|---|
| prêt à rouler | 38 s | 8 s (17 s la toute première fois) |
| images par seconde | 29,1 | 29,1 |
| carte graphique, moyenne | 77 % | 67 à 69 % |
| images montrées en retard par l'écran | 1,2 % | 7,4 %, puis 1,9 % après correction (1,1 % seul) |

**Les images en retard** : le calcul allégé finissait pile à l'instant où l'écran prend l'image, tantôt avant, tantôt après. L'image se fait maintenant juste après l'appel de
l'écran (`horsAppel`, `uneImage` de `code/course/jeu.js`, écran du vélo seulement) : livrée toujours au même moment. Essayé pour rien : figer ou cacher les chiffres, envoyer
le travail en deux fois, trier les arbres d'avance. Les chiffres internes de la page ne voient pas ce défaut (0,0 % de retard) : regarder `ecran_tard_pct` et `en_trames`.

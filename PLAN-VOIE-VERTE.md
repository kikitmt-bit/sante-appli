# La voie verte de Vichy à Saint-Yorre : le deuxième circuit de Bulle B

Demande de Kiki, 23/12/2026 : refaire dans le jeu, d'après une vidéo et un tracé GPS, une vraie balade qui lui plaît beaucoup : du club de l'aviron de Vichy à Saint-Yorre,
le long de l'Allier. « Si tu arrives à venir à bout de ce projet, tu saurais faire à peu près tout. » On commence par **la première minute de la vidéo**, départ et club compris.
Une seule ambiance : plein jour, normal. Nuit, neige : plus tard ou jamais, « on s'en fout, c'est pas grave ».

## Retours de Kiki du 30/12 (dix drapeaux, première sortie jusqu'au viaduc) : faits, en ligne le 30/12 (0050570)
« L'idée générale, c'était plutôt bien. C'est surtout corriger ces taches dentelées le long de la route. » On peut s'écarter d'environ 10 % de la réalité si c'est plus agréable à rouler. Les causes et les remèdes : `METHODE.md`, partie 3.
- [x] **Les bords dentelés** (2 223, 2 444, 2 513 m), le plus important : la limite entre chemin et herbe suit maintenant la même ligne d'un bout à l'autre, et prend un point de plus là où elle tourne court (`affiner`, `voie_nappe.py`) ; les pointes d'herbe des croisements sont rondes.
- [x] **173 m** : arbres variés, buissons de gauche dans la pente, buissons de droite plus étirés. **340 m** : la clôture ferme un verger et a son portillon (`PRE_CLOS`). **392 et 2 180 m** : plus de rétrécissement ni de renflement au croisement. **699 m** : tous les îlots de l'Allier en galets blancs et secs. **2 098 m** : tables, poubelle et banc replacés, arbres jumeaux différents.
- [x] **Sous le viaduc** (3 280 m) : bords nets, herbe d'une seule couleur, dalles claires sous l'arche.
- [x] **Une plante forte jamais trois fois dans la même image** : `FORTES`, `redite` (`voie_plantes.py`) remplacent aubépine, sureau, genêt et noisetier de trop par une plante discrète.
- [x] Trouvé en plus : un feuillage sombre coupé droit devant la caméra vers 6 284 m (`code/monde/pousse.js`).
- **Contrôles sur le PC, en ligne → nouveau** : allègement 0,02 % au pire par morceau ; ordres de dessin 28 → 29 par image (2 180 à 3 380 m) ; triangles 69 000 → 73 000 ; ce qui apparaît 4 → 5 points ; ciel à travers les arbres 0 → 2 endroits sur 249 (16 points au pire, rien à l'œil) ; `trous_sol.py` 248 → 243 vues, toutes minuscules, à la ligne d'horizon au bord de l'eau (53 points au pire, rien à l'œil) ; `pieds.py` : 8 touffes sur 12 500 dites en l'air, contre des ouvrages, rien à l'œil ; `tests/voie_verte.py`, `page.py`, `vie.py` : bons.
- La fabrication s'arrête parfois sur « Invalid argument » en écrivant `niveau-voie-verte/` : Windows tient le fichier un instant ; relancer suffit.

## Retours de Kiki du 24/12 au matin (15 drapeaux, page `dist-club/captures.html`) : à faire, la qualité d'abord, carte blanche
« Corrige tout ce qu'on a vu ensemble, améliore tout ce que tu trouves un peu faible. Prends le temps de t'appliquer : l'important maintenant, c'est les détails. » Reprendre ici après chaque arrêt ; cocher au fur et à mesure.
- [x] **1. L'escalier du départ** : il doit rejoindre la route qui est au-dessus, et le chemin en bas ; aucune plante à travers les marches. **Fait** : 34 marches entre deux joues de béton, du bord du chemin au trottoir de la rue d'en haut (`ESCALIER`, `haut_de_la_ville` de `voie_ouvrages.py`) ; rien ne pousse à moins d'un pas.
- [x] **2. La tour du Hurlevent** (antenne au loin : « excellent, un élément caractéristique du coin ») : la refaire d'après ses deux photos. Fût blanc un peu évasé en bas, un anneau rouge, puis quatre plateaux ronds blanc et rouge avec garde-corps et antennes, une flèche rouge ; elle dépasse de la colline, un bâtiment blanc et bas, une maison à toit orange au pied.
  La nuit, un tout petit point rouge en haut (comme le puy de Dôme). **Fait** (`voie_horizon.py`, jour et nuit) ; la voie verte n'a que le jour, son point rouge servira si la nuit y vient.
- [x] **3. La fourche de la petite route** (d 2,4 km) : le chemin ne gonfle plus ; les deux branches ont la même couleur au croisement, et la nôtre change plus loin, par un dégradé très discret ; les maisons ont une rue et un jardin ; toute clôture ferme quelque chose (à vérifier partout). **Fait** : la rue continue tout droit la petite route, à sa largeur, du même gris (le nôtre fond de 2 440 à 2 585 m) ; à gauche une vraie rue de village (`RUE`, `jardins_de_la_rue`) : murets, grilles, portails, haies, allées, chemin d'accès, verger clos, lampadaires. Toute maison vue de près a son jardin clos (`parcelles`).
- [x] **4. Les grands sapins** : « je les aime pas », pas réalistes de près, on ne voit pas le tronc. Les refaire, ou les garder au second plan. **Fait** : tronc nu sur 4 à 5 m (`epicea` de `voie_dessins.py`).
- [x] **5. La passerelle du petit pont** (d 3,6 km) : des pointes vertes sortent du sol ; « elle n'est pas belle, j'y crois pas » : une seule rambarde, pas de fossé. Vérifier la vidéo. **Fait** : fossé creusé (`FOSSE`, `CREUX`), filet d'eau, culées de pierre, deux garde-corps de rondins (`passerelle` de `viaduc.py`).
- [x] **6. Jamais de bosse en face d'un chemin qui arrive** (« tu le fais trop souvent, même sur d'autres circuits ») : règle générale. **Fait**, une fois pour tous (`roule` de `voie_trace.py`) : seul le coin entre deux chemins s'arrondit ; un chemin qui part a d'abord la largeur du nôtre.
- [x] **7. La place de l'avenue des Sources** : un lieu important, à garnir comme dans la vidéo ; le panneau stop face à nous est bizarre (à vérifier). **Fait**. Le stop est bien face à nous dans la vidéo (23 min 20), sous le panneau bleu « fin de voie verte » : gardé.
- [x] **8 à 10. Le pont de fer** : tout reprendre d'après la vidéo, avant, dessous, après. Un seul panneau de hauteur ; les traits bleus et blancs à vérifier ; la tache floue sable et goudron ; la jointure à droite entre la route et notre chemin ; en face, la route devrait être une grosse côte. **Fait** : un seul mât (3,2 m et 2,9 m), une balise de chaque côté de l'ouverture, plus rien dessous ; goudron d'un mur à l'autre, bordure et caniveau de béton le long de l'avenue (un point du sol peint fait 56 cm : une limite nette se bâtit, elle ne se peint pas) ; en face, la route monte de 6,8 %.
- [x] **11. La petite côte** : le chemin semble rétréci ; la largeur peut changer au long de la balade (« si la route est plus large, c'est pas grave ») ; talus en dents de scie, buissons coupés droit. **Fait** : 4,4 m de large (`LARGEURS`), talus arrondi, buissons ronds, ni coupés droit ni couchés dans la pente (`penche` de `voie_plantes.py`).
- [x] **12, 13. Les bordures du parc** : on dirait un trottoir ; elles commencent et s'arrêtent net. **Fait** : retirées, l'herbe vient au sable.
- [x] **14. L'arrivée** : l'allée de platanes peut rester répétitive si la vidéo l'est. **La ligne d'arrivée, pour tous les parcours** : un bandeau à damier, léger, transparent, du sol à environ 1 m, ici pile au portail ; quand on passe le portail, la balade s'arrête. Refaire toute la fin et ce qu'il y a derrière le portail,
  fidèle à la vidéo : « il faut que ce soit vraiment l'aboutissement ». Le mur de gauche s'arrête net : le continuer. **Fait** : portail, murs continus, esplanade, maison crème, rond vert (`portail`, `esplanade` de `voie_lieux.py`) ; le bandeau : `code/course/ligne_arrivee.js`.
- [x] **15. Le chrono part au premier coup de pédale**, devant la grille verte (plus à 120 m), et s'arrête au portail. **Un seul sens** : plus de retour. **Fait** (`ligne_arrivee.js`, `piste` de `voie_verte.py`) : 7 389 m, dans un seul sens ; le vélo s'arrête seul en 13 m, puis les trois images de la fin.
- [x] **16. Les zones vides** : regarder la vidéo et ajouter de la décoration (table, banc, poubelle… permis maintenant) ; toujours des paysages différents. Revoir les bâtiments faibles. **Fait** : tables, bancs, poubelles, bornes (`MEUBLES`, `voie_mobilier.py`), fleurs et arbustes là où il n'y avait que de la pelouse (`PLUS`). Le parc reste une grande pelouse, comme dans la vidéo.

### En ligne depuis le 24/12/2026 (900dd02 sur `bulle-b-jeu`), avec l'accord de Kiki
- Adresse : `/bulle-b/voie-verte/` (sur le vélo : `?machine=velo&cable=1`, comme la tuile du Menu perso). On y va par les vignettes du menu (24/12, croquis A choisi par Kiki).
- Envoyée en un seul commit (53 Mo au lieu de 167) ; l'historique détaillé est sur le PC, branche `voie-verte-histoire`. `voie-verte` repart de ce commit. Revenir en arrière : `git revert --no-edit 900dd02` sur `bulle-b-jeu`, puis publier (le petit col n'en dépend pas).
- La branche du son (`claude/admiring-newton-0urkv8`, 9c61a0e) se réunit sans conflit avec celle-ci et se fabrique (essayé à blanc) ; ses bruits n'ont pas été écoutés sur la voie verte.
- Pour plus tard : ses fichiers ne sont pas gardés d'office par l'appareil (`_headers` de `riviere/outils/pathetico.py`, dans `main`, ne connaît que `/bulle-b/niveau-*`) : il redemande à chaque fois s'ils ont changé, sans les relire.

### L'assemblage avec le jeu en ligne (`origin/bulle-b-jeu`, bb54653 : garage, vestiaire, visages, fin de sortie en trois images, partage) : fait le 24/12, sur le PC seulement
- La page du petit col fabriquée ici est, au caractère près, celle du jeu en ligne (`cmp` des deux `index.html`).
- **Deux choses, deux noms** : `M_ARRIVEE` est le mètre de la ligne (`fabriquer.py`), `ARRIVEE` l'écran de fin (`arrivee.js`) ; la classe de la page est `au-bout`, car `.arrivee` est cet écran.
- **La fin** : le portail passé, le vélo s'arrête seul, puis les trois images s'ouvrent. Le temps de la balade en est une, avec le bandeau à damier derrière toi (`photoLaBas`). Aucun fichier du petit col n'est touché : `fabriquer.py` change ces phrases pour ce circuit seulement.
- **Une photo se fait là où l'on est passé, avec le décor de là-bas** (`decorDe` de `suite.js`) : en pause, le décor d'ici reste, celui de la photo vient, les autres s'en vont. Repartir avant la fin des photos annule tout. Sur ce PC : 8 s pour trois photos dans trois morceaux ; à mesurer sur le vélo.
- Essai : `python tests/voie_verte.py photos`.
- **Contrôles du 24/12 après l'assemblage** : `libre` sur les sept morceaux (rien dans le passage, 191 645 triangles au pire, au départ ; 190 668 à la fourche ; 178 317 à 2,9 km), `course`, `photos`, `menu`, `passage`, `oubli`, les 14 essais de `tests/page.py` et les 7 essais Node, `tests/poids.py` : bons. `tests/vestiaire.py` : tout est bon sauf la vitesse, 161 ms par choix en moyenne pour 150 demandés, sur ce PC (la page est celle du jeu en ligne, rien de la voie verte n'y joue).
- **Mesuré sur l'écran du vélo** (24/12 après-midi, `?tous=0`, deux cyclistes complets, 45 km/h, les 7,4 km) : 29,1 images/s dans presque toutes les tranches de 50 m, 28,6 dans la plus basse ; calcul 12 ms (13,9 au pire) ; carte graphique 61 à 63 % ; images montrées en retard 8 à 11 % ; 46 degrés au plus ; chargement 8 à 12 s.
  **Un défaut trouvé et corrigé** : 0,38 s d'arrêt à 260 m du portail, quand la carte graphique préparait le bandeau ; il est préparé au chargement (`ligne_arrivee.js`, contrôlé par `course`). Remesuré : plus rien. Règle : ce qui n'apparaît qu'en route se dessine une fois pendant le chargement.
- **L'arrivée sur le vélo** : trois photos dans trois morceaux différents, 1,4 s, 5,1 s et 9,1 s après « Fin » ; une photo sur place, 0,1 s ; l'écran tient d'un seul coup.
- **Le nouveau jeu, petit col, sur le vélo** (60 s de montée) : deux cyclistes complets, 29,1 images/s, calcul 10,7 ms, carte graphique 55 %, 4,4 % d'images en retard ; moi et deux adversaires, 29,1, 10,1 ms, 58 %, 3,8 %. Plus léger que le 23/12. **Le vestiaire** : ouvert en 1,3 à 1,5 s, 163 ms par choix en moyenne (la moitié sous 128, 626 au pire, l'allure) ;
  quand on s'arrête, tout s'arrondit par morceaux de 0,1 à 0,57 s (la tête).
- Les images avant / après de ses retours : `dist-club/corrections.html` (sur ce PC).

### Ce que montre la vidéo à ces endroits (revue le 24/12, secondes de la vidéo)
- **Escalier (24-26)** : marches de ciment entre deux rampes de tube blanc, posées dans le talus ; en bas elles donnent sur le chemin, en haut sur la route. Rien ne pousse dessus. Au pied, une barrière basse de bois.
- **Petite route (462-500)** : une barrière noire et un rocher ; le goudron gris, usé, d'un bord à l'autre ; à gauche un grillage gris de chantier tout le long (jardin en friche), puis la maison blanche, toit de tuiles, contre la route, son mur bas blanc, son portillon, sa haie, un pilier avec une grille noire ; à droite le talus d'herbe et les grands arbres.
- **Fourche (500-504)** : la route grise continue tout droit entre des clôtures (mur bas et grille, portail vert, claustra de bois, haies) : c'est une vraie rue de village, avec ses jardins clos ; le terre-plein de gravier rose à droite, trois gros rochers, un panneau rond, une barrière ; notre chemin, gris clair, part à droite et garde le même gris.
- **Les « sapins » (512-556)** : de grands conifères au tronc nu et droit sur 4 à 5 m, le feuillage sombre au-dessus ; on voit le stade à travers les troncs ; bancs, poubelle ronde sombre ; du lierre au pied.
- **Passerelle (745-746,5)** : des planches grises à fleur, une seule rambarde de rondins à droite (deux lisses, une jambe), le mur de pierre du petit pont à gauche, dans l'herbe : pas de vide visible. Kiki n'y croit pas : on creuse le fossé et on met les deux rambardes.
- **Bois frais (978)** : le chemin se dédouble autour d'une touffe d'arbres ; les bords restent droits.
- **Placette (1386-1402)** : un grand arbre ; une terrasse ronde de lames grises, une borne de bois au milieu, une poubelle carrée brune ; un talus de fleurs jaunes et une lisse de bois basse derrière ; un parking de terre à droite ; au bord de l'avenue : un stop qui regarde ceux qui sortent (donc nous), dessous un panneau bleu « fin de voie verte », un poteau de balisage jaune à flèches, un bac bleu-vert, un panneau de direction blanc, un gros pilier de bois, de grands lampadaires gris, un double panneau bleu de passage piéton.
- **Avenue (1404-1424)** : passage piéton ; mur de lierre à droite puis grillage et broussailles ; une seule barrière de rondins entre la route et le trottoir rose, posée sur des plots blancs, continue jusqu'au pont ; un seul mât : « 3,2 m » au-dessus, « 2,9 m » dessous (deux ronds sur le même poteau) ; une balise rayée bleu et blanc de chaque côté de l'ouverture, contre le mur, avant le pont : jamais dessous.
- **Pont (1424-1430)** : murs de ciment en aile qui montent vers le tablier, poutres de fer brun, rambarde rouillée. Après : la route monte franchement, tout droit puis à gauche, une bordure à gauche, un trottoir et une rambarde de bois à droite, un panneau « fin de 30 », deux bornes blanches ; le chemin part à droite, de gravier rose, raccordé au bord par un large évasement de sable.
- **Petite côte (1434-1502)** : le chemin est large (3,5 à 4 m), rose sable, une fine lisière de bois à ras ; à gauche un vrai talus de terre ocre nue, arrondi, des arbres fins en haut ; à droite une bande d'herbe, la voie ferrée en contrebas, un hangar bleu ; puis un champ de tiges sèches et de grands arbres nus.
- **Parc (1556-1620)** : chemin de sable rose, une lisière à ras de l'herbe, pelouse des deux côtés, grands arbres au tronc nu ; bornes, bac vert, puis le gravier gris ; une borne d'incendie rouge, une table de pique-nique à droite.
- **Portail (1728-1741)** : à gauche un long mur bas gris clair, un grillage vert dessus, une haie et une maison blanche derrière ; il rejoint un mur haut à piliers, une petite grille noire, des poubelles ; les deux piliers de pierre à chapeau, l'arc de fer bleu-vert à volutes, les battants gris ouverts ; à droite le même mur haut, un pilier, puis la haie. Derrière : un seuil de pavés, une esplanade de gravillon clair, dix bornes blanches sur deux rangs, la maison crème au toit brun (volets blancs, porte bleue, enseigne orange), le grand rond vert, les panneaux jaunes, la rue, et des arbres sombres au fond.

## Nuit du 24/12 : aller jusqu'au bout (demande de Kiki, 1 h 55)
Kiki dort et compte sur un travail fini au matin : **pas de question**, carte blanche, la qualité d'abord ; il essaiera tout d'un coup. Reprendre ici après chaque arrêt.
- **La fin de la balade** : à un moment on passe un peu sur la route (on prend à gauche, et quelques mètres après à droite). Dans la vidéo, on prend le passage piéton et 10 à 20 m de trottoir. **On dessine tout pareil, mais on roule sur la route.**
- Rien en ligne, rien sur l'écran du vélo (il faudra un nouveau « vélo libre »). Ni personnes, ni voitures, ni accessoires.
- Au bout, demi-tour (aller et retour) : **changé le 24/12**, un seul sens, l'arrivée au portail.
- **Fini (4 h 40)** : le chemin entier est fait, retouché, refabriqué sans `--essai` et revu ; page à montrer : `dist-club/suite4.html`. Essais `libre` (sept morceaux, 198 106 triangles au plus), `passage`, `course`, `menu` et `oubli` (deux tours entiers) bons ; page du petit col inchangée. Le début (0 à 2,9 km) a les mêmes
  lieux et le même chemin, mais ses buissons sont retirés au sort, et ses arbres bougent d'environ un mètre après 1,6 km. Mesuré sur l'écran du vélo le 24/12 au matin : fluide partout. **Reste** : l'avis de Kiki.
- **Un départ au milieu du chemin** (`?s=6209`, les boutons de la page) ne lit plus que le morceau où il est : 8 s au lieu de plus d'une minute (`MORCEAU.presse` de `suite.js`). `?diag=1` lit toujours tout.
- **Le relevé de la fin** (24/12, une image toutes les 10 à 14 s, par planches ; mètre de l'axe = (seconde − 682) × 4,72 + 3 307) :
  | Seconde | À gauche | Le chemin | À droite |
  |---|---|---|---|
  | 882 à 954 | ail des ours et lierre, taillis clair, un vieux tronc moussu penché ; feuilles mortes vers 918 ; un banc sans dossier à 954 | sable rose, taches d'ombre | troncs habillés de lierre, un gros platane tacheté (942) |
  | 966 | — | **une passerelle de bois** un peu bombée, deux garde-corps de lattes serrées, main courante claire | un gros arbre noir de lierre |
  | 978 à 1070 | sous-bois frais, bouquets de noisetiers, ronces, lierre au sol | un chemin de terre part à droite (978) ; à l'ombre | troncs de lierre, taillis |
  | 1084 à 1190 | la pente (feuilles mortes, herbe sèche, un genévrier), troncs penchés | sable rose, au ras de l'eau | rangée de troncs minces, **l'eau juste derrière**, un gros buisson de lierre (1168) |
  | 1196 à 1246 | pente d'herbe et de ronces, **genêts jaunes** à partir de 1230 | droit | aulnes, un grand chêne nu (1240), l'eau grande ouverte |
  | 1251 à 1263 | la pente, puis **une vieille arche de pierre blonde** sous la voie ferrée, un ruisseau | **le belvédère** : planches grises, un arbre qui passe au travers, des bancs-cubes de bois | long garde-corps de lames d'acier rouillé, la rivière ; un deuxième garde-corps à gauche devant l'arche |
  | 1270 à 1342 | haie haute et sèche, puis bois | sable rose, un grand saule à droite (1314) | troncs, l'eau verte, puis une clairière d'herbe |
  | 1356 à 1380 | bois, lierre | **l'allée s'ouvre** entre deux gros troncs | troncs de lierre, talus d'herbe |
  | 1386 à 1401 | un grand arbre seul au milieu, un parterre de gravier blanc, une clôture basse de rondins | **une placette** de sable | haie basse, la plaine ; panneau stop au bord de la route |
  | 1404 à 1430 | l'avenue des Sources, grise ; en face un mur de vieux grillage | dans la vidéo : passage piéton, trottoir rose le long d'**une barrière de rondins** (poteaux clairs, une lisse) ; chez nous : la route | haie de lierre taillée, grillage ; panneaux 3,2 m et 2,9 m ; **le pont** : culées de béton gris, murs en aile, tablier d'acier rouillé, balises bleues et blanches |
  | 1432 à 1445 | trois poteaux de bois, **un talus ocre** très raide couvert de ronces et d'arbres | on tourne à droite, ça monte un peu | herbe, un arbre de lierre |
  | 1453 à 1480 | le talus de terre et de pierre, puis des arbres nus en haut | sable rose clair | herbe, **la voie ferrée en contrebas**, un grand hangar bleu au loin, des collines |
  | 1490 à 1500 | une friche de tiges sèches, une rangée d'arbres nus | droit | arbustes |
  | 1510 à 1530 | un pré, **deux belles maisons** claires au fond | un grand chêne nu par-dessus | bois |
  | 1540 à 1550 | bois de grands troncs minces | à l'ombre, un virage à gauche | bois serré |
  | 1560 à 1584 | **le parc** : pelouse, buissons taillés, un kiosque, des massifs | sable rose bordé d'un liseré | pelouse, grands arbres |
  | 1596 à 1625 | pelouse et arbres | gravier gris | haie, buissons |
  | 1645 à 1720 | **l'allée de platanes taillés**, des jeunes entre eux ; sapins derrière | gravier gris, tout droit, 500 m | même rangée, haie, un mur au loin |
  | 1732 à 1738 | muret clair, un arbre rond | **le portail** : deux piliers de pierre, une arche de fer forgé noire, des murs clairs de chaque côté | un gros platane, haie |
  | 1742 | une maison claire à deux étages | parvis de pavés, bornes de pierre | la route |

## Ce qui a été vérifié le 23/12
- **La vidéo** (« La voie verte - De Vichy à St-Yorre », chaîne Vichy Discover, https://www.youtube.com/watch?v=yzRy5qfR3_E, 29 min 06, filmée à vélo au printemps, il y a 5 ans) se lit dans le navigateur intégré, image par image :
  mettre en pause, `document.querySelector('#movie_player').seekTo(secondes, true)`, attendre 3 s (plus loin dans la vidéo, attendre que `seeking` soit faux : sinon on photographie l'image d'avant), capture. **Ne pas la télécharger**, ne mettre aucune
  de ses images dans ce dépôt public ; pas de visage ni de logo de sponsor recopié. Vues : 12 images, pas toute la vidéo.
- **Le tracé** : 8,2 km du club à Saint-Yorre (le fichier va dans l'autre sens et continue jusqu'à Billy), environ 14 m de montée en tout, jamais plus de 1 %. Un point tous les 59 m en moyenne, 412 m au plus : trop peu pour les virages. La forme exacte
  du chemin vient de la carte OpenStreetMap, qui a aussi la rive, le ponton et le contour des bâtiments ; elle ne donne ni les hauteurs du talus ni les arbres : la vidéo.
- **Les fichiers, hors dépôt** (jamais de coordonnée ici) : `C:/Users/kikit/Desktop/sante-appli/riviere/outils/cartes/voie-verte/` (tracé, carte du départ, `carte.py`) et `cartes/vichy.json` (OpenStreetMap, couvre tout le parcours). Crédit « © les contributeurs d'OpenStreetMap » à écrire dans le jeu.
- **La vitesse de la vidéo** : ~17 km/h, donc une minute = ~280 m. Le départ : le portail vert, une trentaine de mètres avant le club. On roule vers le sud, l'Allier à droite.

## Ce qu'on voit (notes prises sur la vidéo)
| Seconde | À gauche | Le chemin | À droite |
|---|---|---|---|
| 4 | portail et grille verts ; derrière, bateaux rangés sur des râteliers, bâtiment blanc à grand toit débordant | terre claire et gravier, très large | herbe, l'eau, le bois de l'autre rive |
| 10 | le club : mur blanc, rideau métallique, portes bleues, terrasse au-dessus à garde-corps jaune, fanion ; puis un vieux chalet à pans de bois et toit moussu | gravier gris | grand platane, panneau bleu, bateaux rouges posés au bord, ponton |
| 16 | la longue façade vitrée du chalet, muret blanc, gouttière | terre et pavés, ombres de branches | terrasse de planches, deux platanes, poteaux, l'eau tout près |
| 22 | bout du bâtiment, mur blanc, escalier, vieux platane creux | terre ; bacs de fleurs bleus | table ronde, grillage vert, buissons, l'eau |
| 28 | talus couvert de lierre | chemin de terre clair, ~3 m ; barrière de bois et rocher à l'entrée | ronces, prairie, l'Allier |
| 36 à 60 | talus boisé et raide, arbres penchés au-dessus du chemin | terre claire, taches d'ombre | rideau de buissons et d'arbres fins, l'eau derrière |
| 180 | haie épaisse | chemin revêtu clair, étroit | bande d'herbe, petit sentier parallèle, arbres |
| 420 | grillage et grande haie | chemin revêtu | pente d'herbe haute |
| 700 ou 1000 (à revoir) | sous-bois, troncs couchés | terre à l'ombre | sous-bois, troncs au lierre |
| 1690 | prairie, sapins | gravier gris, large | allée de grands arbres taillés, haies |

## L'état (23/12, le soir)
Branche `voie-verte`, rien d'envoyé. **L'essai est construit** : le club et le chalet (Kiki : « c'est très très bien, c'est excellent »), puis la grille verte, le quai, le ponton, les platanes, le talus boisé, l'Allier et l'autre rive, l'escalier, les grillages,
le bâtiment gris-bleu et ~200 m de bois. Kiki sur le chemin : « globalement très bien, sacrément encourageant ».
**L'essai est fini et mesuré sur le vélo : fluide. La suite (0 à 2 km) est lancée**, comme Kiki l'a demandé (« une fois que tu as vu, analysé, corrigé, tu fais la suite »). Le petit col : page identique à l'octet près.
- **Ses retouches, faites le 23/12** : l'arbre penché au milieu du chemin (règle : aucun tronc à moins de 60 cm de ce qui se roule, `fin` de `voie_plantes.py`) ; la barrière de bois retirée ; on apparaît devant la grille verte et le chrono part 120 m plus loin, juste après
  l'escalier (`APPARAIT`, `LIGNE` de `voie_trace.py`, `elan` dans `circuit.json` ; le petit col garde ses 40 m) ; le drapeau blanc au logo du club (`pavillon` de `club.py`, `atelier/logo-aviron.png` donné par Kiki) ; le ponton refait d'après ses photos : plateau de planches couleur
  sable sur des flotteurs, une passerelle et une dalle qui le relient au gravier (`ponton` de `voie_ouvrages.py` ; rien ne pousse dessus, `sur_cale`).
- **L'eau** (`code/monde/eau.js`, `eau.webp`) : trois tons nets, le reflet des arbres d'en face, l'entre-deux et le ciel, découpés par des rides qui s'effacent au loin. Deux lectures d'image par point, comme le sol qu'elle remplace. À 25 km/h, 1 à 2 % de ses points vont et viennent d'une image à
  l'autre, contre 3 à 9,5 % pour les feuillages (l'ancienne eau, presque unie : 0,1 à 0,6 %).
- **Plus tard, son idée** : un bateau d'aviron vide, sans rames, collé au ponton. Il l'a dit « à terme » : le lui reproposer, ne pas le faire d'office.
- **Sa façon de faire** (23/12) : une petite retouche ne mérite pas une série d'essais ; un seul contrôle à la fin, puis on enchaîne.
- **Rouler dessus** : `python fabriquer.py`, puis `dist/voie-verte/` (future adresse cachée : `/bulle-b/voie-verte/`, aucun lien n'y mène). Jour seulement, sans adversaires (sauf `?adversaires=1`), records à part, crédit OpenStreetMap au menu.
- **La suite est faite jusqu'à 2,9 km** (23/12, 6 km aller et retour). Jusqu'à 1,8 km : la grande haie, les deux gros arbres, le petit sentier, le bois de la presqu'île, le grand virage, la grande prairie sèche, la ligne droite, le bord de l'Allier (`dist-club/suite.html`). Ensuite : le jardin au grillage vert,
  le petit parc, la petite route grise, la maison blanche, la fourche et sa barrière, les grands sapins, le terrain de sport, les bancs de pierre, le grand pré, le sable rose ; au fond, les maisons d'Abrest, à leur vraie place (`dist-club/suite2.html`, sur ce PC seulement).
- **De 2,9 à 4 km** (24/12, 8,3 km aller et retour, `dist-club/suite3.html`) : le coteau en fleurs, le bois, **le viaduc d'Abrest** et sa clairière avec un banc tourné vers les arches, le vieux talus, **le petit pont du chemin de fer** et sa passerelle de planches, le bois d'Abrest. Sur le PC : 180 000 triangles au pire dans la partie neuve, 195 000 sur tout le tour (devant le club) ; rien ne coupe la vue sur les 8,3 km ; les six essais sont bons. Mesuré sur le vélo le 24/12 (ci-dessous).
- **Le viaduc** (`atelier/viaduc.py`) : construit de 1914 à 1924 pour la ligne Vichy – Riom, tout en pierre, 312 m, huit arches (sept grandes, une petite au-dessus de l'ancienne voie), en biais de 66 degrés. Sa place vient de la carte, ses cotes et ses détails de l'article de Wikipédia, du dossier du patrimoine et de photos
  regardées en ligne (aucune dans le dépôt) : socles à gros blocs, anneau de pierres claires, joint sombre au milieu de la voûte, corbeaux, rambarde rouillée, traînées de calcaire. Il se voit de 900 m. Son ombre au sol est calculée arche par arche (`ombre`).
- **De 4 km à Saint-Yorre** (24/12, 7,4 km de chemin, 15 km aller et retour, `dist-club/suite4.html`), d'après « Le relevé de la fin » : l'ail des ours, le grand platane tacheté, **la passerelle de bois** et son ruisseau, le bois frais, l'Allier tout près, les genêts, **le belvédère**
  (planches, arbre au travers, cubes de bois, garde-corps d'acier rouillé) et **la vieille arche**, la placette, **l'avenue des Sources** (on roule sur la route ; passage piéton, trottoir et barrière de rondins à côté) et **le pont du chemin de fer**, la petite côte et son talus ocre,
  le pré et ses deux belles maisons, le parc et son kiosque, **l'allée de platanes**, **le portail** et son parvis, où la balade s'arrête. Les places viennent de la carte. Ce qui est bâti : `atelier/voie_lieux.py` ; les places, ce qu'elles prennent au sol, ce qu'on y plante, les couleurs : `atelier/voie_sud.py`.
  Pour regarder un endroit : `python outils/vues_voie.py dossier u5790 u5806g --jeu` (le mètre de l'axe ; `g`, `d`, `r` : à gauche, à droite, en se retournant).
- **Vu dans la fin de la vidéo, pas fabriqué, à proposer** : un train qui passe, les poteaux et les fils de la voie ferrée, la pancarte jaune de randonnée, les panneaux d'information du parc, les lampadaires, les corbeilles.
- **Du banc, la vue reste ouverte** (`ouverte` de `voie_plantes.py`) : aucun arbre entre la clairière et les arches.
- **Un seul sens** (Kiki, 24/12) : le jeu ne connaît que des boucles ; `tour` de `voie_trace.py` finit donc par les 16 m d'avant le départ, où seule la caméra se tient. Personne ne roule d'un bout à l'autre du saut (`R.saut`, au mètre 7 451). L'arrière des bâtiments est inventé : la vidéo ne le montre pas.
- **Le chemin est plus large qu'en vrai** (2,4 m à gauche de la trajectoire, 1 m à droite : la règle des adversaires).
- **Mesures sur le PC** : 177 000 triangles au pire avec un cycliste (devant le club), 207 000 avec deux, contre 242 000 et 272 000 au pire du petit col ; 3,8 Mo. **Le risque, ce sont les feuillages** : 0,8 à 1 écran de feuilles à peindre par image dans le sous-bois, contre 0,25 à 0,35 sur le petit col. Le vélo a tranché, ligne suivante.
- **Mesuré sur l'écran du vélo** (23/12, `tour.py --libre voie=dist/voie-verte --sec 88`, tour entier à 45 km/h, deux cyclistes complets) : 29,1 images/s dans chaque tranche de 50 m, sous-bois compris ; calcul 11 ms (petit col 13 à 14) ; carte graphique 67 % en moyenne, 92 % au plus haut
  (petit col 64 à 69 %, 99 %) ; 4,1 % d'images en retard à l'écran ; un seul trou d'un dixième de seconde en 84 s, du genre que font les relevés eux-mêmes ; chargement 11 s. La même densité de feuillage est donc permise pour la suite, pas davantage.
- **La suite, sur le PC** : 199 400 triangles au pire, 1 cycliste, devant le club (la limite est à 200 000 : le prochain morceau devra en rendre) ; 162 000 au pire dans la partie neuve. Un tronc ne se dessine plus passé 340 m, où il fait un point de large (`TRONC`) : 2 800 de moins, 143 points sur 900 000 changent à peine.
- **Mesurée sur l'écran du vélo jusqu'à 2,9 km** (23/12 au soir, `--sec 481`, les 6 km du tour, deux cyclistes complets) : 29,1 images/s dans les 121 tranches de 50 m, aucune en dessous de 29,0 ; calcul 11,9 ms, 14,3 au pire (devant le club) ; carte graphique 63 % en moyenne, 99 % au plus haut (petit col 64 à 69 %, 99 %) ;
  8,7 % d'images en retard à l'écran, six trous d'un dixième de seconde en huit minutes (vers 1 315, 1 540, 1 940, 2 250, 5 020 et 5 070 m : celui de 1 540 tombe à une seconde du premier changement de morceau, rien au retour) ; chargement 17 s (11 s avec un seul morceau : à surveiller) ; 45 degrés au plus. Rien à corriger.
- **Mesuré sur l'écran du vélo jusqu'à 4 km** (24/12, 8,3 km, trois morceaux, `?tous=0` : décors lus et oubliés en roulant, comme en vrai ; deux cyclistes complets, 45 km/h) : 29,1 images/s, viaduc compris (28,5 dans la plus basse des tranches de 50 m) ; calcul 12,2 ms ; carte graphique 61 à 63 % en moyenne ;
  chargement 10 à 12 s ; jamais moins de 430 Mo de mémoire libre ; 47 degrés au plus. **Un vrai défaut trouvé et corrigé** (`suite.js`) : en lisant le morceau suivant, l'image s'arrêtait 0,58 s (vers le mètre 1 560). 0,56 s pour compter bit par bit d'où le morceau se voit, 0,18 s pour le déplier d'un coup :
  maintenant par octets entiers et par tranches, une par image. Remesuré : plus que 0,07 à 0,12 s, une fois par morceau, pendant l'envoi de l'image du sol. L'ancienne mesure ne pouvait pas le voir : avec `?diag`, tous les morceaux étaient lus avant de partir.
- **La fin du chemin, mesurée sur l'écran du vélo** (24/12 au matin, décor final, `?tous=0`, deux cyclistes complets, 45 km/h ; de 3 400 à 7 500 m, de 7 200 à 11 300 m, et de 14 000 m au mètre 1 530 du tour suivant, car les buissons du début ont changé) : 29,1 images/s, 28,7 dans la plus basse des tranches de 50 m ;
  calcul 11,6 à 12,7 ms (14,5 au pire, à l'entrée de la place de Saint-Yorre) ; carte graphique 62 à 65 % en moyenne ; chargement 11 à 14 s ; 48 degrés au plus. Rien à corriger. **Restent de courts arrêts d'un dixième de seconde** : avec `--calme`, 11 en 300 s, dont 8 pendant la lecture de trois morceaux
  (au début de la lecture, au dépliage, à l'envoi de l'image du sol), les autres sans cause trouvée. Le fil principal n'est jamais pris plus de 75 ms : une image en retard d'une trame en fait sauter une autre à l'écran. Au pas de Kiki, à peu près un toutes les 40 s (petit col : un en 54 s à 45 km/h). À ne reprendre que s'il les voit.
  Pas remesuré avec le décor final : de 1 530 à 3 400 m et de 11 300 à 14 000 m (l'ancienne version y était fluide).
- **Les retouches de l'audit (27/12, pas en ligne, branche `audit-jeu`)** : l'herbe dessinée par `herbes.py` ; les marques noires des bouleaux, qui n'avaient jamais été posées ici (`marques` dans la moisson, rangées avec les « fines », sans contour) ; la dalle sous le viaduc à la largeur du chemin (`dalle` de `viaduc.py`) ;
  le saule sans bord coupé droit (`saule` de `voie_dessins.py`) ; la terrasse du club au ton du chemin (une couture droite passait sous la roue) ; des brins à l'ombre au pied des gros arbres à moins de 14 m, du côté du chemin (`pieds` de `foret.py`).
  **Le temps** : toucher à `voie_trace.py` fait repeindre le sol des sept morceaux, 55 min en tout ; toucher aux plantes seulement, bien moins. Deux programmes de 1,9 Go : ne rien ouvrir d'autre pendant ce temps, sinon tout ralentit et les essais dépassent leur délai.
  Allégée puis contrôlée : 807 vues, 0,03 % de points changés au plus, la plus grosse tache fait 35 points. 32,3 Mo à charger (31,2 avant) ; le pire endroit fait 119 000 triangles (117 000 avant). À mesurer sur le vélo.
  Vu, pas corrigé : des buissons bas au pied plat vers 3 080 et 3 160 m.
- **L'allègement (25/12, Kiki : « tout ce qui permet d'alléger, ça permettra de rajouter d'autres effets »)** : `python outils/alleger.py voie-verte` après chaque `atelier/voie_verte.py` (sept morceaux, 10 min ; `--controle` ensuite, 5 min). Le jeu faisait défiler et rangeait 4 000 à 11 000 feuillages à chaque fois que la caméra avançait de deux mètres, presque tous cachés derrière d'autres : une image sur cinq prenait 29 à 32 ms de calcul, la limite pour 30 images/s. Il en reste 500 à 1 000 par endroit.
  Les arêtes lissées et les troncs jamais vus s'en vont aussi (moitié à trois quarts des arêtes), et les touffes d'herbe sont découpées au plus près. Les feuillages des arbres l'étaient déjà ; ceux des buissons sont pleins jusqu'aux coins, rien à y gagner.
  **Image** : 787 vues comparées, 0,03 % de points changés en moyenne, la plus grosse tache fait 35 points sur 960 × 540. Le pire endroit passe de 192 000 à 117 000 triangles. Décor à charger : 45 → 31 Mo.
  **Sur l'écran du vélo**, parcours entier, deux cyclistes complets, 45 km/h (avant → après) : 29,1 images/s des deux côtés ; calcul 11,6 à 12,7 → 9,9 ms ; images montrées en retard 8 à 11 → 1,1 % ; carte graphique 61 à 65 → 58 % ; 11 arrêts d'un dixième de seconde en 9 min.
  **Combien de cyclistes** (adversaires allégés devant soi, `outils/velo/combien.py`) : à 3 000 m, huit : carte graphique 90 → 62 %, 95 % des images calculées sous 31 → 19,5 ms ; devant le club (150 m, l'endroit le plus lourd), douze après l'allègement : 29,1 images/s, 75 %, 20 ms. Le jeu n'en montre que deux (`VUS` de `peloton.js`) : ce n'est plus la machine qui limite, c'est un choix de jeu (se doubler, la place sur le chemin). Mesuré quelques secondes à chaque fois, en file : à refaire avec un vrai peloton.
  **60 images/s** : hors de portée, il faudrait encore diviser par deux le travail de la carte graphique.
- **Le mode de test** (24/12, demandé par Kiki : « comme si je regardais une vidéo ») : `python outils/velo/visite.py --libre`. De 10 à 100 km/h, pause, reculer, sauter en touchant le trajet, drapeau. Les signalements sont dans `dist-club/signalements/<jour_heure>/` (une image, une fiche avec le mètre du tour) : à regarder avec Kiki.
- **Pour mesurer un long circuit** : `python outils/velo/tour.py --libre "voie=dist/voie-verte?tous=0" --de 1450 --sec 325` ; 560 s au plus d'un coup (au-delà, la page ne répond plus et tout est perdu). **Laisser le PC au repos** : deux essais lancés pendant la mesure ont fait compter deux trous de 0,7 s qui n'existaient pas.
- **Les retouches de Kiki du 23/12 au soir, faites** : plus de dalle après la passerelle du ponton ; le drapeau pend, sans vent ; les deux grillages du passage étroit ferment chacun un terrain ; la grande haie et la suite variées (28 plantes nouvelles, 16 paysages) ; les prés clos ; une vraie vue au loin depuis la grande prairie.
- **Vu dans la vidéo, pas fabriqué, à proposer** : barrière de bois à l'entrée du chemin (faite, puis retirée par Kiki), bateaux derrière la grille, canoës orange, lampadaire vert, panneau bleu du restaurant, ardoise du menu, bacs à fleurs bleus, table ronde, rochers, deux bandes de béton en travers, bout de mur en pierre, pancartes de la fin. De 1,8 à 2,9 km : la chicane (arceaux noirs, poteau vert, gros rocher), les rochers et le portique noir de la fourche, un lampadaire, un vieux cylindre de pierre dans le grand pré, des panneaux bleus, les tuteurs des jeunes arbres. De 2,9 à 4 km : un train qui passe sur le viaduc quand on arrive (idée), ses poteaux de caténaire, un bloc de béton au pied du talus, un poteau jaune de randonnée.
- `atelier/voie_verte.py` fabrique `niveau-voie-verte/` (tout refaire : une petite demi-heure, pour les sept morceaux ; d'habitude 3 à 5 : chaque étape est gardée dans `dist/`, et un morceau ne se repeint et ne se resème que si quelque chose y a bougé, `endroit` et `semis` ; `--essai` : fichiers moins serrés) ; `voie_trace.py` le lieu (axe, rive, talus, cotes), `voie_nappe.py` la surface du sol, `voie_peinture.py` ses couleurs et l'eau, `voie_plantes.py` les arbres et les buissons, `voie_ouvrages.py` ce qui est bâti.
  Règles des plantes : rien au-dessus du chemin à moins de 4 m (`LIBRE`), une pente raide n'est jamais nue, pas de fougère en pente.
- Les vues aux secondes de la vidéo : `python outils/vues_voie.py dossier t17 t56 [--jeu]` ; `--accueil` refait l'image du menu. L'essai : `python tests/voie_verte.py [libre course photos passage oubli menu]` (rien ne coupe la caméra ni le cycliste sur tout le tour, triangles, record).
- `atelier/club.py` : les deux bâtiments, 21 000 triangles et 20 000 pour les bords lissés, comptés avec leur sol provisoire ; `atelier/batiment.py` : les outils pour n'importe quelle maison (murs percés, toits, tuyaux, ombres calculées d'avance) ;
  `atelier/motifs.py` : planches, tuiles, volets, vitres, dessinés en trois tons comme les feuillages (nets de près, fondus au loin) ; `code/monde/maisons.js` : leur matière.
- Les voir : `python outils/maisons.py club dossier` ; les vues `v06` à `v15` sont prises de l'endroit exact de la caméra de la vidéo, à cette seconde.
- La page montrée à Kiki, vidéo et jeu superposés : `dist-club/index.html`, sur ce PC seulement (ignorée par git, elle contient des images de la vidéo : ne jamais l'envoyer).
- La deuxième page est faite par `fabriquer.py` : il remplace dans le jeu ce qui est écrit en dur pour le petit col (`RELIEF`, `LIEUX`, `COL`, `CLE_CIRCUIT`…) par `niveau-*/circuit.json`, et s'arrête si un de ces textes a changé. Si le circuit est gardé, en faire de vraies données du jeu.

## Le relevé de la première minute et demie
Mesuré en calant quatre images de la vidéo (6, 8, 10 et 12 s) sur le plan des bâtiments : erreur moyenne 1,6 point d'image, vitesse trouvée 17 km/h. Repère du club : s = mètres le long de la façade vers Saint-Yorre, o = vers la rivière, y = hauteur.
**Le chemin de la caméra** (s ; o) : 6 s (-6,8 ; 14,8), 8 s (2,8 ; 11,9), 10 s (11,8 ; 9,8), 12 s (20,7 ; 7,9), 13,5 s (27,3 ; 6,5), 15 s (33,9 ; 5,5). Toutes les cotes des façades sont dans `atelier/club.py`.
| Seconde | Ce qu'on voit |
|---|---|
| 1 à 4 | lampadaire de fonte vert ; à gauche, grille et portail verts, râteliers de bateaux ; à droite, talus d'herbe et arbre nu, l'eau, le bois d'en face ; devant, le grand platane |
| 6 à 10 | grande cour de gravier gris clair ; à droite, herbe, petit panneau blanc, ponton et canoës orange ; une bordure de béton |
| 12 à 13 | gros platane à droite, panneau bleu sur un poteau brun-rouge, ombres de branches au sol |
| 15 à 19 | passage de 4 m entre la véranda et une terrasse de dalles grises (poteaux blancs le long de l'eau) ; trois platanes ; ardoise du menu |
| 21 à 23 | bout de la véranda, bacs de fleurs bleus, table ronde, grillage vert, buissons bas ; vieux platane creux à gauche, cabane blanche au toit de tôle |
| 25 à 27 | escalier de béton à rambardes blanches qui monte à gauche ; barrière de bois (deux poteaux, deux lisses) et son passage à droite ; rochers |
| 30 à 37 | chemin de terre claire de 3 m ; talus de lierre et de branches sèches à gauche ; fourrés et trouées sur l'Allier à droite ; une bande de béton en travers, un rocher de chaque côté |
| 42 à 62 | talus boisé et raide, arbres penchés, pierres ; à droite, buissons puis rideau d'arbres fins, l'eau derrière ; deuxième bande de béton à 62 s |
| 68 à 80 | le chemin tourne ; bâtiment gris-bleu, herbe ; passage étroit entre deux grillages sur muret ; portillon |
| 88 à 104 | chemin large, bois à gauche, pré à droite ; peupliers, saule ; puis une ligne droite claire et revêtue |

## Le relevé, de la deuxième à la huitième minute (470 m à 2,1 km)
Fait le 23/12, une image toutes les 15 à 20 s. Mètre du tracé = (seconde - 9,5) × 4,72 : le grand virage de la carte (1 100 à 1 400 m) tombe bien à 245-305 s. Partout : un ruban clair et lisse d'environ 2,5 m, bords nets, herbe rase de chaque côté.
| Seconde | Mètre | À gauche | À droite |
|---|---|---|---|
| 108 à 120 | 465 à 520 | haie haute et serrée, ronces, vieux poteaux | bande d'herbe tondue de 5 à 8 m, un grand chêne seul, rideau d'arbres, l'Allier derrière |
| 135 | 590 | haie épaisse au ras du chemin | deux très gros troncs au bord, herbe |
| 150 à 180 | 660 à 800 | haie, arbres fins derrière | petit sentier de terre à 2 m, qui suit le chemin ; pré, puis grands arbres et l'eau par trouées |
| 195 à 225 | 875 à 1 020 | bois et taillis, clôture basse | le sentier, puis le bois ; un pré s'ouvre vers 1 000 m |
| 245 | 1 110 | pré, puis lisière, un genêt jaune | le sentier, pré, lisière de grands arbres fins ; long virage à gauche |
| 265 | 1 205 | grande prairie sèche ouverte, collines au loin, jeunes arbres | rideau d'arbres nus tout près |
| 285 à 305 | 1 300 à 1 395 | pré, arbres isolés, poteaux de clôture | grands troncs penchés, talus d'herbe ; virages en S |
| 325 à 345 | 1 490 à 1 585 | haie et clôture | herbe, arbres espacés ; ligne droite plein est |
| 365 à 385 | 1 680 à 1 770 | arbres espacés, herbe, l'ombre des cimes sur le chemin ; grillage | talus d'herbe et arbres |
| 405 à 430 | 1 870 à 1 985 | haie, puis grillage vert et haute haie | pente d'herbe haute, petit sentier, arbres espacés |
| 455 | 2 100 | herbe, buissons, poteau | gros arbres, buissons au bord |
**Vu, à ne pas faire sans demander** : bancs et poubelles (285 et 365 s), un poteau électrique (455 s), promeneurs.

## Le relevé, de la septième minute à l'arrivée (1,9 à 8,2 km ; une image toutes les 15 s, regardée le 23/12)
Mètre = (seconde de la vidéo − 9,5) × 4,72 + 80. Le viaduc, dont la carte donne la place exacte, a montré un décalage : à partir de lui, **mètre de l'axe = (seconde − 682) × 4,72 + 3 307**, soit 53 m de plus que dans ce tableau. **En gras : les points d'intérêt, à soigner à fond.** Ni personnes, ni poubelles, ni voitures.

| Mètre | À gauche | À droite | Le chemin |
|---|---|---|---|
| 1 920 – 2 070 | un jardin fermé par un **grillage vert** où grimpe une haie claire, taillée ; il finit par un poteau à jambe de force | un talus d'herbe de 1,5 m, un grand arbre dessus, puis une rangée au fond | sable clair, droit |
| 2 070 – 2 190 | **un petit parc** : herbe rase, arbres nus bien alignés, un banc, un mur blanc au fond | talus d'herbe haute, puis un gros bouquet de peupliers | droit |
| 2 190 – 2 230 | un sapin, une haie | un très gros tronc, de grands peupliers | **la chicane** : barrières basses de bois sombre, blocs de pierre ; le sable s'arrête |
| 2 230 – 2 400 | haie sèche, puis **une maison blanche basse à tuiles**, son muret, sa clôture | talus d'herbe et de ronces, de grands arbres | **petite route grise**, droite |
| 2 400 – 2 430 | **barrière verte à bande rouge et blanche**, un rocher, une pelouse | portique de bois, rochers | passage étroit, le sable reprend |
| 2 430 – 2 660 | **une rangée de pins sombres et serrés**, un terrain de sport derrière, un bâtiment clair et bas, d'autres pins | bois clair, lierre, puis une berge d'herbe | droit, légèrement en digue |
| 2 660 – 2 830 | grande pelouse fleurie, un vieux cylindre de pierre, un pin seul, des maisons très loin | haie basse, puis pelouse | grande courbe à droite puis à gauche |
| 2 830 – 2 950 | jeunes arbres tenus par des tuteurs, un sapin | pelouse, un panneau bleu, un bloc de béton | **sable rose**, large (4 m), bordé d'un liseré clair |
| 2 950 – 3 090 | **un coteau d'herbe** qui monte doucement, pâquerettes et pissenlits, un peuplier | bois clair, longues ombres sur l'herbe | sable rose |
| 3 090 – 3 220 | talus raide, un bloc de pierre et de béton à son pied | bois, un tronc couvert de lierre | sable rose, à l'ombre |
| 3 220 – 3 290 | la première pile du **viaduc d'Abrest** (un vieux viaduc de chemin de fer tout en pierre, 8 arches, pas un pont de route) ; sa grande ombre barre le chemin | une trouée : l'Allier et les arches | on passe sous la première grande arche ; une dalle de ciment au sol |
| 3 290 – 3 800 | coteau raide, buissons secs et arbustes clairs ; vers 3 550 **le petit pont du chemin de fer** : un mur de vieille pierre qui descend du talus, un fossé d'herbes hautes | grands arbustes, troncs, lierre | sable rose, un peu tordu ; **une passerelle de planches**, une rambarde de rondins à droite seulement |
| 3 800 – 4 440 | la pente boisée, ronces et feuilles mortes, puis des tapis de lierre et d'orties, des troncs habillés de lierre | bois frais, un arbre tombé, des troncs qui penchent par-dessus | sable rose, à l'ombre par taches |
| 4 440 – 4 640 | bois, **deux bancs de bois sans dossier** vers 4 540 | gros platanes | une petite place, un chemin qui part à gauche (4 610) |
| 4 640 – 5 130 | bois touffu, tapis de lierre au sol, un tronc tombé | bois, gros troncs de lierre | tout à l'ombre |
| 5 130 – 5 850 | la pente, herbes hautes, noisetiers, ronces sèches | **l'eau juste à côté, en contrebas**, entre des troncs minces ; des trouées où l'on voit toute la rivière (5 320, 5 600) | sable rose, étroit, au ras de l'eau |
| 5 850 – 5 930 | pente sèche, **genêts en fleur** | un grand chêne nu, des genêts, l'eau grande ouverte | droit |
| 5 930 – 6 000 | la pente | **le belvédère** : un sol de planches claires au-dessus de l'eau, un long garde-corps en acier rouillé, des bancs de bois, deux grands arbres | planches |
| 6 000 – 6 450 | haie sèche, très haute, puis bois | troncs, l'eau verte et calme, puis une clairière | sable rose |
| 6 450 – 6 640 | **une allée de grands arbres**, un muret bas | bois clair | elle s'ouvre sur **une petite place** (6 600) : barrières de rondins |
| 6 640 – 6 780 | passage piéton, route, **le petit pont du chemin de fer** (hauteur 3,2 m), barrières de rondins | grillage, haie | sous la voie ferrée |
| 6 780 – 7 060 | **une tranchée** : talus raide de terre ocre et de pierre, des arbres au bord | herbe, la voie ferrée en contrebas, la plaine | sable rose, il monte un peu |
| 7 060 – 7 260 | de l'herbe sèche, puis un pré et **deux belles maisons** au bout | un grand chêne nu, bois | sable rose |
| 7 260 – 7 400 | bois frais, grands troncs minces | bois | à l'ombre |
| 7 400 – 7 560 | **un parc** : pelouse et arbres isolés | pelouse, troncs | sable rose bordé |
| 7 560 – 8 200 | **l'allée de platanes taillés**, de jeunes arbres entre eux, un banc | même rangée, un long mur au-dessus d'un talus, un banc | gravier gris, droit |
| 8 200 – 8 240 | **le portail de l'ancienne source** : deux piliers, une arche de fer, des murs blancs | | arrivée |

## Avis donné à Kiki
Faisable, et utile tout de suite, mais **seulement l'essai d'abord**. Trois réserves : 1) le vrai danger n'est pas le club, c'est 8 km de feuillage serré des deux côtés : sur l'écran du vélo, chaque point repeint coûte ; 2) c'est plat : le circuit vivra par le paysage et ce
qu'on y croise, pas par l'effort ; 3) « reproduire » = on reconnaît chaque lieu, en bande dessinée, pas une copie au centimètre.

## Le plan
1. **L'essai** : la première minute (280 m) et ~200 m de chemin en plus, pour juger aussi la végétation. Dans l'ordre : a) relever la vidéo toutes les 3 à 5 s ; b) le club et le chalet seuls, montrés à Kiki **à côté de la vidéo**, avant de faire le reste ; c) le chemin, le talus, l'eau,
   les deux rideaux de verdure ; d) mesure sur le vélo avec deux cyclistes (« vélo libre » à demander). **Kiki dit oui ou non : si l'essai ne convainc pas, on s'arrête là.**
2. **Les outils du long parcours** : le chemin tiré du tracé GPS et de la carte pour n'importe quelle route ; un parcours qui va d'un point à un autre (39 endroits du code supposent une boucle : `LONG`) ; le décor découpé en morceaux d'environ 500 m, lus d'avance pendant qu'on roule
   et oubliés derrière (le petit col : 2,2 km, 4,3 Mo d'un bloc ; tout d'un bloc ici : ~4 fois plus). `troncons.js` de l'ancien moteur donne l'idée ; il **construisait** le monde en roulant, ici on **lit** des morceaux tout faits : on ne reprend pas son code.
3. **Les 8 km, en trois fois**, chaque morceau montré avant le suivant : 0 à 2, 2 à 5, 5 à 8,2 (arrivée à Saint-Yorre).
4. **La vie et la finition** : promeneurs, coureurs, l'arrivée, le record, le choix du circuit au menu. Nuit et neige seulement si c'est facile ; sinon le circuit reste au jour.

## La suite, comment elle se fabrique (23/12)
- **Ce qui ne se voit pas ne se dessine pas** : une branche au-delà de 130 m et un tronc au-delà de 340 m (plus fins qu'un point : `PORTEE`, `TRONC`), un arbre au-delà de 1 000 m (`BRUME`, de `voie_verte.py` ; à 800 m il manquait des arbres dans la lisière du fond), le club au-delà de 450 m,
  le lissage des crêtes dans un carreau de sol tout plat. Le calcul de ce que les collines cachent (`visibilite.py`) ne sert pas ici : 3 % de gagné en pays plat.
- **Au loin, toujours une lisière** entre 235 et 315 m du chemin, jamais le bord du pays ; aucun arbre au-delà de 325 m. Un grand arbre au bord garde son feuillage à 5,4 m de la caméra.
- **`PAYSAGES`** (`voie_plantes.py`) : une ligne par morceau de chemin, d'après le relevé de la vidéo ; de chaque côté, des rangs (« haie », « fins », « arbres ») avec leur distance, leur espacement et leur taille. C'est ce tableau qu'on prolonge pour la suite. `SEULS` : les arbres qu'on reconnaît.
- `voie_trace.py` : `AXE`, `RIVE` et `FACE` viennent de la carte (mètre de l'axe = mètre de la vidéo + 80) ; `BUTTES` les talus d'herbe, `SENTIER` la trace de pas à droite, `ILES`.
- **Depuis 1,8 km, le décor est en morceaux** (`FENETRES`, `ROULES` de `voie_trace.py`) : chacun un paquet complet (`monde.gz`, `monde-1.gz`…), une fenêtre peinte de 1 152 m, environ 1,5 km de chemin. Le sol, les maisons et les plantes sont faits **une seule fois pour tout le pays**, puis chaque
  morceau prend ce qui est à portée de ce qu'on y roule (`assembler` de `voie_verte.py`) : là où ils se recouvrent (200 m), les deux montrent exactement la même image. Le semis, lui, se coupe aux mètres `LIMITES` (`voie_plantes.py`) ; le morceau suivant tient compte des arbres du précédent.
- **En roulant** (`code/monde/suite.js`, cette page seulement) : on garde en mémoire le morceau où l'on roule, celui d'après et le tout premier (c'est de là qu'on part) ; les autres sont oubliés, puis relus au retour. Un morceau se lit bien avant de servir et part à la carte graphique petit bout par petit bout,
  puis le jeu cache l'un et montre l'autre. S'il n'est pas arrivé à temps, l'ancien reste. L'essai `passage` compare les deux images à chaque changement, l'essai `oubli` vérifie qu'on ne garde que ce qu'il faut.
- **Ajouter un kilomètre** : prolonger `AXE`, `RIVE`, `FACE`, `NIVEAUX`, `BUTTES` (et `COTEAU`) ; une fenêtre dans `FENETRES` et `ROULES` ; un mètre dans `LIMITES`, une ligne dans `BOIS_LOIN`, des lignes dans `PAYSAGES` et `SEULES` ; les lieux de `voie_verte.py` ; des vues dans `outils/vues_voie.py`.
- **Un seul sens depuis le 24/12** (Kiki) : du club au portail ; l'aller et retour d'avant est dans le commit `fe2d663`.

## Les règles
- **Jamais une minute de buissons identiques** (Kiki, 23/12) : un paysage ne dure pas plus de 80 m sans changer ; dans une haie, une espèce tient quelques mètres puis laisse la place, la hauteur ondule, et là où elle est basse on voit au travers ; deux arbres voisins n'ont jamais le même vert. Une plante finit en bas par des feuilles arrondies, jamais par un trait droit.
- **Une clôture ferme toujours quelque chose** (Kiki, 23/12) : elle fait le tour complet d'un pré ou d'un terrain, jamais un bout qui s'arrête au milieu de nulle part (`PATURES`, `STATION`, `PRE_CLOS`). Elle n'est plus dessinée passé 210 m : plus fine qu'un point.
- **Une vue dégagée au loin est un point d'intérêt** (Kiki, 23/12) : elle se peint pour de bon (`voie_horizon.py`). Un pont, un bâtiment, un enclos, un belvédère aussi : c'est là qu'on met le soin, et un banc.
- **Le petit mobilier est permis** (Kiki, 24/12 : « une table, une poubelle, un banc, n'importe quoi ») : là où l'on s'arrête, jamais seul au milieu de rien, jamais grossier. Toujours pas de personnes, de voitures ni de bateau sans le lui demander. On fait d'office les bâtiments, le sol, l'eau, les arbres, les murs et les grilles.
- Le petit col ne change pas : même image, même poids au chargement, mêmes records. Le nouveau circuit reste caché (une adresse d'essai) tant que Kiki ne l'a pas validé. Rien en ligne sans son accord.
- Tout ce que dit `CLAUDE.md` vaut ici : trois cyclistes de front (au moins 2,4 m à gauche de la trajectoire, 1 m à droite : le chemin est étroit, à élargir un peu ou à croiser en file), jamais d'objet grossier, rien qui clignote, des règles générales et jamais une exception à la main.

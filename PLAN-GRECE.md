# L'île grecque : le plan du niveau

Décidé avec Kiki le 25/12 (« carte blanche », « privilégie la qualité », « un réel plaisir de rouler »). Branche `claude/elegant-ramanujan-e7dcpf`. **Rien n'est en ligne sans son accord.**

## L'idée
Une île blanche et bleue au-dessus de la mer, en fin d'après-midi ; ou au couchant, ou la nuit, au choix dans le menu. On part du petit port, au ras de l'eau, on monte la route en lacets, on traverse le village blanc,
on longe le bord de la falaise, et on finit en haut, au monastère, avec toute la balade à ses pieds. Du relief, un vrai passage en ville sans voiture (là-bas, les ruelles sont à pied), de la culture.

La base est vraie : le port d'Ammoudi, sa route en lacets, Oia et son chemin de crête (Santorin). Adaptée pour rouler : hauteurs aux trois quarts, virages élargis, arrivée inventée.
Sources : © les contributeurs d'OpenStreetMap, Overture Maps ; hauteurs « Terrain Tiles ». Rien n'est copié d'un film.

## Le parcours : 4,1 km, +151 m, environ 19 min à 143 W (22 à 120 W), un seul sens
| Mètre | Lieu | Hauteur | Ce qu'on voit |
|---|---|---|---|
| 0 | le port | 2 m | quai de pierre, portes de couleur creusées dans la falaise rouge, tavernes, barques, îlot à la chapelle |
| 200 | la route de la falaise | 3 m | la mer à gauche, la roche rouge à droite, maisons troglodytes, murets blancs, puis les vieilles terrasses de pierre sèche |
| 620 | 1er lacet | 28 m | le port vu d'en haut |
| 850 | 2e lacet | 45 m | figuiers de barbarie, agaves, herbe dorée ; des ruches de couleur (970) |
| 1100 | 3e lacet | 59 m | la fontaine sous son figuier, les moulins sur la crête |
| 1250 | on entre dans le village | 69 m | la route continue, nous prenons la ruelle à droite |
| 1400 | les moulins | 75 m | deux moulins blancs, ailes de bois |
| 1540 | la place du couchant | 81 m | terrasse au bout du village, vue sur la mer et le port |
| 1770 | la place de l'église | 91 m | grande coupole bleue, clocher, bougainvilliers |
| 1800-2300 | la ruelle du bord | 93-100 m | maisons en cascade, coupoles bleues en contrebas, piscines, la mer partout |
| 2700 | les vignes | 99 m | terrasses de pierre sèche, vignes en corbeille, oliviers |
| 3000 | le cap à la chapelle | 99 m | une chapelle seule au bord du vide |
| 3100-3900 | la dernière montée | 101-146 m | des ruches (3220), des agaves en fleur, un vieux moulin sans ailes sur la crête (3700), cyprès, murets, la falaise en couches |
| 4083 | le monastère | 151 m | grande coupole, cour blanche, l'île entière devant soi |

## Les décisions
- **Trafic, personnes** : aucun. **Bateaux** : quelques petites barques à l'ancre dans le port (Kiki peut dire non ; une ligne à retirer).
- **Les lanternes** : des appliques de fer noir près des portes, quelques-unes debout sur les piliers du parapet, deux au portail du monastère. Éteintes l'après-midi, allumées au couchant et la nuit (Kiki peut dire non : une ligne à retirer, `v.lanternes` de `grece_village.py`).
- Le bord de la route : murets blancs bas, comme là-bas, à la place des glissières et des bornes ; la règle « toute la ligne droite ou pas du tout » reste.
- La mer est peinte par point, dans la profondeur du ciel (`code/monde/grece.js`), sans triangles sous l'eau.
- Le sol a ses couleurs finales dans l'image peinte ; la nappe a une couleur neutre.
- Les maisons ont deux finesses : la fine près de la route, une simple au loin, choisies par les bits de visibilité.

## Comment c'est fait
- `python atelier/grece.py` (10 à 15 min, quatre processeurs ; `--essai` : fichiers moins serrés) écrit `niveau-grece/` ; `python atelier/grece.py --soir` écrit `niveau-grece-soir/`, `--nuit` écrit `niveau-grece-nuit/` (le même pays, une autre lumière) ; puis, toujours, `python outils/alleger.py grece` (l'alléger, plus bas), `python atelier/grece_vie.py` (douze secondes : où les bêtes se posent) et `python fabriquer.py` : les pages `dist/grece/`, `dist/grece-soir/` et `dist/grece-nuit/`. **Toujours refaire les trois ensemble.** Il faut, en plus du reste, `embreex` (les rayons) et `mapbox_earcut` (le découpage).
- **La lumière est calculée** (`grece_lumiere.py`) : des rayons partent de chaque point des murs et du sol vers le soleil, le ciel et tout le reste ; le blanc prend le bleu du ciel à l'ombre et le doré du sol d'à côté. Elle est rangée dans `clarte.webp` (les murs), `chemins*.webp` (le sol) et dans les coins des petites pièces. Rien à calculer sur le vélo.
- **Quatre morceaux**, échangés en roulant (`ROULES`, `FENETRES` de `grece.py`) : on garde celui d'ici et le suivant.
- **On ne garde que ce qui se voit** : l'atelier tire les rayons de la vraie caméra du jeu (`grece_camera.py`, l'image entière, aux trois vitesses) ; une face, une case, un trait qu'on ne voit jamais n'est pas dans le fichier (un rayon ne s'arrête que sur ce que le jeu dessinerait à cette distance : la version simple d'une arche cachait un vrai mur), et chaque carreau de 32 m dit de quels bouts de route il se voit. Pour une plante, seize points de sa carte tournée vers la caméra ; elle reste jusqu'à deux points de haut. L'essai `visibilite` compare avec tout le décor dessiné : au pire une centaine de points sur un demi-million, au ras de l'horizon.
- **La dernière étape : l'alléger** (la règle de Kiki du 25/12, valable pour tout niveau ; `python outils/alleger.py grece`, une heure après une fabrication, puis `--controle`, dix minutes). L'île a son outil à elle, `outils/grece_vues.py` (trois lumières, des murs, des photos), qui fait les quatre mêmes gestes que celui des autres circuits, en deux passages.
  1. **Ce qui ne se voit jamais s'en va.** Il roule dans le vrai jeu, chaque triangle peint d'un numéro, et note ce qui apparaît : à toutes les allures, en doublant, sur un écran très large et sur un téléphone tenu debout, par toutes les photos de la fin, et par la caméra qui tourne autour du cycliste au départ et à l'arrivée. Chaque morceau ne garde que ce qui se voit depuis sa part de la route, et ce qui le touche. Puis il repasse ailleurs, au hasard, jusqu'à ce que plus rien d'important ne manque. Le liseré des crêtes (la même nappe, un point plus haut, qui lisse le bord des collines) compte aussi : un bout de sol juste derrière une crête ne montre aucun point, mais son liseré, oui ; sans lui, le bord faisait des marches d'un point.
  2. **Le reste n'est dessiné que d'où il se voit.** Tous les huit mètres de route, il note quels murs, quels bouts de sol et quelles plantes montrent au moins un point : d'abord à la taille exacte de l'écran du vélo (une vigne d'un point, à cinq cents mètres, y compte) ; puis, en deux fois moins fin, la caméra au milieu, tout à gauche et tout à droite, au plus haut et au plus bas, et par chacun des quatorze cadrages de photo (`regards` ; moins serré, un buisson derrière un muret et des géraniums disparaissaient). En doublant, la vraie caméra s'écarte d'un mètre à gauche et de vingt centimètres à droite, jamais plus (mesuré le 26/12, trois sorties entières) : l'outil va jusqu'à 90 cm des deux côtés, 30 cm plus haut. Une plante qui n'en montre jamais deux s'en va ; les touffes d'herbe sont découpées au plus près de leur dessin (les feuillages l'étaient déjà) ; les plantes sont rangées du plus proche au plus lointain par le jeu.
  Le couchant et la nuit ont les mêmes formes : ils profitent du même tri, sans rouler. Le 26/12 : 1,85 million de triangles, puis 930 000 ; 38 Mo de décor, puis 23 (dans chaque lumière). Ce qui peut se dessiner depuis un même endroit : 101 000 triangles, puis 43 000 au village ; 99 000, puis 32 000 au bord de la falaise. Plantes à ranger à chaque fois : 2 572, puis 1 346 au plus chargé ; 750, puis 332 au port. `--controle` compare les mêmes images avant et après, avec toutes les plantes d'origine (nuages arrêtés : ils avancent, et passaient pour des trous) ; `--encore` repasse une fois de plus. Si seules des couleurs ont changé, il ne roule pas de nouveau.
- **Au passage d'un morceau à l'autre, rien ne bouge** (essai `passage`) : devant le passage, le sol est celui du morceau suivant, triangle pour triangle (`partager`, `accorder` de `grece_nappe.py`) ; la fenêtre peinte va deux cents mètres au moins plus loin que la fin du morceau (`FENETRES`) ; les buissons peints au loin sont tirés au sort par case du pays, les mêmes dans toutes les images (`hasard` de `grece_peinture.py`).
- **Ce qu'est le sol est peint** : la quatrième couche de `chemins*.webp` le dit au jeu, au demi-mètre près : 0 l'herbe dorée (`garrigue` de `grece_peinture.py`), un demi la terre nue, 1 la roche (`roche`). Sur l'herbe, le jeu ajoute le dessin des brins couchés (`grain.webp`, `grain` de `grece_terre.py`) ; sur la terre, quelques cailloux ; il s'efface à quarante mètres.
- **Rien ne flotte** : au pied de chaque plante, une petite ombre douce, étirée à l'opposé du soleil (`pieds` de `grece_plantes.py`) ; l'herbe et les fleurs poussent en bouquets, serrés au milieu, jamais au hasard partout. Au loin, là où plus aucune plante n'est dessinée, les buissons sont peints un par un sur le sol, un côté clair, un côté à l'ombre (`buissonner`) : du bruit, là, faisait des vermicelles.
- **Le bord lissé de la route** (`decouverts` de `grece_paquet.py`) : le jeu tire ce trait devant le sol ; sous un muret, ou juste derrière lui, il passait au travers, en pointillés au pied du mur. Un bout de bord qu'un mur cache n'est pas dans le fichier.
- **Une porte monte avec le sol** (`monter` de `grece_maisons.py`) : jamais de sable au-dessus de son bas ; une seule marche rattrape la pente, une terrasse est de plain-pied. Un pot, un banc se poussent à côté (`devant`). Une bougainvillée se serre contre son mur : rien au-dessus de la route (`grimper`, contrôlé par `degager` de `grece.py`).
- Sous une pergola, une seule ombre douce : un panneau que seule la lumière voit (`ecrans`).
- **Deux finesses** par maison : la vraie à moins de 150 m, une simple au-delà (`LOD` de `grece_formes.py`, `listerBloc` de `grece.js`).
- Les murets attendent la fin (`v.bords`, `finir` de `grece_route.py`) : un bout libre redescend jusqu'au sol en deux mètres et demi, un bout contre un pilier reste droit. Là où le muret d'une place retrouve celui de la route, il va jusqu'à lui et un petit pilier blanc tient l'angle (`place` de `grece_village.py`) : jamais un vide entre les deux.
- Les fenêtres des murs nus qu'on voit de la route sont posées à la fin (`flancs` de `grece_village.py`), jamais sur un dessin déjà là. Deux faces au même endroit ne se battent jamais : la plus petite passe derrière (`ecarter`, sa profondeur recule d'un rien, `aTon.w` de `MATIERES.blanc`), sans bouger d'un millimètre. Les murs sont cousus entre eux (`coudre`) : deux coins à moins de deux millimètres deviennent le même, un bord prend les coins qui tombent dessus, et un mur qui bute contre un autre s'arrête pile dessus (`glisser`) ; sinon il reste une fente ou un filet plus fin qu'un point, qui scintille en pointillé. Un trait ne se dessine que là où il est vraiment le bord de quelque chose (`contours`). Sa couleur est lue tout le long du mur, et il se coupe là où la lumière change : prise aux deux bouts seulement, dans les coins sombres, elle barrait les grands murs blancs d'un trait gris (essai `traits`). Le bord d'une face seule ne se dessine que d'où l'on voit cette face, et pas le mur d'à côté (`aM.w` de `MATIERES.lisseBlanc`).
- **Une plante ne traverse jamais un mur** (`Murs`, `reculer`, `degager` de `grece_plantes.py`) : une carte regarde toujours la caméra ; plantée trop près derrière un mur, sa moitié passerait au travers, en petits bouts de fleurs. Un arbre se recule tout entier, tronc et feuilles ; un bouquet s'écarte ou rapetisse ; une plante en pot ne quitte pas son pot ; coincé entre deux murs, un bouquet s'en va. Et par le creux d'une fenêtre ou au coin d'un mur, jamais un bout de fleur tout seul, détaché de sa plante (`recoller`). Un buisson planté derrière un mur de jardin tombe parfois dans la maison du voisin : il est ôté (`Murs.dedans`), sinon un bouquet dépassait de la façade, sans tronc.
- **Une plante basse suit la pente** (`suivre_la_pente` de `grece_plantes.py`, comme sur la voie verte) : elle penche avec le sol et passe devant lui, jamais coupée droit sur un talus ; les petites touffes aussi (`aP` de `MATIERES.touffes`). Chacune a la lumière de l'endroit où elle pousse.
- **Le bord d'une ombre sur un mur** (`soleil` de `grece_lumiere.py`) : le soleil est une moyenne sur tout le petit carré de mur que le point de l'image représente, sans ce que cache une porte ou un volet : ni marches d'escalier, ni halo sombre autour des portes.
- **Le pied des murs** (`cuire` de `grece_formes.py`) : ce qui est sous la terre prend la lumière du ras du sol, et une ombre douce suit le sol, en ligne droite de part et d'autre : sur une pente, elle faisait des marches d'escalier.
- **Rien de plus fin qu'un point** : deux façades voisines qui ne diffèrent que de quelques centimètres s'alignent (`lot` de `grece_village.py`), les maisons du quai se touchent, une toile rayée a un ourlet uni (`ourlet` de `grece_maisons.py`) ; sinon, une ligne en pointillés.
- **Le couchant** (`python atelier/grece.py --soir`) : le même pays, le soleil à 9° au lieu de 31. Les ombres sont longues et douces (`soleil` de `grece_lumiere.py`), des fenêtres sont allumées (`LAMPE`), le ciel est rose, la mer mauve et dorée. Dans `niveau-grece-soir/`, il n'y a que ce qui dépend de la lumière ; le reste est lu dans `niveau-grece/` (`base` de `circuit.json`). Une page à part ; le menu passe de l'une à l'autre (`heures` de `circuit.json`), les records sont les mêmes.
- **La nuit** (`python atelier/grece.py --nuit`) : la lune à 17°, là où le soleil se couche ; un ciel bleu profond, jamais noir, les étoiles du petit col. Les lanternes éclairent la chaux, les dalles et les fleurs d'un rond doré, avec leurs ombres, calculé comme le soleil (`feux` de `grece_lumiere.py`). Des lumières cachées, un peu moins dorées, montrent de loin les dômes, les clochers, les façades des églises, les moulins, les arcades du monastère et le feu du port (`eclairer` de `grece_lanternes.py`). La lueur autour d'une lampe est une petite carte qui s'ajoute à l'image (`halos` de `grece.js`). Mon phare est un tapis de lumière posé sur la route, plus doux qu'au petit col : ici, les rues sont éclairées ; il n'éclaire que le sol, les plantes et les autres cyclistes, jamais ce qui est bâti (`bati` de `grece.js`) : une porte ou le bord d'un mur plus clair que son mur faisait un trait. La nuit, le sol et ce tapis se peignent d'abord, puis les plantes et les murs, qui passent devant (`poserMaille` de `grece.js`). Comme bête, seulement un chat ; comme bruit, les grillons.
- **Une lanterne est essayée avant d'être posée** (`libre` de `grece_lanternes.py`) : un mur plat derrière elle, rien devant, pas de volet dessous, pas de fleurs par-dessus ; neuf mètres entre deux.
- Les moulins tournent, les drapeaux flottent, les barques se balancent : tout se calcule sur la carte graphique, aux sommets.
- **La nature de l'île** (le monde vivant de `PLAN-VIE.md`, avec les bêtes déjà validées par Kiki, et aussi rares) : un chat sur un muret ou au bord d'un toit, des hirondelles au-dessus du vide, des moineaux sur une place, de petits oiseaux sur un parapet, des papillons sur les fleurs ; la brise dans les feuilles ; parfois la traînée d'un avion. Ni averse, ni autre ciel, ni ombre de nuage : la lumière de l'île est peinte. Les places viennent de `atelier/grece_vie.py`, qui lit le décor fabriqué : un dessus plat, le vide devant ; vu en entier de la route, des pattes aux oreilles, feuillages compris ; et trente mètres libres derrière un oiseau, qui sinon s'envolerait dans un mur. Pas de chat blanc : sur un mur blanc, on n'en voyait que les yeux. On les coupe avec « La nature », dans les Options. Essai : `python tests/vie.py grece grece-soir grece-nuit`.

| Fichier | Ce qu'il fait |
|---|---|
| `grece_trace.py` | le tracé, le rivage, le relief |
| `grece_nappe.py`, `grece_peinture.py`, `grece_terre.py`, `grece_rochers.py` | le sol, sa peinture, son dessin vu de près, la falaise et les rochers |
| `grece_port.py`, `grece_montee.py`, `grece_haltes.py`, `grece_lieux.py`, `grece_village.py`, `grece_bout.py` | le port ; la montée ; les terrasses, les ruches, le vieux moulin, les agaves en fleur ; les moulins, les églises, les places ; le village ; la fin : vignes, cap, monastère |
| `grece_maisons.py`, `grece_formes.py`, `grece_motifs.py`, `grece_route.py` | les maisons et leurs pièces ; leurs faces, leur lumière, leurs traits ; les dessins fins ; murets, plots, piliers |
| `grece_camera.py`, `grece_paquet.py` | ce que la caméra du jeu voit vraiment, et ce qui part dans chaque fichier |
| `grece_lanternes.py` | les lanternes, les lumières cachées, la lueur autour des lampes |
| `grece_plantes.py` | bougainvilliers, oliviers, cyprès, agaves, vignes, fleurs des champs, tous dessinés par le code |
| `grece_ciel.py` | les îles au loin, le volcan, les villages blancs sur la crête d'en face |
| `grece_vie.py` | où les bêtes peuvent se poser |
| `code/monde/grece.js` | la mer, les matières, ce qui bouge, les bêtes d'ici |

**Regarder** : `python outils/vues_grece.py dossier 40 330 1420` (des mètres), `"x,y,z:x2,y2,z2"` (un œil), `--accueil` (l'image du menu et la vignette) ; `--soir`, `--nuit` : à cette heure-là. `python outils/grece_scintille.py` : ce qui clignote. `python outils/grece_surpeint.py` : combien de fois les plantes repeignent l'écran, sur toute la route (au pire une demi-fois ; la limite est d'une fois et demie). `python tests/grece.py` : les essais.

## État
- [x] tracé, rivage, relief, nappe, peinture du sol, mer, ciel, vue au loin
- [x] port, montée, village, vignes, cap, monastère, arrivée, plantes
- [x] moulins qui tournent, drapeaux, mosaïques de galets, fleurs des champs
- [x] les autres cyclistes, comme au petit col et au Japon (réglage des Options) ; après la ligne, ils s'arrêtent sur le parvis
- [x] menu, images du menu : une vignette de plus, et trois heures au choix, après-midi, couchant et nuit étoilée
- [x] le couchant, la nuit : le même pays, les mêmes records
- [x] les lanternes
- [x] l'alléger, avec les quatre gestes de la règle : deux fois moins de triangles, et deux à trois fois moins à dessiner depuis un même endroit ; la même image (2 789 vues comparées dans les trois lumières : aucun trou là où la caméra peut aller)
- [x] essais : `tests/grece.py` (aussi `--soir`, `--nuit`), petit col, voie verte et sons inchangés
- [x] les deux montées embellies : l'herbe dorée, les terrasses, les ruches, la fontaine, le vieux moulin
- [x] la nature de l'île, très discrète
- [x] page d'images pour Kiki
- [x] une promenade sans vélo, pour Kiki : le vrai jeu en mode de visite, dans une page privée faite par `python outils/promenade.py` (choisir l'heure, puis pause, vitesse, reculer, aller où l'on veut) ; rien de ce qu'on y fait n'est gardé ni envoyé

## Ce qui reste
- L'avis de Kiki sur les images, puis en roulant.
- La mesure sur l'écran du vélo (avec Kiki, vélo libre). Sur un PC sans carte graphique, une image de l'île demande presque deux fois moins de calcul qu'une image du petit col (85 millièmes de seconde contre 152 ; 135 000 triangles au plus contre 206 000). Le mode de test accepte l'île : `python outils/velo/visite.py --libre --page dist/grece` (vitesse, pause, reculer, drapeau).
- La mise en ligne, seulement avec son accord : réunir cette branche avec `bulle-b-jeu`, et ajouter le nom « L'île grecque » dans `BULLE` de `riviere/cloudflare/logique.js` (branche `main`).

# « La Rivière » : mode d'emploi du moteur

Pour quiconque (Kiki, Claude Fable, Claude Opus) ajoute un circuit, un décor, un objet ou une ambiance.
**La règle : on ajoute des fichiers dans `contenu/`, on ne retouche pas `moteur/`.** Si quelque chose est impossible sans toucher au
moteur, c'est une demande à faire à part, pas un contournement.

## Le rangement

```
riviere/
  page.py        assemble tout en UNE page (seances_rameur.page_tablette → ?ecran=rameur&riviere=<niveau>)
  serveur.py     l'essai sur le PC : python riviere/serveur.py (.claude/launch.json : « riviere »), ?niveau=<nom>
  controle.js    le contrôle sans dessin (lancé par tests/test_riviere.py avec node ; dans un navigateur : ?pur=1)
  moteur/        LE CŒUR. Ne connaît ni Pokémon, ni montre, ni séance. L'ordre des fichiers est dans page.py (MOTEUR).
  jeu/           la séance, le menu, les chiffres, le fantôme, le plan, la montre, le banc. Ordre : page.py (JEU).
  contenu/
    niveaux/     un circuit = un fichier .json
    biomes/      une région = un fichier .json (couleurs, sols, rives, palette des objets, règles de décor)
    lieux/       les lieux d'une région, décrits une fois (un village = une liste d'objets)
    objets/      les recettes d'objets : tous les .js du dossier sont ramassés (Object.assign(OBJETS, {…}))
    lointains/   les grands repères au loin (volcan, pics, île) : LOINTAINS.<nom> = (F, o, R, K) => …
    surfaces/, montures/, evenements/   mêmes principes (dossiers à créer au besoin : page.py ramasse leurs .js)
```

**La page porte tous les circuits, toutes les régions et tous les lieux** (`NIVEAUX`, `BIOMES`, `LIEUX_TOUS`) : on change de circuit au menu
sans rien redemander à l'appli. `moteur/depart.js` choisit le circuit joué : un brouillon de l'éditeur, sinon le choix du menu (gardé sur la
machine, `riviere_niveau`), sinon celui que l'appli a servi. Si l'adresse nomme un circuit (`&riviere=<nom>`, `?niveau=`), c'est lui.

> **(24/11, Kiki) Les circuits cités plus bas (`kanto-1km`, `vitrine`, `ville-hauts`, `footing-jadielle`…) n'existent plus** : il reste `vichy-lac` (rameur, par défaut) et le circuit en cours d'essai. Plus aucune
> contrainte « identique à `kanto-1km` ». `tests/circuits/` : quelques circuits figés, pour les tests du moteur seulement.

## Le moteur en une phrase

On ne dirige jamais : tout le monde se déduit d'**une ligne**, la piste, et la position du joueur est un seul nombre, `s`, ses
mètres le long de cette ligne. (Une fourche ajoute une deuxième voie entre deux mètres de cette ligne, de la même longueur : `s` reste
un seul nombre. Voir « Une fourche ».)

| Fichier | Ce qu'il fait | Dessine ? |
|---|---|---|
| `outils.js` | petites fonctions, les options de l'adresse (`PARAMS`) | non |
| `zone.js`, `zone_plan.js` | une ville libre (étape 13) : ses voies, la hauteur de son sol, ce qu'on y pose ; voir « Une ville libre » | non |
| `piste.js` | les pièces du niveau → une ligne en 3D, mètre par mètre (`PISTE`, `at`, `pose`, `pres`, `verifier`) | non |
| `champ.js` | la hauteur et la couleur du sol en tout point, par **vote** des points de piste (`hauteur`, `hSol`, `couleurSol`) | non |
| `forme.js` | les volumes simples (boîte, toit, boule…) dont sont faits les objets | non |
| `decor.js` | pose les lieux puis les règles de la région (`poserDecor`) ; les registres `OBJETS`, `RAYON`, `EVENEMENTS` | pose : non |
| `rendu.js` | la petite image nette agrandie, le contour, le ciel, la brume, les réglages partagés (`COMMUNS`) | oui |
| `effets.js` | les effets du rendu (étape 9 du plan) : le vent dans les feuillages, les ombres portées ; voir « Les effets du rendu » | oui |
| `terrain.js` | les maillages du sol : la grille, et le ruban précis des rives | oui |
| `surfaces.js` | le ruban de la piste (eau, terre, goudron : `SURFACES`), la mer, les ponts | oui |
| `tunnel.js` | les voûtes et les façades des grottes | oui |
| `sprites.js` | les Pokémon et les habitants (sprites), les éclaboussures | oui |
| `monture.js` | ton Pokémon : nage ou course selon la surface, corde dans les virages, sur la terre une vraie trajectoire de cycliste (`ligneRoute`), vrais sauts (`MONTURES`) | oui |
| `camera.js` | suit la pente, se penche dans les virages, accompagne les sauts | oui |
| `depart.js` | quel circuit, quelle région (héritage `"herite"`), les réglages gardés sur la machine, `relancer()` | non |
| `ambiance.js` | l'heure, le temps qu'il fait, l'air du lieu, les particules, la pluie, les halos des lumières | oui |
| `son.js` | très doux (Kiki, 11/11) : un petit bruit à chaque coup, et les cascades (pièces `net` de 2 m au moins) qui s'entendent selon la distance, en fondu lent ; rien dans un tunnel, jamais d'écho | — |

Les cinq premiers ne touchent jamais à three.js : c'est ce qui permet de les contrôler sans navigateur.

## Écrire un circuit

Un fichier `contenu/niveaux/<nom>.json`. Modèle complet et commenté : `essai.json` (le Huit).

```json
{"id": "mon-circuit", "nom": "Mon circuit", "biome": "kanto", "boucle": "gauche", "allure": 1, "elan": 60, "graine": 5,
 "pieces": [
  {"nom": "Départ", "long": 100, "virage": 0, "eau": 12, "g": "pre", "d": "pre", "objets": [{"o": "ligne", "cote": "c", "a": 0}]},
  {"nom": "Épingle", "long": 44, "virage": 180, "eau": 8, "g": "foret", "d": "pre", "monte": 2},
  {"nom": "Retour", "raccord": true, "rayon": 30, "eau": 12, "g": "pre", "d": "pre", "monte": "auto"}
 ]}
```

Une pièce : `long` (mètres de décor), `virage` (degrés, + = à droite), `eau` ou `large` (largeur), `g` et `d` (la sorte de rive de
chaque côté, définie dans la région). Et, au choix :

| Réglage | Effet |
|---|---|
| `monte` | mètres gagnés sur la pièce (négatif : descente). `"auto"` : ce qui manque pour revenir à la hauteur du départ |
| `net` | pente non adoucie : une chute, un tremplin, une cascade. Sans lui, les pentes sont arrondies |
| `surface` | `"eau"` (par défaut), `"terre"`, `"goudron"`. On peut changer en cours de circuit ; `"surface"` à la racine du niveau : pour tout le circuit |
| `pont` | la piste est en l'air : le sol ne la suit pas, un tablier et des piles sont construits, on peut passer dessous |
| `tunnel` | une montagne passe au-dessus (40 m de long au moins, rives « montagne ») |
| `allure` | le décor défile plus ou moins vite ici (1,3 : des rapides). S'ajoute à l'effet automatique de la pente |
| `camera` | `{"haut": 0.8, "recul": 1}` : caméra plus haute, plus loin |
| `lieux`, `objets` | un lieu de la région, des objets posés exactement (`a` : mètres depuis le début de la pièce ; `e` : depuis le bord ; `cote` : g, d, c = sur la piste, portail) ; `"surface": "eau"` sur un objet : il n'existe que sur l'eau |

**Refermer une boucle** : la dernière pièce est `{"raccord": true}`. Le moteur calcule le chemin (virage, ligne droite, virage, de
rayon `rayon`) qui ramène au départ ; aucune autre pièce n'est déformée. (L'ancienne façon, une pièce au virage `"auto"`, marche toujours.)

**Une fourche** (15/11, étape 7 du plan) : la piste se sépare en deux voies qui se rejoignent ; on prend la voie « force » en forçant plus
que sa croisière, sinon la voie calme. Dans la liste des pièces :

```json
{"fourche": "L'île aux rapides", "annonce": "LES RAPIDES", "effort": {"seuil": 1.08, "duree": 5},
 "calme": [{"long": 30, "virage": -35, "eau": 9, "g": "foret", "d": "pre"}, {"long": 30, "virage": 35, …}, {"long": 50, "virage": 0, …}, {"long": 30, "virage": 35, …}, {"long": 30, "virage": -35, …}],
 "force": [{"long": 30, "virage": 35, …}, {"long": 30, "virage": -35, …}, {"long": 50, "virage": 0, "allure": 1.3, …}, {"long": 30, "virage": -35, …}, {"long": 30, "virage": 35, …}]}
```

- **La voie calme fait partie de la ligne**, comme si ses pièces étaient écrites à la suite : sans fourche prise, le circuit est exactement
  celui-là (adversaires, plan, profil, segments, note). **La voie « force »** est une deuxième suite de pièces entre les deux mêmes points.
- **Elle a exactement autant de mètres que la calme** : ses longueurs sont ajustées par le moteur, le moins possible (`resoudreVoie`), pour
  qu'elle arrive au bon endroit. Le plus simple : **les mêmes longueurs que la calme et les virages inverses** (un S d'un côté, son miroir de
  l'autre). Les deux voies tournent d'autant au total (ou une pièce de la voie « force » au virage `"auto"`), et finissent à la même hauteur
  (ou une pièce au `monte: "auto"`). Exemple : la calme descend doucement de 3 m, la voie « force » les perd d'un coup à sa chute.
- **Les deux voies comptent exactement les mêmes vrais mètres** : l'allure du décor de la voie « force » est réglée pour ça (`voies[].allure`,
  entre 0,72 et 1,4, sinon le contrôleur refuse). Un seul record par circuit, et il reste juste ; un segment chronométré vaut pour les deux.
- **Tant que les deux voies se touchent** (une trentaine de mètres après la séparation et avant la jonction : `gA`, `gB`), la voie « force »
  prend la hauteur, la largeur, les rives, l'eau et le revêtement de la calme : les deux rubans sont dans le même plan, sans écume ni marque
  du côté de l'autre voie, et la pointe de l'île sort de l'eau peu à peu. Donc : **ni pente propre, ni grotte, ni pont, ni chute dans ces
  mètres-là** (refusé avec une phrase), et les deux premières et dernières pièces de la calme gardent les rives de la pièce d'avant et d'après.
- Tout le reste est permis dans une voie : rives, surface (un chemin de terre à côté de la route), `allure`, tremplin et chute (`net`), grotte,
  pont, `lieux`, `objets`, `ambiance`. Pas de fourche dans une fourche, pas de raccord, pas de ligne de départ ; une pièce avant, une après.
  Ronflex dans une voie : il y dort, mais ne se réveille que si l'on est sur sa voie.
- **Dans le code** : les mètres de la voie « force » sont rangés à la suite de ceux de la ligne dans tous les tableaux de `PISTE` (indices
  `N`… `M-1`, `PISTE.voies[f].dec + s`). `idx(s)` et `at(s)` suivent **la voie prise** (`VOIES.prise[f]`, celle du joueur) ; pour un autre
  (fantôme, adversaire) ou pour construire : `surVoie(choix, f)`, `surLaVoie(f, …)`. `sLigne(i)` rend le `s` d'un indice (`pres()` peut
  rendre un indice de voie dans `Q.i`). `PISTE.voisin(i, j)` : le mètre à `j` mètres d'un indice, le long de sa voie. `PISTE.VO` (0 hors
  fourche, 2f+1 la calme, 2f+2 la voie « force »), `PISTE.INT` (le côté de l'autre voie), `PISTE.GARDE`. Les rubans (rives, eau, ponts,
  grottes) et le décor sont construits pour la ligne, puis pour chaque voie entre les mêmes `s`. Un objet, un sprite, un événement
  (`tronc`…) connaissent leur voie (`_v`, `vo`).
- **Un circuit sans fourche n'en porte aucune trace** : mêmes tableaux, même décor, même image, même empreinte (contrôlé le 15/11 sur les
  six circuits : signature chiffrée de la piste, du sol et du décor, et maillages construits identiques au bit près).
- Exemple : `contenu/niveaux/fourche.json` (« L'île aux rapides »). Le jeu : `jeu/fourches.js`, voir « Le jeu ».

**Les règles de dessin**, vérifiées par le contrôleur :
- rayon d'un virage > demi-largeur de la piste + 1,5 m (les rives se rétrécissent toutes seules à l'intérieur d'une épingle) ;
- pente adoucie de 30 % au plus ; au-delà, c'est une chute : `net` ;
- la piste ne se croise que si le passage du haut est un `pont` (ou celui du bas un `tunnel`), avec 4,5 m d'écart au moins ;
- la somme des `monte` d'une boucle vaut zéro (ou une pièce `"auto"`).

**Les vrais chiffres ne trichent jamais.** `long` compte des mètres de décor. Le décor défile `allure` fois plus vite que le joueur
n'avance : allure du niveau × allure de la pièce × effet de la pente (ça file en descente, ça peine en côte) × allure de la machine.
La distance, le temps, la cadence et l'allure affichés sont ceux de la machine ; un tour fait toujours le même nombre de vrais mètres.

**Nouveau (12/11)** :

| Réglage | Effet |
|---|---|
| `tunnel` | `true` (roche) ou le nom d'une grotte de la région : `"cristal"`, `"calcaire"`, `"terre"` (galerie de mine), `"glace"`. Deux familles (12/11) : un **tunnel** (roche, mine) est un ouvrage maçonné ; une **caverne** (parois brutes : calcaire, cristal, glace) s'ouvre derrière son entrée en grandes salles (gabarit `CAV` de champ.js, `ampleur` dans la fiche de la grotte), parois à facettes, rives de roche, colonnes |
| `pont` | `true` (pierre), `"bois"`, `"arches"` (grandes arches dorées, lampes) ; avec `"ravin": 10` le sol se creuse dessous et une rivière coule au fond |
| `surface` | aussi les autres eaux de la région : `"marais"`, `"source"` (elle luit), `"lagon"`, `"abysse"`. Les couleurs se fondent d'une eau à l'autre sur ~100 m (`couleursEau`, une seule matière d'eau pour toute la piste) : jamais de trait |
| rive `lac` | (12/11) l'eau s'étend jusqu'à ~45 m de chaque côté (la rive passe sous l'eau, l'eau du large la remplace, mêmes couleurs : `couleursEau`), puis une plage, des roseaux, des arbres ; on y fait un vrai tour (rayon ≥ demi-largeur + 1,5 m, comme partout). Objet `ilot` (`"cote": "c"`, `"e"` : sa distance au milieu, `"r"` : sa taille) ; arbres et Pokémon dessus avec `"haut": 0.9` |
| `pont` au-dessus de la piste | (12/11) le moteur l'allonge tout seul pour que ses culées restent à W + 9 m de l'eau qu'il enjambe |
| saut utile | une impasse : tremplin court `net` (+0,6 m) puis chute `net` (−5,5 m sur 3 m) ; l'objet `barrage` (`"cote": "c"` à la crête, `"chute"`) dessine les tours, la passerelle des vannes et les bajoyers. Exemple : vitrine, « Le barrage » |
| `ambiance` | l'air du lieu : `"sous-bois"`, `"marais"`, `"plage"`, `"volcan"`, `"sommet"` (teinte, brume, particules) |
| `segment` | un nom : ce bout est chronométré à part, avec son record (plusieurs pièces qui se suivent, même nom = un segment) |

À la racine du niveau : `"heure"` (`jour`, `aube`, `matin`, `soir`, `crepuscule`, `nuit`, un nombre, `reelle`, `cycle` + `heure_depart` + `jour_min`),
`"meteo"` (`beau`, `nuages`, `pluie`, `orage`, `brume`, `neige`, `vent`, `variable`), `"lointain": [{"o": "volcan", "cap": 20, "taille": .6}]`
(cap en degrés, 0 = droit devant au départ). Le menu peut imposer l'heure et le temps (gardés sur la machine). Sur un objet : `"flotte": true`
(sur l'eau contre la rive : bateau, ponton ; `e` négatif), `"bouge"` pour un Pokémon (`vol`, `ronde`, `nage`, `saut` : sprites.js).
Modèle complet : `contenu/niveaux/vitrine.json` (la Baie de Carmin).

## Deux activités, deux sortes de circuits : l'eau et la terre (12/11)

Kiki : un circuit de vélo n'est pas « la rivière sans l'eau ». Chaque circuit est de l'une ou de l'autre :
- **eau** (par défaut) : le rameur, sur une rivière ; région `kanto`, rives au-dessus de l'eau, eaux de couleur, roseaux, Pokémon d'eau, la mer au loin.
- **terre** (`"discipline": "terre"`, ou une surface `terre` / `goudron` / `paves`) : vélo et elliptique ; région `kanto-routes` (elle hérite des couleurs de Kanto) : la route est **posée sur le sol** (rives à 3 cm au-dessus d'elle), aucune mer (`ILE` faux : des collines au loin), aucune règle d'eau. Rives : `bas_cote`, `champ`, `sous_bois`, `trottoir` (rue, maisons, réverbères), `talus` (la montagne qui monte), `ravin` (le vide sous la route, glissières), `cendres` ; plus `montagne` pour un tunnel. Revêtements : `terre`, `goudron`, `paves`.

La machine choisie au menu dit l'activité (rameur → eau ; vélo, elliptique → terre) : le menu ne propose que les circuits de cette activité, et chaque activité garde son circuit (`riviere_niveau_eau` / `riviere_niveau_terre`). Un circuit d'eau ne se change jamais en chemin (l'ancien `riviere_surface` et `?surface=` ne servent plus).

Possibilités propres à la terre :
- **un 8** (`"boucle": "huit"`) : la dernière pièce au virage `"auto"` annule les virages des autres ; la piste se croise **à niveau** (un carrefour : `CROIX` dans piste.js, aucun marquage dans le carrefour, le passage du dessus dessiné par-dessus, pas de rive ni de décor sur l'autre route). Le contrôleur accepte un croisement à la même hauteur (moins de 0,8 m d'écart) s'il est franc (plus de 25°) ; sinon un pont 4,5 m plus haut. **(17/11, Kiki)** Le carrefour doit aussi rester à plat (moins de 40 cm d'écart) sur toute la zone où les deux routes se recouvrent, et deux passages qui se recouvrent sans se croiser franchement sont refusés (`verifier`, « se recouvrent ») : le circuit du jour du 16/11 avait une grande descente posée en biais sur la montée du début, 1 à 2 m plus haut, avec des trous. Le générateur tire alors un autre circuit.
- **une montagne au milieu d'une boucle** (`"massif": {"haut": 190, "rayon": 0.82, "cratere": true}`) : un volcan dont on fait le tour, cendre en haut, herbe au pied, un cratère qui rougeoie et fume (`MASSIF` dans champ.js, `construireMassif` dans terrain.js).
- des pentes jusqu'à 10 % (le générateur en met jusqu'à 250 m de montée).

**Le vélo** (`moteur/velo.js`, la monture `cycliste`, demandée par la machine vélo : `monture` dans `MACHINES`) : un vrai vélo en volumes (cadre rouge, roues à cinq bâtons et jante claire, garde-boue avant et arrière, feu arrière, carter de chaîne blanc, pédalier, guidon qui braque, phare allumé la nuit, panier plein en lattes blanches ; **refait le 14/11**, Kiki : « les pneus rentrent dans le cadre, c'est un peu fouillis » : plus rien ne se traverse (la tête de fourche au-dessus du pneu avant, fourche et haubans de chaque côté du pneu : `LARGE`, `PNEU`), plus de fines pièces qui scintillent (rayons, chaîne, panier ajouré) ; ce que cycliste.js attend n'a pas bougé : pédalier en (-.02, .3), selle, poignées, fond du panier, pivot de l'avant en x = .43) et, depuis le 12/11 au soir, **ton dresseur dessus** (voir plus bas), ton Pokémon dans le panier. Roues et pédales selon la vitesse, petit braquet dans les côtes, roue libre en descente rapide (il se ramasse), danseuse au-dessus de 5,5 % (le vélo bascule à chaque coup de pédale), inclinaison réelle dans les virages (vitesse et courbe), cabrage au saut et amorti à la réception, vibrations sur les pavés, penché à l'arrêt. Au sol : ombre tramée (`OMBRE_U`), trace du pneu et poussière sur un chemin. À vélo, la caméra se met de trois-quarts arrière (1,05 m à droite, un peu plus haute, plus près qu'à la nage). Sans capteur de cadence, la cadence affichée est celle des pédales. L'elliptique garde le Pokémon qui court (ou le cycliste, au choix du menu).

**Le vélo de ville refait par un fabricant (29/11, Kiki : « on dirait un prototype » ; prime sur le paragraphe précédent pour la forme du vélo)** : avant, chaque tube était posé à la main et rien ne vérifiait qu'ils se rejoignaient (les haubans s'arrêtaient 1,5 cm derrière le tube de selle et 5 cm sur le côté). Maintenant **`moteur/cadre.js`** (le fabricant, sans dessin, il marche sans navigateur) : une sorte de vélo = quelques mesures dans `SORTES_VELO` (seul `ville` existe ; `forme: "losange"` est prévu pour le VTT et le vélo de course) ; `planVelo(sorte)` en tire les **points de soudure nommés** (`boitier`, `selleHaut`, `douilleBas`, `douilleHaut`, `axeAr`, `axeAv`, `tete`, `tige`…) puis pose chaque pièce sur eux : bases du boîtier à l'axe arrière, haubans droits au large du pneu puis resserrés et **soudés au tube de selle**, vraie douille (70°, déport de fourche 4,5 cm), cadre ouvert à deux tubes courbes (col de cygne), fourche droite puis avancée, pivot, potence, cintre qui revient vers toi. Un plan = des éléments `{f, g, col, …}` (`tube` = des points et un rayon, courbe douce ; `boite`, `selle`, `panier`, `carter`, `gardeBoue`, `sonnette`) rangés par groupe (`cadre`, `avant` qui braque, `pedalier` qui tourne) ; **velo.js ne fait que le dessiner** (`dessinerPieceVelo`, `tubeVelo` : anneaux à facettes sans torsion, bouts fermés ; couleurs `COULEURS_VELO`). Le vélo de ville : selle en cuir à ressorts (coque ronde derrière, rails, deux ressorts à spires de deux tons, chariot sur la tige), carter de chaîne fermé côté droit (plateau, chaîne et pignon cachés : rien ne scintille), frein avant à tambour (levier à droite, un câble le long du fourreau), rétropédalage derrière (bras plat sur la base gauche), panier en **osier** tressé (rangées de deux tons, montants, rebord roulé, deux tiges jusqu'à l'axe avant, une patte vers la potence), phare sous le panier, porte-bagage (rails, lattes, jambes en V jusqu'à l'axe) avec son feu, garde-boue à rebords, catadioptre, béquille repliée le long de la base gauche, sonnette à gauche. **Ce que le dresseur lit n'a pas bougé** (cycliste.js, contenu/montures/dresseur.js) et est aussi dans `VELO.accroches` : dessus de la selle à .955, pédalier en (-.02, .3), manivelle .17, pédales à .135, poignées en (-.08, .99, ±.26) dans le repère de l'avant, pivot x = .43, fond du panier en (.15, .805). L'axe avant est passé de x = .56 à .65 (la vraie géométrie de direction). **Contrôles** : `controlerVelo(plan)` (aussi `window.__veloControle()` dans le jeu) dit tout bout de tube qui ne touche ni un autre tube (son bout dans l'autre, à 4 mm près) ni une pièce, et tout tube qui traverse une roue ou un garde-boue ; un bout volontairement libre se déclare (`libre`, le pied de la béquille ; `piece` : axes, poignées) ; `tests/test_velo.py` (avec node) : rien ne flotte, le contrôle voit bien un tube qui flotte (les anciens haubans), les appuis du dresseur sont les mêmes. Ajouter un vélo : une entrée dans `SORTES_VELO`, puis `construireVelo(sorte)` ; garder les accroches ou les faire lire au dresseur.

**Trois vélos : ville, VTT, vélo de course (29/11, Kiki ; seul le dessin change, jamais les chiffres ni les records)** : `SORTES_VELO` a `ville` (par défaut, `SORTE_VELO_DEFAUT`), `vtt` et `course` ; `planVelo(sorte)` les fabrique tous (une sorte inconnue = la ville ; **le vélo de ville est resté identique au point près**). **Le VTT** (semi-rigide) : cadre `forme: "incline"` (le tube du haut descend vers la selle, gros tube oblique à peine courbé), direction à 67°, `fourche: "suspendue"` (té, plongeurs dorés `or`, fourreaux noirs, joints, arceau devant le pneu, axe traversant), pneus à crampons (`jante.crampons` : un pavé au milieu, deux sur les épaules, en quinconce), freins à disque (`jante.disque` : disque ajouré à gauche des deux roues, étriers noirs, durite du levier gauche le long de la jambe gauche, celle de droite entre dans le cadre), `guidon: "plat"` large (poignées de .29 à .41, bagues, leviers, commande de vitesses, petite lampe), tige de selle télescopique noire à plongeur clair, un plateau noir, 6 bâtons sombres. **Le vélo de course** : cadre `forme: "losange"` fin (tube du haut presque horizontal), direction à 73°, `fourche: "fine"` à la couleur du cadre, `guidon: "course"` (cintre à guidoline blanche : le haut droit, puis il part en avant, plonge et revient en arrière ; cocottes noires et leviers ; les mains sur les cocottes), pneus fins à flancs clairs (`jante.flanc`), **jantes profondes en carbone à trois bâtons plats** (`jante.plats`, `jante.logo` : deux inscriptions blanches qui tournent ; rien ne scintille), freins sur jante (sous la tête de fourche, sur le pont des haubans), double plateau, bidon blanc à bande bleue sur le tube oblique. Les deux : sans panier, garde-boue, porte-bagage, béquille ni carter : la transmission à nu (`transmission` : plateaux `plateau` dans le pédalier qui tourne, une facette sur deux dépasse en dent ; pignon `cassette` à couronnes empilées ; chaîne dessus et dessous ; patte et chape du dérailleur), selle fine (`selleSport` : noire, sur deux rails et un chariot ; dessinée par la même pièce `selle` avec `dos` et `fine`), bases qui s'écartent tout de suite derrière le plateau (le pneu passe). Les roues viennent du plan (`roueVelo(couleurs, R)` lit `R.roue`, `R.pneu`, `R.jante` = {haut du pneu, creux de la jante, largeur de la jante × pneu, bâtons, rayon des bâtons, plats, moyeu, crampons, disque, flanc, jante, logo}) ; les roues tournent à leur rayon (`VELO.rayon`). Couleurs en plus dans `COULEURS_VELO` : `or`, `grip`, `carbone`, `chaine`, `bidon`, `bleu`, `flanc` ; le cadre reste `cadre` (rouge) comme en ville.

**Les points d'appui de chaque vélo (`VELO.accroches`, lus par le dresseur)** : `sorte` ; `selle` [-.22, .955] (dessus de la selle), `pedalier` [-.02, .30], `manivelle` .17, `pedale` .135 et `pivot` .43 sont **les mêmes sur les trois vélos** (le même dresseur, les mêmes jambes ; `avantVers` de cycliste.js garde le pivot en dur) ; `poignees` [x, y, z] dans le repère de l'avant (x moins le pivot), là où se posent les mains : ville [-.08, .99, .26], VTT [0, .945, .35] (plus bas, plus loin, plus large), course [.08, .925, .205] (sur les cocottes : bas, loin, serré) ; `panier` (fond du panier, repère de l'avant) : ville [.15, .805], `null` ailleurs ; `roue`, `axeAr`, `axeAv` ; **`posture`** = comment se tenir sur ce vélo : `dos` = le buste penché vers l'avant depuis la verticale, en degrés (ville 14, VTT 34, course 50) ; `coudes` = la flexion des coudes en degrés, 0 = bras tendus (ville 18, VTT 50 : en attaque, course 28) ; `ecart` = de 0 à 1, les coudes vers l'extérieur (ville .35, VTT .85, course .15) ; `tete` = la tête relevée pour regarder la route, en degrés, elle compense le dos (ville 0, VTT 16, course 30) ; `mains` = la hauteur des mains au-dessus du dessus de la selle, en m (= `poignees[1] - selle[1]` : ville .035, VTT -.01, course -.03). Les valeurs de la ville = la pose d'aujourd'hui. `compagnon` = où est ton Pokémon : ville `{ou: "panier"}` ; VTT `{ou: "cote", avance: .6, ecart: -1.1}` ; course `{ou: "cote", avance: 1.4, ecart: -1}`.

**Ton Pokémon sans panier** (`animerCompagnonVelo` de velo.js, à la place d'`animerPanier` : dans le panier en ville) : au VTT et au vélo de course, il **court à côté de toi, à sa vraie taille**, comme en « Tout en pixels » (`poserCompagnonACote` : `avance` mètres devant, `ecart` mètres de côté, + = à droite ; il saute de joie à chaque tour) : au VTT un peu devant à ta gauche, comme un chien qui suit la balade ; au vélo de course plus loin devant, comme un lièvre qui te donne le rythme. Pourquoi pas un petit sac ou le guidon : il n'y aurait la place que pour un tout petit Pokémon (la règle : chacun à sa vraie taille), et de dos on ne le verrait pas. Le fantôme : son Pokémon court à côté de lui, de l'autre côté (`fantome.js`). (La planche du dresseur, `drPlanche` de dresseur.js, appelle encore `animerPanier` : au VTT et au vélo de course le Pokémon y flotte où serait le panier ; seulement avec `?essais=1`.)

**Choisir son vélo** : menu de la machine vélo → Compagnon → « Ton vélo » (Vélo de ville, VTT, Vélo de course), gardé sur l'appareil (`riviere_velo`) ; `?velo=ville|vtt|course` pour essayer (`sorteVelo`). `changerVelo(sorte)` refait le vélo tout de suite, sans recharger : l'ancien groupe est retiré, la lumière du phare gardée, le dresseur (dresseur.js : `DR.m.parent !== VELO.g`) et le fantôme (`FANTOME_VELO` remis à zéro) se refont d'eux-mêmes. Un même record pour les trois vélos (seul le dessin change). Contrôles : `tests/test_velo.py` contrôle les trois (rien ne flotte, rien ne traverse une roue ; mêmes selle, pédalier et pivot ; posture complète ; pas de panier au VTT ni au vélo de course).

**Le cycliste** (`moteur/cycliste.js`, 12/11, Kiki : « un Pokémon sur un vélo, ça ne va pas ; un vrai effet waouh ») : ton dresseur en volumes, dans le style du monde (couleurs unies, lumière en paliers, contour), proportions de jeu Pokémon (grosse tête, casquette blanche devant frappée d'une Poké Ball, veste à col blanc, sac à dos jaune à Poké Ball et sac de couchage roulé, pantalon à revers, baskets à semelle blanche, gants). **Aux couleurs de ta carte du dresseur** (`D.dresseur` = peau, casquette, veste, pantalon, donnés par l'appli ; mêmes palettes que `pokemon_ui.html`, `TENUES` ; le sac devient bleu si la veste est jaune ou orange ; `?tenue=Mate,Bleu,Vert,Noir` pour essayer). 18 volumes, ~4 400 triangles avec le vélo. **Articulé** : chaque membre est un volume rigide (`membre`), posé à chaque image par cinématique inverse à deux os (`deuxOs`) dans le repère du vélo : pieds sur les pédales (la cheville joue), mains aux poignées (qui braquent), bassin qui roule à chaque coup. Il vit : danseuse dans les côtes (debout, au-dessus du guidon, contre la bascule du vélo), ramassé en descente rapide (pédales mises à plat par velo.js), regard dans le virage et tête plus droite que le vélo, soulevé au saut et amorti à la réception, sac qui tressaute (un ressort) ; **à l'arrêt** il glisse de la selle, pose le pied droit à terre (le vélo penche à droite, la pédale gauche remonte prête à repartir) et regarde tour à tour son Pokémon et la caméra. **Ton Pokémon dans le panier** (`animerPanier`, le sprite du nageur à 40 cm) : il regarde la route, se retourne vers toi de temps en temps et à l'arrêt, saute de joie à fond de train et à chaque tour. **La vitrine** (`VITRINE` dans camera.js) : au menu, la caméra tourne lentement autour de vous deux (de trois-quarts face à profil ; sur une tablette, plus loin et à gauche du panneau) ; au départ, elle glisse derrière lui en 2 à 3 s, en tournant autour. `?vitrine=1` la garde pendant la course (pour regarder le cycliste de près). **Le fantôme à vélo** (`copierCycliste`) : une copie translucide du vélo et du cycliste, qui reprend ta pose, son Pokémon dans son panier. Refusés avant : le Pokémon assis sur la selle (Kiki).

**Le dresseur à facettes, avec sa garde-robe** (`moteur/cycliste.js`, 14/11, Kiki : « on arrête le style pixel, le même style low poly que le vélo ; un personnage évolutif, auquel on pourra changer les vêtements, les accessoires » ; prime sur ce qui est dit plus haut de la casquette, du sac et de la tenue) : le rendu en pixels (`pixel.js`, le menu « En pixels / En volumes », `riviere_dresseur_rendu`, `?dresseur=`) est **retiré**. Le dresseur est fait de volumes à facettes (une couleur par facette, comme le vélo et les arbres : `fuseau` et `boule3` à plat par défaut, `anneaux` pour un tronc ou un membre qui s'affine, `meche` pour une pyramide à 4 pans). Il a du caractère : grands yeux en amande avec reflet, sourcils, joues roses, petit nez, sourire, frange en mèches et pointes rabattues vers l'arrière (on le voit surtout de dos), mains fermées sur les poignées avec le pouce. **Assis SUR la selle** : `ASSISE` = 1,035 (le dessus de la selle est à 0,955 ; avant, le bassin à 1,0 enfonçait les fesses dans la selle), aussi quand il se ramasse en descente. **La garde-robe** : `CORPS` = le corps nu, toujours le même ; `GARDE_ROBE` = emplacement → habit → ce qu'il dessine sur chaque membre (`torse`, `tete`, `dos`, `bras`, `avantBras`, `cuisse`, `tibia`, `pied`, `patin` ; mêmes repères que le corps) et ce qu'il `cache` du corps (sinon les facettes du corps passeraient au travers : `tronc`, `bassin`, `cuisse`, `tibia`, `pied` ; `dessus` = le haut des cheveux sous un chapeau). **Tenue de base** (`TENUE_BASE`) : cheveux `pointes`, haut `tshirt` (couleur de la veste, col, bords des manches et bande à la couleur d'accent), bas `pantalon` (ceinture, revers), chaussures `baskets` (couleur d'accent, semelle blanche, chaussette), poignets `bracelets` ; sans casquette ni sac. Déjà dans la garde-robe : `short`, `casquette` et `sac` (ceux de la première version). Couleur d'accent = la casquette de ta carte (blanc si elle est de la couleur du haut). Ajouter un habit = une entrée dans `GARDE_ROBE` ; le porter : `D.dresseur.habits` (une liste de noms, `sans-<emplacement>` pour l'enlever ; pas encore envoyé par l'appli) ou `?habits=casquette,sac,short` pour essayer. Le fantôme (copie du groupe) et les rollers suivent tout seuls.

**Le dresseur d'un seul tenant** (`contenu/montures/dresseur.js`, 29/11 lot 0, **30/11 lot 2 : c'est LE dresseur du vélo 3D** ; prime sur les deux paragraphes précédents pour ce qu'on voit : le dresseur à facettes de cycliste.js n'est plus construit, ses outils servent encore : `tenue()`, `orienter`, `deuxOs`, `avantVers`, `ASSISE`, `animerPanier`, `copierCycliste`). Kiki (29/11) : le dresseur à facettes « horrible, terrifiant » de face. Un corps d'une seule peau posée sur 12 os (`DR_OS` : torse, tête, cuisses, tibias, pieds, bras, avant-bras) ; chaque sommet suit un os, ou deux en douceur autour d'un genou, d'un coude, de la hanche, de l'épaule et du cou (`P.inf`) ; la peau est recalculée à chaque image (`drPeau`, une normale par triangle, sauf le visage lisse) ; repos = un coup de pédale ordinaire (`drConstruire`). Visage en pixel art posé sur la tête (grilles `yeux` / `ferme` de la version, il cligne), mèches en cônes courbés (`drMeche`). La pose (`drPose`) est celle de cycliste.js aux longueurs de la version : pieds sur les pédales, mains au guidon, danseuse, ramassé, saut, **à l'arrêt** pied à terre, il regarde son Pokémon puis la caméra. Couleurs : la carte du dresseur (`tenue()`). **Trois versions** (`DR_VERSIONS`) : A petit héros, **B entre les deux (choisie par Kiki le 29/11, par défaut)**, C sportif. **Les épaules (30/11, Kiki : « elles remontent beaucoup »)** : `epauleY` .415 → .375 et `epauleX` .158 → .142 pour B (A et C baissés pareil), haut du buste arrondi (anneaux à partir de `V.cou - .15`, plus de grand anneau carré à .35), manches plus fines en haut (rien derrière l'épaule au-delà de 3 cm), qui suivent davantage le dos (poids vers le torse jusqu'à .7). **Où il se montre** : partout où l'on voit le vélo 3D, mode « Tout en 3D » (`?cycliste=3d`) : course, menu, film de fin, à l'arrêt ; branché sur `cyclisteSurVelo` (velo.js l'appelle avant le dresseur à facettes ; en `mixte`, le dresseur en pixels comme avant). **Le fantôme** : `copierCycliste` clone le vélo avec ses enfants ; la copie du dresseur partage la même géométrie, donc reprend la pose sans rien de plus ; `drConstruire` (à la première image, ou quand on change de version) jette le fantôme pour qu'il soit recloné avec ce dresseur-ci. **Pour essayer** : `?dresseur=A|B|C` (aussi sur le vélo 3D même si le réglage est « Tout en pixels ») ou `?essais=1` : boutons A, B, C et « Planche » en jeu (dos, trois-quarts, côté, face, visage, à l'arrêt ; aussi `drPlanche()` dans la console) ; `?regard=180` : caméra fixe autour du vélo (0 = de dos, `&recul=`, `&hauteur=`). Sans dessin (contrôles avec node), rien n'est branché (`dr3`).

**Le dresseur vivant (lot 3, 29/11)** (`contenu/montures/dresseur.js`) : ce qui bouge sans os est calculé une fois par sommet (`drSouple` : `kd` = 1 buste, 2 mèche, 3 bas du t-shirt ; `d` gonflement, `hm`/`ph` ourlet, `fl` souplesse d'une mèche 0 à la racine 1 au bout, posée par `drMeche` via `P.flex`, `rd` direction hors du crâne) puis appliqué dans `drPeau(t)` avant les os. `drVie` : l'effort (`DR.effort`, 0 à 1,6), le souffle (14 à 48 respirations par minute, 4 à 11 mm), la fête (`S.fete` = {n, record} posé par `passerLaLigne` de jeu.js : 2,3 s, 3,8 s sur un record ; jamais en danseuse ni à l'arrêt), le visage (`DR.visage` : 1 normal, 2 clignement, 3 effort, 4 joie, 5 sourire ; chaque expression = un groupe de pixels caché ou montré ; une version sans grille `effort`/`joie`/`sourire` garde le visage normal). `drCheveux` : un ressort dans le repère de la tête (vitesse de la tête = le vent, son accélération = le balancement), mesuré au vrai temps (le jeu borne dt à 0,05 s), remis au calme après un saut de caméra. Appuis : `drAppuis()` lit `VELO.accroches` (selle, pedalier, manivelle, pedale, poignees ; pivot = `VELO.avant.position.x`) et `posture` {dos en degrés depuis la verticale (ville 14), ecart des coudes 0-1 (.35), tete relevée en degrés (0)} ; sans eux, le vélo de ville, au bit près. Planche : `drPlanche()` montre aussi Effort, Joie, Sourire, Un tour, Record.

Exemples : `terre-ville.json` (« Céladopole, la ville et les bois ») et `col-ventoux.json` (« Le Ventoux, la forêt »). (`terre-volcan` et `terre-huit` ont été retirés le 17/11.)

## Créer un circuit sans écrire de fichier : l'éditeur et le générateur
**L'écran de l'éditeur a été refait le 17/11 (Kiki : « une usine à gaz »)** : un accueil (« Générer » : longueur, virages, relief, forme en boutons,
ce qu'on veut y voir en tuiles, un gros bouton ; « Le dessiner » : de zéro, son brouillon, ou la copie d'un circuit du jeu ; « Mes circuits »), puis
l'atelier (le plan en grand ; toucher le plan ou le profil choisit une pièce ; seulement l'essentiel de la pièce, « + Ajouter une pièce », le reste
replié ; « ▶ Essayer » en grand en haut ; « Garder sans l'essayer » en petit en bas). L'activité est celle de la machine du menu. Ce qui suit
décrit les possibilités, toutes encore là.
**Générer, retours du 17/11 au soir (Kiki)** : la longueur au curseur, par crans (`PAS_KM` : 1 à 8 km pour une boucle ou un 8, jusqu'à 50 km de A à
B, construits au fil de la route) ; l'effort suit la longueur (`effortDe` : complet jusqu'à 4 km, 3 tirages jusqu'à 8, au-delà 1 ou 2 tirages sans
habiller les rives ni contrôler tout le sol : 2 min 15 sinon pour 20 km) ; **jamais d'échec sec** (`genererSouple`) : en cas d'échec, le 8 devient
une boucle, un cran de virages en moins, puis les éléments les plus durs sont retirés un à un, et on dit ce qui a changé ; au-delà de 6 km de A à B,
pas de fourche (elle empêche la construction par tronçons). Dans le générateur : la forme « ouvert » suffit (`boucle: false` déduit) ; **un 8 ne
raccourcit jamais une pièce courte** (rampes d'un pont, 18 m : la fermeture du 8 les faisait passer sous 20 m, d'où « pas de circuit trouvé » ; elles
sont `fixe`, et le restent dans le circuit gardé) ; **de A à B, le cap reste à moins de 75° de celui du départ** et sans épingle (le col monte sans
lacet) : la route ne repasse jamais sur elle-même (20 et 50 km trouvés du premier tirage) ; **plus de longues lignes droites tirées à la règle**
(`onduler` : un bout libre de plus de 140 m presque droit devient deux virages doux opposés ; le retour déplié fait des S doux) : la plus longue
portion presque droite passe de 200-540 m à 0-150 m, notes égales.

Au menu : Circuit → « Créer ou modifier un circuit » (`jeu/editeur.js`). Plan vu du ciel et profil redessinés à chaque retouche par le vrai
code de la piste, contrôleur en direct, pièces à régler au curseur, modules tout faits à ajouter, objets à poser, repères lointains.
« Essayer » joue le brouillon, « Garder » le range sur la machine (`riviere_circuits`, il apparaît au menu), « Exporter » donne son texte
(à donner à Claude pour qu'il devienne un fichier du jeu) ; sur le serveur d'essai du PC, « Écrire dans le jeu » crée le fichier.
Onglet « Générer » (`jeu/generateur.js`, `genererCircuit`) : longueur, relief, boucle ou A→B, eau ou terre, et des cases (port, village, lac,
sous-bois, marais, plage, cascade, grotte, pont sur un ravin, Ronflex, **une fourche** : modules `fourche` (une île, le bras tranquille ou
les rapides et leur chute) et `fourche_t` (la route ou un chemin de terre à bosses)). Il assemble des **modules** (`MODULES`), fait construire chaque tirage par le
moteur, jette ceux qui ne tiennent pas debout et garde **le mieux noté** (15/11, étape 4 du plan). Mêmes options, même circuit, sur toutes les
machines : la recherche compte ses tirages (`tirages` : 8 valables par défaut), jamais le temps. Ajouter un module = une entrée.

**La note d'un circuit** (`jeu/note.js`, `noterCircuit(P, niveau, biome, tourVrai)`) : sur 100, elle juge la construction, pas la beauté.
| Critère | Poids | Ce qu'il mesure |
|---|---|---|
| Rythme | 30 | la part du tour passée dans un paysage qu'on voit depuis plus de 45 s (Kiki : un changement toutes les 20 à 40 s à son allure) |
| Variété | 20 | le nombre de paysages différents, aucun qui écrase les autres |
| Contrastes | 10 | la force des changements : ouvert ou fermé, clair ou sombre, ville ou nature |
| Repères | 15 | village, grotte, pont, lac, phare, cascade… et les repères au loin ; pas de long trou entre deux |
| Moments forts | 15 | saut, chute, remontée, rapides, pont, grotte, sprint chronométré ; répartis sur le tour |
| Relief | 5 | du dénivelé, sans côte interminable (90 s sur l'eau, 5 min à vélo) |
| Lignes droites | 5 | la part du tour passée tout droit depuis plus de 30 s |

Un « paysage » = des pièces qui se suivent et se ressemblent : familles des deux rives (`FAMILLES` : une rive inconnue est devinée d'après son
profil), ouverture (parois, arbres, largeur), lumière (grotte, sous-bois), ville, eau, pont. Temps comptés à 3,3 m/s sur l'eau et 5,5 m/s sur
la terre (`RYTHME`). Elle rend la note, chaque critère avec sa phrase, et `sequences`, `reperes`, `forts` (pour une frise). Régler la note =
les tables en tête du fichier. L'éditeur l'affiche à chaque retouche (sous le plan, et en détail dans l'onglet « Générer »).

**Ce que le générateur fait d'un tirage qui tient debout** : `deplierRetour` (le raccord d'une boucle, souvent 300 à 500 m d'un seul paysage,
devient de vraies pièces d'une centaine de mètres ; un petit raccord referme la boucle), `habiller` (les rives des bouts ordinaires sont
rechoisies une à une dans `HABITS` tant que la note monte : les rives ne changent pas le tracé, on renote seulement), puis, pour les mieux
notés, `solNiveau` (le sol construit par le vrai `champ.js` et parcouru par `scannerSol`, le même balayage que les tests : un tirage dont le sol
a une marche est écarté, après un essai sans falaises). Si aucun des 5 premiers n'a un sol propre, il rend le mieux noté avec `sol.ok` faux,
et l'éditeur le dit. Options d'essai : `habiller: false`, `deplier: false`, `sol: false`.

**Sans navigateur** (`page.generateur(options)`, `page.controle(circuit=…)`, avec node) :
`python riviere/outils/generer.py --km 2 --avec lac,grotte,pont --graine 3` (bilan et note), `--json` (le texte du circuit), `--ecrire <nom>`
(le range dans `contenu/niveaux/`, seulement si le contrôle complet du moteur ne trouve aucun défaut), `--notes [circuit]` (la note des
circuits du jeu, du mieux au moins bien noté). Le circuit obtenu est le même que dans le navigateur avec les mêmes options.
Pour **le voir** sans le parcourir : `python riviere/outils/planche.py <nom>` (voir « Vérifier sans Kiki »).

## Une vraie route (16/11, étape 8 du plan, lots 1 à 3)

**Un fichier GPX devient un circuit normal** (`outils/gpx.py`) : tracé et pentes à l'échelle 1:1, sur la terre (vélo, marcheur elliptique).
`python riviere/outils/gpx.py route.gpx --id col-essai --nom "Le col" [--relief] --ecrire` (bilan sans `--ecrire`).
- **Ce qui est gardé : la forme** (longueurs, virages, montées), jamais une coordonnée ; le GPX reste hors du dépôt (il peut trahir un domicile).
  `--relief` demande l'altitude de chaque côté de la route à api.opentopodata.org (les coordonnées partent chez ce service : seulement si on le
  veut) : talus du côté qui monte, ravin de l'autre, dès 7 m d'écart sur 70 m ; sinon des bois et des bas-côtés par blocs de ~400 m.
- **Jamais raccourcie** : `--km 5` si on ne dit rien, 60 au plus (`--km 60` = tout le GPX) ; sans `--depuis`, l'outil prend les `--km` les
  plus durs. Au-delà de 6 km, le jeu construit le monde par tronçons (plus bas) : la longueur ne coûte plus rien au chargement. Le GPS tremble : tracé lissé (`--lisse` 6 m), altitude lissée (`--lisse-alt`, 25 m ; 35 pour un relief SRTM).
  Un virage plus serré que `--rayon` (9 m) est étalé sur ses voisins : la route tourne d'autant, plus en douceur.
- **Le niveau** : pièces de 5 à 120 m (tant que virage et pente restent réguliers), `"allurePente": false` (un mètre de route = un vrai mètre,
  côte ou pas : `TOUR_VRAI` = la vraie longueur ; au marcheur elliptique, la côte freine quand même le décor : `allureVue` lit alors `PENTE`),
  `"route"` (km, dénivelé, pente), la ligne au départ, une **borne à chaque kilomètre** (`borne_km` : « SOMMET 3 KM », la pente du kilomètre
  qui vient, tête verte, jaune, rouge ou noire dès 10 %), le kilomètre le plus dur en segment, l'**arche d'arrivée** (`arche_arrivee`,
  « SOMMET »). Un parcours ouvert : l'arrivée annonce le temps, puis on repart du début (comme avant).
- Exemple : `contenu/niveaux/col-ventoux.json` (« Le Ventoux, la forêt » : 5 km, +488 m, 9,8 % de moyenne ; tracé © les contributeurs
  d'OpenStreetMap, par brouter.de). Sa note est basse (21) : elle juge un circuit inventé (rythme, repères), pas une vraie route.
- **Le moteur, pour les grandes routes** : les carreaux du sol à plus de `VU_LOIN` (440 m, outils.js) de toute la piste ne sont ni calculés ni
  dessinés (terrain.js) ; au-delà de 3 km de piste, les carreaux à plus de 160 m ont des mailles quatre fois plus grandes. Le contrôle du sol
  (`scannerSol`) ne regarde que ce qu'on peut voir et accepte des hauteurs jusqu'au point haut de la piste + 200 m. Budgets des tests : ceux
  d'un circuit de 2 km, par tranche de 2 km. **Poids mesuré** (5 km) : ~1,25 million de triangles en tout (sol 515 000, décor 484 000),
  13 s de construction dans Chrome sans carte graphique (4,5 s pour kanto-1km) : à mesurer sur la tablette ; le téléphone risque de peiner.

### Le décor d'après la carte (`outils/osm.py`, 17/11, lot 4)

`python riviere/outils/gpx.py route.gpx --id col --nom "Le col" --km 60 --osm carte.json --ecrire` : la route, et son décor d'après OpenStreetMap.
- **La carte** : si `carte.json` n'existe pas, l'outil demande à overpass-api.de (gratuit) le rectangle autour de la route et l'y garde. Ce fichier
  contient des coordonnées : **toujours HORS du dépôt** (avec le GPX). Le niveau, lui, n'en a aucune.
- **Repérer par rapport à la route** (`Repere`) : pour chaque chose, le mètre de la route le plus proche, le côté, l'écart au bord, et l'angle par rapport
  à la route (`angle_route` : façade vers la route, ±45° au plus). Le tracé peut être lissé et un virage élargi : le décor suit.
- **Les bords** (`bords`, `boucher`, `lisser_bords`) : tous les 10 m, de chaque côté, la sorte de terrain la plus présente à 10, 22 et 38 m (forêt,
  garrigue, vignes, verger, pré, roche, village), et la forêt au loin (75 à 150 m) ; village = une zone habitée ou 4 bâtiments à moins de 40 m (jamais
  sur la roche) ; un trou de la carte prend ce qu'on voyait avant (3 km au plus) ; jamais un bloc de moins de 150 m. Correspondance : `BORD`
  (forêt → `sous_bois`, roche → `pierrier`…), « _bois » en plus si la forêt est derrière.
- **Les objets, posés exactement par le niveau** : bâtiments (`batiments` : maison à sa taille, `varie` pour les couleurs ; entrepôt si grand et bas ;
  immeuble dès 3 étages ; boutique ; chapelle pour une église ; les plus grands d'abord, jamais l'un dans l'autre, jamais sur la route), arbres isolés,
  rangées d'arbres et haies, piscines, tours et antennes (avant les bâtiments). Au mètre et au degré près (le niveau reste léger).
- **La région** `kanto-reel` (hérite de kanto-routes) : les bords de la carte et leurs règles (`regles_plus` : rangs de vigne, cerisiers et pommiers,
  buissons de garrigue, cailloux du pierrier, Pokémon de chaque bord) ; aucune maison ni rue au hasard : les maisons sont celles de la carte.
  Les essences : plus de pins, pas de cerisier rose en forêt (`"cerisier": 0` : les listes héritées se complètent).
- **Les recettes** (`contenu/objets/kanto-reel.js`) : `chapelle`, `piscine`, `tour_relais` (`mat: true` : une antenne seule), `vignes` (une parcelle :
  terre ocre, 6 rangs perpendiculaires à la route, ceps, touffes rondes, fil de fer, piquets ; `simple: true` au loin : quatre touffes par rang).
- Le menu cite « © les contributeurs d'OpenStreetMap » pour tout circuit qui a `"route"` (`"osm": true` : tracé et décor).
- Jamais rien au bout de la route (`au_bout` : ce qui est derrière le départ ou après l'arrivée), jamais un bâtiment sur la route (`dehors` : ses coins
  à 1 m du bord, toit compris, sinon écarté de la route, 8 m au plus). Une boîte aux lettres seulement devant une vraie maison proche.
- Les bornes de col (`borne_km`) : `"face": "arrivant"` (lisibles en arrivant), texte à 80 pixels par mètre (`K.etiquette(F, texte, x, y, z, l, h, res)`,
  28 par défaut).
- Exemple : `ventoux` (« Le Ventoux en entier », caché du menu). Comparer : `outils/captures.py compare --niveau ventoux`.

### Les longues routes : le monde par tronçons (`moteur/troncons.js`, 16/11, lot 3)

Un circuit de 2 km est construit d'un bloc au chargement. Une route de 20 km ne peut pas l'être (une minute de calcul, des millions de
triangles) : elle est construite **autour de soi**, et effacée derrière. La piste, elle, est toujours calculée en entier (elle est légère).
- **Quand** : `TRONCONS` (piste.js) = un parcours ouvert, sans fourche, de plus de 6 km ; ou `"troncons": true` dans le niveau (`false` pour
  l'interdire) ; ou `?troncons=1` / `?troncons=0` dans l'adresse, pour comparer. **Jamais une boucle ni un circuit à fourche** : ceux-là
  restent d'un bloc, comme toujours (mêmes fonctions : `construireTerrain`, `construireRives`, `construirePiste`, `construireDecor`).
- **Quoi** : trois sortes de tâches. « s » : un carré de sol de 60 m, sur un quadrillage fixe du monde (`trSol`, le même calcul que le
  terrain d'un bloc : `celluleSol`, `sommetSol` de terrain.js) ; « b » : 48 m de piste, ses rives et son ruban (`fabriqueRives`,
  `fabriquePiste`) ; « d » : le décor des mêmes 48 m (`poserDecorPas(Z)` de decor.js : les mêmes règles, limitées au tronçon `Z`).
  Les ponts, les tunnels, le lointain restent construits d'un bloc.
- **Où** : tout ce qui est à moins de 470 m de la caméra (la brume est pleine à 400 m : on ne voit rien arriver), effacé au-delà de 560 m.
  Si la machine peine et que le jeu réduit la vue (`porter`), ces rayons suivent. `?rayon=700` : un autre rayon (pour une vue du ciel).
- **Sans à-coup** : chaque construction est une `function*` qui rend la main toutes les 1 à 2 ms (`yield`) ; `tronconsMaj()` (appelée par
  `boucle` après la caméra) n'y passe qu'un cinquième du temps de l'image (3 ms à 60 images/s, 12 ms au menu, davantage si quelque chose
  manque là où l'on voit). Seul ce qui manque à moins de 150 m est fait d'un coup : un départ, l'arrivée qui ramène au début, un plan du
  film, `__aller(s)`. `tronconsMaj(true)` finit tout (c'est ce que fait `__image()`).
- **Toujours le même monde** : le sol vient du champ (une fonction du lieu) ; le décor d'un tronçon a son propre hasard (la graine du
  niveau et son numéro : `zoneTroncon`). Pour que deux voisins ne posent rien l'un dans l'autre, les tronçons pairs se décorent seuls,
  les impairs attendent leurs deux voisins et évitent ce qu'ils ont posé. Refait dans un autre ordre, un tronçon est identique (contrôlé).
  Le décor d'une route par tronçons n'est donc pas, arbre pour arbre, celui de la même route construite d'un bloc : mêmes règles, autres tirages.
- **Ce qui suit les tronçons** : les ombres portées (`ombrePour`), les forêts en masse (leur part du plafond d'arbres : celle d'un circuit de
  2 km), les lueurs (`refaireHalos`), les Pokémon et les habitants (`ajouterPublic`, `retirerPublic`), les bornes et leurs textes.
  **Pas encore** : les rencontres (Ronflex) sur une route par tronçons ; `?vue=haut` ne montre que ce qui est construit autour de sa caméra.
- **Mesuré** (16/11, Chrome sans carte graphique, ce PC) : « Le Ventoux en entier » (21,6 km) est prêt en ~1 s (le reste du disque pendant le
  menu, ~1,5 s de calcul en tout) ; « Le Ventoux, la forêt » (5 km) : 0,7 s par tronçons, 10,8 s d'un bloc. En route : 4 à 7 ms au pire par
  image pour construire, ~230 000 triangles et ~350 maillages en mémoire, stables. `window.__troncons()` : tâches faites, en attente,
  effacées, triangles, pire image, `retard` (le nombre de fois où il a fallu forcer).
- **Le contrôle sans dessin** (`controle.js`, `decorParTroncons`) pose le décor comme le jeu, sur un kilomètre sur cinq : `troncons` dans le
  bilan (`faits`, `fenetre` = les triangles du kilomètre le plus chargé, `ordre`, `chevauchements`). Tests : `Troncons` dans `tests/test_riviere.py`.
- Exemple : `contenu/niveaux/ventoux.json` (« Le Ventoux en entier », depuis Bédoin : 21,6 km, +1 595 m, 7,4 % ; même tracé que la forêt).

**Le home trainer** (`jeu/capteurs.js`) : `brancher(app)` s'abonne à tout ce que l'appareil sait dire (vrai ou faux) ; un appareil qui décroche
est rebranché tout seul (`perdu` : 6 essais en ~40 s, « HOME TRAINER DÉCROCHÉ… », puis « RELIÉ ») ; les commandes passent l'une après l'autre
(`ecrireCtrl`). **La pente envoyée** (`penteTrainer`) : la moyenne des 8 mètres qui viennent × la **dureté des pentes** (menu vélo, Réglages →
Capteur Bluetooth : 0, 25, 50, 75, 100 %, gardée `riviere_difficulte`, 50 % par défaut), descentes à moitié, entre −8 et +20 %, par crans de
0,1 %, au plus une fois par seconde. La vitesse du jeu suit la vraie pente (la physique), seule la résistance dépend de la dureté.
**Le faux home trainer** (`fauxHomeTrainer`, bouton du menu ou `?faux_trainer=220` = ses watts) : une mesure par seconde, il reçoit la pente,
pousse plus fort en côte, `window.__faux` (commandes reçues, `couper()`, `refuse`). **Une séance faite avec lui ne compte jamais**
(`vitesseCapteur` : `BT.faux`). Vérifié avec lui (16/11) : pente juste à 50 et 100 %, séance non gardable, rebranchement, abandon après 6 refus.
**Jamais essayé avec un vrai home trainer.**

## Un vrai plan d'eau : le lac d'Allier à Vichy (18/11, Kiki)

Kiki fait du vrai kayak et du paddle sur le lac d'Allier : il veut ramer chez lui sur le même parcours, **le plus fidèle possible**.
`python riviere/outils/plan_eau.py TRACE.json CARTE.json --id vichy-lac --nom "Le lac d'Allier, Vichy" --ecrire`
- **Le tracé** (`TRACE.json` : origine + un point par mètre, en mètres) et **la carte** (`CARTE.json`, la réponse d'Overpass) restent HORS du dépôt
  (`riviere/outils/cartes/`, ignoré par git, avec les scripts qui ont tracé le parcours : `vichy-trace/`). Le niveau n'a aucune coordonnée.
- **Le parcours de Kiki** (sa carte annotée du 18/11) : départ du petit ponton de la rive de Bellerive, juste en amont du pont ; on longe cette rive
  à ~25 m de la berge jusqu'au coude ; le tour de la petite île (la 2e du coude, dans le sens des aiguilles d'une montre) ; retour par le petit chenal
  entre la grande île et la rive est, puis la rive de Vichy (le club d'aviron et son grand ponton, la plage des Célestins) ; **arrivée sous le pont
  Jacques Chirac**. 4,0 km, parcours ouvert. La Rotonde est en aval du pont : hors du parcours.
- **Le moteur et les grands lacs** : `"rivage": {"pas": 10, "g": [...], "d": [...]}` dans le niveau = tous les 10 m, de chaque côté, la largeur d'eau
  libre entre le bord de la piste et la vraie berge (jusqu'à 300 m : la berge d'en face, une île). `champ.js` (`RECUL`, `hRive`) : la rive (son
  profil, ses sols) commence là, devant c'est le fond du lac (`FOND_LAC`) ; au loin, l'eau tant qu'on est sur le lac, sinon la ville presque plate ;
  plus de points pour les profils (`NE`, `E_MAX`). `decor.js` : les bandes des règles se comptent depuis la vraie berge (les objets posés par le
  niveau gardent leur écart vrai, depuis la piste). `surfaces.js` : l'eau du large à 3,5 cm sous la piste (sinon un trait sombre le long du couloir).
  `piste.js` : sur un grand lac, la piste peut recroiser son propre passage (le tour d'une île) : un croisement sur la même eau est accepté.
  **Sans `"rivage"`, rien ne change** (tout est derrière `RECUL`, qui vaut `null`).
- **La région** `vichy` (hérite de Kanto) : rives `promenade` (perré de pierre, l'allée des promeneurs et des cyclistes, grands arbres en
  alignement, réverbères, bancs, pelouses), `berge` (herbe, saules au bord de l'eau, l'allée en retrait), `berge_ile`, `plage_lac` (sable,
  parasols). L'outil choisit : une île, une plage (trouvées sur la carte), sinon la rive droite (`--rive-droite`, Vichy : promenade) ou la rive
  gauche (`--rive-gauche`, Bellerive : berge) au sens de l'eau qui coule.
- **Les repères** (`contenu/objets/vichy.js`, premier jet en volumes simples, à refaire d'après les photos de Kiki) : `pont_route` (le grand
  pont : tablier, trottoirs, garde-corps, réverbères, piles hors du couloir ; `debut`, `fin` le long de son axe depuis le point où l'on passe
  dessous), `club_aviron` (hangar à bateaux, étage vitré, bandeau bleu, mât), `ponton_aviron` (le grand ponton flottant et ses skiffs),
  `skiffs`, `parasol`, `transat`. Les pontons de la carte flottent toujours devant la berge (la carte les pose souvent à cheval).
- **Contrôles** : `?pur=1&niveau=vichy-lac` (aucune erreur ; un croisement accepté au tour de l'île) ; le tracé du moteur s'écarte du vrai de
  2,7 m au plus (l'outil le dit).

## Ajouter un objet

Un fichier `.js` dans `contenu/objets/` (ou une recette de plus dans `kanto.js`) :

```js
Object.assign(RAYON, {banc: .8});                    // la place qu'il prend, pour que rien ne se chevauche
Object.assign(OBJETS, {
  banc(F, o, R, K) {                                 // F : la Forme où dessiner, déjà placée et tournée ; o : ses réglages ; R : le hasard du niveau
    F.boite(0, .35, 0, 1.6, .12, .5, PAL.tronc[1]);  // x = le long de la piste, y = vers le haut, z = vers la piste
  },
});
```

Les couleurs viennent de la palette de la région (`PAL`), jamais écrites en dur : c'est ce qui permettra à Johto d'avoir ses arbres
rouges avec les mêmes recettes. **Aucune image dans le décor.** Les règles de pose par densité sont dans la région (`regles`) ; `plat` dans une règle : la rive, à 3 m du bord, ne dépasse pas cette hauteur (les roseaux ne poussent jamais au pied d'une paroi). Refusés par Kiki (11/11) : les hautes herbes en pyramides, les fleurs en cubes.
Un feuillage qui plie au vent : `F.vent(force, y0, y1)` avant ses formes (il ne bouge pas à la hauteur `y0`, de `force` mètres à la hauteur
`y1`), `F.vent()` après ; voir « Les effets du rendu ».
Un objet qui fait réagir la monture : `Object.assign(EVENEMENTS, {tronc: "saut"})` (`"saut"` ou `"plongee"`).

## La ville, les embranchements, la variété, les raretés (17/11, carte blanche de Kiki : « énormément de diversité »)

Tout le dessin est dans `contenu/objets/kanto-ville.js` ; deux petites accroches dans le cœur (`decor.js` : `EMPRISE`, `JONCTIONS` ; `surfaces.js` : `BORDURES`, `VIB`).
- **Les bords d'une route** : les bordures rouges et blanches seulement sur un circuit **en boucle et tout en goudron** (Kiki), et jamais le long d'une rive
  `"urbain": true` (trottoir, quai, ville) ; sinon la ligne blanche de rive d'une route ordinaire ; pas de ligne du milieu sur une route de moins de 5,2 m.
  Un niveau peut l'imposer : `"bordures": "vibreurs"` ou `"ligne"`. (Sur la terre, l'attribut `aEc.x` du ruban porte « vibreurs ici » : `VIB`.)
- **La place d'un objet étendu** : `EMPRISE[nom] = o => [[x, z, r], …]` (son repère) ; rien d'autre n'est posé dans ces ronds, et une règle ne pose
  l'objet que si tous ses ronds sont libres. Les rues, carrefours, rond-points et routes qui continuent s'en servent.
- **La trajectoire sur la terre** (`ligneRoute` de monture.js, 17/11, Kiki : « comme un vrai cycliste sur route fermée ») : calculée une fois, mètre
  par mètre, en tirant la ligne vers le plus court par lissages de 24, 12, 6 puis 3 m : on élargit avant un virage, on coupe à la corde, on ressort large,
  et on coupe un rond-point au lieu d'en faire tout l'extérieur ; sur le droit, elle flâne doucement d'un côté à l'autre. Marges : 0,9 m à droite,
  1,7 m à gauche (ton Pokémon court à côté). Sur l'eau et sur l'autre voie d'une fourche : la corde d'avant (`trajectoire`).
- **Les embranchements** (Kiki : « une autoroute ne devient pas d'un coup un chemin de terre ») : `"jonctions"` de la région (`{objet, routes, chemins}`,
  kanto-routes : goudron et pavés → terre). Là où la ligne passe d'une route à un chemin, la route **continue tout droit** puis tourne et s'en va
  (`route_suite` : lignes, poteaux, un poteau indicateur à deux flèches), et c'est le chemin qui part. Seulement si le chemin tourne d'au moins 18° dans
  ses 40 premiers mètres (sinon les deux se recouvriraient) : **dessiner un chemin de terre qui part en tournant** (le générateur le fait : `sousbois_t`).
- **La ville** : `rue` (une rue qui part de la route entre les maisons : chaussée, trottoirs, passage piéton, ligne d'arrêt, maisons et boutiques tournées
  vers elle, réverbères, voitures garées, une façade qui la ferme au bout ; `"ville": false` : une route de campagne bordée d'arbres ; `"chemin": true` :
  un chemin de terre), `carrefour` (`"cote": "c"` : une rue de chaque côté, `"cotes": "g"|"d"`, passages piétons sur la route, feux), `rond_point`
  (posé au milieu du virage d'un rond-point : anneau, île à haie et fontaine, Poké Ball de pierre, arbre ou cerisier, la branche d'en face et souvent
  celle de droite ; `r` : le rayon de la piste). Un rond-point se dessine en trois pièces (`rondPoint` du générateur : +45°, −90° de rayon 12 m, +45°, rayons
  liés pour que l'île soit sur l'axe). Objets : `magasin` (vitrine, store rayé, enseigne), `arret_bus`, `banc`, `voiture`, `feu`, `fontaine`, `poteau_indicateur`.
  Règles de kanto-routes : des rues tous les ~46 m sur les trottoirs, un chemin ou une petite route qui part dans la campagne, fermes, arrêts de bus.
- **Jamais deux maisons pareilles** : `"varie": true` (maison, immeuble) : couleurs, étage, taille tirés de leur place (`hv`), sans toucher au hasard du niveau.
- **Les essences d'arbres** : `"especes"` de la région (`{bosquet, melange, liste}`) ; par cases de 60 m une essence domine (bouleau, pommier, cerisier en
  fleurs, pin parasol, arbre roux, saule au bord de l'eau), les trois quarts des arbres de la case la prennent ; la forêt du fond prend leurs couleurs.
  Aucun tirage dans le hasard du niveau : le reste du décor ne bouge pas. `"decor": "classique"` dans un niveau : rien de tout ça (kanto-1km, identique).
- **Les ports** du générateur sont tirés au hasard (bateaux, voiliers, pontons, entrepôts, immeubles, boutiques, phare ou non, Pokémon) : plus jamais le même.
- **L'échangeur** (`echangeur_t`, case « un échangeur ») : la route fait une boucle de 270° en montant de 7 à 9 m et repasse au-dessus d'elle-même sur un
  pont (la verticalité ; même principe pour un circuit à la main : boucle, pont, croisement à 4,5 m au moins).
- **Les raretés du ciel** (`jeu/raretes.js`) : un avion de ligne et ses traînées (~1 fois tous les 10 vrais km), une montgolfière (16 km, de jour, sans
  pluie), une volée de Roucool (4 km), un oiseau légendaire (Artikodin, Électhor ou Sulfura, 35 km), des étoiles filantes la nuit (1,2 km). Seulement en
  avançant, une à la fois, dans `CIEL.loin` (le ciel lointain), entre 3 et 8° au-dessus de l'horizon : plus haut, les compteurs les cachent.
  Essai : `?rare=avion` (montgolfiere, etoile, roucool, legendaire), `window.__rare("avion")`.
- **Le goudron posé sur le sol** (17/11, Kiki : le rond-point « complètement buggé », des plaques grises unies) : la chaussée d'une rue, l'anneau d'un
  rond-point, la route qui continue sont peints avec **le matériau de la piste** (`Forme.sol(nom, x, y, z, s, u)`, `bandeSol(…, surf)`) : le même grain
  que la route, sans marque (`aBord` = 99), loin de l'ombre de ta monture ; jamais une couleur unie à côté du ruban.
- **Un chemin de terre qui part** (`cheminFondu`, 17/11, Kiki : « aucun fondu, c'est abrupt ») : peint comme le bas-côté d'une route, la terre du sol
  en deux tons au milieu, qui se fond dans ce qu'il y a autour sur ~2 m de chaque côté (bord irrégulier) et s'efface dans l'herbe sur ses 12 derniers mètres.
- **Sous un arbre** : son ombre sur l'herbe, jamais un carré de couleur (le cerisier avait un carré rose : retiré).
- Exemple : `contenu/niveaux/terre-ville.json` (« Céladopole, la ville et les bois » : rue, carrefour, deux rond-points, sous-bois, échangeur).

## Le footing : des parcours à pied (18/11, Kiki : « vu que c'est à pied, ça pourrait être des parcours totalement différents »)

Au marcheur elliptique, ton Pokémon trottine : il n'a pas à suivre les routes des voitures. Un parcours de footing passe sur le **trottoir
d'une rue**, traverse une **place**, prend une **ruelle**, monte un **escalier**, coupe par un **parc**, suit un **sentier en forêt**, un
**chemin entre les champs**, longe une **petite route de campagne**, franchit une **passerelle**. Tout est fait de pièces ordinaires :

- **Le revêtement `marches`** (surfaces.js, mode 3) : un escalier de pierre dessiné sur la pente (une marche tous les 36 cm de décor,
  l'ombre de la contremarche, le nez clair, un bord de pierre). Une pièce `{"surface": "marches", "long": 22, "monte": 5.5, "large": 3}`
  (25 %, sous les 30 % permis), entre deux paliers pavés de 10 à 12 m. Couleurs : `terres.marches` de la région.
- **La rue à côté du trottoir** (18/11, 2e version, Kiki : « une vraie route, un trottoir de chaque côté, et on court sur le trottoir ») :
  la piste est **le trottoir** (revêtement `trottoir` : des dalles claires, mode 4 de la route, joints qui s'effacent au loin), 2,6 m de large ;
  la rive `rue` porte une **bande** (`"bande": "rue"` dans la région ; `construireBandes` de surfaces.js) : un ruban qui suit la piste
  exactement, dessiné comme elle, net : la bordure de pierre (22 cm), son flanc, le caniveau, la chaussée de 6 m (ligne du milieu,
  un passage piéton tous les 97 m), l'autre caniveau, l'autre bordure, le trottoir d'en face (coupe : `BANDE_RUE`, u = la distance au
  bord de la piste). Le terrain passe 18 cm dessous. Plus aucune couleur du terrain pour la ville (c'étaient elles, peintes sommet par
  sommet, qui faisaient l'aliasing, les traits et les « textures qui se mélangent »). **Règle** : un virage qui a la rue à l'intérieur
  garde un rayon de 15 m au moins. Là où l'on quitte la rue (un passage, un parc), **elle continue tout droit** : objet `rue_continue`
  (`"cote": "g", "a": <fin de la pièce>, "e": 0, "long": 40` ; `"sens": -1` : elle venait de là), peint avec la même bande
  (`Forme.sol("rue_bande", …)`), ses maisons d'en face, une façade qui ferme la vue.
- **Les rives du footing** (`kanto-routes.json`, règles à la fin de la liste : le décor des autres circuits ne bouge pas) :
  `rue` (la bande, les voitures garées des deux côtés, les arbres d'alignement et les réverbères du trottoir d'en face, ses haies, les
  maisons d'en face à ~16 m), `facades` (notre côté : un réverbère au bord du trottoir tous les ~19 m, une haie basse coupée par les
  portillons, boîtes aux lettres, massifs, un arbre, les maisons derrière leur jardin à ~3,5 m ; les haies et les réverbères sont posés
  avant les maisons, sinon la place d'une maison, un grand rond, les refusait), `venelle` (un passage entre deux maisons tournées de
  côté, des murets entre elles, un Miaouss perché dessus), `place` (le bord d'une place : la place elle-même est la piste, `large` 12,
  en pavés ; terrasses de café, boutiques, réverbères), `parc` (allée des bancs : un banc tous les ~13 m, réverbères, massifs,
  poubelles, grands arbres, une mare, des Pokémon), `campagne`, `escalier`, et celles d'avant (`sous_bois`, `champ`, `bas_cote`).
  Objets du footing : `contenu/objets/kanto-footing.js` (`haie`, `muret`, `massif`, `poubelle`, `terrasse`, `kiosque`,
  `portail_parc` posé sur la piste avec son nom, `rue_continue`).
- **La caméra du trotteur** (`MONTURES.trotteur.camera` : `recul` .6, `haut` .62, `suit` 1 ; monture.js → `CAM.fr/fh/fl` → camera.js) :
  40 % plus près, plus basse, juste dans son axe (avant, au milieu de la piste : sur un trottoir, il était petit et décalé ; Kiki :
  « il est vraiment petit à l'écran »). Il court au milieu de sa piste, 55 cm de marge de chaque côté (`ligneRoute` : la marge de 1,7 m
  à gauche n'est que pour le vélo).
- **Quitter la rue sans la casser** (19/11, Kiki : « le trottoir doit rester un trottoir tout droit ; mon personnage, lui, décide d'aller à droite
  entre les deux maisons ») : là où la piste quitte une rue en tournant, la bande s'arrête 6 m avant le coin, droite (`construireBandes` : elle ne
  suit plus le début du virage), et `rue_continue` (ancrée au même endroit, dans l'axe de la rue : `ancreRue`) prolonge **la chaussée, ses deux
  trottoirs et notre trottoir, intact, dès le coin**, en chevauchant le bout de la bande. La piste qui tourne passe dessous : sa première pièce est
  en revêtement `trottoir` (une petite entrée dallée qui s'arrondit vers le passage). Rien n'est posé sur ce trottoir ni sur cette rue (emprise),
  et des maisons la bordent des deux côtés, jamais sur le chemin pris. **Le sol peint par un objet** : `SOL_PLAT[nom] = (o, s) => polygone` (decor.js) ;
  le ruban des rives (terrain.js) passe 25 cm sous ce polygone (sinon, un peu plus haute, l'herbe d'une rive voisine recouvrait la rue).
- **Aucune maison sur une piste** (decor.js, `touchePiste`, décor neuf seulement) : un bâtiment posé par une règle (`BATIMENTS` : maison, immeuble, magasin…)
  regarde huit points du bord de sa place ; aucun ne doit être à moins d'un mètre d'une piste, la sienne comprise. Avant, seul son centre
  comptait : dans un coin, un mur tombait sur le trottoir. (Refusé, la recette tourne à blanc : le hasard du reste du décor ne bouge pas.)
- **Les voitures garées** (19/11, Kiki : « au milieu de la route ») : de notre côté, contre la bordure ; en face, à cheval sur le trottoir
  (`"bordure": 1` dans les réglages de `voiture` : les roues de ce côté montées sur les 12 cm de la bordure, la voiture un peu penchée).
- **Le trou bleu des fourches sur la terre** (19/11, Kiki) : près de la pointe, chaque voie ne dessinait son bord intérieur que jusqu'à sa largeur
  libre, et la grille du sol, enfoncée pour laisser passer le ruban, laissait voir le ciel dans la fente du milieu (sur l'eau, l'eau la cache).
  `raccordFourches` (terrain.js) pose un ruban d'herbe d'un bord à l'autre, juste sous les rives ; la pointe ne s'enfonce plus sur la terre.
- **Le garage** (18/11, après le 1er essai de Kiki : « 4 roues carrées, c'est très très moche ») : `voiture` (kanto-ville.js, `dessinerVoiture`,
  `GARAGE`) a cinq modèles dessinés par leur profil de côté : citadine, berline, break (barres de toit), camionnette du Poké Mart (son nom
  des deux côtés), coupé sport (aileron) ; bas de caisse puis habitacle plus étroit, vitres et montants, pare-brise, roues rondes dans leurs
  passages, pare-chocs, plaques, phares (allumés la nuit), feux, poignées, rétroviseurs, un toit blanc une fois sur quatre. Modèle et couleur
  tirés de sa place (`hv`) ; `"modele": "sport"` pour l'imposer. Garées : le long de chaque bordure, dans le sens de la circulation
  (`"tourne": 180` en face), moins nombreuses. **Une voiture qui roule** : `voiture_roule` (`"cote": "g", "e": 0` au début d'une rue,
  `long` : ses mètres) passe au milieu de la chaussée à 30 km/h, dans un sens ou dans l'autre, deux fois sur cinq par cycle de 70 s, chaque
  rue à son rythme, un autre modèle à chaque passage. Le moteur a pour ça une petite prise : `VIVANTS` (decor.js), des fonctions appelées
  à chaque image avec le temps des animations.
- **Travaillés le même jour** (décor neuf seulement ; `"decor": "classique"`, kanto-1km, garde ceux d'avant) : l'immeuble (`immeubleNeuf` :
  rez-de-chaussée et entrée vitrée sous un auvent, fenêtres à cadre et appui, balcons, chaînes d'angle, bandeaux, corniche, parapet),
  le banc (lattes, dossier penché, pieds de fonte), la boîte aux lettres (toit rond, fente, drapeau).
- **Les ombres sur les murs** (rendu.js, tous les circuits) : seules les faces tournées vers le ciel reçoivent les ombres portées. Un mur,
  vu par le soleil de biais, se faisait des dents de scie sous son toit (Kiki : « le haut des maisons, l'ombre, c'est dégueulasse »).
- **Étroit** : un trottoir fait 2,6 m, un passage 2,2 m, un sentier 2,2 m. Les tests acceptent 2 m pour un circuit `"machines": ["elliptique"]`.
- **`"machines": ["elliptique"]`** à la racine du niveau : il n'est proposé qu'à ces machines (menu, `pourMachine` de depart.js ; un vélo dans un
  escalier, non). Sans ce champ : toutes les machines de son activité, comme avant.
- **La longueur** : au trot, le décor défile une fois et demie plus vite que tes vrais mètres (`MACHINE.allure` ≈ 1,5 : 6,5 km/h vus pour
  4,3 km/h aux jambes). Un tour de 2 km de vrais mètres = ~3 km de décor.
- **Le circuit** : `contenu/niveaux/footing-jadielle.json`, « Le footing de Jadielle », refait le 18/11 (1 728 m de décor, un tour
  ≈ 15 min au trot, une boucle à droite de ~660 × 360 m dont les virages ont été calculés pour qu'elle se referme par 70 m de rue :
  plus aucune longue ligne droite) : la rue des Lilas sur le trottoir, le coin de la boulangerie, la rue du Moulin, le passage des Chats
  entre deux maisons (segment), le portail du parc des Roucool, l'allée des bancs, la roseraie, le kiosque, **la fourche « Le raccourci
  de la butte »** (à l'effort : par la butte boisée, sinon le tour de la mare), **Ronflex qui fait la sieste** sur l'allée, la place du
  Marché et ses terrasses, la rue du Marché, l'escalier de la butte (segment), le belvédère, le sentier des bois et sa clairière
  (segment), la descente, la passerelle, les jardins ouvriers, l'avenue des Tilleuls, le coin de l'école. Allure du niveau 1,08.
  Pour retoucher le tracé sans casser la fermeture : changer une pièce, puis recalculer les virages (une tortue et un petit calcul de
  moindres carrés : ils visent la fin du tour 60 m avant la ligne, au cap du départ, en bougeant chaque virage le moins possible).
- **Le générateur** (`style: "pied"`, à l'écran « Générer » du marcheur elliptique : « Où tu cours : À pied / Sur la route ») : les modules
  `rue_p`, `ruelle_p`, `place_p`, `escalier_p` (monte ou descend), `parc_p`, `sentier_p`, `chemin_p`, `bordroute_p`, `passerelle_p` ; ils se suivent
  par quartiers, comme une vraie sortie (`listeFooting` : la ville, l'escalier, le parc, la forêt, les champs, la passerelle, la ville), chaque
  quartier s'allongeant jusqu'à la longueur voulue (la nature plus que la ville) ; cases : la ville, un escalier, un parc, un sentier, les
  champs, une passerelle ; relief : plat, vallonné (15 m), ça grimpe (35 m), 8 % au plus ; pas de 8 ; la longueur demandée est celle de tes
  jambes (`kmDecor` de l'éditeur), 5 km au plus en boucle. Les rives n'y sont jamais rhabillées (habiller() mettrait des champs en ville).
  `python riviere/outils/generer.py` : `"style": "pied"` dans les options (page.generateur).

**Le décor ne tombe plus sur un autre bout de la route** (18/11, Kiki : « les routes se croisent, les immeubles sont au milieu de la route »,
sur un circuit généré) : une « rue qui part » (52 m, ses maisons, la façade du bout) posée à l'intérieur d'une épingle traversait l'autre
branche ; seule la place des autres objets était regardée. `surAutreRoute` (decor.js) : un objet, ou un rond de son emprise, qui empiète sur
un bout de piste à plus de 25 m de lui (le long de la piste) n'est pas posé ; sa recette tourne quand même à blanc, pour que le hasard du
reste du décor ne bouge pas. Un pont ou une grotte bien au-dessus ou au-dessous ne compte pas. Le contrôle dit combien (`ecartes`) : 0 sur
les circuits du jeu, 1 au Ventoux (un objet qui était sur la route).

## Une ville dessinée : le plan d'abord, le parcours ensuite (24/11, Kiki : « le trottoir d'un coup dévie, change de texture, c'est trop bizarre »)

Partout ailleurs, le monde se déduit de la piste. En ville, c'était la cause de tout : la piste ÉTAIT le trottoir, donc il tournait avec elle.
Ici l'inverse : **`"plan"` dans un niveau décrit une ville** (rues droites, îlots, trottoirs, place, parc) et la piste n'est qu'un chemin invisible
posé dessus (surface `libre` : elle ne dessine que l'ombre du coureur). Le sol ne change donc jamais parce que l'on tourne.

| Fichier | Rôle |
|---|---|
| `moteur/plan.js` (pur) | `PLAN` : carrefours, passages, plateaux, allées déduits du plan ; `PLAN.nature(x, z)` = le sol en un point (trottoir, passage, allee, place, pelouse, jardin, chaussee, etang) ; `remplirPlan` pose maisons, boutiques, résidences, marché, bancs… chacun dans sa parcelle ; **`planControle`** refuse ce qu'aucun piéton ne ferait |
| `moteur/plan_dessin.js` | le sol en couches (chaussée, plateaux, îlots, allées, peinture), les pelouses, l'étang, la circulation (seulement dans les rues que le parcours ne traverse pas) |
| `jeu/villes.js` | `tirerVille`, `genererVille` : une ville et son parcours tirés d'une graine, à la longueur demandée (0,9 à 1,9 km de décor) |

- **Un niveau sur plan** : région `kanto-plan`, `"surface": "libre"`, `"machines": ["elliptique"]`, des pièces aux longueurs exactes (droites et arcs : `piecesDuChemin`) ; ses
  rives ne servent à rien (`"plan"`). `"peuple"` : les passants et les Pokémon à charger avec la page.
- **Ce qui est refusé** (`planControle`, dans le générateur, les tests et `controle.js`) : marcher ailleurs que sur un trottoir, un passage, une allée ou une place ; passer d'un sol à
  un autre hors de la liste fermée `PASSAGES_PERMIS` ; entrer dans le parc autrement qu'à angle droit ; un objet solide à moins de 75 cm du chemin ; deux objets l'un dans l'autre ; un
  bâtiment sur la chaussée. Ajouter un module = l'ajouter au plan, jamais tordre la piste.
- À plat pour l'instant (aucun relief), rues à angle droit seulement ; le parc a ses allées courbes. Le générateur « À pied » ne fait plus que ça (les anciens modules `_p` ne servent plus).
- La caméra du trotteur ne regarde jamais à plus de 12° de son Pokémon (camera.js) : un coin de rue tourne à 90° en 5 m.
- Loin du parcours, les petits objets ne sont pas posés et les arbres sont des silhouettes : 60 000 à 250 000 triangles à l'image, 7 à 14 ms sur le PC de Kiki.

## Une ville libre : des rues courbes, en diagonale, en pente (24/11, étape 13 du plan, lot 1)

La ville dessinée (au-dessus) est plate, à angles droits, et prend tout le circuit. Ici, **`"zone"` dans un niveau décrit des VOIES**, chacune une courbe quelconque à la
hauteur qu'on veut, et le sol se déduit de la distance à chacune : chaussée, trottoir, pavés, allée, jardin. Rien n'est assemblé, donc **aucune jointure ne peut s'ouvrir**.

| Fichier | Rôle |
|---|---|
| `moteur/zone.js` (pur, avant la piste) | `ZONE` : les voies (droites et arcs), leurs croisements, la hauteur du sol (`ZONE.sol`, votée par les voies voisines : une rue est plate en travers), les distances (`ZONE.champs` → `D.f` bordure, `D.t` bord du trottoir, `D.p` pavés, `D.a` sable) |
| `moteur/zone_plan.js` (pur, après la piste) | `planDeZone` : `PLAN` avec les mêmes réponses que plan.js (champ, terrain, décor, formes ne voient pas la différence) ; les passages piétons (où le parcours traverse, et à chaque branche d'un carrefour), les plateaux ; `remplirZone` pose boutiques, maisons, clôtures, voitures, jardins le long des courbes ; `zoneControle` |
| `moteur/zone_dessin.js` | le sol d'un seul tenant : une trame de triangles (4 m, 1 m près des rues, 50 cm aux coins) coupée exactement où une distance change de signe ; la bordure suit sa rue ; **le trottoir est uni, sans dalles** (un enrobé clair sans direction, `ZONE_TROTTOIR`, le même pour les allées des maisons : aucun raccord dans un virage ; Kiki, 24/11) ; la peinture posée dessus |
| `contenu/objets/kanto-zone.js` | `maison_pente`, `magasin_pente`, `immeuble_pente` : le seuil à la hauteur du sol devant la façade, un soubassement de pierre, les marches qu'il faut ; `arbre_rue` : la même essence sur un tronc plus haut, qu'on voit au-dessus d'une haie (les silhouettes `arbre_masse`, sans tronc, jamais à moins de 40 m du chemin) |
| `jeu/villes.js` | `cheminDeZone`, `recalerZone`, `niveauDeZone` : un parcours posé sur les voies (tel trottoir de telle rue, puis telle autre ; on tourne au coin, jamais ailleurs) |
| `outils/zone.py` | `python riviere/outils/zone.py ville-hauts` : le dessin (`outils/zones/ville-hauts.json`) → le niveau, son contrôle, son plan vu du ciel avec courbes de niveau et pentes du parcours (hors dépôt) |

- **Dessiner une ville** = un fichier dans `outils/zones/` : `voies` (`pts` arrondis par `r`, quelques hauteurs `y` ; `l` chaussée, `t` trottoirs de 3 m ; `sol` "paves" pour une ruelle,
  "sable" pour une allée ; `g`, `d` : "maisons", "boutiques", "residences", "rien", ou par bouts), `places`, `objets` (repères), `etapes` du parcours, `depart`. Une rue qui en croise une
  autre prend sa hauteur toute seule. **Ne jamais retoucher le niveau à la main** (un test compare) : changer le dessin, relancer l'outil.
- **Ce qui est refusé** (`zoneControle`) : tout ce que refuse une ville dessinée, plus une traversée en biais (> 28°) ou trop longue, une pente de plus de 11 %, et **plus de 45 m (25 s) sans
  qu'il se passe quelque chose** (`evenementsZone` : virage, changement de sol, carrefour, cassure de pente, boutique, passant, Pokémon, repère).
- **La piste** prend la hauteur de la zone (piste.js, `if (ZONE)`), et le terrain du monde la rejoint à son bord (champ.js). `SUR_PLAN` = l'une ou l'autre ville.
- **La caméra** ne suit la pente qu'à 40 % dans une zone (`PENTE_VUE`, camera.js) : la rue monte ou plonge devant soi ; ailleurs, rien ne change.
- Coût : 205 000 triangles au plus à l'image (297 000 pour `ville-place`), prête en ~2 s.
- **Pas encore** (étapes 14 à 16) : voitures qui roulent, Ronflex et fourches en ville, sortir de la ville.

### Les villes tirées au sort (24/11, étape 13, lot 3 : `jeu/villes.js`)

Marcheur elliptique → Créer un circuit → Générer → « À pied, en ville » : longueur (0,5 à 1,5 km de jambes, 0,75 à 2,25 km de décor), relief (plat, vallonné, ça grimpe), genre (surprise, vieux
bourg, pavillons, immeubles, sur un coteau). Sans navigateur : `python riviere/outils/generer.py --activite terre --style pied --km 1.5 --denivele 12 --graine 7`. Mêmes options, même ville partout.

- **Le tirage** (`tirerVille`) : une trame de carrefours déformée (`trameVille`), chaque ligne est une rue ; quelques mailles sont coupées en deux par une ruelle, un escalier, une allée de jardin ou
  une rue en biais ; **le parcours est le bord d'un groupe de mailles** (`groupeVille` : le bon nombre de mètres, le plus de lieux, les coins les plus variés), donc toujours une boucle de vraies rues.
  Les rues : droites de chaque côté d'un carrefour, une courbe ou un S entre deux ; hauteurs : un versant et une bosse, bornés par la rue la plus raide ; une placette (à un coin, en bas, traversée
  en diagonale, boutiques sur ses deux autres côtés), la rue commerçante autour, un belvédère en haut (du côté où l'on court, là où ça descend). `SORTES_VILLE` = le caractère de chaque genre.
- **Ce qui ne se case pas lève une erreur** (angle, place, longueur) : le tirage est jeté sans rien calculer de lourd ; seules les villes qui tiennent passent `zoneControle` (~0,6 s). De 1 à 5 s en
  général, 15 s au pire. Dans la page, par lots de 8 (`k0`, `tranche`, `{suite}`) : rien ne se fige. Si rien ne tient : une autre graine, puis un autre genre, puis à plat (et c'est dit).
- **Nouveau dans une zone** : `marches: {a, b}` d'une ruelle (un escalier à 25 %, de vraies contremarches de 16 cm ; `PENTE_MARCHES`, permis là seulement), style « serre » (maisons serrées) et
  « mur » (`mur_ruelle` : mur à chaperon, lierre, portes, lanternes), `boutiques` et `garde` d'une place (façades, garde-corps), `jardins` (portails, bancs, kiosque, bosquets), `vues` (rien de haut
  devant un belvédère) ; un coin où l'on traverse deux rues de suite fait deux passages piétons ; des fenêtres au dos et au bout des bâtiments (`dos`, `pignon`). Tout cela est éteint sur `ville-hauts`.
- **Une longue ville reste légère** (`NIVEAU.sorte` : les villes tirées seulement) : le sol fin ne se voit qu'à moins de 135 m (au-delà un ruban par rue, 30 cm plus bas), les petits objets à 110 m,
  les clôtures à 130 m, un immeuble lointain devient sa silhouette (`immeuble_loin`). `LOIN`, `voirLoin` de rendu.js, `VU_DE` de decor.js. Au pire 300 000 triangles à l'image (835 000 avant),
  comme `ville-place` ; prête en 2 à 4 s, 5,5 s pour 2,2 km d'immeubles.
- Une ville ne se retouche pas pièce par pièce (le parcours quitterait le trottoir) : l'éditeur montre ce qu'on y traverse, on en génère une autre, on l'essaie, on la garde.

### La nature autour d'une ville (24/11, étape 14, lot 1)

Un chemin de terre est une voie comme une autre (`"sol": "terre"`, 2,1 m) : la même zone, le même sol, donc aucun raccord entre la ville et les bois.

- **Le dessin** : `nature: [{genre, nom, pts, cote?, esp?}]` dans la zone (`ZONE.aireEn` dit où l'on est, la dernière écrite l'emporte) : `foret` (troncs hauts à moins de 42 m du chemin, silhouettes
  `masse_bois` au-delà, sous-bois jusqu'à 15 m), `clairiere`, `pre` (bottes de foin, Pokémon de `sauvages.pre`), `verger` (rangs le long du côté `cote`), `potagers` (carrés et cabanes). `sauvages` du niveau =
  les Pokémon par genre. Styles d'un bord de chemin : `cloture`, `haie`, `rien` ; `cloture` marche aussi le long d'une rue. `marge` de la zone : 82 m, pour que le bois se ferme.
- **Les sorties de ville, une liste fermée** (`sortieZone`) : 1. la rue finit et le chemin part dans le **prolongement de son trottoir** (le 1er point du chemin = le bout de la rue décalé de l / 2 + 1,5 m) ;
  2. le chemin **arrive sur un trottoir à angle droit** (25° près). Le reste est refusé. L'étape d'un chemin : `cote: "m"` ; `ambs: {point: "bois"}` = l'air du lieu (région `kanto-plan`, `ambiances`).
- **Le sol** (`zone_dessin.js`) : le chemin est posé sur l'herbe et s'effiloche dans le shader (matière 10 : aucun trait) ; herbe de pré, sol de bois par aire ; hors des chemins, le sol est bosselé (`bosse`).
- **Les objets** : `contenu/objets/kanto-bois.js` (`arbre_bois`, `fougere`, `cloture_bois`, `entree_chemin`, `carre_potager`, `cabane_jardin`, `stere`, `table_bois`, `abreuvoir`…).
- **Léger** : `"sorte"` dans le dessin (ici `"bois"`) allume les distances de vue des longues villes ; un arbre du bois se simplifie à 95 m (`arbre_bois_loin`), le sous-bois disparaît à 55 m.
- Fabriquer : `python riviere/outils/zone.py ville-bois` depuis `outils/zones/ville-bois.json` (jamais le niveau à la main ; un test compare).

### Les villes tirées au sort, avec leur nature (24/11, étape 14, lot 2 : `jeu/nature.js`)

`nature` (0, .5 ou .7 : la part du tour hors de la ville) dans les options de `tirerVille` ; sans navigateur : `python riviere/outils/generer.py --activite terre --style pied --km 1.5 --nature .5 --denivele 12 --graine 7`.

- **La ville est tirée comme toujours** (une boucle de rues plus longue que ce qu'on en suivra : `cible`), puis `portesNature` choisit **deux portes** sur son bord : sorte 1 = une rue d'un coin qui sort de la ville
  (son amorce, 72 à 88 m : les maisons s'arrêtent à 34 m du bout, clôtures, verger ou potagers ; le chemin continue son trottoir) ; sorte 2 = le milieu d'une rue (le chemin part d'équerre, entre deux haies). De l'une à
  l'autre on suit les rues ; les rues du reste du bord existent, avec des amorces courtes. De préférence des portes qui laissent un coin à placette (Kiki aime qu'on coupe par la place).
- **Les hameaux** (`natureEntiere`) : au-delà de 640 m de chemin, un hameau ; au-delà de 1,5 km, deux. Un hameau = une rue de ~120 m, une entrée de sorte 2 en son milieu (une chapelle en face), une sortie de sorte 1 à son bout.
- **Chaque chemin** (`cheminNature`) : un arc dont la flèche est réglée par dichotomie pour faire la longueur voulue, déformé par de grandes boucles, vif par endroits et calme ailleurs ; à 30 m au moins des rues, à 22 m
  de lui-même, 16 essais. Pentes 6 % au plus (`kY`). Les paysages se suivent (`L0`) : un bois (essence `esp` de l'aire), autre chose (`champ` + `culture`, `lande`, `etang`, `verger`, `pre`), un bois d'une autre essence… ;
  `sac` = ce qui a déjà servi dans le tour. Un repère par paysage ouvert. `poser` refuse ce qui touche un autre objet ou le chemin ; là où rien ne se passe, un objet est ajouté.
- **À vélo** (marcheur elliptique), le décor défile trois fois plus : la longueur proposée s'arrête à 3,7 km de décor (`kmMax`).
- Le reste est celui d'une ville tirée : ce qui ne se case pas lève une erreur, seul ce qui passe `zoneControle` est rendu.

### La ville à vélo (24/11, étape 15, lot 1a)

La même zone, mais on roule sur la chaussée : `"velo": true` dans la zone, `"machines": ["velo"]`, `"allure": 1` (la vraie distance). Tout est derrière ce drapeau : une zone à pied n'en voit rien.

- **Les voies en plus** : `t: 0` = une route de campagne (ni trottoir ni bordure, un accotement de terre) ; `piste: {b, l}` = une avenue, de chaque côté une bande plantée de `b` mètres puis une piste cyclable de `l` mètres
  (`esp` : l'essence de ses arbres) ; `traces: true` = un chemin carrossable ; `rc` de la zone = l'arrondi des coins (6 m) ; `bateaux: [{v, s0, s1, raison: "travaux" | "portail"}]` = la chaussée monte au niveau du trottoir ;
  `vides` = pas de voiture garée là. Une rue et une route bout à bout : la bordure s'efface sur 16 m. Pas de plateau aux carrefours ; `ZONE.creux` dit de combien la chaussée est basse, la piste la suit en douceur.
- **Les étapes du parcours** (`cheminDeZone`) : `cote: "v"` la voie de droite (`decale` sinon un quart de la chaussée), `"p"` la piste cyclable, `"m"` le milieu ; `{v, de, a, s0, s1, u0, u1}` glisse d'un côté à l'autre.
  Virages : r 8 à 10 à gauche, 5 à 6 à droite ; une piste cyclable se prend et se quitte en tournant à droite à un carrefour (elle s'y évase).
- **Ce qui est refusé** (`parcoursVelo`) : rouler à gauche (hors carrefours), passer sur un trottoir sans bateau, plus de 36 m de trottoir pour des travaux (10 sinon), entrer sur la piste cyclable ailleurs qu'à un carrefour,
  quitter une route pour un chemin autrement que d'équerre ou bout à bout, plus de 130 m sans événement (`VIDE_VELO`), passer à moins de 0,55 m de la face d'un parapet de pont,
  bout et dé compris (0,75 m dans un virage, où le cycliste penche : ⚑ de Kiki du 29/11).
- **Les objets** : `contenu/objets/kanto-velo.js` (`plate_bande`, `barriere_chantier`, `cone_chantier`, `tranchee`, `tas_paves`, `panneau_route` : travaux, barree, deviation, cyclable, sens ; `panneau_ville`, `borne_bois`).
- « La boucle des Cerisiers », le circuit d'essai, n'est plus dans le jeu (25/11) : son dessin est figé dans `tests/circuits/dessin-velo-cerisiers.json`, pour les tests. La caméra ne regarde jamais à plus de 11° du cycliste.

### Les circuits à vélo tirés au sort (24/11, étape 15, lot 1b : `jeu/velo_villes.js`)

Vélo → Créer un circuit → Générer → « Ville et campagne » : longueur (1,5 à 4 km, la vraie distance), décor (`nature` .34, .5, .75 : la part de campagne), relief, « Ça tourne » (`sinueux` 0 ou 1), genre de ville. Sans navigateur :
`python riviere/outils/generer.py --activite terre --style velo --km 3 --nature .5 --denivele 15 --sinueux --graine 7`. Mêmes options, même circuit partout.

- **La ville** est celle de `tirerVille` (`o.velo`, `VE` dans villes.js ; sans ce drapeau, rien ne change et aucun tirage ne bouge) : des îlots plus grands, des parcs et une rue en biais (jamais de ruelle ni d'escalier), une placette qu'on
  longe, des commerces sur deux rues du parcours, un style de façades par bout de rue. `avenueVelo` : une rue du tour prise ET quittée en tournant à droite devient l'avenue et sa piste cyclable (deux circuits sur trois).
  `travauxVelo`, `rueBarree` : un bout de rue tout droit, un circuit sur trois environ, **jamais annoncée** (ni dans le bilan, ni par un panneau qui dit où passer).
- **La campagne** (`campagneVelo`) : d'une porte de la ville à l'autre, des **files** de morceaux (`filesVelo`, par exemple `"rhr|cs|r"`) : `r` petite route, `h` hameau, `c` chemin carrossable, `s` sentier (`VELO_SORTES`). Dans une file,
  deux morceaux se suivent **bout à bout**, au milieu d'un bout droit ; d'une file à l'autre on **tourne d'équerre** à un croisement, et la voie la plus importante continue de l'autre côté (`suite`, ~110 m). Un arc porte les croisements,
  sa flèche est réglée par dichotomie pour la longueur. Un grand tournant se fait en plusieurs fois (`tourner`). Un paysage tous les 120 à 190 m, un repère par paysage ouvert.
- **Rouler à deux** (pas encore joué) : `deux` sur chaque voie (faux sur un sentier), rien de dur à moins de 1,4 m du parcours là où c'est vrai.
- **Deux voies bout à bout n'en font qu'une** (25/11, ⚑ de Kiki : « quand la route se rétrécit, c'est assez bizarre » ; zone.js, toutes les zones à vélo) : la plus étroite part de la largeur de l'autre et s'affine en 30 m (12 m sur la
  terre : `evase`, `AFFINE`, `demi`), la chaussée ne gonfle jamais (`paires` : réunies sans arrondi), le trottoir d'une rue qui devient une route s'arrête en biais à son bout (`finT`).
- **Dans le moteur, à vélo seulement** : `net` (là où le goudron finit et où la terre continue, une coupe droite), un étang est posé sur un sol à plat (`aplat`). `files` dans un niveau = un circuit à vélo tiré au sort : il est allégé
  (bâtiments jusqu'à 92 m du parcours, bois des îlots plus clair, `PETITS_VELO`, ombres des feuillages redessinées 5 fois par seconde).
- **Les réglages qui comptent** : portes à moins de .46 × la campagne (`portesNature(…, velo)`), croisements entre 46° et 132° avant redressement, rayons `r` de `VELO_SORTES`, pente 5,4 % (6,6 % si ça grimpe).

### L'eau dans une ville (25/11, étape 15, lot 2a)

Une rivière se décrit dans la zone comme une voie : `"eaux": [{id, nom, y (la hauteur de l'eau), pts: [{x, z, r, l (la largeur ici)}], g, d}]`. `g`, `d` = ses berges (d : à droite du fil de l'eau) par bouts
`{a, b, style, …}` : `"quai"` (un mur droit ; `prom` la promenade sablée, `ea` où sont ses arbres, `pierre` la largeur de la pierre du bord, `garde` "fer" | "muret" | "rien", `arbres` l'essence ou "rien", `bateaux: false`) ;
tout le reste est un talus. Sans `eaux`, rien ne change nulle part.

- **Le sol** (zone.js, `solBerge`) : un quai garde sa hauteur jusqu'au mur ; un talus descend jusqu'à 35 cm sous l'eau, sans jamais toucher une voie (plate en travers) ; entre les deux, le mur sort de terre sur 22 m. `ZONE.eauEn(x, z)` →
  `W` : `e` la distance au bord (négative : dans l'eau), `k`, `s`, `u`, `y`, `q` (1 = quai) ; `ZONE.enEau(v, s, u)` un point de l'eau. Dans `champs` : `D.w` (le bord), `D.o` (le bord d'un tablier), `D.m` (la pierre du bord d'un quai).
- **Le dessin** (zone_dessin.js) : la trame est coupée exactement au bord de l'eau, et le mur du quai part de cette coupe même (matière 16) ; `construireEaux` pose l'eau, un ruban avec la matière de l'eau du rameur, sous les ponts et un peu
  sous les berges : c'est le sol qui la coupe. Aucun trou possible.
- **Un pont** : une voie qui passe au-dessus de l'eau, sans rien dire de plus (`v.ponts`, trouvés tout seuls). Là, le sol est le tablier ; l'eau continue dessous, entière. `pont: "bois"` ou pierre (`arches`, `bout` : ce que le parapet
  dépasse sur la rive). On passe dessous par l'eau (le rameur, lot 3) ; **jamais à vélo** : une seule hauteur de sol par endroit.
- **`sol: "cyclable"`** : une piste cyclable à elle seule (2,6 m). Elle touche une rue : la chaussée monte au niveau du trottoir, toute seule ; si elle la coupe, la traversée est peinte (une piste qui part d'une rue commence pile au trottoir, rien sur la chaussée). Elle suit un chemin de terre bout à bout (halage). Passages refusés :
  entrer sur la piste ailleurs, la quitter pour un chemin autrement que bout à bout, rouler dans l'eau, un objet dans l'eau (sauf `flotte`).
- **L'habillage** (`habillerEaux`, zone_plan.js) : ponts, garde-corps, platanes, bancs et réverbères de la promenade, péniches et barques, échelles ; sur un talus joncs par nappes, nénuphars, saules. `sauvages.eau.nums` = les Pokémon qui
  vont et viennent dans la rivière (`bouge: {"type": "va"}`). Objets : `contenu/objets/kanto-eau.js`.
- **Le circuit d'essai** « La boucle des Quais » (`velo-quais`) : `python riviere/outils/zones/velo_quais.py` (la rivière d'abord, tout le reste en parallèles exactes) écrit le dessin, puis `python riviere/outils/zone.py velo-quais`.
- **Pour le rameur (lot 3)** : la rivière a déjà son tracé, sa largeur et sa hauteur ; l'eau passe sous les trois ponts avec la place qu'il faut. Reste à y poser une piste (sa hauteur = `eaux[k].y`, pas `ZONE.sol`) et à ne pas dessiner deux eaux.

### Les circuits au bord de l'eau tirés au sort (25/11, étape 15, lot 2b : `jeu/quais.js`)

Vélo → Créer un circuit → Générer → « Au bord de l'eau » : mêmes réglages que « Ville et campagne ». Sans navigateur :
`python riviere/outils/generer.py --activite terre --style quais --km 2.5 --nature .5 --denivele 15 --graine 7 [--facon rives|rive|ponts]`. Mêmes options, même circuit partout.

- **La rivière d'abord** (`riviereQuais`) : une suite de bouts droits et d'arrondis, sa largeur (19 à 29 m en ville, jusqu'à 37 à la campagne), ses méandres. `sur(s, u)` = un point à `s` m le long de l'eau et `u` m à côté ; **tout le reste en est une parallèle exacte**
  (`longer`, `coin`) : rues des quais, piste, halage, berges. Les ponts et les rues de travers ne se posent que sur un bout droit (`droit`, `caler`, `libre`).
- **Trois façons** (`tirerQuais`) : `rives` (les deux rives et deux ponts), `rive` (une seule rive, détour par la vieille ville), `ponts` (d'un pont à l'autre). La façon se tire sur la graine de départ : le générateur, qui relance une ville ratée, n'en
  favorise aucune. Puis la piste cyclable ou la rue du quai, les promenades, la vieille rue et sa placette, le chemin de halage, le pont du Moulin, et la campagne de `campagneVelo` d'une porte à l'autre.
- **Une promenade change de visage** tous les 80 à 150 m : `bouts: [{a, b, genre, arbres, garde}]` sur une berge `quai`, genres `arbres`, `fleurs`, `livres` (bouquinistes), `terrasses`, `nu`. Sans `bouts`, comme avant.
- **Les ponts** : pierre (`arches`), bois, et `pont: "fer"` (poutres rivetées, garde-corps à barreaux). Objets neufs : `pont_fer`, `bouquiniste`.
- **Une piste cyclable s'évase** là où elle touche une rue (`unionRonde` dans zone.js), pour qu'on y tourne.
- **Plus vite prêt** : loin sous une ville au bord de l'eau, le terrain ne fait plus voter la piste (`celluleSol`), les normales sont gardées (`NM`). Rien ne change sans `eaux`.

### Ramer dans une zone (25/11, étape 15, lot 3a : `moteur/zone_rame.js`)

`"rame": true` dans la zone, `"machines": ["rameur"]`, `discipline: "eau"` : le parcours est posé SUR les eaux (étapes `{v: l'id d'une eau, cote: "m"}`), tout le reste (voies, places, nature) est celui d'une zone à vélo. Sans ce drapeau, rien ne change
(contrôlé le 25/11 : piste, sol et décor de `velo-quais`, `ville-bois` et `vichy-lac` identiques au bit près).

- **Deux bras qui se rejoignent** : plusieurs `eaux` qui se touchent n'en font qu'une (`reunir` de zone.js : la distance au bord de leur réunion, l'angle rentrant arrondi, `rj` 5 m ; quai et talus passent de l'une à l'autre en douceur). Une île = une eau
  « principale » d'amont en aval, et un bras qui en part d'équerre et y revient d'équerre (un coin de 70 à 110°, jamais une pointe fine) ; la largeur de la principale double aux deux jonctions. Toutes à la même hauteur.
- **L'eau** est une seule nappe (`construireEauxUnies`, zone_dessin.js) : une trame de 2 m sur la réunion ; chaque sommet a sa place le long du parcours (sillage, ronds), sa distance à la berge, le courant (`courant` d'une eau), et s'il est sous un pont
  (sombre). Pas de ruban de piste.
- **Un quai** est à 1,15 m au-dessus de l'eau partout (`quai` de la zone), même au pied d'une rampe de pont. **Un talus** : `tal` = sa largeur (3 à 4 m : on voit l'eau s'arrêter à ~1 m de son bord dessiné) ; la berge ne dépasse pas 1,5 m près de l'eau.
- **Les bords** : une berge `"quai"` d'un seul tenant, découpée en `bouts: [{a, b, genre, prom, garde, arbres, bateaux}]` : `"maisons"` (les pieds dans l'eau, côte à côte, une trouée à escalier toutes les 4 à 6 maisons), `"jardins"` (parcelles, murets fleuris,
  escaliers, barques), `"arbres"`, `"fleurs"`, `"terrasses"`, `"nu"` ; `bateaux: "peniches" | "barques"` (rien sinon). Un talus : `genre` `"saules"`, `"roseaux"`, `"nenuphars"`, `"herbe"`, `"ombre"`, `"nu"`.
- **Les ponts** : `arches: 1` (pierre, fer, bois) = aucune pile dans l'eau ; tablier à 3,4 m au-dessus de l'eau au moins. La caméra se baisse (`plafondRame`), le film de fin aussi. `passage_maisons` = on passe sous des maisons (un couvert).
- **La rampe d'un pont** (`rampeEn` de zone.js, `rampesRame`) : la rue garde sa pente jusqu'à son bord exact, le quai ou le talus reste à plat juste à côté, et un mur fleuri la tient (`mur_rampe`, `pilier_rampe`) ; les culées se mettent devant la berge sur toute la
  largeur du tablier. Rien (ni maison, ni haie) au bord d'une rue à moins de 30 m de son pont. Un autre chemin ne croise jamais une rampe.
- **Une trouée entre deux maisons** (seulement là où le quai est plat) : l'escalier, un passage pavé jusqu'à la rue, sinon jusqu'à la porte d'une cour. Dans un jardin : l'allée jusqu'à la maison. Un habitant seulement sur un sol plat.
- **Rien ne clignote** : `python riviere/outils/chevauchements.py rame-ile --ecart .002` liste les surfaces de deux couleurs posées dans le même plan (contrôlé par un test) ; à lancer pour tout nouvel objet vu de près.
- **Ce qui est refusé** (`parcoursRame`) : moins de 3,8 m d'eau de chaque côté (la place d'un deuxième rameur), un virage de moins de 11 m, moins de 2,35 m sous un pont, une pile à moins de 2,4 m, un bateau à moins de 1,9 m, plus de 70 m sans événement,
  un paysage (le nom des pièces) de plus de 175 m.
- **Objets** (`contenu/objets/kanto-rame.js`) : `maison_canal`, `linge_canal`, `passage_maisons`, `moulin_eau`, `lavoir`, `guinguette`, `guirlande`, `deversoir`, `escalier_eau`, `porte_ecluse`, `base_nautique`, `canoe`, `carrelet`, `fanal`, `clocher`,
  `jardin_eau`, `saule_eau`. Joncs `leger` (il y en a des milliers).
- **Le circuit d'essai** « Le tour de l'île » (`rame-ile`, 1 910 m, plat, 17 paysages) : `python riviere/outils/zones/rame_ile.py` (l'eau d'abord, tout le reste en parallèles ; `berge`, `eau_` posent un objet sur une rive ou sur l'eau), puis
  `python riviere/outils/zone.py rame-ile`. Le départ doit tomber sur une vraie droite (sinon la boucle se referme mal de quelques mètres).
- Au banc (Chrome, ce PC, 1440 × 800) : 60 images/s, aucune en retard, 331 000 triangles au plus ; prêt en 9 à 10 s.
- **La page** ne porte plus les lignes de commentaire seules des modules (`_module` de page.py) : 2 417 Ko sur 2 500 avec ce lot.

### Les circuits au rameur tirés au sort : autour d'une île (25/11, étape 15, lot 3b-1 : `jeu/iles.js`)

Rameur → Créer un circuit → Générer → « Autour d'une île » : longueur (1,5 à 3 km), le décor (ville, moitié-moitié, nature), calme ou sinueux, genre de ville. Sans navigateur :
`python riviere/outils/generer.py --activite eau --style ile --km 2 --nature .5 --sorte bourg --graine 7 [--sinueux]`. Mêmes options, même circuit partout.

- **L'eau d'abord** (`formeIle`) : la rivière arrive, se sépare en deux bras (`canal`, `vieux`), se rejoint, repart ; les jonctions sont d'équerre (65 à 115°), jamais deux bras à moins de 104 m. `brasIle` = les mesures d'un bras : `sur(i, m, u)` un point (bout droit i, m mètres, u à
  côté), `coin` et `bornes` les coins d'une parallèle, `se` la distance le long de la vraie courbe, `h` la demi-largeur. Le dessin se fait toujours dans le même sens ; il est parfois **retourné comme dans un miroir**, et parcouru dans un sens ou dans l'autre.
- **Un bout droit entre deux virages = un paysage** (`PAYSAGES_ILE`, 25 sortes : `v` = la ville, un poids par genre de ville ; `n` = la nature ; `w` la largeur de l'eau, `ouvre` s'il s'élargit, `pont` où un pont tient, `bout` s'il est permis près d'une jonction, `une` = une seule fois par circuit).
  Jamais le même à moins de quatre bouts, jamais deux fois le même nom. **Ajouter un paysage = une ligne**, avec la boîte à outils `g` : `q` (une berge en quai et ses bouts), `t` (un talus), `aire` (un champ, un bois, un pré en bande), `berge` et `eau` (un objet), `rue`, `place`, `linge`, `coteau`.
- **La ville** : un ou deux bourgs le long du tour ; un pont pour deux ou trois bouts de ville, un pour cinq de nature (pierre, fer, passerelle de bois), seulement d'équerre et là où rien d'autre ne passe (`ponter`) ; la rue de l'île relie deux ponts si elle tient ; l'église se voit par-dessus les toits.
- **Refusé** : ce que refuse `parcoursRame` (contrôlé dans le générateur : `zone_rame.js` est dans `SOURCE_PLAN` de page.py), un départ qui n'est pas sur un vrai bout droit, moins de deux ponts.
- Mesuré le 25/11 : 72 tirages sur 72 sans défaut (contrôle complet : sol, décor, boucle fermée à 2 cm près), 3 à 6 s de calcul ; aucun triangle de sol au-dessus de l'eau ; prêt en 10 à 13 s ; 60 images/s au banc (Chrome, 1440 × 800), 393 000 triangles au plus à l'image.

### Un lac, un aller-retour, tirés au sort (25/11, étape 15, lot 3b-2 : `jeu/lacs.js`)

Rameur → Créer un circuit → Générer → « Où tu rames » : Surprise (une des trois formes, tirée sur la graine), Autour d'une île, Sur un lac, Aller-retour. Mêmes réglages. Sans navigateur : `generer.py --activite eau --style lac|retour|surprise …`.
L'ancien « Sur une rivière » n'est plus au menu (25/11, Kiki) ; son code reste : le circuit du jour s'en sert encore.

- **Une seule idée** (`formeDouble`) : une épine, deux files parallèles (`canal` à droite, `vieux` à gauche), les jonctions d'équerre de l'île aux deux bouts. La rive du dehors est toujours à 6-8 m ; tout le reste (paysages, berges, rues, départ, miroir)
  est le code de l'île (`tirerIle`, drapeau `DB`). `forme2` = `lac` ou `retour` ; `plan_eau` dans le niveau. L'île n'a pas bougé d'un caractère (72 tirages comparés).
- **`retour`** : chaque sommet est « F » (les files se touchent : une rivière de 28 m) ou « I » (elles s'écartent autour d'un îlot en amande). Un îlot à chaque bout, dont on fait le tour (`tour`). Ponts à deux arches d'une rive à l'autre, seulement sur un bout F-F
  (`pontsDouble`) ; entre les deux files d'un bout F : roseaux, nénuphars, barque à l'ancre (jamais à moins de 4-5 m d'une file : `loinFile`). La ville est sur les deux rives.
- **`lac`** (`largesLac`) : entre les files, une bande de 45 à 85 m faite de « larges » (des eaux parallèles à l'épine, qui se recouvrent de 8 m : `reunir` n'en fait qu'une), coupées d'îlots contre une file ou l'autre ; passerelles de bois d'une rive à un îlot ;
  au large : voiliers, barques, nénuphars et joncs, là où il n'y a pas d'îlot. Le lac est resserré exprès : à 100 m d'écart, on ne voyait que du bleu.
- **Les paysages en plus** (`PAYSAGES_ILE`, clé `pour` : les formes permises) : `plage` (`g.sable` : une voie de sable jusqu'à l'eau, berge `genre: "sable"` où rien ne pousse), `crique` (`g.crique` : une petite eau qui entre dans la rive), `phare`, `village`, `voiles`, `fond` ; `tour` pour un bout d'îlot.
  Dans une forme double, `e = -1` (le côté de l'intérieur) n'a ni quai, ni rue, ni champ : un talus, et des objets seulement s'il y a un îlot là.
- **Moteur** : `calme: true` d'une eau (pas de Pokémon en plus : les larges recouvrent les files), `peu` de la zone (les Pokémon des berges et de l'eau plus espacés, 1,8) ; `parcoursRame` refuse plus de 36 m sans rive ni îlot à moins de 14 m.
- **La page ne porte plus le moteur en double** (page.py, `SOURCES`, `source_piste_page`) : `SOURCE_PISTE`, `SOURCE_PLAN`, `SOURCE_CHAMP` sont repris dans le texte du script, entre les repères « /* ----- moteur/… ----- */ » ; avec node, les chaînes d'avant. 200 Ko de moins.
- Mesuré le 25/11 : 72 tirages sur 72 sans défaut pour chaque forme (contrôle complet), 3,5 à 5 s en général ; aucun triangle de sol au-dessus de l'eau ; `chevauchements.py` : rien de plus que sur `rame-ile` ; prêt en 7 à 14 s ; au banc (Chrome, 1440 × 800) 56 à 59 images/s, 311 000 triangles au plus (l'île, le même jour : 58 à 59).

### Le circuit du jour (refait le 25/11 : `riviere/jour.py`, `riviere/outils/circuit_du_jour.py`)

Trois circuits par jour, indépendants : `rameur`, `velo`, `elliptique` (`data/riviere/jour/AAAA-MM-JJ.json`, dépôt privé ; un fichier d'avant, `eau` et `terre`, se lit encore). Les réglages viennent de la date (`options`) : ceux de « Créer un circuit → Générer ». `_chacun_son_tour` : une forme, un décor, un genre de ville
revient aussi souvent que les autres et jamais deux jours de suite. Le circuit garde son nom (« Le lac du Moulin ») ; au menu : ☀️, « du jour », le classement de sa machine. GitHub écrit celui du jour et du lendemain, et ne refait jamais un jour déjà écrit (un générateur qui change ne change pas le circuit en cours).
Essayer : `circuit_du_jour.py --jour 2026-11-26 --sortie riviere/outils/jour-essai.json`, puis le serveur d'essai avec `?jour=1`.

### La faune (25/11, Kiki : « des Pokémon à leur bonne taille, dans leur bon biome, un peu moins nombreux, un peu plus rares », « pas juste leur sprite qui rebondit »)

Sur un circuit tiré d'une zone (tous les générateurs, le circuit du jour, `rame-ile`, `velo-quais`, `ville-bois`), les Pokémon ne sont plus semés par le décor :
`moteur/plan.js` ne pose plus les objets `pokemon` d'une zone (ils restent dans le plan, pour que le hasard du reste ne bouge pas ; leurs places comptent
toujours dans la règle « jamais plus de 45 m sans rien » : sans elles, quatre circuits et un tirage de ville sur deux étaient refusés) ; à la fin, `poserFaune` (`moteur/faune.js`, pur : il se contrôle sans navigateur) découpe le tour en
**rencontres** (`rythme` de `contenu/faune.json` : une tous les 165 m au rameur, 205 m à vélo, 100 m à pied, soit ~une par minute) et tire pour chacune une
**scène** qui va avec l'endroit (`milieuEn` : rue, place, quai, parc, jardin, herbe, berge, riviere, lac, et les aires : foret, pre, champ, verger, potagers,
lande, clairiere), sur un objet (`sur` : banc, barque, péniche, ponton, meule, clôture, rocher ; `FAUNE_SIEGES`), à côté d'un objet (`pres` : terrasse,
poubelle, habitant, parasol, mare, massif…) ou dans un milieu (`dans`, `bande` : la distance au bord du parcours). Une scène n'est gardée que si on la voit
en arrivant (16 m puis 8 m avant : ni maison, ni mur, ni haie, ni talus, ni roseaux, ni tronc entre les deux ; jamais sous un pont) et si elle est assez
grande à l'écran (`assez`). Une espèce, une scène : deux fois au plus par tour, et bien moins de chances la deuxième fois. Une scène « de jour » laisse la
place la nuit à une scène de nuit (Nosferapti, Mystherbe, Fantominus, Mélofée qui dansent). **Même circuit, même jour : mêmes rencontres ; le lendemain,
d'autres** (`?faune=3` : le tirage d'un autre jour ; `?fige=1` : toujours le même). Les ouvriers d'une rue barrée (Machoc) restent.

**Leur vraie taille, sans rien grossir** : la hauteur de l'image au repos (`Idle`) = la taille du Pokédex (`part` pour un serpent), et chaque animation
garde la même échelle, calée sur ses pieds. Plus de Pokémon grossi de loin, nulle part (`sprites.js`, `rencontres.js`). Une ombre ronde sous ceux qui sont au sol.

**Ce qu'ils font** (`jeu/faune.js`, `JEUX`) : `regarde` (au repos, un geste à lui de temps en temps, `tics` ; il se tourne et saute de joie quand tu passes),
`dort`, `flane` (il va d'un point permis à l'autre, mange, s'assoit), `envol` (une volée qui picore et s'envole devant toi), `fuite` (Rattata détale vers l'abri),
`court` (Caninos, Tauros, Ponyta, Doduo courent à ta hauteur jusqu'au bout de leur terrain, puis te regardent partir), `nage`, `plonge` (il plonge juste
avant toi et ressort plus loin), `saute` (Magicarpe, Poissirène jaillissent de l'eau, avec gerbes), `arrose` (Carapuce tire un jet), `taupe` (Taupiqueur sort
de terre et rentre quand tu arrives), `teleporte` (Abra dort, et disparaît), `danse` (Mélofée en rond, la nuit), `guette` (Pikachu passe la tête derrière un
tronc), `plane` (papillons, oiseaux, Nosferapti ; Dracaufeu très haut, très rare), `hante` (Fantominus, Magnéti la nuit), `travaille`. Leurs images (toutes les
animations de Donjon Mystère) arrivent quand on approche (240 m), jamais au départ ; une scène se remet en place quand on est loin : au tour suivant, elle recommence.

Ajouter une scène : une ligne dans `contenu/faune.json` (qui, jeu, dans / sur / pres, bande, n, poids 6 courant… 0,2 très rare, moment). Ajouter une façon
d'être : une fonction dans `JEUX`. Voir sans jouer : `__faune()` (la liste des rencontres du tour). Les autres circuits (Vichy, ceux dessinés dans l'éditeur)
gardent leurs Pokémon d'avant, à leur vraie taille, avec un petit saut quand on passe.

## Moins de défauts à la source (24/11)

- **Les objets posés au sol** (decor.js, `PIED_OBJET`, `assiseDe`) : le sol est regardé sous tout le pied de l'objet, plus seulement sous son milieu. Une règle ne pose pas un objet mal
  assis ni dont le pied dépasse sur l'eau ; un objet posé par le niveau descend jusqu'au sol. Le contrôle refuse un objet qui flotte encore de plus de 15 cm (circuits non cachés).
- **D'une rive à l'autre** (champ.js, `poidsSol`) : le dessus du sol est d'une rive OU de l'autre, par taches ; une paroi prend la couleur de la rive qui la fait monter (plus de berge
  verte au-dessus, jaune ou brune au-dessous). `"decor": "classique"` garde l'ancien mélange.
- **Le bord des ombres** (effets.js, `ombreEn`) : seize lectures de la carte au lieu de quatre, un bord lisse et net ; plus de dents de scie quand le soleil est rasant (+1 ms par image sur le PC de Kiki).
- **Étais de mine** en travers de la galerie (ils étaient plantés dans l'axe, au milieu de l'eau) ; écume des rapides en traits fins ; ailes de pont en pierre.
- **Inspecter** : `python riviere/outils/inspecter.py <circuit> --pas 10` = une image tous les 10 m, en planches (hors dépôt). **À regarder avant de donner un circuit à Kiki.**
- **⚑ Signaler** (jeu/signaler.js) : en course, un toucher garde le circuit, le mètre et l'image ; l'appli les range tout de suite dans `data/riviere/signalements/<date>.json` (dépôt privé ;
  un bouton caché d'app.py, dans un fragment : la partie n'est pas rechargée), sinon au chargement suivant. À relire quand Kiki dit « regarde mes signalements ».

## Ajouter une région (un autre style)

**Le plus court : hériter.** `{"nom": "Johto", "herite": "kanto", "palette": {"feuilles": [...]}, "regles_plus": [...]}` : elle ne redit que ce
qui change (couleurs, arbres, règles en plus ; `regles` à la place de celles du parent). Une ville moderne sans Pokémon : une région qui hérite,
des rives `quai` et `ville`, des objets `immeuble`, `entrepot`, `lampadaire`, et ses propres recettes. Sinon, tout écrire :
un fichier `contenu/biomes/<nom>.json` (couleurs du ciel, de l'eau, des sols ; `rives` : un profil de hauteurs par sorte de rive ;
`palette` des objets ; `regles` de pose ; `forets` : les forêts en masse, voir « Les effets du rendu » ; `terres` : les couleurs de la terre et du goudron), un `contenu/lieux/<nom>.json`, et les
objets propres à la région dans `contenu/objets/<nom>.js`. Les niveaux choisissent leur région : `"biome": "johto"`.

## Ajouter une surface, une monture, une machine

(12/11) `paves` : une rue pavée à bordure de pierre (mode 2 de `matRoute`). Les couleurs des revêtements d'une région : `terres` dans sa fiche.

- **Surface** : `SURFACES.sable = {materiau, liquide: false, monture: "coureur", poussiere: "#E8D69C"}` (voir `matRoute` dans `surfaces.js`).
- **Monture** : `MONTURES.velo = {enfonce: 0, foulee: 0}` ; une surface choisit sa monture.
- **Les nageurs** (14/11, Kiki : « plus immersif », chaque Pokémon à sa vraie taille) : `contenu/nageurs.json` = la liste des Pokémon qui
  peuvent nager (17, choisis par Kiki sur la planche claude.ai/artifact/AeSgitR57qjcJZ1vSQEwUs) : `num`, `nom`, `enfonce` (la part du corps
  sous l'eau), `style` (`NAGES` de monture.js : `glisse`, `brasse`, `ondule`), `part` (un serpent : sa taille officielle est sa longueur,
  son sprite dressé n'en montre que 0,6). **La taille n'est pas dans la fiche : c'est celle du Pokédex** (`pokedex.TAILLES`, ajoutée par
  `page.nageurs()`). Ajouter un nageur = une ligne (page.py met sa planche dans la page). Choix au menu du rameur (« Ton Pokémon »,
  `riviere_nageur`, changé tout de suite : `changerNageur`), `?nageur=131` pour essayer. Sur la terre : le Pokémon du circuit, comme avant.
  - `sprites.js` : `Nageur` (un `Pantin` à deux matériaux : au-dessus de l'eau tel quel avec un liseré d'écume à la surface ; dessous,
    bleuté, effacé avec la profondeur, ondulant, dessiné sans contrôle de profondeur), `GABARIT` (`f` : le recul de la caméra, taille^0,42,
    de 0,76 à 1,85 ; `hw` : la demi-largeur du corps à la ligne d'eau, lue sur le sprite), gouttes de plusieurs tailles (`gerbe(…, large, nb)`).
  - `monture.js` : `nager` : la nage suit **les coups de rame** (`S.phi` de jeu.js : 0 = le coup part, 1 = le suivant est attendu) : il
    s'élance, sort un peu de l'eau, roule d'un bord sur l'autre, s'étire, son animation fait un cycle par coup ; sans coup depuis
    1,7 période, elle tourne au ralenti. Embruns continus à fond.
  - `surfaces.js` : le sillage à la largeur du corps (`uCorps` : demi-largeur, élan du coup) : eau brassée, deux bras en pointillés
    d'écume accrochés à l'eau, frange claire, col autour du corps, vague poussée devant à chaque coup, ronds des coups à sa taille.
  - `camera.js` : recul, hauteur et point visé multipliés par `GABARIT.f` (filtre de 0,9 s) ; sous une voûte, jamais plus haut que 2,9 m.
  - Le fantôme a la taille et l'enfoncement du nageur (`fantomeOublier` quand on en change). Les adversaires : inchangés.
- **Machine de sport** : `jeu/allure.js`, `MACHINES` (vrais mètres par geste, allure du décor, records à part). `?machine=elliptique`, `?machine=velo`.
  Une machine `continu` reçoit une vitesse ; `physique` : des watts deviennent une vitesse (poids, pente, air) et le décor ne triche plus avec la pente.
- **Le marcheur elliptique** (12/11, Kiki : son appareil du parc n'est pas un elliptique, les pieds restent à plat, mouvement de ski de fond) : la clé
  reste `elliptique` (sujet de la montre, records), seul le nom affiché change (`nom`, `montre` = le nom sur la montre). Au menu, « Ce que tu
  vois » : **ton Pokémon trottine** (par défaut depuis le 16/11, monture `trotteur`, voir ci-dessous) ou **à vélo** (monture `cycliste`) ;
  `?monture=cycliste` pour essayer. Les rollers (12/11) ont été retirés le 16/11 (Kiki : « ridicule »), l'ancienne vue « il court » aussi :
  qui les avait choisis voit le trot.
  **Vitesse vue** (`VISUEL`, `VU`, `kmhVus`, `allureVue` dans allure.js) : le décor défile à l'allure de ce qu'on voit, pas à tes vrais mètres
  par seconde. À vélo : 15 km/h à l'allure habituelle (55 tours/min), 20 à +25 %, 25 à +50 %, 30 au plus. Au trot : 6,5 km/h à l'allure
  habituelle, 8 à +25 %, 10 au plus (Kiki : un footing léger, 6-7 km/h à l'œil, surtout pas une course). Une vraie côte freine (`1 - pente × 6`,
  au moins 0,38), une descente lance (× 1,5 à vélo, × 1,25 au trot). Les chiffres affichés restent les vrais. **Un record par discipline**
  (Kiki, 16/11 : un circuit peut servir à plusieurs disciplines, jamais un temps de trot comparé à un temps de vélo) : `CLE_MACHINE` =
  `elliptique-trotteur` ou `elliptique-cycliste`, et les vrais mètres d'un tour (`TOUR_M`) diffèrent, donc la clé du circuit aussi.
- **Les trotteurs** (16/11, Kiki : comme les nageurs du rameur, sur la terre) : `contenu/trotteurs.json` = les Pokémon terrestres qui
  trottinent au marcheur elliptique, vus de dos, en sprites de Donjon Mystère : `num`, `nom`, `cycles` (cycles de marche par tour de jambes de la
  machine : 1 = foulées posées, 2 = foulées vives, pour un petit), `foulee` (le petit rebond de chaque foulée, pour un Pokémon d'un mètre).
  **La taille n'est pas dans la fiche : c'est celle du Pokédex** (`page.trotteurs()`). Ajouter un trotteur = une ligne (page.py met sa
  planche de marche dans la page). Choix au menu du marcheur elliptique (« Ton Pokémon », `riviere_trotteur`, changé tout de suite :
  `changerTrotteur`), `?trotteur=25` pour essayer. **Liste provisoire** (Pikachu, Caninos, Ponyta) : Kiki choisit ses trois sur la planche
  claude.ai/artifact/D6K5xVakUEcE9hDZkRRU9H (8 candidats ; Évoli, Rattata et Tauros ont 7 images de marche, les trois proposés 4).
  - `contenu/montures/trotteur.js` (une monture du CONTENU, pas du cœur) : `MONTURES.trotteur = {animer: trotter, trace: Infinity}`.
    `trotter` : **le trot suit tes gestes** : un tour de jambes = `cycles` cycles de marche, recalés en douceur sur chaque geste reçu
    (`TROT.corr`) ; sans geste, il ralentit puis finit sa foulée et se pose. Petit rebond, corps penché dans le virage, un peu de poussière à
    chaque foulée (`poussiereTrot`), ombre à sa largeur (par la hauteur dite à `OMBRE_U` : surfaces.js n'est pas retouché). La taille vient du
    corps sur la première image (`corpsTrotteur`) : la planche d'une marche qui bondit est plus haute que son Pokémon.
  - Les accroches dans le cœur (trois lignes) : `monture.js` appelle `mt.animer` si la monture en a une (après avoir choisi la rangée du
    virage) et lit `mt.trace` (les mètres entre deux poussières) ; `sprites.js` : `changerNageur` passe la main à `changerTrotteur` quand
    `trotteurActif()`. La caméra s'adapte par `GABARIT.f`, comme pour un nageur ; le fantôme a sa taille.
  - Sur l'eau (une pièce d'eau dans un circuit de terre), le trotteur redevient un Pokémon ordinaire : il n'a pas de fiche de nageur.
  - **Retours de Kiki du 18/11 (Caninos), faits** : les **adversaires sont à leur vraie taille** comme lui (`hauteurVraie` de rivaux.js : Pokédex
    et corps de la première image ; avant, la taille du dessin × 1,25 : Caninos adversaire 1,2 m, le sien 0,73 m) ; **l'ombre est sous ses pattes**
    (avant : une ellipse un peu derrière lui, côté caméra, « il flotte à 20 cm ») : `OMBRE_U.uOmbre.z` = 2 + sa taille, surfaces.js la centre un
    peu devant lui, son dos en cache la moitié, on n'en voit qu'un liseré collé aux pattes ; **il ne dérape plus dans les virages** : penché de
    2° au plus (7° avant), de trois quarts seulement dans un vrai lacet (`orienterPantin(…, .06)`, rayon < 17 m) et la caméra se penche trois
    fois moins (`MONTURES.trotteur.roulis` = 0,3, lu par monture.js → `CAM.roulisF`) ; **une côte ne le freine presque plus** (`VU.cote`,
    `VU.min` d'allure.js : au trot, −16 % à 10 % de pente, −18 % au plus ; avant, −60 % : « en footing, on garde son allure, ça consomme juste plus »).
- **Les sprites qui suivent la caméra** (17/11, Kiki : le film de fin montre ton personnage de face, de côté, d'en haut) :
  `contenu/montures/directions.js`. Un sprite est une image plate : on choisit l'image d'après l'angle entre la direction où va le personnage
  et celle d'où regarde la caméra (`angleVue` : 0 = de dos, positif = vers la droite de l'écran, ±π = de face ; `rangeeVue` = la rangée de
  Donjon Mystère, 0 = face, 2 = droite, 4 = dos, 6 = gauche). `orienterPantin(N, s, d)` : tant que la caméra est derrière (moins de 30°, le
  jeu), la règle d'avant, identique au pixel près (de dos, rangée 3 ou 5 dans un virage serré) ; sinon l'angle de la caméra. Appelée pour
  ton Pokémon (nageur, coureur, trotteur : monture.js, trotteur.js) et pour son fantôme (fantome.js). Les sprites ont 8 angles : quand la
  caméra tourne autour de toi, l'image change par crans de 45°, comme dans les jeux en sprites.
- **Le cycliste en sprite** (17/11, Kiki : « une vraie planche de sprites dessinée avec soin » ; vue par défaut au vélo et au marcheur elliptique
  « À vélo »). La planche : `contenu/montures/cycliste.png` + `cycliste.json`, notre propre dessin, faite par `outils/atelier_velo.py`
  (`python riviere/outils/atelier_velo.py`, ~5 min ; `<dossier> --apercu` pour une grande image ; `--vite` : une image sur quatre). L'atelier
  dessine un squelette 3D (vélo et dresseur articulés : pieds sur les pédales, mains au guidon) pixel par pixel à 30 pixels par mètre, trois
  tons et un trait sombre par matière, sous 7 angles (0 = de dos, 12 et 25 = les virages du jeu, 45, 90 = de côté, 135, 180 = de face ;
  l'autre côté = le miroir, jamais pour 0 et 180 : le carter est à droite) et 4 animations : il pédale (8 images), en danseuse (8),
  roue libre ramassé (4 : les rayons tournent), pied à terre (1). La tête se relève vers la face (`LEVE` : de dos comme avant) pour que
  la visière ne cache pas le visage. Couleurs-clés (`cles` de la fiche) repeintes aux couleurs de la carte du dresseur dans la page
  (`cycTons`, les tables `TENUES` de cycliste.js ; le vélo prend la couleur de la casquette ; `?tenue=` pour essayer). `page.cycliste_sprite()`
  glisse la planche dans la page (`CYCLISTE_SPRITE`, ~180 Ko ; pas dans le contrôle sans navigateur).
  - `contenu/montures/cycliste_sprite.js` : `MONTURES.cycliste` = le sprite (`pedalerSprite`) ou le vélo 3D (`MONTURES.cycliste3D`), au
    choix du menu (« Ton cycliste : En sprite / En 3D », `riviere_cycliste`, tout de suite, sans recharger : `CYC.choisir` ; `?cycliste=3d`).
    `pedalerSprite` : les règles du vélo 3D (velo.js) : pédales au rythme de la machine (`MACHINE.tourVu`, petit braquet en côte),
    `VELO.cadence` tenue à jour (jeu.js l'affiche sans capteur), danseuse au-delà de 5,5 % de montée, ramassé en roue libre dans une
    descente rapide, pied à terre après 0,5 s d'arrêt et au menu ; il penche dans le virage comme un vrai vélo (`atan(v² × courbe / g) × 1,5`,
    filtré) et la bascule s'efface vue de côté (× cosinus de l'angle de la caméra). Ombre et trace du pneu (`OMBRE_U`, comme le vélo 3D),
    poussière de la roue arrière (`trace` de la monture). Ton Pokémon (celui du circuit) court à côté, à sa vraie taille, un peu devant à ta
    gauche, saute de joie à chaque tour. Le fantôme : le même cycliste en transparence, 1,8 m à droite (`fantomeCyclisteSprite`).
  - **(1/12, Kiki : « on va prendre que le modèle tout en 3D ») : toujours « Tout en 3D »**, le choix du menu est caché (visible avec
    `?essais=1`), le réglage gardé sur la machine n'est plus lu ; les deux autres ne restent que par l'adresse (`?cycliste=sprite|mixte`).
    Ce qui suit est l'historique.
  - **Trois façons de voir ton cycliste** (17/11, Kiki) : menu « Ton cycliste » (`riviere_cycliste`, `?cycliste=sprite|mixte|3d`, `CYC.choisir`,
    tout de suite) : **Tout en pixels** (par défaut), **Vélo 3D, dresseur en pixels** (`mixte` : le vélo 3D de velo.js avec son panier et
    ton Pokémon dedans, et ton dresseur en pixels dessus : planche `cycliste_seul.png` + `.json`, `atelier_velo.py --seul`, le dresseur sans
    vélo, calé sur le vélo 3D : son pédalier (-.02, .30), ses pédales à 13,5 cm, ses poignées, sa selle ; à l'arrêt il penche à droite
    comme le vélo 3D et pose le pied droit), **Tout en 3D** (le dresseur d'un seul tenant, dresseur.js ; à facettes avant le 30/11). En `mixte`, velo.js appelle `cyclisteSurVelo` à la
    place du dresseur à facettes : l'image du pédalier suit `VELO.pedale` (image = (pédale + π/2) / 45°), la bascule suit `VELO.incl`, et
    l'image est avancée de 38 cm vers la caméra (`devant`) : devant le cadre et la selle, derrière le panier ; le fantôme : `fantomeCyclisteSurVelo`.
  - **Les roues sur le sol** (17/11, Kiki : elles rentraient dans le sol) : vu d'un peu au-dessus, la roue la plus proche descend sous le
    point d'appui ; chaque rangée de la planche connaît son plus bas pixel (`pl.bas`) et l'image est relevée d'autant (`leve`).
  - Accroches dans le cœur : `monture.js` appelle `mt.animer` avant de demander le Pokémon (le cycliste s'anime même sans lui) ;
    `camera.js` : la vitrine du menu tourne aussi autour du cycliste en sprite (`vitrine(dt, S, ancre)`), sans le décalage de côté du vélo
    3D ; `cacherVelo` cache aussi le sprite (redéfini dans cycliste_sprite.js). Records : les mêmes qu'en 3D (même machine, même vue).
- **Plein écran** (jeu.js, `PLEIN`) : demandé au premier toucher (dans l'appli : la page de l'appli entière), petit bouton sous « Son » pour
  en sortir ou y revenir ; sorti une fois, il ne revient plus tout seul pendant la visite (`riviere_plein_non`, sessionStorage).
- **Annuler une séance** : à la fin d'une vraie séance, « ✕ Annuler la séance » en haut (deux touchers) ; au menu, « Annuler la
  séance interrompue » (`riviere_encours`, avec `machine` : seule la machine du moment la propose).
- **Les séances enregistrées, toutes machines** (14/11, étape 1 du plan) : `jeu/seance.js`, `garder` écrit dans `pkm_rameur` une séance au même
  format pour les trois machines, avec `machine` ; l'appli l'envoie (`seances_rameur.ranger`) : le rameur dans `data/rameur/seances.json`,
  les autres dans `data/machines/seances.json`. Côté machine (`MACHINES` d'allure.js) : `enregistre` (les trois), `saisie` (le pavé de fin :
  le rameur seul), `capteurRequis` (le vélo : gardé seulement si un vrai capteur Bluetooth a fait avancer la séance, `S.capteurVu`, posé par
  `vitesseCapteur` en vraie séance ; sinon la fin dit pourquoi rien n'est gardé). Distances : `saisi.distance` (lue sur le rameur), `capteur.distance`
  (vélo) comptent ; `estime.distance` (marcheur elliptique, l'estimation vers le bas) s'affiche avec ≈ et ne compte jamais. Pour Poké Fit
  (`seances_rameur.MACHINES`) : rameur = `ROWING_MACHINE`, marcheur elliptique = `ELLIPTICAL`, vélo = `BIKING_STATIONARY`, chacune avec les règles
  de ce type ; une séance de la montre recouverte à plus de 50 % est remplacée (cœur et calories gardés). Le menu montre la dernière séance de
  sa machine (`D.dernieres`). Ajouter une machine : une ligne dans chacun des deux `MACHINES`.
- **Capteur Bluetooth** (`jeu/capteurs.js`, Chrome ou Edge) : home trainer, vélo, rameur ou elliptique connecté (FTMS), capteur de puissance,
  de cadence, ceinture cardio. Un home trainer pilotable reçoit la pente du circuit (voir « Une vraie route », le home trainer). **Écrit sans
  appareil** : la lecture des trames se contrôle par `window.__trames()`, tout le chemin par le faux home trainer ; à essayer sur un vrai.

- **L'ombre de la monture** (`surfaces.js`, `OMBRE_U` ; 17/11, Kiki : l'ombre tramée et la trace du pneu, « complexe et moche ») : une ellipse
  simple à deux tons nets (vélo : 0,95 × 0,26 m ; un Pokémon : 0,55 × 0,42 m), plus petite et plus pâle quand on saute ; plus de trace du pneu.
- **Ce qui suit le sol** (`contenu/objets/kanto.js` : `solLocal`, `lisseEnPente` ; 17/11, Kiki : dans les côtes, les barrières s'enfonçaient
  puis flottaient) : la barrière blanche et la glissière posent chaque poteau sur le sol à sa place et leurs lisses suivent la pente d'un
  poteau à l'autre. Un nouvel objet long (clôture, muret) fait de même.

## Les ambiances (ambiance.js, 12/11)

Tout passe par `COMMUNS` (uTeinte, uNuit, uPluie, uNeige, uSombre, la brume) et `CIEL.U` (dégradé, soleil, lune, étoiles, nuages, couverture,
éclairs) : aucun matériau ne connaît l'heure. Les matières d'un sommet (`F.matiere(n)`) : 3 fenêtre (éclairée la nuit), 7 lampe, 4 lumineux
(cristal, lave), 5 chute d'eau, 6 eau calme ; `K.lumiere(F, x, y, z, couleur, taille, toujours)` = un halo tramé, et les six lumières les plus proches éclairent vraiment ce qui les entoure (`lumieresProches`). Chaque vitre (matière 3) tire son sort : allumée entière ou éteinte, de plus en plus au crépuscule. Les étoiles sont fixes, d'éclat varié, leur nombre propre à chaque niveau (`"etoiles": 1.5` dans un niveau pour plus). Un repère lointain peut fumer : `K.panache({y, haut, large, vent, duree})`. Une région peut redéfinir `heures`,
`ambiances`, `particules`. Essai : `window.__ambiance("nuit", "pluie")`, ou `?heure=nuit&meteo=orage`.

## Les effets du rendu (15/11, étape 9 du plan)

Quatre effets, **chacun une option** : `EFFETS.eau`, `.vent`, `.foret`, `.ombres` (`depart.js`). Allumés partout, sauf là où quelqu'un dit non,
dans cet ordre : la région (`"effets": false`, ou `{"ombres": false}`), le circuit (de même : **`kanto-1km` dit `false`**, il reste identique
à l'œil), le choix du menu (Réglages, Ambiance, « Les effets » : Avec / Sans, gardé sur l'appareil, `riviere_effets`), l'adresse (`?effets=0`,
`?effets=1` : tous, même sur un circuit qui dit non, `?effets=eau,vent`). **Éteint, un effet n'ajoute pas une ligne aux shaders ni un triangle
au monde** : le monde sans effets est celui d'avant, au bit près (vérifié le 15/11 sur les 7 circuits).

- **L'eau qui coule** (`surfaces.js` : `courantEau`, `EAU_COURANT`). Chaque mètre de la piste connaît son courant (`aFlot` : vitesse le long
  de la piste, remous, calme). L'eau descend la rivière avec toi (~0,6 m/s), plus vite là où elle se resserre ; elle dévale les pentes de plus
  de 2 % ; autour d'une remontée (la Cascade), elle vient vers toi ; un lac ou la mer n'ont pas de courant. Les reflets naissent, dérivent
  avec le courant et s'éteignent (deux couches décalées d'une demi-vie) ; là où ça file, des filets clairs ; en aval d'une chute ou de
  rapides, des flocons d'écume qui s'en vont sur une cinquantaine de mètres. Rien à écrire dans un niveau.
- **Le vent** (`effets.js`, `forme.js`). Une recette dit ce qui plie : `F.vent(force, y0, y1)`. Arbres, buissons, roseaux, palmiers et la
  forêt en masse le font. Les rafales traversent le monde dans le sens du vent (`VENT_DIR`, le même que celui des feuilles et de la pluie) ;
  leur force suit le temps qu'il fait (`uVf` : 0,8 par beau temps, 2 par grand vent ou orage). Le temps du vent avance par crans de 1/10 s :
  le feuillage bouge comme un sprite animé.
- **Les forêts en masse** (`decor.js`, après les règles). `"forets"` dans la région : `[{sur, bande, maille, bosquets, objet, pres}]`. Sur les
  rives nommées, entre `bande[0]` et `bande[1]` mètres du bord, une trame de `maille` mètres d'arbres réduits à leur silhouette (`arbre_masse` :
  15 triangles, 30 à moins de `pres` = 62 m) ; `bosquets` (de 0 à 1) : seulement par taches, avec des clairières. Elles ont leur propre hasard
  et passent après tout le reste : **le décor posé un à un ne bouge pas d'un objet**. Plafond : `forets_max` arbres (3 200), éclairci partout
  pareil s'il est dépassé. Rangées par carrés de 64 m (maillages « foret », `MONDE.foret`, `MONDE.masse`). Poids : 15 000 à 48 000 triangles
  de plus par circuit, 0,03 à 0,2 s de construction.
- **Les ombres portées** (`effets.js`). Le soleil « photographie » le monde autour de la caméra (carte de profondeur de 2 048 points pour
  160 m de côté) ; `ombreEn(point, normale, distance)` dans les shaders dit si un point est caché du soleil. Deux tons, bord net, jusqu'à
  ~70 m de la caméra. Portent une ombre : terrain, rives, décor, forêt, ponts. En reçoivent : tout le monde solide (`MAT_MONDE`), l'eau (qui
  fonce et brille moins), les routes. **Les grottes n'en reçoivent pas** (`MAT_ABRI` pour les voûtes et le décor posé dans une grotte, `aAbri`
  sur la piste) : elles gardent leur lumière. Elles suivent l'heure, s'effacent la nuit, sous un ciel couvert, la pluie, la brume. La carte
  n'est refaite que si la caméra a avancé d'un cran de 10 m, si le soleil a tourné, ou quand le vent bouge les feuillages (10 fois par seconde
  au plus). La monture garde son ombre dessinée (elle bouge à chaque image).

Si la machine peine (`regler`, jeu.js), les effets partent en premier : les ombres, puis la forêt en masse, puis seulement la finesse et la
vue ; ils reviennent quand tout va bien. Coût mesuré le 15/11 sur ce PC (image de 1 024 × 768, vitrine) : environ 6 ms par image sans,
7,5 ms avec (mesures bruitées dans le panneau de Claude : le vrai verdict est `?banc=1` sur la tablette, avec puis sans).
Essais : `?effets=0`, `?effets=ombres`, `?meteo=vent`, `?heure=soir` (ombres longues), `OMBRES.images` (cartes refaites), `MONDE.masse`.

## L'écran léger (1/12, l'écran du vélo DKN)

L'écran du vélo (MT8168, 4 petits cœurs, carte graphique Mali-G52 MC2, Chrome 158) faisait 20 à 33 images/s, la tablette 60. Mesuré sur
place (Chrome du vélo piloté depuis le PC, `?banc=20`, circuit du jour vélo et « La boucle des Quais ») :
- **la carte graphique freine, par la quantité de monde** : sans le monde, 56 images/s ; en couleur unie partout, 45 au plus ; une image
  2,6 fois plus petite ne donne que +34 % ; ombres portées +4 images/s, forêt en masse +2, vue à 260 m +4, contour +1 ;
- le processeur : ~25 ms par image sur 47, dont le dessin 12 ms (1 537 maillages, dont 1 325 morceaux immobiles du monde), le HUD 4,5 ms
  (+ 3 mises en page complètes par image : `majCarte` et `majProfil` relisaient la largeur de leur canevas juste après les chiffres),
  les ombres 2,5 ms ;
- la construction du monde prend 50 à 67 s sur cet écran (10 s sur le PC).

Alors **`LEGER`** (`moteur/depart.js`), reconnu tout seul d'après la carte graphique (Mali-G31/G51/G52, G57 et G68 à 1 ou 2 cœurs, Mali-T,
PowerVR, Adreno 3xx à 5xx) ; `?leger=1`, `?leger=0`, ou `riviere_leger` = 1 ou 0 sur la machine : vise **30 images/s qui tiennent** (au lieu
de 20 à 33 en dents de scie), sans ombres portées ni forêt en masse (les shaders ne les portent même pas ; `?effets=1` les remet pour
comparer), une image d'un cran moins fine (`FINESSE.cran` = 1 : 360 pixels de haut en plein écran sur le vélo, 323 avec la barre de
Chrome) et la brume à 260 m au lieu de 400 dès le départ (la qualité peut encore baisser), HUD récrit 10 fois par seconde. Pour tous :
la carte et le profil ne relisent leur taille qu'une image sur 30 (plus de mise en page forcée).

Résultat sur le vélo (même course de 75 s, faux vélo, circuit du jour) : avant, 26,4 images/s en moyenne, de 19 à 32, image la plus lente
86 ms ; après, 28 en moyenne, collé à 29-30 presque tout le temps, plus bas 21, plus lente 35-52 ms. Les petits creux qui restent tombent
quand un Pokémon de la faune est téléchargé en approchant, ou qu'un objet neuf est dessiné pour la première fois (shader à compiler).
Le seul ralentissement sans remède ici : la construction du monde, ~55 s sur cet écran.
Le vent et l'eau qui coule restent allumés : mesurés sur le vélo (1/12, 4 courses en alternance, sans limite de 30, image et vue de
l'écran léger), 32,5 images/s en moyenne avec, 33 sans : l'écart est dans le bruit. Sans limite, l'écran léger fait ~32-33 : la limite à 30
garde un peu de marge.

**Deuxième passe (1/12, après les deux tours de Kiki : « 30 images/s stables, ça peut être OK », le décor pixelisé passe, le personnage trop
pixelisé non)** :
- **le héros net** (`NET`, `herosAPart` de rendu.js ; `?net=0|1`) : le monde reste en gros pixels, mais le vélo, son dresseur (3D ou sprite)
  et le Pokémon qui court à côté sont rangés dans la couche 2 et redessinés par-dessus à la finesse de l'écran (image k fois plus grande,
  k entier : 360 × 2 = 720 sur le vélo ; × 3 coûtait 2,5 images/s avec le dresseur 3D) ; le monde y écrit sa profondeur en s'agrandissant (`gl_FragDepthEXT` dans `POST`), donc ce qui est
  devant le héros le cache bien. Pas de contour sombre autour du héros. Coût non mesurable sur le vélo. Le nageur (dans l'eau) n'y passe pas ;
- **plus d'à-coups au premier passage** : les morceaux du monde partaient vers la carte graphique la première fois qu'ils entraient dans le
  champ (244 → 458 formes envoyées en 75 s de route, des chutes à 7 images/s pendant 1 à 3 s) ; maintenant tout part au chargement
  (`toutEnvoyer` : une image de tout le monde, rien de caché, dans une cible de 4 × 4), les images des Pokémon aussi (`initTexture` des
  `Pantin`), et la faune est chargée en entier au départ (`construireFaune`) au lieu de 240 m avant chaque scène ;
- **le détail d'une longue ville bascule plus tôt vers sa version simple** (`LOIN_K` = 0,65 : `VU_DE` et le sol fin à ~85 m au lieu de 130) ;
- le terrain n'est plus calculé au-delà de 320 m de la piste (440 ailleurs ; `VU_LOIN` lui-même ne change pas : la note des circuits en dépend).

Mesuré sur le vélo, tour complet au banc (`?banc=20`, circuit du jour vélo) : 28,1 images/s, 3,5 % d'images en retard (70 % ce matin sans
l'écran léger), le pire 1 % à 19. Une fois, un arrêt de 3 s où tout le jeu ralentissait d'un coup (le son, le HUD, tout) : la machine était
prise ailleurs, pas notre dessin. La construction reste à ~57 s (le terrain 16 s, la ville 29 s, le décor 9 s ; temps réparti sur tout le
moteur, pas un point chaud) : le prochain chantier serait de garder un monde déjà construit sur la machine.

**Troisième passe (1/12, Kiki : « on va prendre que le modèle tout en 3D », carte blanche sur le chargement)** : le cycliste est toujours
« Tout en 3D » (voir plus bas). Mesuré sur le vélo avec lui : sa peau recalculée à chaque image coûte ~4 ms (5,4 avant : `Math.hypot`
remplacé par `Math.sqrt` dans `drPeau`), le héros net à × 2 ; tour complet au banc : 28 images/s, 6,7 % d'images en retard (le sprite
d'avant : 3,5 %) ; une course de 80 s : 28,4 en moyenne. Chargement : la construction rend la main au menu toutes les 150 ms au lieu de 40
(`TRANCHE` de depart.js) et les shaders ne sont plus vérifiés un à un (`renderer.debug.checkShaderErrors`) : 52,8 s au lieu de 57-61.
Attention pour mesurer : écran du vélo en veille = Chrome ne dessine plus et construit plus lentement (82 s) ; le rallumer
(`adb shell input keyevent KEYCODE_WAKEUP`) et remettre Chrome devant.

**Le chargement mesuré de près (1/12, profil sur le vélo, temps compris ce que chaque fonction appelle)** : sur ~60 s, le sol de la ville
(`construireZone`) 27,5 s, le terrain 14,2 s (`celluleSol` → `hSol` : le vote de la piste et `PLAN.bord`), le décor 7,7 s, l'envoi à la
carte graphique 8,7 s (surtout l'attente qu'elle ait tout avalé). Trois économies **sans rien changer au monde** (empreinte de toute la
géométrie de 6 circuits, avant / après : identique au bit près ; vichy-lac, rame-ile, velo-quais, ville-bois, circuit du jour vélo, avec et
sans écran léger) : le terrain ne fait plus voter la piste au fond d'une ville (`PLAN.bord` < -30 m : aucun triangle n'y est dessiné, la place
sur la piste reste exacte pour la taille des mailles) et ne calcule plus `PLAN.bord` deux fois (`hSol(x, z, bord)`) ; le sol de la ville garde
la pente (`normale`) et la hauteur de la chaussée (`chaussee`) de chaque point exact au lieu de les refaire pour chaque triangle qui le
partage. Sur le vélo : terrain 14,1 → 12,2 s, ville 27,3 → 25,6 s ; chargement 47 à 54 s selon l'essai.
**Calculer la nuit, sur GitHub, ce que le vélo calcule** (l'idée du 1/12) : mesuré, ça ne vaut pas le chantier pour l'instant. Ce qui coûte
vraiment, ce sont les maillages (le sol de la ville : 1,3 million de sommets, ~50 Mo : intransportable) ; ce qui se transporterait (les votes
du sol, ~10 s) demanderait un fichier de plusieurs Mo par circuit, une nouvelle route dans Pathetico et un contrôle bit à bit, pour passer de
~50 à ~40 s. La vraie piste pour ne plus attendre : partir pendant que la suite se construit (comme les longues routes par tronçons), à faire
pour les villes.

**La barre de chargement (1/12, Kiki : « une barre qui avance de manière régulière, qui ne se bloque pas, même si ça prend entre 30 s et
1 min »)** : avant, chaque étape avait une part fixe datant du 17/11 : sur le vélo, le sol de la ville (25 s, la moitié du temps) comptait
pour 2 % (58 → 60 %), et l'envoi à la carte graphique (5 à 12 s d'un bloc) restait à 99 %. Maintenant (`batirMonde`, jeu.js) :
- chaque étape compte pour le temps qu'elle a pris en moyenne aux deux derniers chargements de la même sorte de circuit sur l'appareil
  (`riviere_chantier_<zone|autre|troncons>[_leger]`) ; la première fois, `CHANTIER_ATTENDU` (mesuré sur le vélo ; le PC : trois fois plus vite) ;
- pendant une étape, la part suit le temps écoulé (au rythme du temps jusqu'à 90 % de l'étape, puis de plus en plus doucement, sans s'arrêter),
  mise à jour à chaque pause de la construction (~7 fois par seconde) ; `CHANTIER.etapes` = [nom, ms] ;
- les longs blocs sans pause sont coupés : `remplirZone` est devenue un générateur (`remplirZonePas`, une pause entre ses parties et toutes
  les 1 500 cases de ses deux balayages ; `remplirZone()` le fait d'un coup pour le contrôle sans dessin), `toutEnvoyer` envoie par paquets
  de 40 maillages, la vérification finale et les adversaires sont une étape (« fin ») ;
- **pas d'animation du navigateur** sur la barre : une barre animée en continu (transition CSS) ralentissait la construction d'un tiers sur le
  vélo (48,7 s → 65 s).
Sur le vélo : environ 2 % de plus chaque seconde de 0 à 92 %, puis 100 % ; le plus long blocage pendant la barre : 1,6 s (il reste 2,7 s
à l'ouverture de la page, avant le menu). Monde identique au bit près (6 circuits).

**Ce qui freinait vraiment (1/12 au soir, étapes 2 et 3 du bilan, mesures sur le vélo en plein écran)** :
- **Les instruments** (rien dans le jeu) : `riviere/outils/mesures.js`, servi par le serveur d'essai à `/mesures.js` et exécuté dans la page
  (`__empreinteMonde()` : l'empreinte de tout le monde immobile, triangle par triangle, chaque attribut et sa façon d'être dessiné, quelle que
  soit la façon dont il est rangé ; `__dessins()`, `__parcours(50)` : dessins et sommets par sorte ; `__essais([...])` : des variantes du rendu
  dans la vraie boucle, en alternance ; `__occlusion()` : ce qui, dans le champ, est entièrement caché) ; `velo-ecran/cdp.py` (le Chrome du
  vélo piloté depuis le PC : ouvrir, eval, fichier, trace, profil) ; `velo-ecran/banc.sh` (un tour au banc, en plein écran) ; `?ips=60` (sans la
  limite de 30) ; `captures.py --leger` ; la charge de la carte graphique : `adb shell cat /proc/mali/utilization`, sa fréquence :
  `/proc/gpufreq/gpufreq_var_dump`.
- **Deux idées fausses** : les « 1 537 dessins par image » sont en fait ~1 250 morceaux dans la scène, dont 70 à 150 dessinés par image : le
  nombre de dessins n'est pas le frein. Les « 18 ms de coût fixe » sans le monde : le plafond de l'écran (60 images/s) et la carte graphique qui
  baisse sa fréquence quand elle a peu à faire (450 MHz au lieu de 800). Vrai coût fixe : ~3-4 ms pour que Chrome affiche la toile (hors de
  notre portée), ~2,5 ms pour le contour, moins d'1 ms pour le ciel et le héros.
- **Le vrai frein : les sommets.** La carte graphique est à 99 % ; le monde lui arrivait en triangles « en vrac » (chaque coin calculé à part,
  même là où quatre à six triangles se touchent avec les mêmes valeurs) : 3,1 millions de sommets pour le circuit du jour vélo, ~340 000
  dessinés par image en moyenne, 480 000 au départ. Preuves : un shader réduit à rien, même géométrie, +20 images/s ; une image plus petite,
  +2,5 seulement ; la lumière des lanternes, rien.
- **La chaleur** : l'écran bride sa carte graphique à 560 MHz quand le processeur atteint 55 °C (`mtktscpu`) : après ~10 min sans limite, 34
  images/s au départ au lieu de 46. Moins de travail par image, c'est aussi moins de chaleur : la limite à 30 garde la marge pour une longue
  séance. Pour mesurer : laisser refroidir sous 42 °C entre deux bancs (`/sys/class/thermal/thermal_zone0/temp`).

Fait (pour tous les appareils, l'image est la même) :
1. **Les sommets partagés et le monde immobile** (`moteur/immobile.js`, étape « immobile » de `batirMonde`) : chaque maillage du monde qui ne
   bougera plus (`MONDE_FIXE` : terrain, rives, piste, sol de la ville, décor, forêt, eau, ponts, tunnels) garde ses triangles exacts mais ne
   porte plus qu'une fois chaque coin identique au bit près en tout (un index) : 3,17 → 1,12 million de sommets ; et il ne fait plus recalculer sa
   place à chaque image (`matrixAutoUpdate`, la scène aussi). 3,3 s de plus au chargement sur le vélo, mais l'envoi à la carte graphique passe de
   ~6 à 1,4 s (0,7 s sur le PC). Ce qu'on ajoute à la scène plus tard (un tronçon, une voiture qui passe) n'y passe pas.
2. **Le contour à la finesse du monde** (`POST.petit`, `POST.copie`, `cible2` de rendu.js, avec le héros net seulement) : calculé à la finesse
   du monde (960 × 540 en plein écran sur le vélo depuis l'étape 4, 640 × 360 après un cran de finesse en moins) au lieu de chaque pixel de l'écran, puis agrandi par une copie qui pose la profondeur du monde pour le héros. Au pixel près.
3. **La passe du héros** ne fait plus parcourir à three.js les ~1 250 morceaux du monde (`scene.children` = le héros, le temps de cette passe).
4. Au passage : une ligne de `drPeau` (dresseur.js) était restée derrière un commentaire (la normale du triangle pas ramenée à 1 ; sans effet à
   l'écran, le shader le refait).

Résultats sur le vélo, banc d'un tour en plein écran sans limite, circuit du jour vélo du 1/12 : **avant 42,7 images/s, 30,7 % d'images en
retard, le pire 1 % à 19 ; après 54,5, 6,3 %, 29** ; au départ (l'endroit le plus lourd) 34-35 → 46-50. Chargement 54,1 → 55,7 s. **Avec la limite à 30 (le vrai jeu) : 28,9 images/s, 0,6 % d'images en retard, le pire 1 % à 29** (avant : 6,7 % avec le cycliste 3D). « La boucle des Quais » sans limite : 51,8, 11,2 % en retard. Monde
identique : empreinte de `__empreinteMonde` avant / après identique sur 10 essais (vichy-lac, rame-ile, velo-quais, ville-bois, circuit du jour
vélo ; avec et sans écran léger) ; images de l'écran léger (circuit du jour, 10 vues) identiques au pixel près, sauf la pluie et le compteur.

Pas fait, mesuré (à reprendre si l'étape 4, le décor proche plus net, manque de marge) :
- **la visibilité calculée d'avance** : au départ, 56 des 94 morceaux dans le champ sont entièrement cachés (98 000 sommets sur 401 000) ; les
  retirer tous : 49,5 → 56 images/s, ~2,4 ms au mieux (une visibilité d'avance, avec ses marges, en gagnerait peut-être la moitié). C'est le
  chantier qui risque le plus de faire surgir un objet ; l'objectif est atteint sans ;
- **regrouper les morceaux par carrés** : inutile pour la carte graphique ; pour le processeur, three.js parcourt encore les ~1 250 morceaux
  (~2,5 ms par image) ; des groupes de carrés écartés d'un coup quand ils sont hors du champ le réduiraient sans rien changer à l'image ;
- **le processeur** : à ~50 images/s il est occupé à ~76 % ; le plus cher, la peau du dresseur (`drPeau`, ~4,8 ms par image), puis ce parcours.
  À 30 images/s, il reste large ;
- **les versions simplifiées au loin** : pas nécessaires.

**Étape 4 : le décor proche aussi net que le cycliste (2/12, accord de Kiki : « 4a puis 4b »)** :
- **Ce que coûte un monde plus fin** (vélo, point le plus lourd, la digue du circuit du jour, sans limite d'images ; le monde et le héros net) :

  | monde / héros | avant 4a | avec 4a (bruit-texture) |
  |---|---|---|
  | 360 / 720 (l'ancien réglage) | 49,7 | 55,5 |
  | 540 / 540 | 38,9 | 49 |
  | **540 / 1080 (retenu : ×2 exact sur l'écran de 1080)** | 32,5 | **40,5** |
  | 720 / 720 | 25,1 | 34 |

  Le monde en 720 est trop juste (29 ms au pire endroit pour un budget de 33 ; une carte graphique qui chauffe passe sous 30) ; 1080 : 13 images/s.
- **Où part le temps (4a)** : pas dans les valeurs passées de chaque sommet (un fragment réduit à elles seules : −0 à +3 images/s ; `mediump` +2),
  ni dans la lumière (rien) : **dans le calcul de couleur du sol de la ville** (`planFS`, plan_dessin.js : `MAT_ZONE`). Rendu trivial, tout le reste
  gardé : 38,6 → 57 images/s (≥ 9 ms en 540). Dedans : le **bruit procédural** (une dizaine de hasards par pixel, chacun un sinus ; un « bruit
  lissé » = quatre hasards) pèse ~7 ms (sans bruit : → 53), dont ~2,7 ms pour les seuls sinus (un hasard sans sinus : +1 image/s seulement, le
  lissage reste). Ailleurs sur le tour (rues, quais) l'original est déjà à 52-56 en 540 : seul le départ est lourd.
- **4a : le bruit lu dans une texture** (`BRUIT_PLAN`, `BRUIT_PLAN_FS`, `BRUIT_PLAN_U` de plan_dessin.js, **écran léger seulement** : le texte du
  sol de la ville du PC et de la tablette est le même qu'avant, contrôlé par empreinte de texte ; leur monde, par `__empreinteMonde`). Une texture de
  hasard de 256 × 256 (R8, répétée, 64 Ko) : `h21(cellule)` = une lecture, `vb(p)` = une lecture filtrée par la carte graphique (même lissage
  « smoothstep »). 38 → 48 images/s au départ (≈ 5 ms). Le grain a le même aspect, les cases tirent d'autres valeurs.
  **Découverte (à connaître)** : l'ancien hasard `fract(sin(…) × 43758)` est **dégradé en nombres 32 bits** sur les coordonnées du monde :
  sur le PC (SwiftShader), 2 à 6 % de « petits cailloux clairs » au lieu de 1,2 % voulus et aucun caillou sombre ; **sur la carte graphique du vélo,
  le chemin de terre de la digue sortait lisse, beige-gris, sans grain et à bords nets** (sol de `vT` 10-11 : bords effilochés et cailloux
  perdus). Le hasard-texture donne les bonnes proportions partout : le chemin est maintenant brun, grenu, aux bords effilochés, comme sur PC et
  tablette ; l'asphalte et les trottoirs de la ville se ressemblent avant / après.
- **Le défaut, mesuré (2/12, `riviere/outils/hasard_gpu.js`, un petit programme de test qui tourne sur n'importe quelle carte graphique)** : **la
  carte graphique du vélo (Mali-G52 MC2) renvoie 0 pour tout sinus dont l'argument dépasse ~500 000** : le hasard par sinus y est parfait près de
  l'origine (1,7 % sous 0,012, 1,4 % au-dessus de 0,985, 256 valeurs distinctes jusqu'à 1 000 cases), puis **une seule valeur, 0, à partir de
  2 000 cases** (l'argument vaut 127,1 x + 311,7 z). Le monde de nos circuits fait plusieurs centaines de mètres et les shaders indexent des cases
  de 20 cm à 1,5 m, parfois le long de la rivière (jusqu'à 6 000 cases) : tout ce qui en dépend était dégradé sur le vélo au-delà de quelques
  centaines de mètres de l'origine ou du départ de la rivière. **L'eau** sortait en mosaïque chargée de carreaux clairs (chaque case passait le test
  « hasard < seuil » : reflets, filets de courant et flocons partout) au lieu d'une eau bleue calme aux rides et reflets clairsemés, aux ronds de
  pluie et à la ligne d'écume propre du bord ; les routes y perdaient leurs graviers, les chutes d'eau et les mares de `MAT_MONDE` leurs étincelles.
  **Corrigé sur tous les appareils (décidé avec Kiki le 2/12, après des images avant / après sur le PC)** (`H21_GLSL` de rendu.js, utilisé par `MAT_MONDE`, l'eau, la route et la bande de rue de surfaces.js) : un
  hasard sans sinus (Hoskins : produits et parties fractionnaires, juste jusqu'à ~1e5), qui garde un hasard différent pour une entrée décalée
  d'une fraction (les reflets s'allument par phases). **Le sol de la ville (`MAT_ZONE`) et le ciel gardent exactement leur texte d'avant sur PC et tablette** (empreintes
  de texte 5185d422 et 49012871) ; sur le vélo le sol a sa texture. Le ciel (étoiles : petits nombres) et la fumée gardent le sinus, ainsi que **le nageur du rameur** (`NAGEUR_FS` de
  sprites.js : l'argument `floor(uT*6)*311,7` dépasse ~500 000 après ~4,5 minutes de séance sur un Mali) : pas corrigés, à reprendre si un rameur
  joue un jour sur l'écran du vélo. **La tablette de Kiki est ce PC** (Xiaomi Book S, Adreno 685, D3D11) : le test donne « déformé dès 500 cases, pratiquement constant dès 10 000 cases »
  (14 valeurs distinctes à 20 000). Vu sur ce PC, avant / après (`riviere/outils/planches/pc-hasard-*.png`, hors dépôt) : l'eau d'un circuit en ville loin du
  départ se couvrait de traits blancs en courbes et de petits rectangles (une version atténuée de la mosaïque du vélo), elle est maintenant calme ; l'eau du
  lac du rameur, la campagne et les chemins : identiques à l'œil, seule la place des petits reflets et des cailloux change. Mesure propre, dans la même page
  au même instant (`ancien_hasard` de mesures.js) : sol 0,15 à 1,7 % de pixels différents (le bruit de mesure), eau de la digue 10,8 %.
  **La page de test est en ligne** : `https://pathetico.pages.dev/hasard.html` (fabriquée par `pathetico.py` avec le petit test, `riviere/outils/hasard.html` ;
  aucune donnée, jamais indexée, derrière la même connexion que le jeu) : à ouvrir sur la tablette, elle dit en français si le hasard y est bon, déformé
  ou constant, et donne une ligne à copier. Résultats connus : vélo (Mali-G52) **constant dès 2 000 cases** ; ce PC = la tablette (Adreno 685, D3D11)
  **déformé dès 500 cases et pratiquement constant dès 10 000 cases** (196 valeurs distinctes à 500, 28 à 10 000, 14 à 20 000 : plus de cailloux
  clairs, aucun sombre) : sur un grand circuit, le sol et l'eau peuvent être dégradés loin du départ, là aussi. Le PC / la tablette gardent le
  hasard par sinus pour l'instant (leur rendu ne change pas sans l'avis de Kiki, images avant / après à l'appui : variante `robuste` de
  `riviere/outils/mesures.js`). (2/12, relecture) la page retient le pire état et dit où chacun commence (avant : le premier défaut trouvé seulement,
  « déformé » pour ce PC) ; `tests/test_pathetico.py` contrôle son verdict avec node.
- **4b : la finesse** : `FINESSE.cran` part de 0 sur l'écran léger aussi (`rendu.js`) : **monde en 540 pixels de haut en plein écran** (1,5 fois plus fin
  qu'avant), **héros net à 1080** (`NET.k` = 2 : le plafond de 760 pixels passe à 1 100 dès que le monde fait 480 ou plus ; à 360 il reste à 760,
  héros à 720) : le monde fait pile ×2 sur l'écran, le cycliste ×1. Le régulateur (`regler`, jeu.js), seulement sur l'écran léger : la finesse
  baisse d'un cran (540 → 360, héros 720 : l'ancien réglage) sous 26,4 images/s (0,88 × 30) pendant 3 secondes (avant : 22,5 pendant 2) ;
  les autres crans (vue, forêt) comme avant. `?h=720` impose une autre hauteur de monde, sans régulateur.
- **Résultats sur le vélo** (circuit du jour vélo du 2/12, plein écran, de l'écran frais à moins de 42 °C) : **à 30 images/s (le vrai jeu) : 29,0
  images/s, 0,5 % d'images en retard, le pire 1 % à 29, le régulateur n'a pas bougé, 48,6 °C en fin de tour** ; deux tours de plus à chaud :
  0,5 % puis 0,3 % en retard, 49,5 puis 49,8 °C (sous les 55 °C où l'écran bride). Sans limite : 45,9 images/s (54,5 avant, avec le monde en 360).
  Chargement 55 à 60 s (comme avant). Sans limite, l'écran monte à ~58 °C en un tour et bride sa carte graphique ; à 30 images/s il reste vers 50 °C.
- **Pas fait** : le monde en 720 (34 images/s au pire endroit : trop juste) ; une profondeur du héros écrite seulement dans son rectangle (la copie du
  contour agrandi écrit la profondeur sur tout l'écran : 4 ms de plus avec le héros à 1080 qu'à 540 ; un « scissor » les rendrait en partie) ;
  la visibilité calculée d'avance ; le hasard par sinus des autres shaders.
- **Outils (écran du vélo)** : `velo-ecran/ouvrir.sh "<adresse>"` (frais, plein écran, monde prêt ; `--garer` pour le laisser refroidir),
  `velo-ecran/banc.sh "<adresse>" [ips] [chaud]`, `velo-ecran/capture.py <dossier> <mètre> <variante…>` (la toile du jeu, sans le HUD, dessinée et
  lue dans la même tâche : le seul moyen d'avoir deux images comparables ; `adb screencap` bouge entre deux prises), `__capture`, `__variante`,
  `__essais`, `z_ancien`, `avant4` de mesures.js, `captures.py --leger --h 360`. **Pièges** : chaque ouverture ajoute un onglet au Chrome du vélo
  (les scripts ferment les leurs, jamais le dernier avant d'en ouvrir un autre : Chrome remonterait un onglet du vrai jeu, qui chauffe l'écran) ;
  un onglet resté derrière ne dessine plus rien (le banc ne finit jamais) ; l'écran à plus de 55 °C fausse tout.
  Avant / après de l'étape 4, vu sur le vélo : `riviere/outils/planches/velo-etape4-zoom.png` et `-vues.png` (hors dépôt).
- **Relecture du 2/12 (Opus), corrigé** : (1) **le fantôme à vélo n'était plus dessiné sur l'écran léger** : copie de `VELO.g`, il est dans la couche 2,
  mais la passe du héros ne dessinait que `herosAPart()` ; il y est ajouté (`FANTOME_VELO.g`). Avant / après sur le vélo :
  `riviere/outils/planches/velo-fantome-avant.png` et `-apres.png` (hors dépôt). (2) **Le régulateur** défaisait à tort une baisse de finesse : bridé à
  30, il fallait remonter à 30 pile (26 × 1,12) ; sur l'écran léger seulement, une baisse a réussi dès `min(avant × 1,12, 0,93 × 30)` = 27,9
  (simulé : 26, 26, 26 puis 29 garde la baisse ; rien qui change la défait toujours ; hors écran léger, identique). (3) La page `/hasard.html`
  retient le pire état (voir plus haut). (4) `velo-ecran/cdp.py` n'agit plus que dans un onglet d'essai (`localhost:8780`) : sans lui, il refuse
  (code 1) ; plus jamais l'onglet « pathetico » du vrai jeu ni le premier venu. (5) `ouvrir.sh` et `banc.sh` n'attendent plus sans fin une
  température vide (adb muet) : 25 min au plus, puis un message. Banc d'un tour après coup (circuit du jour vélo du 1/12, écran frais, 30 images/s) :
  **29 images/s, 0,4 % en retard, pire 1 % à 29, 51,6 °C en fin de tour** ; sol de la ville et ciel du PC et de la tablette identiques (empreintes de texte) ; l'eau, les routes et le décor y ont le hasard sans sinus depuis le 2/12 (après l'accord de Kiki).
  **Piège** : une page `&fige=1` laissée ouverte dessine toujours et chauffe l'écran (53,7 °C) : la garer (`ouvrir.sh --garer`) après des captures.

**Phase 1 du plan graphique du vélo (2/12, `riviere/VELO-GRAPHISMES.md`) : les gains techniques « gratuits », un lot par technique, chacun mesuré
sur le vélo** (circuit du jour vélo du 2/12, au départ = l'endroit le plus lourd, temps d'une image sans la limite de l'écran par `__chronos` de
mesures.js, variantes en alternance dans la même page ; images comparées dans la même page par `capture.py`, ou d'un chargement à l'autre par
`__garder` / `__ecarts`, caméra gardée avec l'image). **Découverte qui explique tout le reste** : depuis l'étape 4 (monde en 540), au départ, ce sont
**les pixels** qui fixent le rythme, plus les sommets : sur cette carte, le calcul des sommets et celui des pixels se font en parallèle, l'image prend
le temps du plus lent (monde en 360 : 23,8 → 17,7 ms ; couleurs du monde simplifiées : → 18,2 ; contour retiré : → 21). Ce qui allège les sommets
ne se voit donc que s'il allège aussi la mémoire lue.
1. **Triangles rangés pour la mémoire de sommets** (`rangerTriangles`, méthode Tipsify, puis sommets dans l'ordre d'usage ; `moteur/immobile.js`) :
   la file simulée de 16 coins recalcule 13 % de coins en moins (1,27 → 1,11 par triangle), image identique (même empreinte), **mais rien sur le vélo**
   (41,8 → 41,9 images/s ; 47,5 → 47,6 ailleurs ; même allégé en pixels, rien) : la Mali-G52 calcule chaque coin distinct d'un dessin une fois,
   quel que soit l'ordre. **Éteint** (1,9 s de chargement pour rien) ; `?ordre=1` le rallume.
2. **Les positions sur 16 bits** (`positions16`, `COMPACT`, `?compact=0|1`, écran léger seulement) : à l'arrêt, **23,9 → 20,5 ms par image au départ**,
   −1,7 ms en moyenne sur 7 endroits du tour ; **mais en roulant (banc d'un tour), presque rien** : 42,3 / 42,5 → 42,8 images/s (voir le bilan plus bas). Chaque
   coordonnée arrondie sur une grille commune de 1/512 m (1 mm d'écart au plus ; à 2 m de la caméra, un pixel du monde fait 3,6 mm) ; la matrice du
   morceau rend la place (× 1/512 + son origine, des nombres exacts) : deux morceaux voisins arrondissent un coin commun au bit près, pas de fente
   (vérifié sur le vélo : seuls des pixels isolés au bord des objets bougent, < 1 %). 1 319 géométries, tous les morceaux de moins de 128 m (le fond
   lointain d'une ville, 1,3 km, garde ses nombres à virgule) ; seulement les matériaux qui prennent la place par la matrice sans en tirer la normale
   telle quelle (`sansEchelle` : le monde normalise la sienne ; le sol de la ville et la route ne s'en servent pas). Chargement inchangé.
   **Normales et couleurs sur 8 ou 16 bits : aucun gain** (elles ne sont lues que pour ce qui se voit) : pas faites. **Piège** : une couleur à
   4 composantes change le programme de three.js (couleur avec transparence) et des objets disparaissaient : un faux +29 % au premier essai.
3. **Bords lissés** : le MSAA de three.js (cible multiéchantillonnée puis résolue) : **+23 ms**, +10,8 ms avec une seule résolution par image (le ciel
   retiré) ; Chrome n'offre pas au jeu la résolution dans la mémoire de la carte (`EXT_multisampled_render_to_texture`) : **refusé**. À la place,
   **FXAA** (la version courte de Timothy Lottes, domaine public) dans la passe du contour, à la finesse du monde (`AA`, `?aa=0|1`, avec le héros net) :
   **+1,6 ms**, bords des toits, voitures, marquages et haies lissés, le cycliste intact. **Éteint après le tour de Kiki (2/12)** : il bave les
   personnages en pixels (les villageois « en aquarelle ») et les petits objets au loin (une voiture floue) ; `?aa=1` le rallume. Le chemin de terre flou au
   second plan (son signalement du même tour) n'est pas lui : c'est l'effacement des graviers plus fins qu'un pixel (`fin()` de plan_dessin.js), à revoir
   avec la direction artistique (phase 0).
4. **L'agrandissement net** (`NETTETE`, `?nettete=1`, éteint) : le monde lissé à l'agrandissement puis la netteté RCAS de FSR 1 (AMD, licence MIT)
   à la finesse de l'écran : la plus belle image (sans gros pixels, nette comme le cycliste) mais **+4,8 ms** (cinq lectures pour 2 millions de pixels).
   Mesurés et écartés : le lissage seul (gratuit mais flou) ; la netteté à la finesse du monde (+2 ms, une passe de plus, le grain de la route trop dur).
   Images : `riviere/outils/planches/velo-nettete-depart.png` et `-bois.png` (hors dépôt). **Choisie par Kiki (2/12), puis laissée éteinte après le
   banc** : avec elle, un tour à 30 images/s donne 27,7 images/s et **9,2 % d'images en retard** (0,6 % sans elle) ; dans le jeu, le régulateur aurait
   baissé la finesse de tout le décor. Essayés pour la payer : la netteté dans la passe du contour (presque gratuite, mais l'image reste celle du lissage
   seul ; à pleine force, le grain de la route durcit) ; ne plus écrire la profondeur du monde hors du héros dans la copie agrandie (−0,6 ms seulement).
   À rallumer quand les phases 2 et 3 auront libéré ~5 ms.
5. **L'étalonnage par table de couleurs** (`ETAL`, `?lut=neutre|chaud|frais|cine`, éteint ; écran léger et WebGL 2) : une table 3D de 16³ ; le monde
   étalonné à sa finesse dans la passe du contour, le héros dans ses propres matériaux pendant sa passe (`etalHeros`, `uEtal` = 1 le temps de la passe ;
   un matériau qui ne sait pas s'étalonner apprend une fois : son `main` devient `main0`). **+0,8 ms**. Une passe finale sur tout l'écran : +2,3 ms, +4,2
   avec la table : écartée. **La table garde l'écart à la couleur d'origine (+ 128), pas la couleur** : la lecture lissée en 3D de la Mali-G52 perd un cran
   sur 1,5 % des pixels quand les trois couleurs varient ensemble (mesuré : exacte quand une seule varie) ; une table neutre est une valeur constante, rendue
   exactement : **image identique au bit près** (vérifié sur le vélo). (Le lissage fait à la main, 8 lectures : exact aussi, mais +3,9 ms.) Trois ambiances à
   montrer à Kiki : `riviere/outils/planches/velo-etalonnage-*.png` (hors dépôt). **Kiki a choisi « ciné » (2/12)** : allumée par défaut sur l'écran
   léger (`?lut=0` pour aucune). Banc d'un tour : à 30 images/s, 28,9 images/s et 1,1 % d'images en retard (0,6 % sans elle) ; sans plafond 38,7.
**Le bilan en roulant (bancs d'un tour complet, circuit du jour vélo du 2/12, plein écran, écran refroidi sous 42 °C avant chacun ; deux fois chacun
pour les deux extrêmes, les chiffres se répètent à 0,2 près)** :

| | sans plafond (images/s) | en retard sans plafond | à 30 images/s (le vrai jeu) | ms par image à l'arrêt (moyenne de 7 endroits) |
|---|---|---|---|---|
| avant la phase 1 (`?compact=0&aa=0`) | 42,3 / 42,5 | 32 % | 29,0 ; 0,3 % en retard ; 50,6 °C | 22,3 |
| positions 16 bits seules | 42,8 | 31 % | | 20,6 |
| FXAA seul | 39,8 | 39 % | | 23,7 |
| **après (réglages par défaut)** | **39,9 / 39,9** | 38 % | **28,6 ; 0,6 % en retard ; 51,0 °C** | 21,8 |

Sommets : 1,59 million dans le monde immobile, inchangé (seule leur taille en mémoire baisse : 6,3 Mo de positions en moins). **Leçon de mesure** : le
temps d'une image à l'arrêt (`__chronos`, dix images de la même vue d'affilée) ne prédit pas le jeu en roulant : les positions 16 bits gagnent 1,7 ms à
l'arrêt et presque rien en roulant (sans doute parce qu'en roulant, la carte ne recouvre plus aussi bien le travail des sommets d'une image avec celui
des pixels de la précédente) ; le coût d'un calcul par pixel (FXAA), lui, se retrouve tel quel. Toujours confirmer par un banc d'un tour, deux fois.
Gardés quand même : les positions 16 bits (image identique à l'œil, un peu de marge aux endroits lourds, mémoire) et le FXAA (le coût ne se voit pas à
30 images/s : 0,3 → 0,6 % d'images en retard ; ôtable par `?aa=0` si Kiki ne voit pas la différence).
6. **La cadence** : mesurée avant de toucher (un tour au banc à 30 images/s, écarts entre deux images de `BANC.ft`) : **déjà régulière**. L'écran du
   vélo tourne à ~58 Hz (un battement = 17,2 ms) : une image toutes les deux = 34,4 ms, et 99,4 % des écarts y tombent (médiane 34,4 ; 1 % le plus court
   34,3 ; 1 % le plus long 34,5) ; les 0,6 % restants sautent un battement (52 ms), isolés, ou par séries d'une image sur trois dans un passage lourd.
   Le jeu avance déjà chaque image du vrai temps écoulé entre deux battements (l'heure de `requestAnimationFrame`) : interpoler n'apporterait rien.
   Rien changé. Au départ d'un banc, un arrêt de 0,4 à 1,4 s une fois sur deux (pas toujours, rien dans la trace quand il ne vient pas) : sans doute
   l'onglet d'essai précédent que `banc.sh` vient de fermer (sa mémoire rendue par la carte graphique), pas le jeu ; à surveiller dans une vraie séance.
   Profil du processeur pendant le banc : ~18 ms par image, dont la peau du dresseur ~3,8 ms, `updateMatrixWorld` ~1,5 ms, le tri du champ
   (`intersectsObject`, ~1 250 morceaux) ~1,3 ms : les séries de retards dans les passages lourds viendraient de là (regrouper par carrés, phase 3).

## Le rendu plus réaliste (18/11, Kiki : « mi-pixel, mi un peu plus réaliste », à essayer)

Trois interrupteurs, **éteints par défaut**, chacun à part : `REEL.lumiere`, `REEL.reflets`, `REEL.matieres` (`depart.js`). Le décor reste celui
de Kanto (mêmes objets, mêmes Pokémon) ; seule la façon de le peindre change. Menu : ⚙ Réglages → « Un rendu plus réaliste », pour chacun
« Comme avant » / « Plus réaliste » (gardé sur l'appareil : `riviere_reel` = `"lumiere,reflets,matieres"` ; changer recharge la page, les
shaders se font au départ). Adresse, qui passe devant : `?reel=1` (tous), `?reel=0`, `?reel=lumiere,reflets`. Ils valent pour tous les
circuits, `kanto-1km` compris (c'est Kiki qui choisit). **Éteints, ils n'ajoutent rien aux shaders** : le monde est celui d'avant (contrôlé le
18/11 sur kanto-1km, vichy-lac, terre-ville, col-ventoux et vitrine : mêmes shaders, commentaires à part).

- **La lumière** (`LUMIERE_GLSL` de rendu.js : `lumiere(normale, ombre)`). **Sur le sol** (matières 0 et 1) : plus de paliers, une lumière
  douce, un ciel bleuté qui éclaire d'en haut (les faces à l'ombre bleuissent) et un soleil chaud. **Sur les objets** (matière 2 et plus :
  arbres, buissons, maisons, toits) : leurs paliers restent, un peu plus marqués (×1,2 autour de 0,8), bleutés côté ombre et chauds côté
  soleil (18/11, Kiki : en lumière douce, les arbres devenaient « une boule un peu en 3D avec une ombre », fades ; leurs faces nettes sont
  leur charme). Une face à plat au soleil reçoit la même lumière qu'avant (~1) : la route,
  qui n'a pas d'éclairage, ne jure pas avec l'herbe. Les ombres portées ont un bord flou (`ombreEn` de effets.js : les quatre lectures trois
  points de carte plus loin, ~23 cm). Le ciel : dégradé sans bandes, un halo large autour du soleil. La petite image finale (`POST`) : contour
  plus léger, couleurs un peu plus riches et contrastées, bords de l'image un peu plus sombres. Les pixels restent : c'est le « mi-pixel ».
- **L'eau** (`EAU_REEL`, `EAU_SOLEIL` de surfaces.js). Elle reflète le ciel (les couleurs du ciel de l'heure : `CIEL.U`), de plus en plus quand
  on la regarde de loin (Fresnel) ; des vaguelettes la rident (une normale qui ondule : sinus et bruit doux, jamais par carrés, qui faisaient
  des traînées en éventail vus de près) ; le soleil y scintille (pas la nuit, pas par temps couvert) ; le long d'une vraie berge (écume de
  rive) elle fonce, comme le reflet des rives ; sous une voûte, ni ciel ni soleil (`aAbri`, posé aussi quand seul cet interrupteur est allumé :
  `ABRI_PISTE`). L'écume, le sillage, les ronds et les reflets d'avant se posent par-dessus.
- **Les matières** (`MATIERES_GLSL` de rendu.js, `BRUIT_GLSL` : un bruit doux). Sur les sols naturels (matière 0) : des taches du plus frais
  au plus sec (jusqu'au loin : plus d'herbe uniforme), des touffes et un grain par carrés de 17 cm de près ; les parois : la roche par bancs ;
  les pavés : usés par endroits ; les routes et chemins (`ROUTE_FS`) : des taches et du grain. Aucune image : tout est calculé.

Coût mesuré le 18/11 sur ce PC (Adreno, image de 1 280 × 800, médiane de trois endroits) : vichy-lac 8,3 → 10,3 ms, kanto-1km 7,4 → 7,8 ms,
col-ventoux 8,1 → 9,0 ms avec les trois (chacun seul : à peine mesurable, mesures bruitées). Si la machine peine, `regler` (jeu.js) coupe
d'abord les ombres et la forêt, comme avant ; ces trois-là ne se coupent pas tout seuls.

## Le jeu

Adversaires (`jeu/rivaux.js`, menu) : trois Pokémon de la région (`rivaux`) à allure fixe, réglée sur ton record ; classement sous le tour.
Segments, profil d'altitude (dès 1,5 m de relief) et arrivée d'un parcours de A à B : `jeu/parcours.js`. Puissance affichée quand il y en a une.

**Records, fantôme et records de segments sur le serveur** (`jeu/records.js`, 14/11, étape 2 du plan) : ils suivent le joueur d'un appareil à l'autre.
- **La clé d'un circuit** (`CLE_CIRCUIT`) = machine (`CLE_MACHINE`, rien pour le rameur), circuit (`NIVEAU.id`), vrais mètres d'un tour, et
  l'**empreinte du tracé** (`EMPREINTE` : un hachage de la piste construite, un point tous les 10 m arrondi au mètre, plus sa longueur et `TOUR_M`).
  Tracé modifié (un virage, une longueur, un changement de `piste.js`) = autre circuit, classement à zéro ; changer le décor ou la région ne change rien.
  Les clés de la machine en découlent : `riviere_<clé>_record`, `_fantome`, `_segments`.
- **Lecture** : l'appli donne `D.records` (tout `data/riviere/records.json` du joueur, `seances_rameur.records_pour_le_jeu`) ; le jeu prend le meilleur
  du serveur et de la machine (record, fantôme, chaque segment). Le localStorage n'est qu'une copie.
- **Envoi** : à l'enregistrement d'une vraie séance (`garder` de seance.js), `recordsAEnvoyer()` joint ce qui bat le serveur (`records` à côté de
  `seance` dans `pkm_rameur`) ; la trace du fantôme est allégée à un point par seconde (`alleger`, ~3 Ko pour 5 min). Côté serveur,
  `seances_rameur.ranger` range la séance puis `garder_records` : jamais un temps moins bon, ce qui est mal formé est ignoré, rien d'écrit si rien
  n'a changé. Un essai ne fait jamais de record ; une séance annulée n'envoie rien (le record reste sur la machine et part avec la suivante).
- Format : `{"records": {clé: {"machine", "niveau", "tour": {"t", "jour", "pts": [temps, mètres de décor depuis la ligne, …]}, "segments": {nom: t}}}}`.

**Le circuit du jour** (15/11, étape 5 du plan ; `riviere/jour.py`) : chaque matin le même circuit pour tout le monde, un pour l'eau, un pour la terre.
- **Fabriqué par GitHub, sans crédits** : `.github/workflows/circuit-du-jour.yml` (3 h 20 et 4 h 50, heure de Paris ; secret `SANTE_TOKEN`) lance
  `riviere/outils/circuit_du_jour.py github` : le générateur noté (24 tirages valables), contrôlé comme `generer.py --ecrire` (sol, décor), 4 essais au
  plus, écrit dans `data/riviere/jour/AAAA-MM-JJ.json` (branche data du dépôt privé) = `{jour, fait, eau: niveau, terre: niveau}`. Les réglages
  (longueur, virages, dénivelé, cases, heure, temps, Ronflex un jour sur deux) viennent de la date seule (`jour.options`) : même jour, même circuit.
  Un niveau du jour : `id` = `jour-eau-AAAA-MM-JJ`, `nom` = « Circuit du jour · lun. 16/11 », `jour`, `note` (sa note sur 100).
- **Dans l'appli** (`app.py`, `?ecran=rameur`) : celui du jour, sinon celui de la veille ; `D.jour` = `{jour, circuits, classement}` ; `page.py` ajoute
  les circuits à `NIVEAUX`. Au menu, il est en tête (fond jaune, ☀️) ; choisi, il montre sa note et **le classement du jour** de ta machine (`classementDuJour`
  de seance.js) : le meilleur tour de chaque joueur, pris dans ses records du serveur (`jour.classement`, par machine ; pseudo de la carte du dresseur,
  jamais rien d'autre). Rien de neuf à envoyer : un record du circuit du jour part avec la séance enregistrée, comme ailleurs. Choisi la veille, le
  circuit du jour d'hier devient celui d'aujourd'hui (`duJour` de depart.js).
- Essai sur le PC : `python riviere/outils/circuit_du_jour.py --sortie riviere/outils/jour-essai.json` (~1 min), puis le serveur d'essai `?jour=1`.

**Les fourches** (`jeu/fourches.js`, 15/11, étape 7 du plan) : environ 28 s avant la séparation (à ton allure), « FOURCHE ! », la distance
restante et une jauge bleue (la brique « effort » : `seuil` 1,08 et `duree` 5 s par défaut, réglables dans la fourche du niveau). Pleine :
`VOIES.prise[f] = 1`, l'annonce de la fourche (« LES RAPIDES ! »), et tu prends la voie « force ». Sinon la voie calme, sans rien perdre :
rien ne ralentit jamais, et les vrais chiffres sont les mêmes. Le choix est arrêté 26 m avant la séparation (`DECIDE` : la caméra regarde
déjà plus loin) et oublié 45 m après la jonction. Une seule demande d'effort à la fois (Ronflex ou une fourche : la première arrivée).
**Le fantôme** garde les voies de son tour (`v` à côté de `pts`, aussi sur le serveur : `seances_rameur.garder_records`) et les reprend ;
les adversaires prennent toujours la voie calme ; le plan montre la voie « force » en jaune pâle ; le sillage, les ronds des coups et
l'ombre ne se dessinent que sur ta voie (`uVoie`). L'empreinte du tracé (`EMPREINTE`) compte aussi la voie « force ».
Le circuit du jour a une fourche deux jours sur cinq (`jour.options`, jamais dans un 8).

**Le résumé de séance** (`jeu/film.js`, 15/11, étape 10 du plan) : à « ■ Fin », avant le résumé (essai) ou la saisie (vraie séance), un film de
20 à 30 s rejoue 3 à 5 moments dans le vrai décor, puis tes chiffres ; « Passer » à tout moment, « 🎬 Revoir le film » dans le résumé.
- **Ce qui est gardé** (en mémoire seulement, jamais envoyé) : le trajet toutes les 0,2 s (`filmNoter` dans `boucle` : temps, `S.s`, `S.dist`, voies
  prises), l'heure des coups, et les moments signalés par `filmEvenement({type, …})` : `tour` (jeu.js), `ronflex` et `boing` (rencontres.js),
  `fourche` (fourches.js). Un nouveau moment = un `filmEvenement` là où il arrive + une ligne dans `filmChoisir` (score, plan, titre).
- **Retrouvé dans le trajet** : sauts (pièce `net` avec 1,5 m de chute au moins), entrées de tunnel, nouveaux paysages (titre des pièces), plus gros effort.
- **Rejouer** : `filmAvance` remplace l'avance de la séance (`S.s` lu dans le trajet, voies posées, coups rejoués, Ronflex remis comme il était) ;
  `filmCadrer` remplace la caméra après `cadrer` : plans `face`, `cote`, `haut`, `fixe`, `jeu`. Ralenti au sommet d'un saut (`FILM.rate`, passé aux
  animations). À la fin, `filmFinir` remet tout comme avant le film, puis appelle la suite.
- Essai sans ramer : `window.__filmEssai(minutes)` (fausse séance à allure régulière, voie calme), `filmPlan(k)` pour sauter à un plan.

**Ronflex et la brique « effort »** (15/11, étape 6 du plan) :
- **L'effort** (`jeu/effort.js`) : ta croisière = ta vitesse habituelle de la séance (de vrais m/s ; au départ, l'allure habituelle de la machine, puis
  la tienne, sur ~1 min 30) ; `EFFORT.ratio` = ta vitesse des 2-3 dernières secondes ÷ ta croisière. `demanderEffort({seuil: 1.08, duree: 5, reussi})` :
  une jauge qui se remplit au-dessus du seuil, se vide trois fois plus lentement en dessous ; la croisière ne bouge pas pendant un effort demandé.
  Jamais de cadence imposée : on se compare à soi. Prévue aussi pour les embranchements (étape 7).
- **Ronflex** (`contenu/evenements/ronflex.js`, `jeu/rencontres.js`) : `{"o": "ronflex", "cote": "c", "a": 80}` (sur l'eau, `"haut": -0.35`). Il dort au
  milieu de la piste (sprite `Sleep`, ×0,7). ~25 s avant lui (à ton allure), « RONFLEX ! » et une jauge : 8 % plus vite que ta croisière, 5 s en tout.
  Réussi : il saute (`Hop`), marche jusqu'à la rive (`Walk`), saute de joie quand tu passes ; raté : « BOING ! », tu rebondis sur son ventre (l'événement
  `saut` de monture.js, retiré quand il est réveillé). Derrière toi, il se rendort à sa place (au tour suivant, tout recommence). Rien ne ralentit le
  joueur ; avec `?s=` ou `?fige=1`, rien n'est demandé. Générateur : case « Ronflex » (modules `ronflex`, `ronflex_t`). Dans les circuits : le Huit
  (`essai`, avant la grotte ; `terre-huit`, retiré le 17/11, l'avait aussi). Une nouvelle rencontre = une recette qui remplit `RENCONTRES` + sa logique dans rencontres.js.

## Le menu et le chargement (17/11, carte blanche de Kiki : « tout sur une page, ludique, sans chargement inutile »)
- **Le menu s'ouvre tout de suite, sans le monde** (`jeu/menu.js`) : rien n'est dessiné derrière (`body.au-menu`, la boucle ne dessine pas tant que
  `MENU.ouvert`). Le monde du circuit choisi se construit derrière, invisible (`jeu/jeu.js` : `batirMonde`, `CHANTIER` : `part` de 0 à 1, `pret`,
  `etapes` = [part, ms] de chaque étape, `bloc` = le plus long moment sans rendre la main) ; le bouton « Commencer » se remplit au fur et à mesure,
  la carte du circuit choisi a sa petite barre. Toucher « Commencer » avant la fin : ça part dès que c'est prêt (`CHANTIER.depart`). Ce qui touche
  au monde (changer de Pokémon, d'adversaires, de cycliste) passe par `quandMonde(f)`. Les vues de contrôle (`?s=`, `?fige=1`, `?vue=`, `?banc=1`)
  attendent le monde derrière l'écran de chargement, comme avant.
- **Le terrain et le décor rendent la main toutes les 40 ms** (`construireTerrain(cede)`, `construireDecor(cede)` ; `poserDecorPas` cède aussi sans
  tronçon, entre deux règles) : le menu ne se fige jamais longtemps. Le résultat est identique au bit près (seul le moment du calcul change ;
  `poserDecor` va toujours jusqu'au bout d'un coup).
- **Un seul écran** : en haut la machine et ⚙ (capteur Bluetooth, dureté des pentes, son) ; à gauche les circuits de la machine, chacun avec son tracé
  vu du ciel (rivière en bleu, route en sable, tunnels en gris, damier de la ligne ou départ vert / arrivée rouge), sa distance, circuit ou parcours,
  son dénivelé et ton record ; à droite le circuit choisi en grand (tracé, distance, forme, dénivelé, durée à ton allure, profil d'altitude, lieux
  « au programme », record, classement du jour), trois vignettes qui ouvrent chacune une feuille (l'ambiance, ton compagnon, la course : fantôme et
  adversaires), puis « Commencer » et « Essayer sans montre ». Au téléphone (et sur une tablette en portrait), les circuits défilent de côté.
- **Les tracés des autres circuits** sortent du vrai code de la piste (`essayerNiveau`), sans construire leur monde (20 à 120 ms chacun), et sont
  gardés sur la machine (`riviere_traces`, avec une signature des pièces : un circuit retouché est recalculé).
- **L'ambiance en vignettes** : chaque heure et chaque temps est un petit ciel en pixels peint aux couleurs du jeu (`peindreCiel`, d'après `HEURES`
  et `METEOS` d'ambiance.js), avec une ligne d'aide (« Celle du circuit · prévue : le soir », « Variable · change toutes les 3 min ») ; pas de grand
  aperçu au-dessus (17/11, Kiki : il répétait la vignette touchée). Les effets du rendu (avec / sans, pour un très vieil ordinateur) sont dans ⚙.
- **Retouches du 17/11 (soir, Kiki)** : le titre est **Poké Swift** (plusieurs sports) ; l'elliptique s'appelle **Marcheur elliptique** à l'écran
  (clé `elliptique` inchangée) ; plus de « au programme » ; « Créer un circuit » est au niveau de « Commencer », même hauteur (grille `creer depart`).
- **Un brouillon essayé** : « Essayer » de l'éditeur recharge la page avec le brouillon et part tout de suite en essai (`riviere_essai_go`) ; à la fin
  de l'essai et au menu, « Ce circuit te plaît ? » : son nom, « 💾 Le garder » (`garderBrouillon` : rejoint tes circuits et devient le circuit
  choisi ; un circuit déjà gardé qu'on retouchait est remplacé), « ✏️ Le retoucher » (retour à l'atelier).
- Choisir un autre circuit ou une autre machine recharge la page avec lui (le menu revient aussitôt, le monde se reconstruit derrière).
- **Les circuits du menu** (17/11, Kiki : un ou deux par sport) : eau = `kanto-1km` et `vitrine` ; terre = `terre-ville` et `col-ventoux` ; plus le
  circuit du jour de chacun. `essai`, `fourche` et `ventoux` sont **cachés** (`"cache": true` : ils servent aux contrôles du moteur ; on les ouvre à
  l'adresse, `&riviere=essai`) ; un circuit caché n'est jamais choisi par défaut. Les circuits faits à l'essai dans l'éditeur ont été effacés une fois
  (`riviere_menu_v2`) ; ceux qu'on garde ensuite apparaissent au menu avec ✏️.

### Le niveau cuit sur le PC (12/12, Bulle lot 5)
Sur l'écran du vélo, le premier chargement d'un circuit vélo d'une ville libre prenait ~31 s (47 s la toute première fois, avec les tracés du menu),
13 s ensuite (cache de l'appareil). Ce que l'appareil calculait est maintenant calculé **une fois sur le PC**, par le code et les données de la page
elle-même, et livré tout fait :
- **le niveau cuit**, un fichier par circuit, `sols/<clé>.bin.gz` à côté de la page (`riviere/outils/preparer_sols.cjs`, lancé par `pathetico.py` ;
  à la main : `node riviere/outils/preparer_sols.cjs <dossier de la page>`) : les hauteurs déjà votées des trames de la ville (`ZONE.trames()`,
  reprises par `ZONE.reprendreTrames` avant tout calcul), la grille du terrain (`voterGrille` de `moteur_velo/terrain.js`, qui fait la même chose
  sur l'appareil quand rien n'est livré), le sol de la ville (`calculerSolZone`) avec ses sommets déjà partagés (`sommetsPartages` de
  `moteur/outils.js`, le calcul de `partagerSommets` d'`immobile.js`). Format : `emballer` / `deballer` de `outils.js` (un en-tête JSON, puis les
  tableaux typés alignés sur 8 octets). Le petit col : 3,8 Mo (9,3 Mo ouvert) ; La boucle des Quais : 8,6 Mo ;
- **la clé** (`cleSolZone` de `zone_mailles.js`) : la recette du moteur, le circuit, sa région, ses lieux, l'écran léger, et **toutes les options de
  l'adresse qui peuvent changer le monde** ; celles qui n'y touchent pas sont dans `OPTIONS_SANS_MONDE` (`cable`, `menu_perso`, `leger`, `s`,
  `fige`, `banc`, `ips`, `son`…). Une option qui manque à cette liste : le fichier n'est pas trouvé et l'appareil calcule comme avant (jamais faux) ;
- **sur l'appareil** (`prechargerSolLivre` de `moteur_velo/zone_dessin.js`, au début de `batirMonde`) : demandé tout de suite, attendu par le terrain ;
  rien reçu pendant 3,5 s ou plus de 25 s en tout : abandonné, l'appareil calcule (avec son cache, `pathetico-grille-velo`, `pathetico-sol-velo`).
  Écran léger à vélo seulement (le PC et la tablette calculent un autre sol). `?cuit_niveau=0` : sans lui, pour comparer ;
- **les tracés du menu** (`TRACES_CUITS`, écrits au début du jeu dans la page par le même outil) : chacun coûtait ~3 s sur le vélo, d'un bloc, avant
  la construction (`essayerNiveau`) ; un circuit changé depuis (sa signature) est recalculé sur l'appareil, comme avant ;
- **pas au bit près** : node et Chrome n'ont pas les mêmes fonctions mathématiques au dernier bit (sinus, exponentielle, arc tangente… mesuré le
  12/12 : node 26 / Chrome 156 ; le Chrome du vélo est le 158) ; le sol cuit coupe donc ~1 triangle sur 1 300 autrement que le navigateur, pour la
  même surface (754 747 m², 0,013 m² d'écart) ; à l'image, l'écart (0,001 à 0,13 % des pixels) est sous le bruit de deux chargements identiques.
  Les hauteurs (trames) sont identiques. Un sol calculé sur le PC et un calculé sur le vélo n'étaient de toute façon pas les mêmes au bit près ;
- mesuré sur le vélo (petit col, page `/monde/`) : **prêt en 8,3 s au tout premier chargement** (avant 31 s, 47 s avec les tracés du menu ;
  `velo-ecran/chargement.py --premier`), 7,8 à 8,0 s ensuite (avant 13 s). Ce qui reste : la page et le menu (~2,3 s), la ville (objets ~1 s),
  la fabrication du coureur, la lumière cuite (`figer`, ~1 s : elle dépend de l'heure), l'envoi à la carte graphique (0,6 s) ;
- piège des mesures : Git Bash change `/dist/monde/` en `C:/Program Files/Git/dist/monde/` (`MSYS_NO_PATHCONV=1`) ; `cdp.py` remet le tunnel
  vers la porte du PC de `PORT_PC` (8780 par défaut) : la donner à chaque appel quand le serveur d'essai tourne ailleurs.

### Ce que coûte une image de Bulle sur le vélo, et le banc pour le mesurer (12/12, Bulle lot 4)
**Le chemin réel d'une image** (lu dans la page sur le vélo, `?monde=bd`) : lumière cuite (`CUIT`), ni contour, ni étalonnage, ni héros à part, ni passe
d'après (`CONTOUR`, `ETAL`, `NET.actif`, `cible`, `cible2` : faux ou vides) ; WebGL 2 sans alpha, sans anticrénelage, avec profondeur et pochoir.
`dessiner()` dessine directement à l'écran : effacer, le monde (il écrit le pochoir), le ciel seulement là où rien n'est dessiné (`CIEL_APRES`), les
traits de vitesse. Aucune image intermédiaire, aucune copie, aucune relecture de la profondeur : POST, FXAA, netteté, LUT, héros net sont ceux de
l'ancien Pathetico et ne tournent pas dans Bulle. Le Chrome du vélo n'a pas de chronomètre de carte graphique (`EXT_disjoint_timer_query` absent) :
on lit `/proc/mali/utilization` et la fréquence (`/proc/gpufreq/gpufreq_var_dump`), ramenées à « ms par image à 800 MHz ».

**Les « 13,5 ms fixes » de la phase 0b n'existent pas dans Bulle.** Mesuré sur le vélo (petit col, course de 200 à 600 m à 36 km/h, plafond 30,
écran à 47-48 °C ; *mesure directe* sauf mention) :
- **le processeur** : ~14 ms par image, en même temps que la carte graphique (jamais à additionner) : la logique du jeu ~4,5 ms, dont **le coureur
  ~4 ms** (coureur figé : 5 → 0,6 ms), le dessin ~9 ms (three.js prépare chaque dessin : ~5 ms pour ~140 dessins, soit ~32 µs chacun ; le tri de la
  scène 2,4 ms pour 637 nœuds dont 480 maillages ; la mise à jour des positions 1,2 ms), le HUD 0,1 ms ;
- **la carte graphique** : ~20 ms par image à 800 MHz, dont **~3,5 ms quoi qu'on dessine** (écran seulement effacé : la composition de Chrome et
  l'effacement ; *estimation* : on ne peut pas séparer les deux sans chronomètre) ; en 1280 × 720 : 14,4 ms ; à 60 images/s elle est pleine
  (90-92 %, 49,5 à 51 images/s) : **c'est elle qui limite** ;
- **les marges à 30 images/s** (du lest ajouté jusqu'à ce que ça décroche, `__diag.marge`) : processeur **+16 ms** par image (+18 : 2,3 % en
  retard) ; carte graphique : **une passe plein écran de plus (~2,7 ms) tient, deux font 3,5 % d'images montrées en retard, trois 22 %** ;
  **+720 dessins** tiennent (+780 : 2,3 % en retard). La richesse se paie en pixels d'abord, puis en dessins ; le processeur a de la place ;
- **ce que la page ne voit pas** : la page comptait 29,1 images/s parfaitement espacées de 34,4 ms, mais à l'écran (SurfaceFlinger) **~20 % des
  images arrivaient une trame trop tard** (montrées après 3 trames, la suivante après 1 : une petite saccade, même nombre d'images par seconde).
  Elles étaient prêtes ~2 ms après l'heure limite de l'écran (colonne « prête » de SurfaceFlinger) ; **chaque changement du HUD retarde l'image**
  (Chrome remet en page et retrame le texte avant de composer) : HUD figé ou caché → 3 à 7 % seulement. Le mécanisme exact dans Chrome est une
  *hypothèse* ; l'effet du HUD est mesuré.

**Ce qui a été changé (Bulle seulement, chaque point réversible par l'adresse)** :
- **le HUD réécrit seulement quand il change** (`texte()` de jeu.js : rien n'est écrit si le texte est le même), 4 fois par seconde au lieu de 10
  (`HUD_MS` 240 ms, `?hud_ms=95` comme avant), **le profil redessiné seulement si un point a bougé** (`PROFIL.cle` de parcours.js) : cœurs −2,5 points,
  images en retard à l'écran 19,5 → 12 % ;
- **les os paresseux du coureur** (`velo/jeu/coureur.js` : `frais`, `perimer`, `ecrire` ; une place dans le monde n'est recalculée que quand on la lit ;
  `?os_paresseux=0` comme avant) : 5 305 calculs de matrices par pose → ~680 ; **au bit près** (`riviere/outils/coureur_paresseux.js`, 600 images,
  108 pièces, 0 écart, sur le PC et sur le vélo) ; le coureur 4,8 → 4,1 ms par image sur le vélo (logique 5,1 → 4,4 ms) ;
- **le dessin d'abord** (`RENDU_TOT` de jeu.js, `?rendu_tot=0` comme avant) : l'image de l'état calculé au tour d'avant part tout de suite à la carte
  graphique, la logique du tour suivant se calcule pendant qu'elle dessine (une image de décalage, ~34 ms, invisible à vélo) : retard 12 → 9,5 % ;
- **le HUD entre deux images** (`HUD_ENTRE`, `ENTRE`, `plusTard()` de jeu.js, `?hud_entre=0` comme avant) : à 30 images/s sur un écran à 58 Hz, une
  trame sur deux le jeu ne dessine pas ; le HUD (et l'altitude, et le compteur d'images/s) s'y écrit, l'image 3D n'a plus rien à attendre ; sans trame
  libre récente (écran à 30 Hz, machine qui peine, PC à 60), il s'écrit dans l'image comme avant. Avec le dessin d'abord : **3 à 4 % d'images en
  retard à l'écran, autant qu'avec le HUD caché** ; coût : +1,5 point de cœurs et +0,4 ms de carte graphique (Chrome compose une fois de plus) ;
  l'altitude et le compteur d'images/s attendent le tour du HUD (`HUD_GROUPER`, `?hud_grouper=0` : à chaque trame libre) : une composition de plus
  par tour de HUD au lieu de deux (mesuré : cœurs −0,6 point, 1,5 à 3,3 % en retard contre 3,1 à 5,3 %) ;
- **la finesse de secours** (`regler` de jeu.js, `tailleImage` de rendu.js) : dans Bulle, un seul cran, 1080 → 900 lignes, si les images/s restent
  sous ~26 pendant 3 s ; jamais la brume ; essayée sur le PC (simulation), jamais déclenchée sur le vélo pendant les mesures.

**Validation** (banc d'un tour, `velo-ecran/valider.sh`, plafond 30, trois tours de chaque côté en alternance, à froid puis à chaud, carte graphique
à 800 MHz tout le temps, écran à 47-54 °C pendant les tours ; *mesure directe*) :

| | images/s | en retard (page) | **en retard (écran)** |
|---|---|---|---|
| avant, froid / chaud / froid | 29,0 / 29,1 / 29,0 | 0,3 / 0,2 / 0,2 % | **19,0 / 19,5 / 17,0 %** |
| après, froid / chaud / froid | 29,1 / 29,1 / 29,1 | 0,1 / 0,1 / 0,1 % | **2,8 / 2,4 / 2,7 %** |

**Un blocage d'avant le lot 4, repéré en route** : la première fois qu'on passe au mètre ~285 du petit col, l'écran se fige 0,3 à 0,45 s (17 à 27
trames) au moment où l'annonce « SOMMET À 500 m » apparaît (`velo-ecran/ecran.py` placé sur le parcours) ; aussi dans l'ancienne version et sans
le niveau cuit ; rien sans les annonces ; la même annonce lancée à la main, au même endroit, en roulant, ne bloque jamais. La page, elle, ne voit
aucune image lente : c'est Chrome ou le pilote. Préparer les shaders dans le vrai écran au chargement n'y change rien. Cause pas trouvée (*hypothèse* :
le premier tramage du grand texte à contour, en même temps que la première vue de cet endroit) ; à reprendre (par exemple l'annonce dessinée une
fois d'avance, ou dans le monde 3D).

**Essayé, refusé** : `desynchronized` (aucun effet sur l'écran), contexte avec alpha (+4,5 ms de carte graphique), HUD à 10 fois par seconde avec
écriture seulement si changé (pas mieux qu'à 4), fantôme invisible retiré de la scène (rien de mesurable). **Pistes, pas faites** (rien ne presse :
le processeur a 16 ms de marge) : moins de nœuds et de maillages dans la scène (le tri et la mise à jour des positions parcourent tout, fantôme
invisible compris), moins de dessins par objet ; l'écrasement des pneus recalcule 2 × 1 848 sommets par image.

**Les outils** (rejouables pendant toute la fabrication du jeu ; résultats hors dépôt dans `riviere/outils/planches/diag/`) :
- `riviere/jeu/diag.js`, seulement avec `?diag=1` (`?diag=marques` : en plus des repères `performance.mark/measure` lisibles dans une trace) :
  chronos par image (logique, dessin, HUD) ; une course à vitesse fixe sur un bout du circuit (`__diag.course(s0, longueur, m/s)` : le même chemin
  de caméra pour chaque variante) ; des variantes une par une (`__diag.v({...})` : `hud` figé/caché/plat, `profil` figé/caché, `traits: false`,
  `ciel: false`, `coureur` caché/figé, `fantome: "detache"`, `dessin` vide/sans, `ips`, `finesse: [l, h]`) ; du lest pour la marge (`lest_cpu` ms de
  calcul, `lest_px` passes plein écran, `lest_dessins` dessins de plus) ; `__diag.mesurer(s)`, `__diag.marge(sorte, pas, max)`. Les variantes qui
  changent l'image ne servent qu'au diagnostic ; jamais de `readPixels` ni de `gl.finish` dans la boucle ;
- `velo-ecran/diag.py` (sur le PC) : ouvre la page, lance la course, mesure chaque variante avec la carte graphique, les quatre cœurs, la
  température et **ce que l'écran a montré** (SurfaceFlinger) ; `--marge cpu|px|dessins pas max`, `--repete N`, `--sortie fichier.json` ;
  `velo-ecran/diag_bilan.py fichiers…` résume (« en retard » = les images du jeu montrées au moins une trame trop tard) ;
- `velo-ecran/ecran.py N` : ce que l'écran a montré pendant N secondes, sur n'importe quelle page (le vrai jeu compris : rien n'est touché) :
  écarts en trames, images en retard, et les « trous » (5 trames ou plus) avec leur moment ;
- `velo-ecran/valider.sh nom adresse [chaud]` : le banc d'un tour (`banc.sh`, plafond 30) ; à froid, il gare l'onglet et attend 42 °C d'abord ;
  les sondes (écran, fréquences, température) partent quand la page dit que le tour roule (`BANC.t`) ; une ligne dans `valider.jsonl` ;
- `velo-ecran/profil_arbre.py N [fonctions]` : le profil du processeur en temps compris (une fonction avec ce qu'elle appelle) ;
- `velo-ecran/trace_bilan.py trace.json` : le temps de chaque fil de Chrome dans une trace (`python velo-ecran/cdp.py trace 6 trace.json`,
  catégories : `CATS=...`) ;
- `riviere/outils/coureur_paresseux.js` : le contrôle au bit près des os du coureur (`python velo-ecran/cdp.py fichier
  riviere/outils/coureur_paresseux.js "__coureurParesseux(600)"`).

Pièges : `MSYS_NO_PATHCONV=1` et `PORT_PC` ; un onglet de test qui roule empêche l'écran de refroidir (`ouvrir.sh` et `banc.sh` le garent tout
seuls) ; ne jamais modifier un script `.sh` pendant qu'il tourne (sh le lit au fur et à mesure) ; `velo/jeu/*.js` est servi tel quel par le serveur
d'essai : le modifier pendant une mesure la fausse ; le processeur monte en fréquence quand on le charge (le temps du jeu « à vide » paraît plus
long) ; la carte graphique baisse sa fréquence quand elle a peu à faire (son occupation seule trompe : toujours ramener à 800 MHz) ; une mesure
sur un bout du parcours n'en vaut pas un autre (jusqu'à 3 fois plus d'images en retard d'un endroit à l'autre) : comparer au même endroit, en
alternant (A B C, puis A B C).

### Les corrections du relais et le bois du petit col (12/12, Bulle lots 4b et 10a)
Tout ne vaut qu'avec `?monde=bd` (et `"velo": true` pour le bois), sauf mention ; sans Bulle, le monde est identique.
- **Bord du vide** (`reperesCol`) : jamais au-dessus de l'eau ni sur un pont (ils ont leur quai, leur parapet).
- **Mètres vrais des machines physiques** (vélo) : le décor y avance au pas de `ALL0` (sans tricherie de pente) ; `PISTE.VR0` (mètres vrais
  à `ALL0`), copié dans `PISTE.VRM` par `allure.js`, que lisent `vrai()`, `TOUR_VRAI`, le menu (`tour0` des tracés) et le décor par mètre.
  Les records gardent leur clé : `TOUR_CLE` (l'ancien `TOUR_VRAI` divisé par l'allure de la machine, `records.js`).
- **Pas réguliers** (`REG` de `piste.js`) : la piste d'une ville libre est découpée en pas égaux de ~1 m sur toute sa longueur (avant : chaque
  pièce arrondie à son mètre, d'où des pas de 0,1 à 0,26 m aux raccords, 263, 346, 478 m du petit col) ; `?pas_regulier=0` = l'ancien découpage.
  Le petit col passe de 1 555 à 1 552 points : son empreinte change, ses records de Bulle repartent de zéro.
- **Seuils des portes** : chaque porte réserve un passage (sa largeur + 0,2 m × 1,5 m ; 3,8 m pour une grange) **avant** le mobilier ;
  clôtures, lampadaires (qui glissent de 1,5 ou 3 m), boîtes aux lettres et habillage des quais s'en écartent (`seuil`, `devantPorte` de
  `zone_plan.js`) ; les portes d'un objet se déclarent dans `PORTES_OBJETS` de son fichier (`monde-allier.js` : maison de brique, volvic,
  ferme et ses deux portes, grange), avec un chemin jusqu'au sol dur s'il est à moins de 20 m. La boîte aux lettres va de l'autre côté de l'allée,
  la clôture s'interrompt devant elle.
- **Annonces** (« SOMMET À 500 m ») : écrites hors de l'image en cours (`plusTard`, plus de calcul de mise en page forcé ; `?annonce_tot=1`
  = l'ancienne façon) et tous leurs caractères dessinés une fois, invisibles, au départ (`chaufferAnnonce`, `?chauffe=0`) : piste pour le gel
  de 0,3-0,45 s du premier « SOMMET À 500 m » : sans effet mesurable sur le vélo. **Ce qui a marché** (accord de Kiki, qui se moque de cette
  information) : le sommet en petit texte simple, sans contour, en bas à gauche, 4 s (`#note`, `noteSommet` de `jeu/vitesse.js` ;
  `?annonce_sommet=1` : la grande annonce, `=0` : rien) ; la plus longue pause du tour passe de 0,55-0,8 s à 0,24 s. La « chauffe » n'est plus
  lancée (`?chauffe=1`). Leçon : un grand texte détouré (`-webkit-text-stroke` + ombre) qui apparaît coûte une demi-seconde à la Mali.
- **`selle.py`** nomme ses images au mètre décimal (`col-1452.5.png`).
- **Le bois et les prés** (`BDV` de `zone_plan.js`, lot 10a) : la densité des arbres suit une carte de bois (`fbm` à 62 m : de vrais bois,
  des prés ouverts entre, ~1 % d'arbres isolés dans les prés) au lieu d'une densité égale partout ; **fenêtres de vue** : aucun arbre à moins
  de 140 m de la route dans les cases (4 m) qui séparent deux lacets qui se voient (20 à 110 m, 5 m de dénivelé au moins), pour voir l'autre
  lacet ; `?bois=0` = l'ancienne densité. **Le chêne repère** : un seul par circuit, au précalcul, posé dans un pré ouvert à 10-13 m de la route,
  là où il se voit le plus longtemps en arrivant (170 m d'approche dans l'axe), plus grand (11-12,5 m), couronne décentrée, jamais s'il est
  peu vu (`P.chene` ; `?chene=0`) ; au petit col, au bout de la ligne droite du bas. **Couleurs des arbres** : `arbres` de la feuille de style
  (`styles/allier.json` : feuillage olive en trois tons, tronc brun, prélevés sur les images de Codex D2) ; `"essences": false` = plus de
  mélange d'essences vert pomme. Sur le petit col : 687 → 617 arbres le long des routes, plus de rangées régulières au bord.

## Le menu de Bulle (16/12, d'après la maquette validée par Kiki)

`tilleuls19/menu_bulle.js` (ouvert par `ouvrirMenu` quand `ACCUEIL_BULLE`) et `menu_bulle.css`. Une planche de 1920 × 1080 mise à la taille de
l'écran (`cadrerBulle`), sans 3D ni animation : toute la machine va au circuit qui se construit derrière.

- **Un circuit de plus** : une ligne dans `CIRCUITS_BULLE` (id, nom, mètres, montée, monde, hash) et deux images à son nom dans
  `tilleuls19/menu/` (`<id>.webp` 1262 × 640, `<id>-p.webp` 480 × 270 ; jamais de cycliste dessus) ; `tests/test_pathetico.py` vérifie qu'elles y sont.
- Les mondes apparaissent dès qu'il y en a deux, les filtres (Plat, Vallonné, Montagne : mètres montés par km) au-delà de 8 circuits.
- Les sorties : `GET /api/velo`, gardées sur l'appareil (`bulle_sorties`) ; sur ce PC, `outils/sorties-essai.json` (hors dépôt).
- La photo du coureur : `majPhotoBulle`, une fois par tenue, menu ouvert et monde prêt, gardée sur l'appareil (`bulle_photo`).

**L'écran de course de Bulle (16/12)** : `planche.js` range les boutons communs (`bAuto`, `bVideo`, `bSignal`, `bFin`) dans `#pOutils`, en haut à droite, avec une icône
dessinée (`icone`) ; `#hVitesses`, `#bSon`, `#bPlein` sont cachés par `planche.css` (le calcul de `majVitesses` continue, `pRap` l'affiche). Le haut du milieu reste libre pour la
vidéo. Pathetico garde ses boutons.

## Les faces superposées (7/12, plan Pathetico, lot 1)
Deux faces d'un même objet dans le même plan se battent à l'écran : c'est ce qui faisait scintiller volets, balcons, vitres et
carrosseries en roulant. `Forme` les règle à la construction (`ranger`, appelé par `quad`, `poly`, `tri` et les côtés de `cyl`) :
chaque face plane est rangée par plan ; si une face neuve est dans le même plan qu'une face déjà posée (à 6 mm près, chaque coin)
et la recouvre, alors une face dos à dos entièrement cachée par l'autre est effacée (ses sommets ramenés en un point), sinon la
plus petite avance de 1,2 cm du côté où elle regarde (un détail peint sur un mur passe devant). Deux faces dos à dos qui se
recouvrent en partie (deux bûches empilées, un parapet posé sur le tablier) ne se voient pas : la douane ne les compte pas.
Une recette n'a donc plus à décaler ses détails à la main, mais un objet neuf se passe à la douane (`outils/douane.py`).

## Le coureur d'Échappée Belle à vélo (7/12, plan Pathetico, lot 2)
À vélo sans Pokémon (`SANS_POKEMON`), c'est le grimpeur d'Échappée Belle qui roule : `contenu/montures/figurine.js`.
- **D'où il vient** : `velo/jeu/coureur.js` (le corps, le squelette, `Coureur.equipage`, `e.poser`), `velo/jeu/figurine.js`
  (les habits par pièces, `habiller`), `velo/jeu/velopop.js` (le vélo par pièces, `VeloPop.fabriquer`) et
  `velo/modeles/grimpeur.glb`, lus à `/velo/jeu/` (`?eb=` pour une autre adresse ; le serveur d'essai sert `velo/`, et
  `outils/pathetico.py` les copie dans la page Cloudflare), avec GLTFLoader, SkeletonUtils et BufferGeometryUtils de three r128
  (jsdelivr). Chargés pendant la construction du monde (`chargerCoureur`, `COUREUR.etat` : charge, modele, pret, echec ;
  `__coureur()` dans la console). En cas d'échec, l'ancien cycliste revient tout seul. `?coureur=0` = l'ancien cycliste.
- **Où il se pose** : `cyclisteSurVelo` est enveloppé ; à chaque image `poserCoureur` cache le vélo et le dresseur d'avant
  (`VELO.pieces`, `DR.m`, `CY.g`), recopie la place de `VELO.g` (le groupe « coureur » en ordre YZX, z vers l'avant), penche
  dans les virages comme `VELO.incl` et appelle `e.poser` (cadence, vitesse, pente de la piste, danseuse). Le dresseur B et les
  vélos ville / VTT / course restent dans le code, cachés.
- **La lumière** : la figurine a `MAT_COUREUR` (le shader du monde, `mondeFS`, avec la peau des os), les pièces rigides
  `MAT_MONDE` (`mat` = 2, les objets « unis ») : même soleil, heure, nuit, brume, ambiance. Sur l'écran léger, le coureur passe
  dans la passe du héros net (`herosAPart`, seulement si `NET.actif`, sinon il disparaîtrait de la passe du monde).
- **L'ombre** : `ombreCoureur` dessine la silhouette (coureur + vélo, en blanc) vue du soleil dans une image de 128 × 128
  (caméra orthographique de 3,6 m), posée au sol sur un plan transparent, adoucie (flou 3 × 3) ; force comme `effets.js` (nuit,
  couvert, pluie, brume, abri) ; l'ellipse de monture.js est éteinte (`OMBRE_U.uOmbre.x = 0`). **Éteinte depuis le lot 2e** (Kiki, 8/12 :
  rien d'autre n'a d'ombre, et chaque image compte sur le vélo) : plus aucune ombre sous le coureur ; `?ombre=1` la rend (`OMBRE_ACTIVE`).
- **Le fantôme** : `fantomeCoureur`, une copie (SkeletonUtils) en blanc bleuté translucide, qui recopie la pose du coureur à
  chaque image et la place de `FANTOME_VELO.g`.
- **Le vestiaire** (`jeu/vestiaire.js`) : la vignette du compagnon du menu devient « Ton coureur » ; « Le coureur » (pièces de
  `Figurine.PIECES`, couleurs), « Le vélo » (`VeloPop.PIECES`, couleurs), « 🎲 Au hasard », aperçu à part (son propre
  WebGLRenderer, rendu à la fermeture) qui tourne au doigt. Gardé sur l'appareil : `pathetico_coureur`, `pathetico_velo` (fiches
  complétées par les valeurs par défaut) ; à la fermeture, s'il y a eu un changement, `fabriquerCoureur` refait le coureur.
  Tout est ouvert : comment on gagne les pièces reste à décider avec Kiki.

## Vérifier sans Kiki

| Outil | Ce qu'il dit |
|---|---|
| `python -m unittest tests.test_riviere` | les fichiers sont cohérents ; avec node, le moteur construit chaque niveau, le note, et le générateur est lancé (même circuit deux fois, sol propre) |
| `?pur=1&niveau=<nom>` (serveur d'essai) | le même bilan, dans la page : erreurs, croisements, décor posé, cassures du sol |
| `window.__verif()` | le contrôleur du niveau chargé |
| `?s=120&fige=1`, `__aller(s)`, `__image()` | se placer à un endroit, redessiner tout de suite (pour une capture) |
| `?vue=haut`, `?vue=gauche`, `?vue=droite`, `?vue=dessus&alt=60` | le plan vu du ciel, une rive de face, le ciel juste au-dessus de soi (un carrefour, un rond-point) |
| `?perf=1` | en plus des images par seconde (toujours affichées en jeu, sous ⛶ : vert = 58 et plus sans image de plus de 25 ms, orange, rouge sous 45 ; « pire » = l'image la plus lente de la seconde) : taille de l'image, triangles, objets |
| `?troncons=1`, `?troncons=0`, `?rayon=700`, `__troncons()`, `tronconsMaj(true)` | un parcours ouvert construit par tronçons (ou d'un bloc), un autre rayon, l'état des tronçons, tout finir tout de suite |
| `?banc=1` | le banc de mesure : un tour tout seul, puis le verdict de la machine |
| `?surface=terre`, `?machine=elliptique`, `?machine=velo`, `?eco=1` | le circuit sur la terre, une autre machine, 30 images par seconde |
| `?ips=60`, `fetch("/mesures.js").then(r => r.text()).then(t => (0, eval)(t))` (serveur d'essai), `python riviere/outils/captures.py ref\|compare --leger --niveau velo-quais,jour-velo-AAAA-MM-JJ` | sans la limite d'images de l'écran léger ; les instruments de mesure (`riviere/outils/mesures.js` : `__empreinteMonde()` avant / après un chantier du rendu, `__dessins()`, `__essais([...])`, `__occlusion()`) ; les captures en écran léger (héros net), circuit du jour compris. Sur le vélo : `velo-ecran/cdp.py`, `velo-ecran/banc.sh` (voir « L'écran léger ») |
| `?leger=1`, `?leger=0` | l'écran léger (petite carte graphique, reconnu tout seul) : 30 images/s, sans ombres ni forêt en masse, image un cran moins fine, vue à 260 m, HUD 10 fois par seconde |
| `?vitrine=1`, `?tenue=Peau,Casquette,Veste,Pantalon`, `?habits=casquette,sac,short` | à vélo : la caméra tourne autour du cycliste ; une autre tenue (noms de la carte du dresseur) ; des habits de la garde-robe |
| `?dresseur=A\|B\|C`, `?essais=1`, `?regard=180` | à vélo 3D : une autre version du dresseur (B par défaut) ; les boutons des versions et la planche ; la caméra fixe autour du vélo |
| `?heure=nuit&meteo=pluie`, `__ambiance(h, m)` | une ambiance |
| `?effets=0`, `?effets=1`, `?effets=eau,vent,foret,ombres` | les effets du rendu : aucun, tous (même sur un circuit qui dit non), seulement ceux-là |
| `?voie=1`, `?voie=0` | dans une fourche : toujours la voie « force » (pour la regarder, avec `?s=` et `?fige=1`), toujours la calme ; sans rien : c'est l'effort qui choisit |
| `?nageur=131`, `changerNageur(130)` | un autre Pokémon dans l'eau (ceux de `contenu/nageurs.json`), à sa vraie taille |
| `__generer({km, relief, avec})`, `__trames()` | le générateur ; la lecture des trames Bluetooth |
| `python riviere/outils/generer.py --notes` | la note de chaque circuit du jeu et ses raisons ; sans `--notes` : génère un circuit sans navigateur |
| `python riviere/outils/planche.py [circuit…]` | **la planche** d'un circuit (une image dans `riviere/outils/planches/`, hors dépôt) : sa note et ses 7 critères, une vue au milieu de chaque paysage et juste avant chaque moment fort (cadre rouge), la frise du tour (paysages à leur durée, repères dessus, moments forts dessous) ; tout vient de `noterCircuit`. ~2 min par circuit. Un circuit tiré par le générateur : `generer.py … --ecrire <nom>` puis `planche.py <nom>` |
| `?cadre=1` (serveur d'essai) | la page dans un cadre, comme dans l'appli |
| `?jour=1` (serveur d'essai) | le circuit du jour de `riviere/outils/jour-essai.json` (`circuit_du_jour.py --sortie …`), avec un faux ami au classement ; `python riviere/outils/circuit_du_jour.py --jour AAAA-MM-JJ` = le bilan d'un jour |
| `python riviere/outils/douane.py [circuits…]` (7/12) | **la douane du décor** : pour chaque sorte d'objet posé (6 exemplaires au plus), les faces du même objet dans le même plan qui se recouvrent sans être dessinées pareil (elles scintillent en roulant) et les objets qui flottent ; sans circuit : les circuits du jour à vélo des 4 prochains jours. `riviere/douane.js` remplace `controle.js` dans le moteur sans dessin ; `?douane_detail=<objet>` écrit les paires. À passer avant de montrer un objet ou un circuit neuf |
| `?pokemon=0`, `?pokemon=1` (7/12) | sans Pokémon (par défaut à vélo, `SANS_POKEMON`), avec |
| `?veille=2`, `?veille=0` (7/12) | la veille au bout de 2 minutes sans pédaler ni toucher (5 par défaut), jamais |
| `?records=1` (serveur d'essai) | la page reçoit les records de `riviere/outils/records-essai.json` (comme ceux du serveur ; fichier gardé sur ce PC) ; `EMPREINTE`, `CLE_CIRCUIT`, `recordsAEnvoyer()` |

Dans l'appli, ces options se mettent dans l'adresse : `?ecran=rameur&riviere=essai&banc=1`.
Le panneau de navigateur de l'appli Claude n'anime pas une page masquée : pour faire avancer le jeu, appeler `boucle(t)` soi-même
avec des temps qui avancent de 16,7 ms.

## Ce qu'il ne faut pas casser

- La vraie séance : menu, tours, record, fantôme, plan, saisie de fin, enregistrement (`pkm_rameur`), calibrage `M_COUP`.
- Un ancien fichier de niveau doit toujours marcher (`kanto-1km`, `bourg-palette` : contrôlés).
- Un circuit sans fourche reste identique au mètre et à l'image près : tout ce qui touche aux fourches est derrière `PISTE.NF`, `PISTE.INT`
  ou `PISTE.VO` (qui valent zéro sans fourche). Après une retouche du cœur : `python riviere/outils/captures.py compare` (les Pokémon, les particules et le cycliste à l'arrêt bougent d'une
  prise à l'autre : jusqu'à ~1 % de pixels isolés n'est pas un défaut ; un pan de décor qui change en est un).
- **Les tronçons ne concernent que les longues routes ouvertes** (`TRONCONS`) : une boucle, un circuit à fourche, un circuit court restent
  construits d'un bloc, par les mêmes fonctions qu'avant. Ce qui est partagé (`poserDecorPas`, `fabriqueRives`, `fabriquePiste`, `celluleSol`)
  doit donner le même monde d'un bloc : signature de la piste, du sol et du décor inchangée sur les 8 circuits (16/11), images comparées.
- **Les effets du rendu restent des options** (`EFFETS`) : tout ce qu'ils ajoutent est derrière `EFFETS.<nom>`, et `kanto-1km` n'en a aucun.
  Sans effets, le monde est celui d'avant au bit près (contrôlé : `test_effets` ; images : `captures.py compare --niveau kanto-1km`).
- **Le monde immobile** (`moteur/immobile.js`, 1/12) : un maillage nommé dans `MONDE_FIXE` (terrain, decor, plan, piste…) ne doit plus bouger
  ni changer de sommets après le chargement (ses coins sont partagés par un index, sa place est figée) ; un objet qui bouge prend un autre nom.
  Après un chantier du rendu : `__empreinteMonde()` (riviere/outils/mesures.js) avant / après, identique.
- Une instruction par ligne quand c'est possible, et **jamais de code derrière un commentaire de fin de ligne** (contrôlé).
- Dépôt public : aucune donnée, aucun jeton. Les sprites sont lus en ligne (CC BY-NC), jamais copiés ici.

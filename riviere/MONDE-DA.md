# Pathetico, le nouveau monde : la direction artistique (phase 0a, 7 décembre 2026)

Kiki a demandé un monde beau, avec une ambiance, une ville à l'architecture variée, des grands moments, de la diversité et du
vivant. Ce fichier décrit les scènes d'essai de la phase 0a, ce qu'elles montrent, et ce qu'elles coûtent sur l'écran du vélo.
La suite (le choix technique, le budget, l'outil qui refuse un niveau hors budget) viendra en phase 0b, dans `riviere/PLAN-MONDE.md`.

## Les références de Kiki, et ce qu'on en garde
Ses références : Sea of Thieves, Expédition 33, le film Drive, Your Name et la Nouvelle-Orléans. On en garde les ingrédients,
jamais les objets ni les images :
- **Sea of Thieves** : un grand ciel turquoise, des nuages francs, des couleurs vives, un style qu'on reconnaît tout de suite ;
- **Your Name** : des lieux ordinaires (une rue, un escalier, un quai) rendus beaux par la lumière dorée et les grands nuages ;
- **Expédition 33** : le premier plan dans l'ombre, un fond lumineux et voilé, des rayons dans la brume ;
- **Drive** : la nuit, la rue mouillée, des néons magenta et cyan, des reflets étirés ;
- **la Nouvelle-Orléans** : des façades colorées, des galeries en fer forgé à chaque étage, des stores rayés, un bateau à aubes,
  un marché couvert, la ville au bord de l'eau.

Le fil commun : **le ciel et la lumière font la beauté, le lieu reste ordinaire**. Ça tombe bien : sur le vélo, c'est ce qui
coûte le moins (le ciel est une image, la lumière est cuite à la construction, la brume est calculée par sommet), alors que la
géométrie coûte cher.

## Le coin d'essai
Page `riviere/monde/essais/index.html`, servie par `python riviere/serveur.py 8780` à `/monde/essais/`. C'est une boucle de 1 176 m :
1. **la place** : façades à galeries, une fontaine, des rangées de platanes sur du gravier, des bancs, un petit marché couvert sous
   des toiles rayées, une terrasse de café ;
2. **la rue qui descend** : à gauche, le mur d'une terrasse et **l'escalier de pierre** face à la rue, avec sa rampe rouge (le
   clin d'œil à Your Name) ; à droite, des façades et des boutiques ;
3. **le quai** : une rangée de façades colorées face à l'eau, des platanes, des magnolias et des réverbères ; le mur du quai et un
   escalier vers l'eau ; un **bateau à aubes** amarré ; un **pont de pierre** à trois arches ;
4. **l'embranchement** : la route continue tout droit, bordée de peupliers ; on la quitte pour le **chemin de halage** (terre), sous
   les saules, au bord de la rivière ;
5. **la campagne** : des champs en bandes séparés par des haies, des rangs de lavande, une ferme et sa grange, un verger, et le
   **grand chêne** au sommet, dans une prairie de fleurs roses ;
6. **le retour** : une petite route entre un muret de pierre sèche et une haie, qui domine la ville ; le clocher de l'église ; les
   maisons de pierre ; puis la rue qui ramène à la place.

Le coureur est celui du jeu (lots 2 à 2e, figurine habillable, vélo par pièces, gestes de `velo/jeu/coureur.js`) : il ne change pas,
c'est le monde qui s'adapte à lui. Il roule à droite de la chaussée : à sa gauche, la place d'un deuxième vélo.

## Les quatre ambiances
`?amb=1|2|3|4` (bouton « Ambiance suivante » en haut à droite). Le monde est exactement le même dans les quatre : seuls le ciel, le
soleil, les ombres, la brume, l'étalonnage et les lumières de la nuit changent.
1. **Plein jour** (Sea of Thieves) : soleil haut, ombres bleutées, nuages de dessin animé.
2. **Fin d'après-midi** (Your Name) : soleil bas et doré, façades chaudes, grands nuages, l'éclat du soleil.
3. **L'heure dorée dans la brume** (Expédition 33) : le soleil presque à l'horizon, devant soi sur le chemin de halage ; rayons,
   brume basse, poussières dorées qui flottent ; le premier plan en silhouette.
4. **La nuit** (Drive, la Nouvelle-Orléans) : fenêtres allumées (tirées une fois pour toutes, jamais de clignotement), lumière des
   réverbères cuite dans le sol et les façades, halos, néons magenta et cyan sur les enseignes, reflets étirés sur la rue et sur la
   rivière, guirlandes du bateau, étoiles, horloge du clocher éclairée.

Ces ambiances peuvent devenir les heures et la météo d'un même monde. Ce que Kiki choisit surtout ici, c'est **le style des formes
et des matières**, et **l'ambiance par défaut**.

## Comment c'est fait (et pourquoi ça tient sur le vélo)
C'est le moteur « Grand Air » (`riviere/VELO-DA.md`), étendu :
- **la lumière cuite** dans la couleur des sommets, à la construction : ciel, sol, soleil, **ombres portées** (une grille de hauteurs
  au mètre, un rayon vers le soleil pour chaque sommet, trois rayons voisins pour un bord doux, jamais en escalier) et **pied des
  murs assombri** ; la nuit, la lumière des réverbères est cuite de la même façon. En jeu, le pixel du monde ne fait qu'une lecture
  de couleur ;
- **la brume** par sommet (lueur du côté du soleil, brume basse) ;
- **le ciel** est une seule grande image peinte au chargement : dégradé, étoiles, et des nuages peints un par un (une silhouette
  aux bords doux au ventre plat, puis la lumière posée dessus du côté du soleil) ; ils glissent très lentement ;
- **l'eau** : couleur du fond et reflet du ciel selon l'angle, petites rides qui suivent le courant (hasard sans sinus), chemin du
  soleil ;
- **le fer forgé** des galeries est une petite image transparente (lissée de loin : jamais de scintillement) ;
- **les effets** (halos, reflets de la nuit, éclat du soleil, rayons, poussières) sont des surfaces additives sans aucun hasard
  d'une image à l'autre ;
- le monde est dessiné **à la pleine finesse de l'écran** (1920 × 1080 sur le vélo), puis une passe étalonne (saturation, gain,
  noirs, teinte des ombres et des lumières, vignette) ;
- le coureur est éclairé par des lumières three.js réglées sur l'ambiance (la nuit, les deux réverbères les plus proches).

Règles respectées : aucun sinus dans un shader, rien qui change au hasard d'une image à l'autre, `precision highp` dans l'eau et
le ciel, aucune image qui ne soit pas faite par le code.

Adresse : `&propre=1` (sans texte), `&fige=1` (coureur arrêté), `&t=<mètres>` (départ sur la boucle), `&ips=60` (sans plafond),
`&banc=20` ou `&banc=tour` (mesure → `window.__banc`), `&vue=haut|cote|libre&cam=x,y,z,vx,vy,vz`, `&formes=genereuses` (bâtiments
un peu de guingois), `&monde=720` (hauteur du monde).

## Mesures sur l'écran du vélo (Mali-G52)
Un tour complet (1 176 m, ~150 s), plafond de 30 images/s, écran chaud :

| Ambiance | Tour 1 | Tour 2 | Triangles à l'écran | Dessins |
|---|---|---|---|---|
| 1 Plein jour | 29,1 images/s, 0,1 % en retard | 29,1 images/s, 0 % | 122 000 à 153 000 | 61 à 68 |
| 2 Fin d'après-midi | 29,1 images/s, 0,1 % | 29,1 images/s, 0 % | ~152 000 | 69 |
| 3 Brume dorée | 29,1 images/s, 0 % | 29,1 images/s, 0,1 % | ~153 000 | 70 |
| 4 Nuit | 29,1 images/s, 0 % | 29,1 images/s, 0,1 % | 152 000 à 154 000 | 69 à 70 |

Écran à 42-45 °C pendant les huit tours, monde à 1920 × 1080 (la pleine finesse de l'écran). Un tout premier tour (plein jour,
écran froid) : 29,0 images/s, 0,2 %. L'objectif (30 images/s tenues, moins de 1 % en retard) est atteint dans les quatre ambiances.

**La marge** : sans plafond (`&ips=60`), un tour de nuit fait 55,5 images/s (18 ms par image en moyenne) et un tour dans la brume
55 images/s, écran à 55 °C. Il reste donc près de la moitié du temps d'une image pour enrichir le monde (plus de maisons, du vivant,
d'autres cyclistes), ou pour rallumer des effets mis de côté (la netteté RCAS de `VELO-DA.md`, qui demandait ~5 ms).

## Le choix de Kiki (8/12)
Il juge l'ambiance générale (couleurs, ombres, lumière, reflets), pas l'architecture ni le décor, qui restent à refaire :
- **fin d'après-midi = le style de référence** : « le meilleur compromis entre couleur, ombre, lumière » ;
- plein jour : couleurs trop saturées, trop vives ;
- brume dorée : beaucoup trop exagérée (« un coucher de soleil comme ça, on le voit deux fois par an ») ; à garder au plus comme
  une rareté, jamais par défaut ;
- la nuit : sympa de temps en temps, surtout sur des parcours urbains ou avec une lampe, si la lumière est bien réglée ;
- **les nuages** de la fin d'après-midi : « vraiment pas beaux ». La cause : ils étaient faits de ronds empilés (des boules de
  coton). **Refaits le 8/12** : calculés point par point au chargement (rien en jeu), une couche vue d'en dessous que la perspective
  resserre vers l'horizon (des nuages étirés, comme peints), et de grands cumulus posés au-dessus des crêtes (ventre plat, sommet en
  bourgeons, bleutés dessous, dorés dessus, liseré lumineux du côté du soleil). Le bruit suit le tour du ciel (cos, sin de
  l'azimut) : aucune couture.
  Sur le vélo : en jeu, rien ne change (29,1 images/s, 0 % en retard sur deux tours) ; **le calcul coûte 5,1 s au chargement** (0,8 s
  sur le PC). À alléger en phase 0b : le faire pendant que le monde se construit, à plus basse finesse pour la couche haute (elle
  est floue de toute façon), ou une fois pour toutes par jour d'ambiance. Planche : `riviere/outils/planches/monde-0a-nuages.jpg`.

**Règle de style (Kiki, 8/12) : le monde reste du côté du coureur.** Nuages validés « pour l'instant », mais il craint qu'ils
soient trop réalistes : le coureur a une tête un peu carrée et des mollets à facettes, les graphismes resteront simples ; des vrais
nuages et une eau trop parfaite créeraient un décalage (« la DA actuelle de Pathetico est plus cohérente »). Donc : jamais plus réaliste
que le coureur ; à essayer en phase 1, à côté de la version actuelle : nuages et eau « en aplats » (2 ou 3 tons nets, bords francs).

Pour la suite : toute ambiance nouvelle part de la fin d'après-midi (saturation 1,15, soleil doré à ~18°, ombres bleutées) ; une
heure plus franche ou plus dorée ne s'en écarte que d'un cran.

## L'essai « en aplats » (phase 1, étape 3, 8/12)
Demandé par Kiki pour que le monde reste du côté du coureur : `&nuages=aplats`, `&eau=aplats` sur `/monde/essais/` (sans rien : la
version actuelle). Mêmes formes, même place, rien qui bouge au hasard :
- **les nuages** : la même couche vue d'en dessous et les mêmes cumulus, mais un bord franc (le bruit franchit le seuil en un pixel) et
  trois tons nets : l'ombre bleutée, le corps crème, un liseré doré d'un trait du côté du soleil ; le bruit de la couche à 3 octaves
  (des formes plus simples), les bourgeons des cumulus ne découpent plus les tons en taches ;
- **l'eau** : trois tons nets (le fond bleu, le reflet du ciel au loin avec une limite qui ondule, les rides claires qui suivent le
  courant), l'ombre du quai d'un trait, le soleil en éclats découpés par les rides ; bords lissés sur un pixel (`aa()`, `fwidth`) ;
  les rides et les éclats s'effacent au loin (sinon ils fourmilleraient).
Piège : `smoothstep(0., 0., x)` est indéfini en GLSL : là où le soleil ne se reflétait pas du tout, toute l'eau devenait couleur soleil.
Mesuré sur le vélo (vue face au soleil, l'eau remplit l'écran, sans plafond, 20 s) : version actuelle 40,9 images/s, aplats 37,9
(~2 ms de plus par image : les dérivées `fwidth`) ; nuages en aplats calculés en 4,7 s au chargement au lieu de 5,2 s.
Images prises sur l'écran du vélo : `riviere/outils/planches/monde-1-aplats-planche.jpg` et `monde-1-aplats-{1,2,3}-{A,B}.jpg` (hors dépôt).

## Le sol « en aplats » et les façades à galeries (phase 1, étape 6, 8/12)
Demandé par Kiki après avoir choisi les nuages et l'eau en aplats (« pour les textures de la route, du trottoir, surtout de l'herbe, à
voir pour rendre le truc beaucoup moins lisse »). **Kiki a choisi B (8/12 au soir)** : par défaut sur la page du vélo
(`?sol=uni` : le sol uni d'avant), à alléger (il gêne un peu Kiki s'il coûte trop). Dans le matériau du monde cuit (`moteur_velo/cuisson.js`, `SOL_APLATS_GLSL`), seulement sur le sol
(sol de la ville, herbe, terrain, chemins de terre peints dessus) ; la matière se reconnaît à sa couleur :
- **l'herbe** : de grandes taches plus claires (dorées) et plus sombres (bleutées), au bord découpé de près ; tout près, des touffes
  sombres et des brins clairs ;
- **la terre** : des creux sombres et des bosses claires ;
- **la chaussée et le trottoir** : à peine (deux tons très proches).
Bords francs lissés sur un pixel, rien qui bouge ; le hasard est **une image cuite au chargement, déjà mêlée** (`SOL_BRUIT` :
512 × 512, elle couvre 96 m et se raccorde sur ses bords ; un bruit doux par canal, chacun de deux tailles de taches : rouge l'herbe,
vert la terre, bleu la chaussée, alpha les touffes), **lue une seule fois par pixel**, avec une seule dérivée pour les quatre bords ; au
loin, sa version réduite en donne la moyenne : rien ne scintille. La matière (herbe, terre, gris) et le « à plat » sont décidés à chaque
sommet (`vM`, `aPlat`) ; l'effacement au loin au pixel (un grand triangle d'herbe vu de près a parfois tous ses sommets au loin : les
touffes disparaissaient). Les touffes s'effacent vers 12-40 m, toutes les taches vers 30-110 m. Historique sur le vélo (halage, sans
plafond, 37 images/s sans le sol en aplats) : hasard tiré au pixel, 10 ; trois lectures d'image, 21 ; matière au sommet, 25 ; une
lecture, 28,8. **Coût mesuré sur le vélo** (images comptées sur 2 × 20 s, sans plafond, chaud) : au halage 37,2-37,9 → 28,6-29,0
images/s (~8 ms : l'herbe remplit l'écran), sur le quai 44,3 → 35,8 (~5 ms). Si Kiki choisit B : à alléger encore (l'herbe seule, les
touffes seulement de près).

**La façade à galeries** (`contenu/objets/monde-bourg.js`, `facade_galerie`, style de rue `"galeries"` de `moteur/zone_plan.js`, en
file comme les boutiques) : les ingrédients de la Nouvelle-Orléans, jamais une copie : une maison de ville de 2 ou 3 niveaux d'une
couleur franche (la palette de la scène d'essai, jamais deux voisines pareilles), des bandeaux clairs, de hautes portes-fenêtres à
volets, au rez-de-chaussée une boutique (vitrine, enseigne) deux fois sur trois, sinon une porte ; devant les étages une galerie de fer
forgé (dalle, rambarde à barreaux, côtés, colonnettes jusqu'à l'auvent, poteaux jusqu'au parvis), des fougères qui pendent ; toit plat
ou à deux pans de tuiles, une cheminée. ~700 triangles. La douane : 0 face superposée, 0 objet qui flotte.

## Le sol C, « le grain de pixels » de l'ancien Pathetico (9/12)
Kiki (8/12) : le sol à texture de pixels de la première version était peut-être mieux que les taches en aplats (« c'est bien, mais pas
fou »). `?sol=pixels` sur la page du vélo (`SOL_PIXELS`, `moteur_velo/cuisson.js`) : une image de 64 × 64 cases sur 6 m (9,4 cm la case),
lue sans lissage ; rouge = les touffes de l'herbe (le motif `DETAIL` de l'ancien, trois tons et des points, ± 14 % comme avant), vert = la
terre (un grain case par case, des cailloux clairs et sombres), bleu = un grain discret sur la chaussée et le trottoir, alpha = le bord
des chemins de terre en escalier de pixels (comme l'ancien). Dans l'ancien, le monde dessiné en 540 de haut grossissait chaque case en
vrai pixel ; ici, à la pleine finesse, une case plus fine qu'un pixel s'efface vers sa couleur moyenne (rien ne scintille), et tout
s'efface entre 20 et 70 m. Une lecture d'image par pixel, sans condition (B en a une aussi, plus des conditions par matière).
Planches (PC) : `riviere/outils/planches/monde-1-sol3-planche.jpg`, `monde-1-sol3-zoom.jpg` (hors dépôt).
**Kiki choisit C (9/12) : par défaut sur la page du vélo.** L'effacement est une droite de la distance (plein jusqu'à 5,3 m, rien à 17 m :
`?sol_pix=a,b`), sans dérivée au pixel ; coût sur le PC +0,3 à 0,45 ms au-dessus du sol uni (B : +0,8 à 1,1). Prochaine idée de Kiki :
le même grain sur le cycliste.

## Le coureur cuit et son grain (9/12)
Kiki : le cycliste « pas forcément très bien intégré au reste de la DA », le même grain de pixels que le sol C sur lui. Sur la page du vélo, le
coureur et son vélo sont éclairés par la formule de la lumière cuite du monde, à chaque sommet (ciel bleuté, rebond chaud, soleil doré, haut
adouci), reçoivent l'ombre des maisons et des arbres (l'image d'ombre relue au sommet), la brume et l'étalonnage ; au pixel, le grain : le
motif DETAIL lu sans lissage, fixé au corps (sa pose de repos : il ne glisse pas quand il pédale), cases de 3 cm, ± 8 %, effacé de 12 à 25 m.
`?perso=0` : l'ancien, `?grain_t=0.05&grain_c=0.55` : le grain franc. Planche : `riviere/outils/planches/monde-1-coureur-planche.jpg`.

## La phase 0b (faite le 8/12)
Le budget, l'outil qui refuse un niveau trop lourd (`riviere/outils/budget.py`), la finesse contre la richesse et le choix technique
sont dans `riviere/PLAN-MONDE.md`.

## État
- 7/12 : phase 0a, les quatre scènes faites, contrôlées sur le PC, mesurées sur le vélo (voir le tableau).
- 8/12 : Kiki choisit la fin d'après-midi ; nuages refaits (voir plus haut). Phase 0b faite le même jour : voir `PLAN-MONDE.md`. Branche `pathetico-monde` (worktree `.claude/worktrees/pathetico-monde`), pas dans `main`, rien en ligne.

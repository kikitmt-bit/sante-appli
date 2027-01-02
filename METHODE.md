# L'anti-sèche : amener un niveau à la qualité du petit col

Écrite le 29/12/2026 à la demande de Kiki. Le petit col est le modèle ; ordre prévu : **petit col (chasse aux bugs) → voie verte → Japon → île grecque**, un à la fois, au signal de Kiki.
Ici : quoi faire, dans quel ordre, avec quel outil, quel résultat est bon. Le pourquoi et l'histoire sont dans `CLAUDE.md` et `PLAN.md`. **Chaque bug trouvé ajoute une ligne à la partie 3, et un contrôle automatique quand c'est possible.**

## 1. Les règles du jeu
- **La netteté d'abord** : résolution et bords lissés ne baissent jamais. Trop lourd = moins de décor, ou un décor plus malin. **Quand tout a été essayé et mesuré, c'est le niveau qu'on allège** (Kiki, 31/12) : dans un niveau inventé, on peut enlever des arbres, ajouter ou enlever une montagne, tout changer ; au petit col, seul le puy de Dôme reste. Un lieu vrai (la voie verte) garde ce qu'on y reconnaît.
- **La quantité d'herbe est à la main de Claude** (Kiki, 29/12) : trop chargé, on en enlève ; avec moins d'herbe, c'est resté joli.
- Garder le style du lieu : l'herbe sèche d'un sommet n'a rien à faire au Japon ni en Grèce. Rien de neuf : ni objet, ni curiosité, ni mode.
- Ne toucher qu'au niveau en cours : les corrections vont dans ses fichiers à lui, pas dans le code commun. Vérifier à la fin que `version.txt` des autres pages n'a pas bougé.
- Une heure ou une météo trop lourde peut manquer à un niveau.
- Le vélo seulement quand Kiki vient de dire qu'il est libre ; en ligne seulement avec son accord.
- **Aller vite** : grouper les corrections, une seule fabrication, une seule série de contrôles. Kiki attend entre sa remarque et l'essai.

## 2. L'ordre
1. **État des lieux avant de toucher** : garder une copie de la page en ligne (`dist/<niveau>-avant`), la photographier et la mesurer sur le PC. Sans elle, aucun « avant / après » ni aucune comparaison honnête.
2. **Regarder tout le parcours**, avec la liste de la partie 3 : tous les 25 m, à toutes ses heures, seul puis avec un cycliste 8 m devant et un 6 m derrière. Filmer image par image les ponts, tunnels, carrefours et changements de décor : une photo isolée ne montre pas ce qui saute.
3. **Trouver la cause avant de corriger**, et reproduire le défaut sur le PC. Au pont, la première correction ne suffisait pas : la vraie cause était ailleurs.
4. **Corriger l'atelier**, puis tout refaire dans l'ordre : l'atelier → où se posent les bêtes (`vie_lieux.py`, avant d'alléger) → `alleger.py` (qui range aussi les coins) → `couches.py` → `fabriquer.py`. Ne pas modifier `atelier/*.py` pendant qu'il tourne.
5. **Les contrôles de la partie 4**, comparés à la page d'avant, jamais jugés seuls.
6. **La page avant / après**, privée, à trait déplaçable, avec un film si ça bouge.
7. **Le vélo** : `tour.py --libre --calme enligne=… nouveau=…`, un tour entier de jour, puis à l'heure la plus lourde. La nouvelle en dernier (l'écran est alors plus chaud : le doute est contre elle).
8. **L'accord de Kiki, la mise en ligne**, puis sa sortie avec le drapeau. C'est elle qui clôt le niveau : l'ombre sans tronc et les touffes pareilles, c'est Kiki qui les a vues, pas les essais.

## 3. Ce qu'il faut chercher (tout ce qui a été trouvé au petit col)
| Ce qu'on voit | La cause | Le remède |
|---|---|---|
| L'herbe et les buissons apparaissent en roulant | coupés net à une distance ; portée trop courte | chaque plante a sa portée (`aL`) et grandit sur 20 m (`GRANDIR`) ; une touffe naît de la couleur du sol (`NAISSANCE`). Pousser sur 35 ou 50 m : essayé, pire |
| Tout change d'un coup au passage d'un morceau de décor au suivant | une plante gardée dans un morceau, retirée dans l'autre ; un arbre dessiné autrement | juger chaque plante sur le tour entier (`couches.py`) ; le même arbre dans les deux morceaux (`finesses`) ; changer de morceau là où la vue est cachée |
| Du ciel bleu derrière les arbres | plantes retirées, et le sol qu'elles cachaient n'est plus dessiné | refaire la liste de ce qui se voit après avoir retiré (`revoir`) ; garder les arbres lointains dès 10 points (`LOINTAINES`) |
| Deux feuillages qui clignotent en se croisant | deux cartes à la même distance | les pencher un peu dans la profondeur (`PENCHE`) |
| Des sapins qui clignotent, comme plantés trop près (2/01) | aux trois quarts au pire endroit, les étages d'un **même** sapin qui s'échangent, pas deux voisins | les pencher deux fois plus, et un peu de côté (`jfeuilles`, `col.js`) : 216 → 38 dans la descente du petit col ; au semis, deux sapins ne se mêlent jamais de plus d'un quart de leur largeur ; `sauts.py` tous les 12 m dans chaque bois de sapins |
| Une plante coupée par une ligne droite | le dessin touche le bord de sa case | garder tout le bas du dessin dans la case |
| Un même arbre en deux styles, de près et de loin | deux dessins différents | les mêmes rameaux, la même clarté, la même taille |
| La même touffe répétée | un seul dessin par sorte | deux dessins et leur miroir : quatre allures, choisies d'après la place |
| Trop d'herbe, surtout sur un sommet | semis uniforme | moins de touffes, plus courtes, sans fleurs vives ; ailleurs l'éclaircir (`CLAIR`) et retirer ce qui ne montre jamais assez de points (`PICS`) |
| L'ombre d'un arbre flotte sur la route | le tronc et les branches n'ont pas d'ombre | les ajouter à l'ombre peinte ; elle part du pied |
| La nuit, des ombres d'arbres au sol | la part de soleil de l'après-midi sert encore | lumière de lune égale partout ; garder l'ovale du cycliste |
| Des triangles sombres sur un pont la nuit | largeur de la route notée 0 : la lumière des autres passe sous le tablier | donner au pont la largeur de la route |
| La route blanche la nuit, près d'un autre cycliste | sa lumière s'ajoute à mon phare | elle s'efface là où j'éclaire déjà |
| Des touffes au pied clair et au haut sombre | le tapis de lumière coupe l'herbe | il s'éteint à un mètre de la route |
| L'image pétille ou manque de piqué | bords non lissés ; détail plus fin qu'un point au loin | `LISSES` de `fabriquer.py` ; épaissir ou effacer au loin |
| **Un trou dans le sol**, on voit le ciel ou le fond à travers le pré (30/12) | deux bandes de sol cousues par des points de bord qui se marchent dessus | `trous_sol.py` : les repeint en couleur vive et les compte ; 0 attendu |
| **Des touffes en l'air** (jusqu'à 60 cm) ou enterrées | posées sur le relief calculé, alors que le sol est dessiné en triangles | les poser sur les triangles (`dessus`, `col_nappe.py`) ; contrôle : `pieds.py` |
| Une touffe claire dans l'ombre, sombre au soleil (le soir surtout) | sa lumière est lue en un seul point du sol | la moyenne de neuf points autour de son pied |
| Des échelles : la même touffe à intervalles réguliers le long de la route | semis à pas fixe | des paquets de tailles inégales, avec une compagne d'une autre sorte |
| De petits points noirs en rangées dans l'herbe, au loin | l'image réduite mélange le haut d'une touffe avec le pied de celle du dessus | ne pas lire le tout haut de la case de loin (`jherbe`, `col.js`) |
| Un buisson **coupé droit au pied**, sur terrain plat | sa carte est enfoncée dans le sol | un pied dessiné en arc (`Toile.pied`), posé au sol et passé un peu devant lui |
| Un buisson rond penché comme un œuf sur une pente | toute la carte suit la pente | un grand buisson pousse droit ; seul le bas suit |
| Un tronc fin planté net, comme un piquet | rien à son pied | deux ou trois touffes basses |
| Des buissons en chenille ou en échelle sur un talus | quatre cartes pareilles qui montent la pente l'une derrière l'autre | une grande et deux petites serrées à son pied (`fourre`, `voie_plantes.py`) |
| Un buisson dessiné **par-dessus un tronc** planté devant lui | on l'avance pour qu'il passe devant le sol | jamais plus loin que le tronc le plus proche (`devant`) |
| De petites étoiles blanches dans un feuillage, un trou dans un buisson d'où l'on voit l'eau | le dessin est percé | boucher les petits trous fermés, garder les grandes trouées (`boucher`, `sans_etoiles`, `voie_dessins.py`) |
| Un tronc vert coupé net sous la cime d'un sapin | le tronc dessiné s'arrête au bord de sa case | laisser voir le vrai tronc entre les branches du bas |
| Une gerbe (genêt, osier) posée sur un bloc plein | toutes ses tiges partent d'une ligne droite | un pied étroit en éventail, et des brins courts de chaque côté (`touffu`) |
| Une dalle, un trottoir en l'air au bout | son bord descend d'une hauteur fixe | le descendre jusqu'au sol |
| Bancs, poubelles, bornes qui flottent | rien ne les pose au sol | une petite ombre douce à leur pied (`ombres_des_objets`) |
| Une clôture qui sort de nulle part au milieu d'un pré | elle commence dans l'image | la commencer derrière la caméra |
| De petits tirets verts plats au bord de la route | une herbe rase cinq fois plus large que haute, vue d'un peu haut | jamais plus large que haute, ou presque (`TOUFFUE`, `col.js`) : rien à refaire dans le décor |
| Une maison dont le plancher pend dans le vide derrière (jusqu'à 8 m, village du Japon) | posée à la hauteur de la route, sur un terrain qui descend | mesurer le sol sous toute la maison : plancher au-dessus du plus haut, soubassement sous le plus bas (`terrain`, `japon_lieux.py`) ; et une terrasse sous le village plutôt qu'une pente raide |
| Un bandeau de pierre ou de bois où le dessin se répète, s'écrase ou montre celui d'à côté | une face plus haute que sa bande dans l'image des ouvrages | la couper en rangs entiers, ou tourner le bois dans sa longueur (`quad`, `japon_bati.py`) ; compter les faces qui débordent : 0 attendu |
| Un mur blanc tout gris au soleil, ou ouvert au bout | ses faces regardent vers l'intérieur ; personne n'a fermé ses bouts | `dedans` du bon côté ; un bout de mur se ferme toujours |
| Un arbre de crête dont la cime flotte dans le ciel | passé une certaine distance, il n'avait plus de tronc | un tronc à trois faces jusqu'à 260 m : presque rien à dessiner |
| Un buisson clair suspendu dans le noir d'un sapin | planté dedans : on n'en voit qu'une boule | écarter les buissons des arbres dont les branches touchent le sol (`japon_semis.py`) |
| **Le bord de la route en dents**, une tache claire, une tache sombre tous les 20 cm (Kiki, 30/12, voie verte) | la couleur du chemin et celle de l'herbe sont dans la même image du sol, dont chaque point fait 56 cm : au bord, l'un déborde sur l'autre | la couleur du chemin aux coins de ses triangles (`ton_chemin`, `voie_peinture.py`), l'image ne connaît que l'herbe, prolongée sous le chemin (`remplir`) ; un changement net de couleur est une arête du maillage |
| Un chemin qui se pince ou fait un bourrelet à un croisement | on arrondit partout, même là où les deux bords se suivent | arrondir seulement là où les bords se coupent (`coin`, `voie_trace.py`) ; un chemin qui nous rejoint en biais suit d'abord notre ligne |
| Deux arbres côte à côte, exactement le même | un seul dessin par essence | `autre` (`voie_plantes.py`) : le dessin et le sens dont le semblable est le plus loin ; une seconde boule de feuilles, plus petite, sur le côté |
| Des buissons étirés vers le haut sur une berge | la règle des pentes haussait le dessin et le serrait : moitié plus haut que large | jamais plus de 10 à 15 % d'étirement |
| Un angle vif dans le bord du chemin, à un croisement en biais | un demi-congé : `coin` réduisait sa force, pas sa taille | `fondre` (`voie_trace.py`) réduit la taille du congé, sa force reste entière |
| Des triangles de couleur qui coulent sur le chemin, devant le goudron | la limite nette lue aux trois coins d'un triangle long et mince : un coin se croit de l'autre côté | lire de quel côté on est au milieu du triangle (`xm, zm` de `ton_chemin`) ; deux sables qui se touchent : un dégradé de 6 m |
| Un feuillage sombre coupé d'un trait droit, un quart de seconde, en haut de l'image | une carte de feuilles est avancée devant son tronc (`bias`) : à deux mètres de la caméra, elle se croit déjà derrière l'œil | `pousse.js` (voie verte) : jamais plus près que l'œil ne voit ; et au-dessus du chemin, aucune feuille sous 3,5 m (`degager`, `voie_plantes.py`) |
| La pointe d'herbe d'un croisement est taillée à la serpe, à trois ou quatre coins | le bord est lu tous les 50 cm : trop peu là où il tourne court | `affiner` (`voie_nappe.py`) : des points de plus, posés pile sur la limite, seulement où ça tourne |
| La même plante remarquable trois ou quatre fois dans l'image (aubépine en fleur, genêt) | une rangée espacée tirée au sort | `redite` : deux touffes au plus à moins de 24 m ; une haie serrée compte pour une |
| Une clôture sans porte, autour de rien | posée d'après la vidéo, sans raison | un portillon vers le chemin, et quelque chose dedans |
| La route coupée net au-dessus du vide après l'arrivée | les triangles du sol au-delà du dernier mètre étaient jetés | une fin arrondie posée sur le terrain ; toujours regarder 30 m après la ligne |
| Un jour dans une berge raide | deux bandes de sol voisines qui n'ont pas les mêmes rangs | leur donner exactement les mêmes points de couture |
| De grands triangles nets sur une paroi de roche | une couleur par facette | mélanger la couleur des facettes voisines à chaque coin (38 % la sienne, 62 % la moyenne) |
| Une correction de l'atelier sans effet | la fabrication lancée avant garde en réserve (`dist/<circuit>-garde/`) l'ancien résultat sous le nouveau nom | ne jamais retoucher `atelier/` pendant une fabrication ; sinon effacer la réserve la plus récente avant de relancer |
| Des feuilles seules en l'air, le ciel entre les arbres, après `couches.py` | un seuil de points trop haut pour un circuit dont les arbres sont faits de petites feuilles (le Japon) | y garder toutes les feuilles, ne trier que l'herbe (`PICS`) ; toujours passer `trous.py` après |
| Une terre presque noire entre des cultures au soleil | l'ombre des rangs couvre tout le sol, et rien ne l'éclaire | un plancher de lumière (30 %) sur ce sol (`japon_sol.py`) |
| Le bas de l'image nu sur les premiers mètres | rien n'est semé derrière la ligne de départ | y répéter les premières touffes en miroir (`derriere`, `japon_vert.py`) |

À regarder aussi : objets qui se traversent ou flottent, pied d'une plante sur une pente, bas de l'image sur les premiers mètres d'un morceau (au petit col, un peu d'herbe y manque à 47 km/h), pluie, neige, menu, photos de fin.

## 4. Les contrôles, et ce qui est bon
| Contrôle | Outil | Petit col aujourd'hui (29/12) |
|---|---|---|
| Ce qui apparaît | `apparait.py` | 1 209 points tous les 3 m, plus grosse tache 306 en moyenne |
| Changements de décor | `passages` | 2 700 à 16 500 points, épars, aucun objet entier ; **toujours le relancer avant une mise en ligne** |
| Les mêmes plantes d'un morceau au suivant (31/12) | `pareil.py <circuit>` | voie verte : 0 % aux six passages |
| Trous dans le sol | `trous_sol.py <page>` | 0 |
| Plantes en l'air ou enterrées | `pieds.py col` | 0 et 0, à 12 cm près |
| Feuillages qui sautent ou clignotent | `sauts.py` | par image : feuilles 1 et 34 points, herbe 2 et 14 |
| Ciel à travers les arbres | `trous.py` | 29 endroits sur 74 ; ceux regardés sont du vrai ciel entre des branches |
| Rien de visible n'est caché | essai `visibilite` | passe |
| Le pont la nuit | essai `pont` | passe |
| Accrocs prévisibles | `roulage.py` | 200 ordres de dessin par image environ, rien demandé à la mémoire en roulant |
| Le jeu entier | `page.py`, essais du niveau, `vie.py`, les essais de `node` | tout passe |
| **Sur le vélo** | `tour.py` | 29,1 images/s ; images tardives 4,3 % de jour, 7,4 % la nuit (8 % au plus) ; 2 accrocs par tour (5 au plus) |

**Une fluidité pareille à la version en ligne le même soir** compte plus qu'un chiffre seul : d'un soir à l'autre, la même page varie d'un à deux points.

## 5. Rendre un niveau plus fluide
**Ce qui a payé, dans l'ordre à essayer**
1. `alleger.py` : découper les feuilles au plus près, ranger du plus proche au plus lointain, retirer ce qui ne se voit jamais.
2. `couches.py` : ne plus dessiner les plantes cachées derrière d'autres.
3. Lire les images des plantes dans une seule réduction à la fois (`simple`) : 1 à 3 millions de tours de moins par image.
4. Moins de petites plantes : c'est ce qui paie les bords lissés.
5. **Le bon moment** (`moment.py`, sur le vélo) : décaler chaque image de quelques millisecondes ; Grèce, 9,6 → 1,4 % d'images tardives avec les bords lissés. À refaire si le coût de l'image change.
6. Contre les accrocs : 200 ordres de dessin par image au plus, aucune mémoire demandée en roulant, la première écriture d'une image faite au chargement, le gros travail sur le second fil.

**Mesurer d'abord où ça coûte** : `detail.py` dit le prix de chaque matière ; 27 millions de tours par image au plus. Sous 60 % de charge, la carte graphique du vélo change de vitesse et ça saccade aussi : un niveau léger peut être plus net.

**Essayé sans gain, ne pas refaire** : peindre d'abord le cœur plein des plantes ; réunir les petits bouquets lointains ; l'affichage direct ; oublier la profondeur en fin d'image ; ranger le sol en huit petites images ; un feuillage plus sobre au loin (les feuilles réapparaissent) ; ranger les plantes le long de la route et découper les feuillages à six coins (31/12, voir « Le budget de plantes »). Baisser la définition gagne peu, et on n'en veut pas.

### Le budget de plantes (`outils/feuillage.py`, 31/12)
**À passer sur tout niveau neuf, après `alleger.py` et avant le vélo** : `python outils/feuillage.py dist/page` ; après une retouche, `avant=dist/ancienne` dit où ça s'allège ou s'alourdit. Une note tous les 25 m : **75 % au plus partout, jamais au-dessus de 100 %**. Le rapport (`dist/feuillage/page.jpg`) montre les pires endroits, en rouge là où ça s'empile, et dit quoi retirer.
- **D'où vient la note** : la même version de la voie verte, comptée sur le PC et mesurée sur le vélo (`detail.py`, 11 endroits, nuit du 31/12). Un écran de feuilles coûte 7,9 millions de tours, un écran d'herbe 6,5, à 1,5 près. Vérifié au Japon, qui n'a pas servi au calcul (1 480 m : feuilles 10,3 prévus, 10,1 mesurés ; herbe 3,1 et 3,1 ; mieux ranger les bambous rendrait 39 %, le vélo avait dit 4 M sur 10).
- **100 %** : entre les plantes les plus chères que le vélo a tenues à 29 images/s (13,6 M, voie verte 280 m) et celles où il est tombé à 25 (14,7 M, 230 m, avant `aere`). **Un seul endroit lent connu** : à resserrer dès qu'on en mesure un autre.
- **Le reste du décor** (sol, bâti, ciel, cyclistes) est supposé coûter 16,7 M, comme sur la voie verte ; 20,8 au Japon (`RESTE`). Un niveau neuf très bâti : le mesurer une fois sur le vélo et ajouter sa ligne.
- **Ce que la note ne dit pas** : les images en retard. Sur 2,9 km de voie verte, aucun lien entre les deux (comparé au hasard) : un endroit à 60 % peut saccader si ses images sont prêtes au mauvais moment. C'est le travail de `moment.py`, sur le vélo.
- **Le petit col** (31/12, version `1156e63372bc`) : 59 % en moyenne, 90 % au pire (1 330 m, les sapins), dix endroits sur 88 au-dessus de 75 % ; pareil qu'avant les plantes sans apparition (moins de 5 points partout). Vérifié sur deux endroits que le réglage n'avait pas vus : feuilles 4,0 et 3,4 M prévus, 4,3 et 3,4 mesurés ; herbe 4,7 et 4,2 prévus, 3,8 et 3,1 mesurés (un peu trop sévère, 5 à 8 points de note).
- **La nuit : `heure=nuit`** (31/12, petit col ; l'île grecque a sa page à part, `dist/grece-nuit`, comptée la nuit d'office). Le phare et le ciel prennent 1 M de plus (`NUIT` ; mesuré au même endroit, le jour puis la nuit : 0,4 à 1,4 le 29/12, 1,0 en moyenne le 31/12 à 250 et 1 570 m). Petit col : 64 % en moyenne, 97 % au pire (1 330 m), 20 endroits sur 88 au-dessus de 75 % (10 le jour), aucun au-dessus de 100 %.
  - **Moins précise que le jour** : sur quatre endroits mesurés la nuit, l'écart est de 14 points au plus, dans un sens ou dans l'autre. À 1 570 m elle dit trop peu : le vélo y est à 98 %. Une bonne note la nuit ne dispense donc pas du vélo.
- **Essayé, mesuré, refusé** (31/12, petit col ; `dist/essai-feuilles/`) : ranger les plantes le long de la route (`par_la_route.py`), puis découper les feuillages à six coins (`decouper.py`). Sur le PC, la note passait de 59 à 50 % en moyenne et de 82 à 69 au pire ; **sur le vélo, rien** :

  | la nuit, sur le vélo | en ligne | rangé | rangé et découpé |
  |---|---|---|---|
  | un tour : images en retard, accrocs, carte graphique | 8,9 %, 3, 89 % | 8,2 %, 3, 92 % | 8,8 %, 5, 91 % |
  | 770 et 920 m, cyclistes et ciel éteints (moyenne de 4 mesures, à 0,7 près) | 22,1 M | 22,0 M | 21,9 M |
  | les mêmes, l'image en tout petit (le prix des formes) | 11,0 M | 10,9 M | 11,4 M |

  - **Pourquoi** : des coins en plus coûtent environ 100 tours par triangle de plante ; la découpe en ajoute 7 à 10 000 par image, et rend d'une main ce qu'elle prend de l'autre. Pour le rangement seul, la raison n'est pas trouvée.
  - **La note ne sait pas juger un tri ni une découpe** : elle est réglée sur des plantes retirées en entier, points et coins ensemble. Elle vaut pour choisir quelles plantes retirer, pas pour promettre un gain à plantes égales : un quart de feuilles peintes en moins n'a rien rendu.
- **La jauge de `detail.py` a un bout** (31/12) : au-dessus de 26 M, elle marque 26,5 à 27,2 quoi qu'on change. Pour comparer deux versions à un endroit chargé, éteindre d'abord la même chose dans les deux (les cyclistes et le ciel : 22 M), puis comparer.
- **Les formes coûtent presque autant que les points** (31/12, 770 m, la nuit, image en tout petit) : 10,9 M sur 27, dont 2,6 pour une page vide ; les deux cyclistes 3,4 (73 000 triangles sur 135 000), les plantes 2,6, le bâti et le lointain 1,1, le sol 0,8. Une seule mesure, à un seul endroit.
- **Ce que coûte chaque chose la nuit au petit col** (31/12, `detail.py`, 250, 1 570 et 2 050 m, deux cyclistes ; millions de tours sur 27, à 0,5 près) : feuilles 4,1 ; herbe 2,6 ; le deuxième cycliste 2,2 ; le mien 1,8 ; sol 1,9 ; **ciel 1,0 (0 le jour)** ; **phare 0,5** ; murs et maisons 0,5 ; le lointain, la lumière et les feux des autres, l'écran de course : presque rien ; une page vide 3,8. Les bords lissés : 5 de plus, partagés entre tout. Ces parts ne s'additionnent pas (il en manque 8) : éteindre une chose fait peindre ce qu'elle cachait.
  - **La nuit ne coûte qu'un million de plus que le jour** (27,1 contre 26,0). Rien de propre à la nuit n'est lourd : l'alléger, c'est d'abord alléger ce qu'elle a de commun avec le jour, les plantes et les cyclistes en premier. Peindre moins de feuilles cachées, à plantes égales, n'a rien donné.
  - « cyclistes » de `detail.py` n'a jamais éteint que le deuxième (la caméra rallume le mien) : toutes les mesures d'avant le 31/12 sont pour un seul. « moi », « vide », « phare », « toutCiel », « lueurs », « feux » sont neufs.
- **Le ciel de nuit, repris le 2/01** (petit col seulement) : le fond, la lune et les nuages peints d'avance dans une seule image (`nuit_entiere`, `atelier/col_heures.py`), lue une fois par point ; 322 étoiles au lieu de 620 (les autres étaient toujours au-dessus de l'image). Sur le vélo, à l'arrêt, face à la lune (1 520 m, avant / après / après / avant) : 26,1 → 25,7 M, **1,6 % de gagné** ; à 690 m la carte est à 99 % dans les deux cas, rien à lire. En roulant à trois (1 250 m, 45 s, quatre passages) : **aucune différence mesurable** (96 et 95-96 %, 13,9 à 14,9 % d'images décalées). Le ciel n'a plus rien à donner : ne pas y revenir.
- Pas encore vérifié sur le vélo : l'île grecque, dessinée autrement (l'outil la lit, ses prix sont supposés les mêmes).

## 6. Ce qui change d'un niveau à l'autre
**La voie verte** (7,4 km, sept morceaux, l'après-midi seulement) : la plus fluide des quatre (0,7 % d'images tardives le 29/12) et déjà lissée, donc de la marge. **Mais ses plantes ne passent pas par le même code** : matières `feuilles` et `touffes`, pas `jfeuilles` et `jherbe`. À faire en premier :
- apprendre à la lire à `apparait.py`, `sauts.py` et `trous.py`, qui ne connaissent que les morceaux du petit col ; à `couches.py` aussi, qui ne range que `jfeuilles` et `jherbe` ;
- lui donner « la plante qui grandit » (`aL`, `GRANDIR`, `NAISSANCE`), qui n'existe que dans `col.js` ; son herbe apparaît vers 60 m.
- **Fait le 30/12** : les outils la lisent ; son herbe pousse sur les vingt derniers mètres (`code/monde/pousse.js`, chargé par elle seule) ; pieds ronds, touffes au bas des troncs fins, buissons droits sur les talus, plantes basses en paquets (`grouper`, `voie_plantes.py`) avec deux dessins de plus (`fougere3`, `ortie2`).
- Une plante retouchée se regarde seule en dix secondes, sans refaire le niveau : dessiner sa case et rien d'autre (toute la planche : 70 s ; tout le niveau : 20 min).
- Pas de nuit : les points sur les phares ne la concernent pas. L'ombre des troncs, les touffes répétées et les ponts, si.

**Le Japon** (5,2 km, neuf morceaux, une seule heure) : le plus chargé. Mêmes noms de matières que le petit col, code à lui (`japon.js`) ; `couches.py` et `japon_scintille.py` le connaissent. Bords lissés essayés le 30/12, non retenus : les bambous demandent 34 M de tours par image, et trier leurs feuilles n'en rend que 4. À essayer : peindre l'herbe avant le sol, comme au petit col. L'herbe apparaît à 61 m.

**L'île grecque** (4,1 km, quatre morceaux, trois lumières à refaire **toujours ensemble**) : lissée. Mêmes noms de matières que la voie verte. Le seul autre niveau avec une nuit : y vérifier la route blanche et les touffes coupées (`phare.js` et `grece.js`). L'herbe apparaît vers 58 m.

## 7. Les pièges
- **Toucher à la place d'une plante casse sa reconnaissance d'un morceau à l'autre** (30/12). Les touffes reposées au millimètre n'étaient plus « les mêmes » pour `couches.py` : gardées ici, retirées là, 40 000 points changeaient au passage au lieu de 16 500 au plus. Rien d'autre que `passages` ne l'a vu : **toujours le lancer après avoir déplacé quoi que ce soit.**
- Un réglage tiré au sort d'après une place (un angle, un dessin) ne doit jamais lire la hauteur : elle bouge de quelques millimètres d'un morceau à l'autre, et tout bascule.
- **`apparait.py` qui répond 0 partout ne mesure rien** (31/12, voie verte) : il surveillait les matières du départ. Avant de croire un bon chiffre, vérifier que l'outil réagit à un défaut connu. Le même soir, deux outils lancés ensemble (quatre pages de jeu) ont fait lâcher la carte graphique du PC : zéro partout, là aussi. `apparait.py`, `sauts.py` et `trous.py` s'arrêtent maintenant quand l'image est vide ; les lancer un par un, chacun ouvre déjà deux pages.
- **Aucun tirage au sort ne doit dépendre d'un numéro dans une liste** (31/12, voie verte) : la liste n'est pas la même d'un morceau à l'autre. Tous les arbres changeaient de forme au changement de décor, 10 à 19 % de l'image d'un coup, et `apparait.py`, qui reste dans un morceau, ne le voyait pas. Tirer d'après la place, ou un numéro valable pour tout le parcours. **`outils/pareil.py <circuit>`** le dit en dix secondes, avant d'alléger ; 0 % attendu.
- **Un outil de contrôle se place d'abord à l'endroit à regarder** : `sauts.py`, comme `apparait.py`, restait dans le décor du départ et disait 0.
- **Le bon moment va jusqu'à 11 ms** (31/12, voie verte, de 5 000 à 5 500 m : 0 ms, 10,7 % d'images en retard ; 9 ms, 4,3 ; **11 ms, 2,4** ; 13 ms, 9,2 et des images perdues). Le calcul d'après l'attente moyenne se trompe une fois sur trois : rouler une fois à 0 (`moment.py`), une fois à 11 (`moment.py --voir --plus retard=11`), et garder à chaque endroit ce qui a vraiment donné le moins de retards. À essayer aussi au Japon et au petit col : ça ne coûte rien à l'image.
- **Comparer deux décors sans refaire `moments.json` fausse la mesure** (2/01, petit col, la nuit) : sans aucun feuillage, la carte graphique passe de 95 à 80 %, et il y a autant d'images en retard, parce que l'image est prête plus tôt et tombe au mauvais moment. Regarder aussi `gpu_pct`, mesurer avec `--trames`, et refaire le réglage du moment pour chaque décor avant de conclure.
- **Refaire le moment des images avant de toucher au décor** (2/01, petit col, la nuit : 9,7 % d'images en retard → 3,8 sans enlever un arbre). Un tour par retard fixe, 0, 4, 8 et 11 ms (`moments_tours.py`, un quart d'heure), choix tous les 50 m, puis A B B A (`moments_ab.py`, un quart d'heure). Les quatre tours donnent tous 10 à 12 % en moyenne : c'est l'endroit qui décide, pas la valeur ; 0 et 11 seuls ne suffisent pas, le meilleur est souvent entre les deux.
- **Le moment des images dépend aussi du monde affiché** (2/01) : une liste réglée avec deux adversaires collés donne 3,8 % à deux et 20,6 % seul. Régler les deux cas, et finir toujours par un tour avec les vrais adversaires du jeu (`adversaires=oui&hasard=7`, `--seul`), ce que vit Kiki. Deux tours à des retards différents suffisent pour une liste (jugée sur d'autres tours : 3,7 et 4,6 %, contre 3,5 et 4,0 avec quatre).
- **La recette courte pour un niveau neuf** (Kiki, 2/01 : « faut pas faire des tests inutiles », peur d'« une semaine de tests » par niveau). Une seule fois, quand le décor est fini, jamais avant : `moments_tours.py` à 2 et 9 ms, avec deux adversaires puis seul, de jour et de nuit = huit tours, sans personne devant l'écran (petit col : une demi-heure ; un niveau de 7 km : trois fois plus). Puis deux tours de contrôle avec les vrais adversaires. Brume, couchant et pluie prennent la liste du jour, sans mesure à elles. Ne pas refaire l'ancienne version si elle a été mesurée le même jour. Ce qui a pris la journée du 2/01, c'est de trouver la méthode, pas de l'appliquer. *La paire 2 et 9 est déduite des calculs, pas encore essayée.*
- **Des paliers de distance trop larges se paient** : une touffe invisible à 156 m restait calculée jusqu'à 230 (`ANNEAUX`). Un palier tous les 20 à 35 m là où sont les portées de l'herbe.
- **Un décor aéré se voit de plus loin** : après avoir retiré des buissons, repasser `tests/vie.py` deux fois, avec deux `--graine` : une bête cachée la veille peut arriver sous nos yeux (31/12, le troupeau de la voie verte, qui revenait plus loin dans son pré après avoir été dépassé).
- **Ce qui surgissait au petit col venait de l'éclaircie de loin** (31/12, question de Kiki) : `couches.py` coupe une carte quand elle ne montre plus que dix points (`SEUILS`), et des centaines de cartes repoussaient entre 20 et 60 m, sous nos yeux. Deux corrections, `apparait.py` sur dix endroits du tour : **1 316 points → 234, plus grosse tache 316 → 91 ; la nuit 328 → 21** (la voie verte : 246). Prix : 7 % de triangles le jour, 2 % la nuit, 2 à 3 % de points peints.
  1. **Chaque carte va une fois et demie plus loin** (`PORTEE_J`, `col.js`, et `FINS` de `couches.py`, à changer ensemble) : dix points deviennent quatre. Deux fois plus loin ne gagne plus rien.
  2. **Les feuilles qui restent ne grossissent plus pour combler les vides** (`COMBLE`, retiré) : sur les fleurs de genêt, un peu plus grosses à chaque mètre, cela se voyait plus que les vides.
  Le piège : allonger aussi la longueur sur laquelle une plante pousse (20 → 40 m) la fait pousser plus PRÈS de nous, et tout empire (8 206 points). Changer une seule chose à la fois. À voir pour le Japon, qui a aussi ses couches (`ANNEAUX[7]`, coupées net).
- **Une moyenne bonne cache un endroit mauvais** (31/12, voie verte) : 29,0 images/s sur 3,7 km, et 25 à 230 m. Lire les retards tous les 50 m (`moment.py`), puis `detail.py` aux cinq pires. Sur le PC, `outils/japon_surpeint.py dist/page 230,1340` (tous les circuits en morceaux) dit la même chose sans le vélo : à 230 m les feuilles repeignaient l'écran 1,74 fois, ailleurs 0,5 à 0,9 ; **viser moins de 1 écran de feuilles partout**.
- **Des buissons les uns dans les autres se paient et ne se voient pas** : `aere` (`voie_vert.py`) enlève celui dont le pied est déjà dans un plus gros. À regarder d'abord sur un talus, où le semis en met trois fois trop.
- **Une mesure sur le vélo qui finit par « TimeoutError »** (31/12) : le Wi-Fi de l'écran s'était coupé 15 secondes, le jeu roulait toujours. Avant de croire à un plantage, lire `adb shell dmesg` (« disconnect ») et `logcat` (`hwcomposer … fps`) ; puis relancer, le jeu est resté ouvert sinon.
- **`sauts.py` compte haut au bord droit de l'image** (x > 1 130) : un buisson ou un arbre qui frôle la caméra, pas un défaut ; comparer à la version d'avant au même endroit.
- **Le nombre de feuilles d'un arbre est fixé une fois pour toutes**, d'après le plus près où la route passera de lui. Moins de bouquets mais plus gros au loin : tous les arbres « respirent » (63 000 points par image contre 143).
- **Une matière neuve doit être triée** (`trie` du bloc, posé par `col.js`, `japon.js` et `voie.js` seulement) : sinon toute l'herbe se dessine, à toutes les distances, sans que rien ne le dise (345 000 triangles contre 214 000).
- **Ne pas changer la couleur du sol dans le fichier que le semis lit** (`voie_peinture.py`) : les plantes changent de place. Retoucher après le semis (`verdir`, `milieu` de `voie_vert.py`).
- **Un sapin a besoin d'un cœur** : des étages seuls laissent voir le ciel et les pointes flottent. Une carte de sapin entier au milieu suffit.
- **Un carrefour pris à angle droit trompe `apparait.py`** (petit col, 1995 à 2002 m) : la vue tourne, une pente entière entre dans l'image déjà garnie, et il la compte comme apparue. Regarder l'image mètre après mètre avant de chercher.
- Comparer deux versions aux mêmes mètres : un autre pas de mesure tombe sur d'autres endroits et change la moyenne.
- Une image vide (la carte graphique du PC qui lâche) fait croire que rien ne se voit : l'outil doit le détecter et recommencer, jamais écrire.
- **Refabriquer (`python fabriquer.py`) avant `tests/voie_verte.py`, `japon.py` et `grece.py`** : contrairement à `page.py`, ils prennent la page telle qu'elle est dans `dist/` ; le 31/12, ils disaient « bon » d'une page de la veille.
- Un accroc ne se voit que sur l'écran du vélo : ni le compteur du jeu, ni le PC ne le montrent. **Un trou de 6 trames loin d'un changement de décor n'est pas au décor** (30/12, `outils/velo/attraper.py`) : soit le navigateur tasse sa mémoire, deux fois à 106 s d'écart, parce que la mesure ajoute le deuxième cycliste après coup ; soit Chrome mesure la sienne (la page sans le jeu en a un aussi, `temoin.py`). Pour compter ceux d'une vraie sortie : `tour.py --calme "nom=dossier?adversaires=2"`.
- **Un rythme exact dit une minuterie, pas un hasard** : c'est l'écart de 106,1 s, retrouvé d'une mesure à l'autre, qui a mené à la cause. Et une explication trouvée sur le PC se vérifie sur le vélo avant de l'écrire : la première était fausse.
- **Un essai raté pendant que le PC travaille se repasse seul avant d'y croire** (30/12 : `libre` de la voie verte, la page n'avait pas fini de se charger).
- Deux fabrications ou deux pages de jeu au plus à la fois sur ce PC ; PC au repos pendant une mesure ; surveiller la place sur le disque.
- Un essai qui échoue quand le PC est chargé (`cable`, `arrivee`) : le relancer seul avant de chercher un bug.
- Un commentaire `//` dans le texte d'un shader éteint l'image sans rien dire.
- Avant de juger un avis de Kiki, vérifier que le vélo avait bien la nouvelle version.

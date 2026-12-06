# Le nouveau jeu de vélo : le personnage (plan du 2/12)

Premier chantier du nouveau jeu de vélo décidé par Kiki le 2/12 (`riviere/VELO-GRAPHISMES.md`, « Décision de Kiki ») : un jeu pensé pour
l'écran du vélo DKN (Mali-G52, Chrome, three.js r128), dans la lumière « Grand Air » (`riviere/VELO-DA.md`).
Le dossier **`velo/` est le nouveau jeu**, à part de `riviere/` (Pathetico : rameur, marcheur et ancien mode vélo, inchangés) et de
`velo-ecran/` (l'appli Android de l'écran du vélo). Les autres chantiers du jeu (le monde par tronçons depuis un tracé GPS, les autres
cyclistes, le réseau) auront leur plan plus tard.

## Échappée Belle — commandes du vélo DKN et menu Android (5 décembre 2026)

Kiki confirme sur son vélo deux fonctions déjà opérationnelles : au redémarrage, la console arrive directement sur le **Menu perso** ; dans **Patético Vélo**, les boutons physiques des poignées passent les rapports. Cette intégration filaire constitue la référence pour **Échappée Belle** (`velo/`). Le branchement du nouveau jeu reste à réaliser et à essayer sur la console.

- **Accueil et lancement.** Voir [Lanceur.java](../velo-ecran/cast/src/main/java/fr/kiki/pathetico/lanceur/Lanceur.java) et le [manifeste Android](../velo-ecran/cast/src/main/AndroidManifest.xml). Le menu lance Patético dans Chrome en mode filaire et propose « Aller au menu d’origine » pour ouvrir iConsole+. Le paquet du menu personnalisé est `com.boqun.aircast`. Le retour depuis une page du jeu utilise `intent://menu#Intent;scheme=pathetico-velo;package=com.boqun.aircast;end`. Pour le pilote, ajouter une entrée Échappée Belle avec sa propre URL quand elle existe ; conserver l’entrée Patético.
- **Guidon et pédalage.** [Le client filaire de Patético](../riviere/jeu/cable.js) montre le protocole effectivement utilisé : flux d’événements sur `http://127.0.0.1:8781/flux`, événement `k === "e8"` avec `b === 1` pour monter d’un rapport et `b === 2` pour descendre. Le jeu traite ces appuis pendant une séance active, visible et hors pause. Reprendre cette logique dans le nouveau jeu en la reliant à ses propres rapports. Le service local fournit aussi le pédalage et accepte les commandes de résistance ; un appui change le rapport virtuel, distinct du niveau matériel. Le parcours filaire fonctionne sans activer FTMS ou appairer le vélo en Bluetooth.
- **Essai sur le vélo.** Redémarrer jusqu’au Menu perso, ouvrir le pilote, pédaler, appuyer une fois sur chaque poignée et vérifier un seul changement dans le bon sens par appui. Vérifier ensuite la pause, le retour au Menu perso et l’ouverture de l’accueil d’origine. Consigner la version essayée et le résultat dans le dépôt.

## Échappée Belle — le style « BD pop » et la figurine (5 décembre 2026)

Kiki a choisi le style E « BD pop » (cel shading, encre « épaisse + BD ») et un coureur fait par le code, entièrement personnalisable.
Le coureur MakeHuman ci-dessous reste le squelette et les animations (`coureur.js`), plus le corps affiché.
- `velo/jeu/pop.js` : le style commun (encre, palette, `coureurPop`). `velo/jeu/kit.js` : le catalogue d'objets du décor faits par le code.
  `velo/jeu/velopop.js` : le vélo par pièces (cadre, roues, selle, guidon, compteur, valves, bidon…).
- `velo/jeu/gabarit.js` : le gabarit commun de tête (super-ellipsoïde) et de corps ; `coque` = la forme propre d'un couvre-chef, ajustée
  pour contenir tête et cheveux. **Règle : tout nouvel objet se décrit sur le gabarit, jamais en coordonnées libres.**
- `velo/jeu/figurine.js` : `Figurine.habiller(e, fiche)` (yeux, bouches, coiffures, barbes, couvre-chefs dont le casque de foot US,
  lunettes, hauts, bas, chaussures, gants, extras), `auHasard(graine)`, `controler(e)` (aucune pièce dans la peau ni dans le vide).
- Pages d'essai : `velo/essais/styles/`, `velo/essais/catalogue/`, `velo/essais/perso/` (`&f_<pièce>=`, `&hasard=N`).
- Coureur de près : 15 000 triangles au plus (casque de foot avec visière : 14 640).
- **Mesuré sur l'écran du vélo (6/12)**, page `velo/essais/catalogue/?famille=velos&coureurs=5&figurine=1&lourd=1&monde=540&ecran=monde`
  (5 figurines en casque et maillot de foot US avec visière, 5 vélos BD pop) : **29,0 images/s à 30, 0,4 % d'images en retard ; 57,4 sans plafond**
  (avant : 25 images/s, 31 % en retard). Même résultat avec un monde en 720. Trois corrections, l'image reste identique au pixel près :
  - `Pop.rendu({ ecranMonde: true })` : l'écran a la finesse du monde. La passe d'encre et d'étalonnage était calculée sur les 2 millions de pixels de l'écran : 28,6 → 46,8 images/s sans coureur. **À utiliser sur l'écran du vélo.**
  - Figurine : sommets partagés (`mergeVertices`, 43 700 → 28 300 par coureur).
  - Figurine : matériau « rigide » (`rigide()` de figurine.js), qui lit une seule matrice d'os par sommet au lieu de quatre. C'est le plus gros gain.
  - Piège : un banc arrêté par Claude peut continuer en arrière-plan et mélanger les mesures. Vérifier `ps` et l'adresse de chaque résultat.

## Échappée Belle — La Promenade, lot 1 (6 décembre 2026)

Le premier parcours jouable : `velo/promenade/` (servi par `python riviere/serveur.py`, `http://localhost:8780/velo/promenade/`).
- 2 km jusqu'à l'arche d'arrivée (2,17 km de route), ~33 m de montée : départ, campagne (prés, vaches, moutons, moulin), village
  (maisons des deux côtés, boulangerie, vélociste, guinguette, fontaine), étang (canards qui tournent), bois, col des tournesols
  (montgolfière), allée de platanes, arrivée. Le coureur figurine (`f_…`, `&hasard=N`), un vélo BD pop.
- `velo/jeu/route.js` : une route par points de passage (courbe douce), profil lissé et pente bornée (`penteMax`), sol raccordé à la route,
  chaussée en bandes (campagne ou rue à trottoirs). `Route.at(s)` : position, direction, pente, courbure au mètre s.
- `velo/jeu/pedales.js` : les pédales. Câble du DKN (`&cable=1`, gardé sur l'appareil) : même protocole que Pathetico (tours de pédale,
  niveau 1-32 envoyé, boutons + et − du guidon = rapports). Sinon un faux vélo au clavier (A = pédaler, ↑ ↓ cadence, ← → rapports).
  La physique est celle de Pathetico (15 rapports, élan, roue libre, dureté par la force de la route).
- Le décor se pose par `placer()` : distance vraie à la route, grille d'occupation de 2 m (la chaussée n'y est pas : en biais, ses cases
  mangeaient les bas-côtés), l'objet tourné vers la route.
- Adresse : `&s=` (départ au mètre s), `&auto=1`, `&fige=1`, `&propre=1`, `&vue=haut`, `&banc=20` (→ `window.__banc`), `&monde=`,
  `&leger=0|1`, `&partage=0|1`, `&vue_m=` ; `window.__infos()`, `__aller(s)`.
- L'écran du vélo est reconnu à sa carte graphique (monde en 540, `ecranMonde`).
- **Mesuré sur l'écran du vélo (6/12, banc de 20 s, `&auto=1`)** :

  | Endroit | Avant | Après |
  |---|---|---|
  | Village, à 30 images/s | 25,0 · 27,5 % en retard · 381 000 triangles | **28,8 · 1,7 % en retard** · 308 000 |
  | Village, sans plafond | — | **58,1** |
  | Départ, col (à 30) | — | 28,8 et 28,9 · 1,2 et 0,9 % en retard |
  | Bois, allée (à 30, avant les deux corrections) | 28,7 et 28,8 · 2,1 et 1,6 % | — |

  Deux corrections, image identique :
  - `Pop.finir(scene, { partager: true })` : sommets partagés dans les tuiles du décor (le plus gros gain) ;
  - sur le vélo, les tuiles de décor à plus de 420 m ne sont pas dessinées (`&vue_m=`).
- **Dans le Menu perso (6/12)** : bouton « Échappée Belle : la Promenade » (`Lanceur.java`, `pleinEcran`) → `https://pathetico.pages.dev/velo/promenade/?cable=1&menu_perso=1`,
  en plein écran, avec un lien « ← Menu perso ». La Promenade est publiée avec Pathetico (`echappee_belle()` de `riviere/outils/pathetico.py`, sous `/velo/`, même protection).
- **Le pilotage repris de Pathetico (6/12, réglé par ChatGPT)** : 15 rapports, départ sur le 4e ; niveau demandé = l'inverse de la table du DKN
  (petite hystérésis, +4 crans au plus, retour rapide), niveau 1 à l'arrêt ; reprise vue au premier tour de pédale ; appui en descente
  réservé aux grands rapports ; l'élan qui porte ; « dureté des pentes » (`&durete=0..1`, montées seulement) ; le bouton à toucher clignote
  (sous 50 tr/min : plus facile ; au-delà de 100 ou en roue libre : plus dur).
- Pas encore fait : la séance n'est pas enregistrée ; pas essayé en pédalant pour de vrai avec le câble ; le vestiaire viendra ensuite.

## Pour démarrer une étape (n'importe quel compte)
1. Conversation neuve dans `sante-appli` ; le modèle et l'effort du tableau choisis AVANT le premier message.
2. Écrire « Vélo personnage : étape N ». Claude lit ce plan, rappelle l'étape en trois lignes (but, mesure, ce qu'on fait si c'est raté)
   et attend l'accord de Kiki.
3. Chaque étape finit par une vidéo prise sur l'écran du vélo et une mesure ; puis mettre à jour « État des étapes » ici, le paragraphe du
   vélo de `CLAUDE.md` et le cerveau.

| Étape | En bref | Modèle | Effort |
|---|---|---|---|
| 1 | L'atelier (Blender → glTF → three.js, la douane) et le vestiaire à 360°, avec un mannequin d'essai | Opus 5.5 | élevé |
| 2 | Le corps et le visage | Opus 5.5 | très élevé |
| 3 | Le vélo de route | Opus 5.5 | élevé |
| 4 | Les animations | Opus 5.5 | très élevé |
| 5 | La garde-robe | Opus 5.5 | élevé |
| — | Une retouche (une couleur, un réglage) | Sonnet 5.5 | moyen |
| — | Une étape bloquée deux fois | Opus 5.5 | maximal |

## Ce que veut Kiki
- Un **beau coureur en 3D, avec du caractère**, des **animations fidèles** à un vrai cycliste, qu'on regarde tourner à 360° dans un menu
  (le vestiaire), **habillable** (casque, lunettes, maillot, cuissard ou pantalon, veste, gants, chaussettes, chaussures), les habits à gagner.
- La qualité d'abord, le temps n'est pas un critère ; mais toujours 30 images/s sur l'écran du vélo, avec de la place pour le monde et
  pour les autres cyclistes.
- Ses refus passés, à ne pas refaire : le cycliste en tubes du prototype (« torse tonneau », danseuse bizarre) ; le dresseur à facettes
  de Pathetico (« horrible, terrifiant » de face) ; un vélo vu de profil qui « dérape ». Ce qu'il a aimé : le dresseur B (proportions
  justes, peau lisse, il respire, il regarde) et la lumière Grand Air.

## Ce qu'on garde du prototype Grand Air, ce qu'on jette
Gardé : la lumière (soleil et ciel de l'heure), le coureur dessiné net à la finesse de l'écran par-dessus le monde, l'éclairage par sommet
(Lambert), l'ombre douce au sol, la mesure (`&banc=20`) et le budget du monde. Jeté : tout le coureur et le vélo en tubes
(`riviere/da/index.html`, partie « le coureur » et `poserCycliste`).

## La base du corps : MakeHuman (décidé le 2/12, Kiki : « le plus facile pour toi, ce qui débloque le plus »)
La règle du 29/11 (« fait par le code, pas de modèle téléchargé ») ne vaut plus pour ce jeu. On part de **MakeHuman**, un générateur de
corps humains libre, branché à Blender par son module **MPFB** :
- **Licence** : ses fichiers (corps, visages, squelettes, peaux, cheveux, habits du pack système) sont **CC0** depuis 2020 : on peut tout
  modifier, mettre nos modèles dans le dépôt public et dans le jeu, sans payer ni citer personne ([licence](https://static.makehumancommunity.org/about/license.html)).
  Le module MPFB (le programme) est GPL : il reste sur le PC, il n'est jamais copié dans le dépôt ni dans le jeu.
- **Ce que ça débloque** : une anatomie juste ; des centaines de réglages du corps (taille, muscle, poids, longueur des jambes…) et du
  visage (nez, mâchoire, yeux, sourcils…) pour un coureur avec du caractère, **et réglable** (voir étape 2) ; un squelette déjà posé, avec
  les poids de la peau déjà faits (le plus difficile à réussir par script) ; des versions allégées du corps ; et des **surfaces d'aide
  collées au corps** (le « collant ») qui donneront des habits de cycliste moulants et justes (étape 5).
- **Ce qu'on refait nous-mêmes** : le style (peau lissée, couleurs dans les sommets au lieu de ses images de peau), les proportions de
  cycliste, les retouches du visage, les cheveux en volumes pleins (les siens sont des mèches transparentes), tous les habits et le vélo.
- **Téléchargé une fois, gardé sur le PC** (pas dans le dépôt) : le module MPFB (version 2.0.x, suivi pour Blender 5) et le « pack
  système » (267 Mo, CC0) dans `C:\Users\kikit\Android\makehuman\` ; une copie gardée car le site de MakeHuman a annoncé la fin de ses
  services communautaires (21/10/2026). Nos modèles finis (.glb) sont dans le dépôt : le jeu n'a jamais besoin de MakeHuman.

## Les choix techniques
- **Blender piloté par script** (Claude écrit, Kiki ne touche à rien) : `velo/atelier/*.py`, lancés par
  `blender.exe -b --factory-startup --python …` (`PROCEDURES.md` du cerveau, « Blender ») ; chaque modèle se refait d'une seule commande :
  rien n'est fait à la main, rien ne se perd.
- **Un seul squelette pour tout** (celui de MakeHuman pour les jeux, allégé au besoin : bassin, vertèbres, cou, tête, clavicules, bras,
  avant-bras, mains et doigts pour serrer le guidon, cuisses, jambes, pieds, orteils) : le corps et chaque habit s'y accrochent ; on
  change de tenue sans toucher aux animations.
- **Corps et habits fusionnés au chargement** en un seul maillage (un seul dessin par coureur) ; la peau cachée sous un habit est retirée
  (chaque habit dit quelles zones du corps il couvre) : rien ne passe au travers.
- **Couleurs dans les sommets**, aucune image, aucune transparence. **L'ombre des creux est cuite** par Blender dans ces couleurs (sous le
  casque, sous les bras, dans les plis) : du relief qui ne coûte rien. Chaque habit porte des « canaux » de couleur (principale, secondaire,
  bande, détail) : une couleur gagnée = la même forme repeinte au chargement, pas un nouveau modèle.
- **Peau lisse, habits nets** : visage, bras et jambes lissés (la leçon du dresseur B) ; coutures et plis des habits, casque et vélo en
  facettes franches, comme le monde.
- **Export glTF (.glb)** lu par three.js r128 (`GLTFLoader`), éclairé par sommet avec le soleil et le ciel de la scène.
- **Plusieurs versions de chaque modèle**, faites par l'atelier : proche (le héros), à 30 m, à 100 m (les autres cyclistes du peloton).
- **La douane** (`velo/atelier/douane.py`, Python seul, sans Blender) : avant d'entrer dans le jeu, chaque .glb est contrôlé : triangles,
  os, 4 os par sommet au plus, couleurs présentes, ni image ni transparence, taille en mètres et pieds au sol, noms des os du squelette
  commun, poids du fichier ; refusé sinon. Puis un passage dans le vestiaire, sur le vélo.

## Le budget (à confirmer par la mesure de l'étape 1)
| | Budget |
|---|---|
| Coureur habillé, version proche | ≤ 15 000 triangles, ≤ 64 os, 1 dessin (2/12 : 12 000 → 15 000, Kiki : au plus 5 coureurs à l'écran) |
| Vélo, version proche | ≤ 8 000 triangles, 1 dessin |
| Versions à 30 m / 100 m | coureur ≤ 2 600 / ≤ 600 triangles ; vélo ≤ 600 / ≤ 200 |
| Coût sur l'écran du vélo | le héros ≤ 2 ms par image ; **au plus 5 coureurs à l'écran** (Kiki, 2/12 : seul ou avec son ami, doublés de temps en temps par 1 à 3 vélos), ≤ 5 ms en tout |
| Fichier | ≤ 700 Ko le coureur habillé (ses trois versions et ses animations) |
| Ce que le monde garde | ≥ 10 ms libres à 30 images/s (`riviere/VELO-DA.md`) |

## Les étapes

### Étape 1 — L'atelier et le vestiaire, avec un premier corps brut
**But** : prouver toute la chaîne avant de faire beau. On installe MakeHuman dans le Blender du PC, puis un script fabrique **un premier
corps brut** (un homme sportif, sans retouche ni habit : on ne juge pas encore sa beauté) avec son squelette, ses poids, ses couleurs dans
les sommets, l'ombre des creux et une animation d'attente (il respire, regarde autour) ; exporté en .glb, contrôlé par la douane, affiché
dans **le vestiaire** : le coureur sur un petit podium dans la lumière Grand Air ; il tourne au doigt (avec de l'élan), deux doigts ou un
double toucher pour s'approcher du visage, un bouton pour changer d'animation. On vérifie aussi que le jeu sait plier ses os lui-même (ce
qui servira aux pieds sur les pédales) et qu'on sait l'alléger pour les coureurs lointains.
**Fichiers** : `velo/atelier/` (scripts Blender, douane), `velo/modeles/` (.glb), `velo/vestiaire/index.html`, servi par
`python riviere/serveur.py` à `/velo/…` ; images et vidéos hors dépôt (`velo/planches/`, ignoré).
**Mesure** : sur l'écran du vélo, en 1080, écran frais (< 42 °C) : le vestiaire à 30 images/s (et sans plafond) ; **le pire cas du
peloton** : la scène la plus lourde de la DA (le col) avec le corps et 12 copies proches autour, à 30 images/s avec 30 % de marge ;
vidéo `adb shell screenrecord`.
**Si c'est raté** : si MPFB ne marche pas dans ce Blender, on lit nous-mêmes les fichiers de MakeHuman (corps, réglages, squelette et
poids sont de simples fichiers texte) ; l'export réglé, et en dernier recours notre propre petit format ; si le peloton coûte trop :
2 os par sommet au lieu de 4, versions allégées plus tôt, coureurs lointains figés en quelques poses. Règle d'arrêt : 3 essais ratés sur
une idée → on en reparle.

### Étape 2 — Le corps et le visage
**But** : un coureur beau, avec du caractère, aux proportions d'un vrai cycliste (jambes affûtées, buste fin, épaules étroites, bras fins :
fini le tonneau) ; un visage lisible de loin comme de près (crâne, nez, mâchoire, sourcils, yeux, barbe ou non).
**Méthode** : les réglages de MakeHuman, puis nos retouches dans Blender ; trois propositions sur une planche (face, trois-quarts,
profil, dos, visage en grand, et sur le vélo à la taille du jeu), Kiki choisit, puis on affine, comme pour le dresseur B.
**Le coureur est réglable** (2/12 : MakeHuman le donne presque gratuitement) : peau, carrure, visage, cheveux, barbe, comme la carte du
dresseur, avec un beau coureur par défaut ; Kiki peut le faire à son image, et un ami au sien quand on roulera à deux.
**Mesure** : douane, coût du héros sur le vélo, planche.

### Étape 3 — Le vélo de route
Un vrai vélo de course détaillé : cadre et fourche, cintre et cocottes, leviers, dérailleurs et chaîne, cassette, plateaux, manivelles,
pédales automatiques, roues à jantes hautes (rayons « flous » sans transparence), pneus, selle, porte-bidon et bidon, compteur. Points
d'accroche nommés pour le coureur (selle, cintre, pédales, axe du pédalier). Plusieurs cadres et couleurs à gagner (même méthode que les
habits). **Mesure** : douane, planche, le coureur dessus dans le vestiaire.

### Étape 4 — Les animations
Fidèles à de vrais cyclistes, d'après les chiffres de la biomécanique du cyclisme (angles du genou, de la hanche, de la cheville et du
buste au long du coup de pédale) et des photos de coureurs pour les poses ; rien de copié, pas de film de Kiki.
- Les jambes **calculées à chaque image** (les pieds suivent les pédales à n'importe quelle cadence, la cheville joue) ; le haut du corps
  en **mouvements faits dans Blender**, mélangés par-dessus (respiration, épaules, tête qui regarde, mains qui changent de place).
- En course : pédalage assis (selon la cadence et l'effort), danseuse (le vélo balance, le corps reste au-dessus du pédalier), roue
  libre, relance, virage (le corps penche avec le vélo), arrêt pied à terre et départ.
- Au vestiaire : s'étirer, boire, regarder sa montre, ajuster son casque, attendre.
**Mesure** : vidéos sur le vélo, de dos (la vue du jeu), de côté, de face ; Kiki juge.

### Étape 5 — La garde-robe
Les emplacements : casque, lunettes, maillot, cuissard ou pantalon, veste, gants, chaussettes, chaussures (plus tard peut-être casquette,
manchettes). Plusieurs modèles par emplacement, plusieurs couleurs par modèle. Maillot, cuissard et gants partent du « collant » de
MakeHuman (ils suivent le corps quel que soit le réglage), le reste est modelé par nos scripts. Le vestiaire devient le menu « Ton coureur » : on essaie,
ce qui n'est pas encore gagné reste en silhouette. Comment on les gagne : à décider avec Kiki quand le jeu aura ses séances et ses défis
(prévu dès maintenant : chaque habit a un identifiant et une condition). **Mesure** : toutes les combinaisons passent la douane (rien ne
traverse), un coureur habillé reste un seul dessin.

## L'atelier : mode d'emploi (étape 1, 2/12)
- **Installé sur le PC** (hors dépôt) : MPFB 2.0.18 (extension de Blender, `extensions/user_default/mpfb` du profil de Blender 5.2 dans
  `%APPDATA%\Blender Foundation`) et le pack système dans `extensions/.user/user_default/mpfb/data` ; les deux .zip d'origine gardés dans
  `C:\Users\kikit\Android\makehuman\` (pour réinstaller : `blender.exe -b -c extension install-file -r user_default -e mpfb-2.0.18.zip`,
  puis décompresser le pack dans ce dossier `data`).
- **Fabriquer un modèle** : `blender.exe -b --python velo/atelier/coureur_brut.py -- velo/modeles/coureur_brut.glb` (~10 s ;
  **sans** `--factory-startup`, qui désactiverait MPFB). `velo/atelier/atelier.py` = les gestes communs (régler le corps, ajouter un
  asset ajusté et accroché au squelette, retirer les surfaces d'aide, alléger, peindre, cuire l'ombre des creux par Cycles, poser un os,
  exporter). Piège : ne jamais retirer les « repères d'articulations » de MakeHuman avant d'ajouter le squelette (`detailed_helpers`) :
  sans eux les os tombent n'importe où (genou à la cheville) et la peau se tord.
- **La douane** : `python velo/atelier/douane.py velo/modeles/coureur_brut.glb` (→ ADMIS ou REFUSÉ, code de sortie 1).
- **Le vestiaire** : `python riviere/serveur.py`, puis `/velo/vestiaire/` (`&propre=1` sans texte, `&tour=1` il tourne tout seul,
  `&anim=attente|pedaler|repos`, `&version=proche|loin30|loin100`, `&ips=60` sans plafond, `&banc=20` → `window.__banc`,
  `&modele=…`). Doigt : tourner (avec élan) ; deux doigts ou double toucher : le visage ; molette sur le PC.
- **Le peloton** dans la scène du col de la DA : `/da/?scene=2&peloton=12` (`&version=`, `&modele=`).
- **Sur l'écran du vélo** : `sh velo-ecran/ouvrir.sh "/velo/vestiaire/?propre=1&tour=1"` (une adresse qui commence par `/` ouvre
  cette page) ; si le serveur d'essai du PC n'est pas sur la porte 8780 (l'aperçu de Claude prend 8783 quand 8780 est occupée) :
  `adb reverse tcp:8780 tcp:8783` et `PORT_PC=8783` devant `velo-ecran/cdp.py` / `ouvrir.sh`.
- Repères du corps de MakeHuman : au repos il a les **bras à 45°** (pas en T) ; dans Blender il regarde vers -Y, sa gauche en +X ; dans
  le jeu (glTF) il regarde vers +Z. Le squelette « game_engine » : 53 os (dont 30 de doigts), noms à la Unreal (`thigh_l`, `calf_l`…).

### Étape 2 : un coureur d'après sa fiche (2/12)
- **La fiche** (`velo/atelier/coureurs/<nom>.json`) : `taille` en mètres (le réglage « height » est trouvé par dichotomie :
  `reglage_taille`), `macros` (genre, âge : 0,5 = 25 ans, 0,62 ≈ 41 ans ; muscle, poids, proportions, origines), `cibles` (nom de cible
  MakeHuman → poids ; sans « l- / r- », les deux côtés : `upperleg-muscle-incr`, `cheek-bones-incr`, `head-square`, `chin-width-incr`,
  `mouth-angles-up`…, la liste est dans `mpfb/data/targets/`), `peau` (image de peau de MakeHuman + `teint` + `variation`), `yeux`,
  `sourcils` (eyebrow001 à 012), `cheveux` (`modele` = coupe courte de MakeHuman, ou rien : crâne rasé ; `couleur`, `ras`), `barbe`
  (`force` 0 à 1, `couleur`, `favoris`).
- **Fabriquer** : `blender.exe -b --python velo/atelier/coureur.py -- velo/atelier/coureurs/grimpeur.json velo/modeles/grimpeur.glb` (~40 s).
  Tout est peint dans les sommets à pleine finesse : la peau (l'image de MakeHuman ramenée au teint de la fiche : lèvres et joues gardées),
  le cuir chevelu, la barbe (zone autour des lèvres, bords fondus, jamais le nez), les sourcils et les cils « imprimés » depuis leurs
  images (`projeter`), la tenue d'essai ; puis allégé **zone par zone** (`alleger_zones` : le visage à 5 000 triangles, le corps au
  reste) et recopié sur les versions allégées (`transferer_couleurs`) ; les coupes de MakeHuman sont gardées pleines (sans leur
  transparence) aux reflets de leur image.
- **La planche** : `/velo/vestiaire/?planche=corps&modeles=grimpeur,rouleur,baroudeur` (face, trois-quarts, profil, dos, visage, sur le
  vélo vu du jeu) ou `?planche=visages` ; images prises sur l'écran du vélo (`adb exec-out screencap`) : `velo/planches/coureurs-corps.jpg`,
  `coureurs-visages.jpg` (hors dépôt).
- **Pièges vus** : le « joint-mouth » de MakeHuman est la charnière de la mâchoire (plus haut que les lèvres : la barbe montait jusqu'aux
  yeux) → repère = le groupe `lips` ; le groupe de sommets du DECIMATE est un **masque** (poids 1 = peut être allégé, 0 = intact ; son
  facteur ne change rien) ; le mélangeur d'animation de three.js ne réécrit pas un os si sa valeur n'a pas changé depuis la dernière
  fois (après `skeleton.pose()`, refaire `setTime(0)` puis `setTime(t)`) ; le Python du PC (paquet Windows) ne voit pas
  `%APPDATA%\Blender Foundation` : copier d'abord ailleurs les fichiers à lire hors de Blender.

### Étape 3 : le vélo de route et le coureur dessus (2/12)
- **Fabriquer** : `blender.exe -b --python velo/atelier/velo.py -- velo/atelier/velos/route.json velo/modeles/velo_route.glb` (~10 s ;
  entièrement par le code : chaque pièce est une section balayée le long d'un chemin, `tube()` ; géométrie d'un vrai vélo de route
  réglée sur `taille_coureur` : pédalier à 27 cm du sol, bases 41 cm, selle à 72,5 cm du pédalier, angles 73,5° / 73°, potence 90 mm,
  cintre de 42 cm, roues 700 × 25, jantes de 45 mm, freins sur jante, 50/34 et 11 pignons, bidon). Les couleurs sont dans la fiche.
  `python velo/atelier/douane.py velo/modeles/velo_route.glb --sorte velo`.
- **Le squelette du vélo** (un seul maillage par version, os rigides) : `velo` (racine, au sol sous le pédalier), `direction` (le long de
  l'axe de direction), `roue_av`, `roue_ar`, `pedalier`, `pedale_l/r` ; et les **accroches du coureur** (os sans sommet) : `selle`,
  `cocotte_l/r`, `cintre_l/r`, `bas_l/r`, `appui_l/r` (le dessus des pédales). Repère : comme le coureur (regarde vers +Z dans le jeu).
- **Le module du jeu** `velo/jeu/coureur.js` (`Coureur.equipage({ coureur, velo })` → `e.groupe`, `e.poser(dt, { cadence, vitesse })`,
  `e.aPied(dt)`, `e.version(v)`) : roues et pédalier qui tournent (axe du côté calculé une fois dans le repère du parent), pédales à
  plat qui basculent un peu au fil du tour, hanches 9 cm au-dessus de la selle, buste penché juste assez pour que les poignets tombent
  derrière les cocottes (angle cherché une fois par dichotomie), bassin qui roule, tête relevée, pieds sur les pédales (talon plus bas en
  haut du tour), coudes souples. Chargé par le vestiaire et par le peloton de la DA (`&velo=1`).
- **Pièges vus** : le poste de pilotage était 10 cm trop long (selle → cocottes 80 cm) : le coureur se couchait ; un calcul fait au
  premier affichage, avant que les positions soient à jour, se trompe (toujours `groupe.updateWorldMatrix(true, true)` d'abord) ;
  `getWorldPosition` recalcule toute la chaîne des parents à chaque lecture : lire `matrixWorld` (le processeur du vélo passait de 93
  à 72 %) ; `skeleton.pose()` inverse chaque matrice (et une fois par version) : garder la pose de repos et la recopier.

### Étape 4 : les mouvements (2/12)
Tout est calculé par le jeu à chaque image (`velo/jeu/coureur.js`), d'après la biomécanique du cyclisme (aucune image copiée) : pas
de film d'animation à jouer, donc les mouvements suivent toujours la vraie cadence, la vraie pente et le vrai vélo.
- **`e.poser(dt, o)`**, `o` = `{ cadence (tr/min ; 0 = roue libre), vitesse (m/s ; ~0 = pied à terre), pente (0,08 = 8 %), effort
  (0 à 1, sinon tiré de la pente), virage (inclinaison voulue en radians, + = à gauche), mains ("cocottes" | "haut" | "bas", sinon
  choisies seules), danse (sinon décidée seule) }`. Chaque état se fond dans le suivant en ~0,3 s.
  - **Assis** : hanches 9 cm au-dessus de la selle, buste penché juste assez (poignets derrière les cocottes à 92 % de la longueur des
    bras), cheville qui joue, bassin qui roule ; avec l'effort, le souffle s'accélère et les épaules roulent.
  - **Danseuse** (pente > 6 % ou effort > 0,92) : hanches à peine au-dessus de la selle et 27 cm devant (au-dessus du pédalier), coudes
    plus pliés (78 %), le vélo balance de ±8,5° sous le coureur, du côté opposé à la jambe qui pousse ; cadence ~68.
  - **Roue libre** (cadence < 8) : pédales qui se mettent à plat, mains en bas du cintre, buste plus bas.
  - **Mains** : en bas du cintre en descente et au-delà de 13 m/s, en haut du cintre dans les côtes assis (pente > 4,5 %), sinon cocottes.
  - **Virage** : le vélo et le coureur penchent ensemble autour de la ligne des roues (`e.pivot`), la tête garde l'horizon.
  - **Arrêt** (vitesse < 0,35 m/s) : pied gauche posé à plat à côté du vélo, vélo penché de 9° à gauche, debout devant la selle,
    pédale droite en haut devant pour repartir ; le départ défait tout cela.
  - **Coup d'œil** : de temps en temps (toutes les 9 à 25 s), il regarde derrière son épaule gauche.
- **À pied, `e.aPied(dt)`** : l'animation « attente » (faite dans Blender) + des gestes calculés par-dessus, `e.jouer("montre" |
  "boire" | "etirer")` ; `e.auto = true` : il les enchaîne seul (un toutes les ~5 s). Le bidon de « boire » est un petit objet du jeu.
- **Vestiaire** : boutons À pied / Sur son vélo / Démo, les situations (Tranquille, À fond, Danseuse, Roue libre, Virages, Arrêt) et les
  gestes ; `?anim=velo&situation=danseuse`, `?demo=1`. **Col de la DA** : `&heros=coureur` met le grimpeur à la place du cycliste en
  tubes (danseuse dans les côtes, roue libre dans les descentes, il penche dans les virages) ; `window.__arret = true` l'arrête.
- **Pièges vus** : en danseuse, des hanches 20 cm au-dessus de la selle tendaient trop les jambes et couchaient le buste (vrai : à
  peine plus haut que la selle, mais bien devant) ; un os que l'animation d'attente ne touche pas (`spine_02`) gardait d'une image à
  l'autre la rotation d'un geste et s'y empilait (l'étirement pliait le coureur en deux) : remis au repos à chaque image ; le panneau
  de Claude tourne à ~1 image/s, les fondus y semblent lents : pour vérifier une pose, simuler quelques secondes d'un coup (`e.poser`
  en boucle) puis regarder.

### Étape 5 : la garde-robe (2/12)
- **Fabriquer** : `blender.exe -b --python velo/atelier/coureur.py -- velo/atelier/coureurs/grimpeur.json velo/modeles/grimpeur.glb
  --garde-robe velo/modeles/grimpeur_habits.glb` (~45 s ; `velo/atelier/habits.py`). Le corps n'a plus de tenue peinte (un
  sous-vêtement sombre au bassin seulement) mais un **numéro de zone par sommet** (« _zone » : tête, cou, torse, bassin, cuisses, genou,
  mollets, cheville, pied, épaule, bras, coude, avant-bras, poignet, main, doigts, cheveux, yeux ; d'après l'os qui le porte et sa place
  le long de l'os). `python velo/atelier/douane.py velo/modeles/grimpeur_habits.glb --sorte habit`.
- **Les habits moulants** (maillots, cuissards, vestes, mitaines, chaussettes, chaussures) sont **une copie de la peau** sur leurs zones,
  un peu plus large que ce qu'ils cachent, poussée vers l'extérieur (chaussettes 2 mm < cuissard 3 < maillot 5 < veste 11 < chaussures
  7) : ils épousent le corps et suivent ses os. **Casque** (coquille posée sur le crâne, allongée derrière, sangle sous le menton) et
  **lunettes** (deux verres, deux branches) sont modelés par le code et portés par l'os de la tête.
- **Les couleurs** : « _canal » par sommet (0 principal, 1 secondaire, 2 liseré, 3 fixe : fermeture, semelle, verres) et « _ombre »
  (l'ombre des creux) ; le jeu repeint chaque habit dans n'importe quel coloris. Motifs : classique (bande de poitrine, liseré aux
  manches et au col, fermeture), bicolore, flancs, uni, bande (le long de la jambe), fermeture (vestes), haut (chaussettes), chaussure
  (semelle, sangles), casque (trois aérations).
- **Le catalogue du jeu** (`CATALOGUE` de `velo/jeu/coureur.js` ; ses zones cachées doivent rester celles de `HABITS` de habits.py) :
  casque Route / Aéro, lunettes Sport, maillot Classique / Bicolore / Flancs / Manches longues, veste Gilet / Coupe-vent (facultative),
  cuissard Court / Bande / Corsaire / Collant long, gants Mitaines, chaussettes Basses / Hautes, chaussures Route ; 2 à 4 coloris chacun ;
  `gagne` (déjà à soi) ou non (« Bientôt à gagner », conditions à décider avec Kiki quand le jeu aura ses séances). Maillot et cuissard
  sont obligatoires.
- **Habiller** (`e.habiller(tenue)`, tenue = `{ casque: [id, coloris] | null, … }`, un 3e élément vrai = essayé en silhouette) : la peau
  entièrement sous un habit n'est pas dessinée (près des bords elle reste, sous l'habit : aucun trou), le maillot sous une veste non
  plus, puis le corps et les habits portés sont **fusionnés en un seul maillage** (un seul dessin par coureur ; os remis en ordre par
  leurs noms). De loin (30 m, 100 m), pas d'habits : la peau est repeinte de la couleur de l'habit qui la couvre. `Coureur.tenueAuHasard(n)`
  habille le peloton (toujours la même tenue pour un même numéro).
- **Le vestiaire** : bouton « Garde-robe » (« Ton coureur » : emplacements, modèles avec cadenas, coloris, nombre de triangles), la tenue
  gardée sur l'appareil (`velo_tenue_<coureur>`, seulement ce qui est gagné) ; `?garde=1` l'ouvre, `?tout=1` déverrouille tout (essais) ;
  `?planche=tenues` : 4 tenues côte à côte (de trois-quarts, de dos, à vélo).
- **Pièges vus** : three.js r128 ne ramène pas entre 0 et 1 une valeur rangée en entier « normalisé » (`getX`) : le faire à la main
  avant de fusionner ; Blender écrit les attributs « _canal » en majuscules (three.js les met en minuscules) ; un liseré sur un bord
  allégé fait des dents de scie (le bas du maillot et le rebord du casque restent unis) ; le Python du PC lit mal un fichier dont une
  chaîne contient une apostrophe dans un « heredoc » de Bash : écrire les petits scripts dans un fichier.

## Les règles
- Une conversation par étape ; vidéo et mesure sur le vrai vélo, jamais seulement sur le PC.
- Règle d'arrêt : 3 essais ratés sur une idée → on la note ici et on en parle à Kiki.
- Un écran neuf ou un changement visible : l'image d'abord, puis l'accord de Kiki.
- Mesurer frais (< 42 °C ; `velo-ecran/ouvrir.sh --garer` avant d'attendre) ; ne jamais toucher l'onglet du vrai jeu.
- Rien de payant (Blender et three.js sont gratuits). Le PC est presque plein (~8 Go libres) : aucun gros téléchargement sans le dire.

## État des étapes
- Plan écrit le 2/12 ; même jour, Kiki : partir de MakeHuman si c'est le plus pertinent → base MakeHuman décidée, coureur réglable.
- **Étape 1 faite (2/12)**, pas encore vue par Kiki. L'atelier marche de bout en bout : MakeHuman dans Blender par script (~10 s par
  modèle), un corps brut (homme sportif, 1,90 m : un peu grand, à régler à l'étape 2) en trois versions (proche 11 670, loin30 2 368,
  loin100 581 triangles), maillot rouge à bande et cuissard peints dans les sommets, ombre des creux cuite, animation « attente » (6 s,
  11 pistes), 509 Ko, admis par la douane ; le vestiaire (il tourne au doigt, visage, trois versions) ; « Pédaler (calculé) » : le jeu
  pose jambes et bras sur un vélo invisible (cinématique inverse) : la preuve qu'on pourra caler les pieds sur les pédales (étape 4).
  Vidéos et planches (hors dépôt) : `velo/planches/velo-vestiaire.mp4`, `velo-peloton.mp4`, `planche-vestiaire.jpg`, `planche-peloton.jpg`.
  Vu par Kiki (2/12) : « ça marche » ; ses précisions : **au plus 5 coureurs à l'écran** (seul ou avec son ami, doublés de temps en temps
  par 1 à 3 vélos) → budget du coureur de près porté à 15 000 triangles ; **1,80 m** plutôt que 1,90 m (fait à l'étape 2 : la taille est
  dans la fiche).
- **Étape 2 commencée (2/12)** : la fabrique d'après une fiche, trois propositions (taille 1,77 à 1,82 m, 14 600 triangles de près, admis
  par la douane), planches prises sur l'écran du vélo. **Le grimpeur** (sec, pommettes marquées, cheveux châtains, barbe de trois
  jours, 1,77 m), **le rouleur** (mâchoire carrée, crâne rasé, barbe courte, 1,82 m), **le baroudeur** (visage rond, souriant, cheveux
  bouclés, peau foncée, 1,80 m). En attente du choix de Kiki ; ensuite : affiner le choisi (visage, mains, pieds), régler le bord du
  maillot (les taches de peau au col disparaîtront avec les vrais habits de l'étape 5), et mesurer sur le vélo.
- **Choix de Kiki (2/12) : le grimpeur**, le plus réussi (« pas extraordinaire », « on le verra très peu de face », ne pas s'attarder) ;
  sa barbe de trois jours retirée (la barbe peinte : « absolument horrible »). C'est le coureur par défaut du vestiaire et du peloton
  d'essai. **À améliorer plus tard** (Kiki : « on les améliorera ») : les barbes (jamais plus peintes en aplat : de la vraie matière, ou
  rien), les coiffures (« pas foufou » : à modeler nous-mêmes, pleines, plus nettes), une variante du rouleur blanc et sans barbe (il
  l'aimait bien), le bord du maillot (étape 5). Les fiches du rouleur et du baroudeur restent pour le coureur réglable.
- **Étape 2 close (2/12)**, mesurée sur l'écran du vélo (1080, écran frais, banc de 20 s) avec le grimpeur (14 581 triangles de près,
  609 Ko) : vestiaire **29,0 images/s à 30** (0,2 % en retard) ; col de la DA + **5 grimpeurs proches** (le pire cas de Kiki) : **46,0
  sans plafond** (21,7 ms, ~12 ms libres : la marge de 30 % y est) et **29,0 à 30** (0,5 % en retard) ; image vérifiée
  (`velo/planches/peloton-5-grimpeurs.jpg`). Prochaine : l'étape 3, le vélo de route.
- **Étape 3 faite (2/12)** : le vélo de route (`velo/modeles/velo_route.glb`, 6 196 triangles de près, 325 Ko, admis par la douane)
  et le coureur posé dessus par le jeu (`velo/jeu/coureur.js`, premier morceau du jeu lui-même), vus dans le vestiaire (« À pied » : le
  vélo garé à côté sur le podium ; « Sur son vélo ») et dans le col de la DA (`/da/?scene=2&peloton=5&velo=1`). Mesuré sur l'écran du
  vélo : vestiaire à vélo **29,1 images/s à 30** (0,2 % en retard) ; col + **5 coureurs à vélo, tous de près** : **29,0 à 30** (0,2 %
  en retard), **40,3 sans plafond** (24,8 ms : ~8,5 ms libres, 26 % de marge, juste sous les 30 % visés ; c'était 38,6 avant
  l'allègement du calcul des poses : le processeur passait de 93 à 72 %). Planche et vidéos (hors dépôt) :
  `velo/planches/velo-route-planche.jpg`, `velo-route-vestiaire.mp4`, `velo-route-peloton.mp4`. Pas encore vu par Kiki.
  Pour plus tard : des rayons « flous » quand la roue tourne vite (phase vitesse), plusieurs cadres et couleurs à gagner (même fiche,
  `velo/atelier/velos/`), gagner encore du temps de calcul si le peloton grossit (poses calculées sans remises à jour intermédiaires).
- **Étape 4 faite (2/12)** : les mouvements (mode d'emploi plus haut, « Étape 4 ») : assis selon l'effort, danseuse (le vélo balance
  sous lui), roue libre (pédales à plat, mains en bas), mains qui changent de place, virages (il penche avec le vélo), arrêt pied à
  terre et départ, coup d'œil derrière l'épaule ; au vestiaire, regarder sa montre, boire au bidon, s'étirer, enchaînés seuls. Le
  grimpeur roule dans le col de la DA à la place du cycliste en tubes (`&heros=coureur`). Mesuré sur l'écran du vélo : vestiaire en
  démo **29,1 images/s à 30** (aucune image en retard) ; col, **le grimpeur + 4 coureurs à vélo** (le maximum de Kiki) : **29,0 à 30**
  (0,3 % en retard), **43,0 sans plafond** (23,2 ms : 10 ms libres, la marge de 30 % y est). Films (hors dépôt) :
  `velo/planches/mouvements-velo.mp4` (toutes les situations, de trois-quarts), `mouvements-vestiaire.mp4` (les gestes),
  `mouvements-col.mp4` (vu du jeu, avec un arrêt pied à terre puis le départ), planches `mouvements-*.jpg`. Pas encore vu par Kiki.
  Pour plus tard : boire en roulant (le bidon du vélo à la main), ajuster son casque (quand il en aura un, étape 5), la vitesse et la
  cadence lues sur le vrai vélo (le jeu).
- **Étape 5 faite (2/12)** : la garde-robe (mode d'emploi plus haut, « Étape 5 ») : 17 habits fabriqués dans Blender à partir de la peau
  du grimpeur (4 maillots, 4 bas, 2 vestes, mitaines, 2 chaussettes, chaussures) ou par le code (2 casques, lunettes), 2 à 4 coloris
  chacun, essayés au vestiaire (« Garde-robe », cadenas et silhouette pour ce qui n'est pas gagné) ; le coureur habillé reste **un seul
  dessin**, la peau cachée sous les habits n'est pas dessinée ; tenue la plus lourde 14 710 triangles (≤ 15 000) ; le peloton du col
  porte des tenues tirées au sort. Admis par la douane (habits 908 Ko). Mesuré sur l'écran du vélo : vestiaire **29,1 images/s à 30**
  (aucune image en retard) ; col, **le grimpeur + 4 coureurs, tous habillés** : **29,1 à 30** (aucune en retard), **42,7 sans
  plafond** (23,4 ms : la marge de 30 % y est). Planche et vidéos (hors dépôt) : `velo/planches/garde-robe-tenues.jpg`,
  `garde-robe-menu.mp4`, `garde-robe-col.mp4`. Pas encore vu par Kiki. **Les 5 étapes du plan sont faites.**
  Pour plus tard : comment on gagne les habits (avec Kiki, quand le jeu aura ses séances et ses défis), des motifs plus fins (les
  couleurs dans les sommets donnent des bords en escalier sur un habit allégé), d'autres modèles (casquette, manchettes, chaussures
  VTT), la garde-robe du rouleur et du baroudeur (même commande, leur fiche).

### Mesures de l'étape 1 (écran du vélo, 1920 × 1080, écran frais < 42 °C au départ, banc de 20 s)
| Page | Sans plafond | À 30 images/s |
|---|---|---|
| Vestiaire (le coureur proche, 13 600 triangles à l'image) | 58,1 (le plafond de l'écran) | **29,1, 0,2 % en retard** |
| Col de la DA seul (154 000 triangles) | 58 (même dessiné deux fois) | — |
| Col + **12 coureurs proches** (le pire cas, 282 000 triangles) | **37,5** (26,7 ms ; carte graphique à 99-100 %) | **28,7, 1,6 % en retard** |
| Col + 12 coureurs, **version selon la distance** (proche à moins de 12 m, sinon 30 m) | **46,9** (21,3 ms) | — |
| Col + 12 proches, os en uniformes (`&os=uniformes`) | 39,0 | — |
Ce que ça dit : le héros coûte peu (~0,75 ms) ; **chaque coureur proche coûte ~0,75 ms** à la carte graphique (ses sommets : peau
calculée et éclairée sommet par sommet ; la carte du vélo est lente sur les sommets, comme pour le décor en phase 1). Le pire cas de
12 coureurs proches tient les 30 images/s mais sans la marge de 30 % (~7 ms libres au lieu de 10) ; **avec la règle du jeu (version
proche seulement à moins de 12 m), la marge y est (12 ms libres)**. Règle retenue : version proche à moins de 12 m (au plus 4 coureurs),
loin30 jusqu'à 40 m, loin100 au-delà. L'animation allégée (11 pistes au lieu de 159) ne change rien à la vitesse ; elle reste (fichier
plus léger). Pistes pour plus tard si le peloton grossit : un shader de peau plus léger (une lumière, 2 os par sommet), la version
proche allégée.
**Piège vu (2/12)** : forcer les os en uniformes après la création du moteur (`renderer.capabilities.floatVertexTextures = false`) rend
les coureurs **invisibles** (three.js r128 compile pour l'image des os mais ne la donne plus) et le banc affiche alors un faux 57,9 :
toujours regarder l'image, pas seulement le chiffre. La bonne façon (le contexte créé par nous, `&os=uniformes` de `riviere/da/index.html`)
ne rapporte que 1,5 image/s : pas retenue.

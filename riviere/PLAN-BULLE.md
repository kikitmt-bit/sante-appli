# Bulle : le plan des lots (12/12/2026)

« Bulle » = le nouveau jeu de vélo d'appartement en style BD / cel shading (branche `pathetico-monde`, `?monde=bd`, page d'essai
`/monde/`, parcours de montagne « Le petit col » `velo-col`). Le compte rendu complet (état des lieux, ruses, sensation de côte,
esthétique, niveaux, ChatGPT) : https://claude.ai/artifact/2f8hasEFyZWstoM7BTFZKi (lisible avec les outils Docs).
L'historique, les mesures et les règles : `riviere/PLAN-MONDE.md` et `riviere/MONDE-DA.md`.

## Pour démarrer un lot
Kiki colle dans une nouvelle conversation (dossier `sante-appli`) : « Bulle : lot N » (ou « Bulle : lots 1 et 2 »).
Claude relit ce fichier, puis `PLAN-MONDE.md` (au moins « Le budget », « Le monde aux règles du cycliste » et la fin) et `MONDE-DA.md`,
propose le plan court du lot, **attend l'accord de Kiki**, et met à jour la partie « État » ci-dessous et `CLAUDE.md` à la fin.

Règles de chaque lot (celles de `PLAN-MONDE.md`) :
- travail dans le worktree `.claude/worktrees/pathetico-monde` (branche `pathetico-monde`) ; rien dans `main` ni en ligne sans demander ;
- mesurer sur le PC ; **une seule mesure courte sur la tablette du vélo à la fin du lot**, annoncée avec sa durée, en demandant d'abord
  si le vélo est libre ; ensuite onglets d'essai fermés, Menu perso, `adb forward/reverse --remove-all` ;
- une planche avant / après au même endroit, puis l'essai de Kiki en roulant ;
- une règle du moteur plutôt qu'une retouche à la main ; aucun sinus dans un shader ; aucun calcul de plus à chaque pixel sur tout
  l'écran ; aucun dégradé (les règles du cycliste) ;
- ChatGPT ne code pas : il donne des conseils ou des images cibles quand la colonne « ChatGPT » le dit ; Kiki rapporte sa réponse,
  Claude la trie face aux mesures.

## Les lots
Réflexion : « élevée » = high, « très élevée » = xhigh (choix de la conversation dans l'appli).

| Lot | Contenu | Avec | Après | Modèle | Réflexion | ChatGPT |
|---|---|---|---|---|---|---|
| 1 | Les repères du col | lot 2 | — | Opus 5.5 | élevée | non |
| 2 | Les règles des lacets | lot 1 | — | Opus 5.5 | élevée | non |
| 3 | La vitesse | seul | 1-2 | Opus 5.5 | élevée | non |
| 4 | Les 13,5 ms fixes | seul | quand le vélo est libre | Opus 5.5 | très élevée | oui, avant |
| 5 | Le niveau cuit sur le PC | seul | 4 | Opus 5.5 | très élevée | non |
| 6 | Ce qui se voit depuis chaque endroit | seul | 5 | Opus 5.5 | très élevée | oui, relecture du moteur après 5 et 6 |
| 7 | Le fabricant de cols, ponts, tunnels | seul | 1-2, 6 | Opus 5.5 | très élevée | non |
| 8 | Le GPS dans Bulle | seul | 7 | Opus 5.5 | élevée | non |
| 9 | Ciel et montagnes en aplats, limites en courbes, trait des crêtes | seul | 1-2 | Opus 5.5 | élevée | oui, image cible |
| 10 | Les arbres en deux versions | seul | 9 | Opus 5.5 | élevée | oui, image cible |
| 11 | Les autres cyclistes à ~1,3 ms | seul | 6 | Opus 5.5 | très élevée | non |
| 12 | Spectateurs du col, heures, météo | seul | 10 | Opus 5.5 | élevée | oui, image cible |

**Lots 1 et 2, ensemble, sur « Le petit col »** (tous les deux touchent les mêmes lacets) :
- **1, les repères du col** : bornes kilométriques de col (blanche et jaune : « Sommet à N km », pente moyenne du km suivant),
  piquets, glissière côté vide **d'un seul tenant** qui suit la route et sa pente (la règle des glissières de `zone_plan.js` existe
  mais rien n'apparaît : à trouver), tous posés par des règles du moteur (jamais à la main) et dessinés en un seul dessin par sorte
  (instanciation) ; deux tons, formes simples, trait seulement si l'essai sur image plaît. But : des verticales pour lire la pente,
  du détail qui défile près de la roue pour la vitesse.
- **2, les règles des lacets** : un raccord bout à bout en angle devient une courbe tout seul (aujourd'hui un creux, cf. mètres 770
  et 1480) ; talus raide entre deux lacets ; le lacet suivant visible d'en bas et la route faite visible d'en haut.
- Fini quand : planche avant / après aux mêmes points (lacets, épingles, col, descente), `controle_style.py --carrefours` sans
  nouveau défaut, temps d'image sur le PC, mesure courte sur la tablette, essai de Kiki.

**Lot 3, la vitesse** : traits de vitesse BD au bord de l'écran au-delà de ~40 km/h (quelques traits plats par-dessus l'image) ;
caméra de descente (plus basse, champ un peu plus ouvert, légère vibration au-delà de ~50 km/h, calculée par le processeur) ; son
du vent qui monte avec la vitesse, souffle dans les pentes raides, roue libre en descente (`son.js`, très doux) ; pente du moment
en gros, altitude, panneaux « Sommet à 2 km », flamme rouge, panneau du col au sommet ; vérifier que la pente affichée = la pente
envoyée au vélo (« dureté des pentes »).

**Lot 4, les 13,5 ms fixes** : décortiquer ce qui n'est pas le monde (Chrome, la copie de l'image à l'écran, l'interface HTML
par-dessus le jeu, la logique du jeu, le processeur à 10,6-12,1 ms par image) ; l'interface réécrite seulement quand elle change
(~4 fois par seconde) ; la finesse de secours (un cran plus bas seulement si la tablette chauffe et décroche). Avant : demander à
Kiki de poser à ChatGPT la question des surcoûts de Chrome / WebView Android sur une Mali-G52 en 1920 × 1080 (canvas WebGL plein
écran + éléments HTML par-dessus).

**Lot 5, le niveau cuit sur le PC** : ce que la tablette calcule au chargement (terrain, couleurs cuites, ville, décor) calculé une
fois sur le PC et livré tout prêt (le sol pré-calculé de `preparer_sols.cjs` existe déjà) ; but : un chargement bien sous 30 s
(aujourd'hui 34 à 40 s sur Le tour du bourg, ~17 s en monde nu).

**Lot 6, ce qui se voit depuis chaque endroit** : la table de visibilité calculée sur le PC (depuis chaque tranche de 10 m de
parcours, les tuiles visibles ; un lacet, une colline, une vallée cachent le reste) ; la brume pilotée selon l'endroit (vue courte
dans une vallée, longue au col) ; le lointain (au-delà de ~400 m) peint dans une bande d'image autour de soi, repeinte tous les
~500 m dans un moment creux (les « couronnes » de relief existent). Ensuite : la relecture du moteur par ChatGPT (dossier et
question dans le compte rendu, partie « Une relecture par ChatGPT »).

**Lot 7, le fabricant de cols, les ponts, les tunnels** : on décrit un col (« 4 km à 7 %, 5 épingles, descente plus douce ») et le
fabricant pose les voies, les `monts`, les talus, les repères du lot 1, puis passe les contrôles ; deux routes qui se croisent avec
au moins ~4,5 m d'écart = un pont posé tout seul (la route du dessus devient un ouvrage, comme les ponts sur l'eau ; le sol suit
la route du dessous) ; moins = carrefour ou refus ; tunnels routiers d'après `tunnel.js`.

**Lot 8, le GPS dans Bulle** : `outils/gpx.py` (et `osm.py`) écrivent des voies de Bulle (points x, z, hauteur) au lieu de l'ancien
format ; montagnes autour d'après le relief réel ; pour 10 à 20 km, le monde construit autour de soi (`troncons.js`, aujourd'hui
seulement pour l'ancien format). Jamais de GPX ni de coordonnée dans le dépôt (public).

**Lot 9, l'esthétique** : ciel et montagnes peintes en deux ou trois aplats nets ; limites de couleur du terrain en courbes, jamais
selon les triangles (pics, hexagones, taches vert vif, escaliers au loin) ; essai d'un trait d'encre sur la crête des montagnes
lointaines, peint une fois dans le panorama. Avant : une image cible de ChatGPT (ciel et crêtes dans le style du cycliste).

**Plus tard** : 10, les arbres en deux versions (3D de près, image plate du même arbre au-delà de ~40 m), puis les maisons d'un pays ;
11, les autres cyclistes à ~1,3 ms chacun (version simple au loin, gestes une image sur deux ou trois) ; 12, les spectateurs du col en
images plates à deux poses, les heures du jour, la météo.

## État
- 12/12 : plan écrit avec Kiki ; aucun lot commencé. Prochain : lots 1 et 2.
- 12/12 : **lots 1 et 2 faits** (pas encore vus par Kiki ni mesurés sur le vélo ; rien en ligne). Tout par des règles du moteur, `?monde=bd` à vélo seulement :
  - **raccord en courbe** : deux voies bout à bout en angle (12° ou plus, seules à ce bout) sont raccordées par un arc (`rayonBout` de `moteur/outils.js`,
    zone.js ; le parcours suit le même arc : `cheminDeZone` de `jeu/villes.js`, aussi au coin où le tour se referme) : plus de renfoncement au col (m 770)
    ni en bas (m 1480) ; `allier-kit` refait (ses quatre coins en courbe) ;
  - **talus entre deux lacets** : là où une route en a une autre 3 m plus bas ou plus haut, de l'autre côté, le sol tombe depuis le bord de celle du haut
    (plus de plateau qui cachait la route du dessous) et prend la couleur « talus » de la feuille de style dès 60 % de pente (`zone.js` : `TALUS`, `talusEn` ;
    `zone_mailles.js` ; `?talus=0` pour comparer) ; d'en bas on voit le lacet suivant, d'en haut la route faite ;
  - **une route à flanc** : `flanc` d'une voie ({cote, pente, prof}) : le côté du vide descend, l'autre monte, seulement là où la route monte ou descend
    (la descente du petit col, le vide à droite) ;
  - **le bord du vide** (`bord_vide`, `reperesCol` de `moteur/zone_plan.js`) : glissière ou parapet de pierre d'un seul tenant, qui suit le bord et la pente,
    seulement du côté du vide (le sol 1,2 m plus bas à 6 m, 2 m à 12 m), 18 m au moins, trous de moins de 10 m bouchés ; `vide` d'une voie ou de la zone :
    "glissiere" | "parapet" | [{a, b, style}] ; au petit col : glissière à la montée, parapet dans la descente ; couleurs : `bords` de la feuille de style ;
  - **piquets** blancs à bande noire tous les 25 m des deux côtés sans bord du vide, là où ça monte ou descend ; **bornes du col** blanches et jaunes
    (« SOMMET », la distance, la pente moyenne des 250 m qui suivent ; tous les 250 m, tous les km au-delà de 2,5 km de montée), d'après le parcours ;
  - pas de trait autour de ces repères (rien ne le demandait sur les images) ; à revoir avec Kiki.
  - Mesures sur ce PC : 9 à 14 ms par image comme avant, chantier ~5 s ; tous les tests passent (test_budgets, une limite de temps, a échoué une fois avec toute la suite en même temps, passe seul) ; contrôle du style aux carrefours : une « tache » signalée
    au m 762, c'est le parapet au loin (pas un défaut d'herbe). Planche avant / après : `riviere/outils/planches/bulle-lots12-avant-apres.jpg` (hors dépôt).
  - **Mesuré sur le vélo (12/12, banc d'un tour, page de Kiki `nu=1&monde=bd`, plafond 30)** : 29,1 images/s, 0,1 % d'images en retard, 178 000 triangles, 39,5 °C en fin de tour ; onglets fermés, Menu perso, liens adb retirés.
  - **Premier avis de Kiki sur les images (12/12, sans rouler)** : les bornes beaucoup trop grosses, pas belles (à refaire : plus petites, plus fines) ;
    la glissière a l'air bien, à voir en jeu ; les parapets aussi, mais **beaucoup moins** qu'aujourd'hui ; les piquets : peut-être moins, ou seulement
    à certains endroits (virages, carrefours ? regarder comment c'est fait sur une vraie route de col) ; des détails, à reprendre plus tard.
  - Reste : le tour de Kiki. Proposé pour la nuit du 12/12 (Kiki veut une longue tâche pendant qu’il dort) : le lot 5 avant le lot 4, qui attend la question à ChatGPT.
- 12/12, nuit (carte blanche de Kiki, vélo libre pour les mesures) : **lot 5 fait** (branche `pathetico-monde`, rien en ligne ni dans `main`) :
  - **le niveau cuit** : `riviere/outils/preparer_sols.cjs` (lancé par `pathetico.py --monde`) fait tourner sur le PC, avec node, le code et les données
    de la page même, et écrit pour chaque circuit vélo d'une ville libre un fichier `sols/<clé>.bin.gz` : les hauteurs votées de la ville (trames),
    la grille du terrain, le sol de la ville avec ses sommets déjà partagés (ce que faisait l'étape « immobile ») ; l'écran du vélo le reçoit
    (`prechargerSolLivre`, abandonné au bout de 3,5 s sans rien ou 25 s en tout : il calcule alors comme avant) ; `?cuit_niveau=0` pour comparer ;
  - **la clé** : la recette du moteur, le circuit, l'écran léger et toutes les options de l'adresse qui peuvent changer le monde (celles qui n'y
    touchent pas : `OPTIONS_SANS_MONDE` de `zone_mailles.js` ; une option oubliée = fichier pas trouvé = calcul sur place, jamais faux) ;
  - **les tracés du menu** cuits dans la page (`TRACES_CUITS`) : ~3 s chacun sur le vélo la première fois, d'un bloc, avant la construction ;
  - pas au bit près : node et Chrome n'ont pas les mêmes sinus, exponentielles… au dernier bit ; le sol cuit coupe ~1 triangle sur 1 300 autrement
    (même surface à 0,013 m² près sur 754 747 m², hauteurs identiques) ; à l'image, l'écart est sous le bruit de deux chargements identiques ;
  - **mesuré sur le vélo (petit col, `/monde/`)** : premier chargement après une mise à jour **prêt en 8,3 s** (avant : 31 s, et 47 s avec les tracés
    du menu), les fois suivantes 7,8 à 8,0 s (avant 13 s) ; poids : 3,8 Mo pour le petit col (9,3 ouvert), 32 s de préparation sur le PC pour les
    6 circuits ; détail et pièges des mesures (`velo-ecran/chargement.py`, `MSYS_NO_PATHCONV=1`, `PORT_PC`) : `riviere/MOTEUR.md`, « Le niveau cuit sur le PC » ;
  - ce qui reste dans les 8 s : la page et le menu (~2,3 s), les objets de la ville (~1 s, plus ~3 s de calculs paresseux de la zone : `carreV`,
    `surVoieZ`, `pres`), la lumière cuite (`figer`, ~1 s, elle dépend de l'heure), le coureur, l'envoi à la carte graphique (0,6 s) ; piste pour plus
    tard : demander le fichier dès l'ouverture de la page (pendant le menu) et cuire aussi les cases de la zone ;
  - test `tests/test_niveau_cuit.py` (le paquet et le partage des sommets) ; tous les tests passent.
- 12/12 : **lot 3 fait** (branche `pathetico-monde`, rien en ligne ni dans `main` ; pas encore vu par Kiki en roulant), `?monde=bd` à vélo seulement,
  `jeu/vitesse.js` (rien ne change le monde) :
  - **traits de vitesse BD** : 28 traits blancs plats qui partent du bord de l'écran vers le milieu sans l'atteindre, jamais en bas au milieu (le coureur),
    de plus en plus nombreux de 40 à 65 km/h ; un seul dessin par-dessus l'image (`dessinerTraits`, à la fin de `dessiner()`), une couleur, aucun calcul
    de plus sur tout l'écran ; `?traits=0` ;
  - **caméra de descente** (`camBD`, lue par `cadrer`) : descente de plus de 3 % à plus de ~30 km/h → 45 cm plus bas, champ +6° ; de 50 à 70 km/h une
    vibration de 2 cm au plus tirée au hasard image par image (rien quand l'image est figée) ; `?vibre=0` ;
  - **son du vélo** (très doux, sur le bouton Son ; `?son_velo=0`) : le vent qui s'ouvre avec la vitesse, le souffle dans les pentes de plus de 6,5 % en
    pédalant, le cliquetis de la roue libre quand on ne pédale plus ;
  - **le sommet** : « SOMMET À 2 km / 1 km / 500 m » (seulement les distances plus courtes que la montée), le nom et l'altitude du col au sommet
    (« LE PETIT COL · 866 m »), l'altitude à côté de la distance et du cœur, la pente un peu plus grosse ; **flamme rouge** (portique à triangle rouge
    au-dessus de la route, 1 km avant le sommet, 500 m pour une montée de moins de 1,5 km, 250 m sous 600 m ; la borne de cette distance n'est pas posée)
    et **panneau du col** au sommet (nom, « ALT. 866 m »), d'après `colDuParcours()` de `zone_plan.js` ; `"col"` et `"altitude"` (du point le plus bas) dans la zone ;
  - **pente affichée = pente des jambes** : la physique reçoit la même pente que l'écran ; seuls la dureté (< 100 %) et, en Bluetooth seulement,
    l'avance de 1,5 s de la résistance diffèrent ; la dureté s'affiche en petit (« ▲ 8 % · jambes 6 % ») quand elle n'est pas à 100 % ;
  - **retours de Kiki sur les repères** : bornes à vraie taille (1 m de haut, tête jaune, texte noir sur blanc), parapets seulement là où le vide est
    profond (3,45 m plus bas à 10 m du bord, 12 m au moins : 148 m au lieu de 476), piquets seulement à l'extérieur des virages (22° sur 20 m),
    tous les 10 m (19 au lieu de ~80) ;
  - mesures sur ce PC : 6 à 8 ms par image sans les traits, +0,5 à +1,3 ms avec (mesure bruitée, un dessin de 28 triangles) ; chantier ~5 s ;
    simulation d'un tour : 70 km/h au plus dans la descente, annonces aux bons endroits. Planche : `riviere/outils/planches/bulle3-avant-apres.jpg` (hors dépôt).
  - **Mesuré sur le vélo (12/12, banc d'un tour, `nu=1&monde=bd&vitesse_essai=62` : traits allumés tout le tour, plafond 30)** : 29 images/s, 0,3 % d'images en retard (lots 1-2 : 0,1 %), 178 000 triangles, 42,2 °C en fin de tour ; onglets fermés, Menu perso, liens adb retirés.
  - Reste : le tour de Kiki (son avis sur les traits, le son, la caméra, les repères).
- 12/12 : **lot 4 fait** (branche `pathetico-monde`, rien en ligne ni dans `main`, vélo libre sur carte blanche de Kiki ; d'après la consigne d'audit de
  ChatGPT : chemin réel, mesure, banc comparatif une variable à la fois, optimisations réversibles, validation avant / après à froid et à chaud).
  Détail, chiffres et outils : `riviere/MOTEUR.md`, « Ce que coûte une image de Bulle sur le vélo ». En bref (*mesures directes* sur le vélo sauf mention) :
  - **les « 13,5 ms fixes » n'existent pas dans Bulle** : pas d'étalonnage ni de passe d'après, le monde se dessine directement à l'écran ; par image,
    le processeur ~14 ms (logique ~4,5 dont le coureur ~4, dessin ~9) en même temps que la carte graphique ~20 ms à 800 MHz (dont ~3,5 ms quoi qu'on
    dessine : la composition de Chrome, *estimation*) ; **c'est la carte graphique qui limite** (pleine à 60 images/s) ;
  - **marges à 30 images/s** : processeur +16 ms, carte graphique une passe plein écran de plus (~2,7 ms, deux = 3,5 % en retard), +720 dessins ;
  - **la vraie saccade était invisible pour la page** : 29,1 images/s parfaitement espacées dans la page, mais à l'écran ~19 % des images montrées une
    trame trop tard (puis la suivante une trame trop tôt), à cause des changements du HUD ; corrigé par quatre changements, chacun réversible par
    l'adresse : HUD réécrit seulement s'il change et 4 fois par seconde (`?hud_ms=95`), profil redessiné seulement s'il bouge, **le dessin d'abord**
    (`?rendu_tot=0`), **le HUD entre deux images** (`?hud_entre=0`) ; plus **les os paresseux du coureur** (au bit près, `?os_paresseux=0` :
    coureur 4,8 → 4,1 ms) et **la finesse de secours** (un cran, 1080 → 900, seulement si ça décroche 3 s ; jamais déclenchée pendant les mesures) ;
  - **validation** (banc d'un tour, trois tours de chaque côté, à froid et à chaud, 47-54 °C, carte graphique à 800 MHz) : avant 29,0-29,1 images/s,
    **17 à 19,5 % d'images en retard à l'écran** ; après 29,1 images/s, **2,4 à 2,8 %** ; chargement prêt en 7,0 s (lot 5 : 7,8-8,0 s) ; l'altitude
    et le compteur d'images/s s'écrivent avec le HUD (`?hud_grouper=0` pour comparer : un peu plus de travail et 3 à 5 % en retard) ;
  - **un blocage d'avant, repéré en route (lot 3)** : au premier passage du m ~285, l'écran se fige 0,3 à 0,45 s quand l'annonce « SOMMET À 500 m »
    apparaît (aussi dans l'ancienne version ; rien sans les annonces ; jamais quand on la lance à la main) ; cause pas trouvée, à reprendre ;
  - refusés après mesure : `desynchronized`, le contexte avec alpha (+4,5 ms de carte graphique), le fantôme retiré de la scène ;
  - outils gardés pour toute la suite : `?diag=1` (`jeu/diag.js`), `velo-ecran/diag.py`, `diag_bilan.py`, `ecran.py`, `valider.sh`, `profil_arbre.py`,
    `trace_bilan.py`, `riviere/outils/coureur_paresseux.js` ; tous les tests passent ;
  - vélo rangé après les mesures (onglets de test fermés, Menu perso devant, liens adb retirés).
  - **Publié le 12/12 à la demande de Kiki (« Publie maintenant »)**, avec les lots 1, 2, 3 et 5 : branche envoyée, `gh workflow run pathetico.yml --ref main`
    (`/monde/` fabriqué depuis 6957431, publication réussie ; `main` inchangé). Reste : l'avis de Kiki en roulant.

# Bulle : le plan des lots (12/12/2026)

« Bulle » = le nouveau jeu de vélo d'appartement en style BD / cel shading (branche `pathetico-monde`, `?monde=bd`, page d'essai
`/monde/`, parcours de montagne « Le petit col » `velo-col`). Le compte rendu complet (état des lieux, ruses, sensation de côte,
esthétique, niveaux, ChatGPT) : https://claude.ai/artifact/2f8hasEFyZWstoM7BTFZKi (lisible avec les outils Docs).
L'historique, les mesures et les règles : `riviere/PLAN-MONDE.md` et `riviere/MONDE-DA.md`.

## Pour démarrer un lot
Kiki colle dans une nouvelle conversation (dossier `sante-appli`) : « Bulle : lot N » (ou « Bulle : lots 1 et 2 »).
Claude relit ce fichier, puis `PLAN-MONDE.md` (au moins « Le budget », « Le monde aux règles du cycliste » et la fin) et `MONDE-DA.md`,
propose le plan court du lot, **attend l'accord de Kiki**, et met à jour la partie « État » ci-dessous et `CLAUDE.md` à la fin.

**Consigne permanente (12/12, Kiki) : à chaque reprise de session et avant chaque lot, relever les nouveautés de Codex** : lire
`C:\Users\kikit\Documents\Codex\2026-12-07\new-chat-2\Bulle-Relais-Claude\ACTUALITES.md`, puis lancer `python nouveautes.py` **depuis ce dossier**
(lecture seule, sans réseau : une ligne par livraison, `Retour-*` et `Visuels`, avec une empreinte). Comparer les empreintes à la colonne « Livraisons
lues » de « Coordination avec Codex » ; lire seulement ce qui est nouveau ; noter dans cette rubrique les empreintes lues et les décisions.
Rejouer ses outils sur une copie dans le scratchpad (jamais dans son dossier), sans `python -I` (imports locaux).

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
**Contrôle prêt (Codex, 12/12, `Retour-2026-12-12-Controles\`)** : `lot6.py` tire les positions à capturer (limites des tranches à
−0,5, 0, +0,5 m et le milieu, lacets, raccords, pentes, bâti dense) ; plan **pilote** d'abord (petit col 84, bourg 73, quais 46 positions,
609 images pour ref / témoin / essai), le plan complet (5 685 images) seulement si le pilote laisse un doute. Ordre : 1) commencer par
343 et 343,5 sur le col pour vérifier les noms décimaux de `selle.py` (lot 4b) ; 2) **confirmer que la table est indexée par `S.s`,
origine 0, pas de 10** (positions de `__aller(s)`, pas les distances du menu), sinon régénérer le plan ; 3) recalculer le plan sur le
commit retenu (après 10a), un dossier de captures par circuit et par version (`comparaison.json` y est réécrit) ; ref et témoin =
deux lancements table éteinte (`?visi=0`), essai = table seule allumée ; 4) `python lot6.py pilote/plan.json --comparer captures`
(0 = sous les seuils, 1 = à regarder, 2 = série incomplète), `surgit.py` pour ce qui apparaît en roulant. Aucune conclusion de
fluidité tirée des captures : la mesure reste un tour sur le vélo.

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

## Le relais de Codex (12/12) et le plan consolidé
Codex (autre IA, en parallèle, à la demande de Kiki) a travaillé **hors dépôt**, sur une copie de `pathetico-monde` à **3b7d31a** (lots 1, 2,
3, 5 faits ; lot 4 exclu). Son dossier : `C:\Users\kikit\Documents\Codex\2026-12-07\new-chat-2\Bulle-Relais-Claude\` (lire `00-LIRE-EN-PREMIER.md`).
Missions : **A** contrôle des 6 tracés vélo, **B** comparateur d'images pour le lot 6, **C** placement des objets et règles de paysage,
**D1-D9** direction artistique (végétation, sous-bois, berges, bâtiments, ferme, place, pont). **Kiki a validé sa direction artistique** :
deux tons francs par matière, fin d'après-midi, ombres froides (feuillage : lumière olive, ombre vert bleuté), sauge, crème, ardoise ; trait
noir sur le cycliste et son vélo seulement ; alterner bois, ouvertures et repères qu'on reconnaît au tour suivant ; jamais de placement régulier
ni de village répété. Ses images D1-D9 ne sont que des liens ChatGPT (Claude ne peut pas les ouvrir) : **à enregistrer par Kiki dans
`riviere/outils/planches/codex/`** (hors dépôt) avant le lot 10a ; ses fiches suffisent pour commencer.

**Rejoué par Claude le 12/12 sur la version actuelle (3b7d31a + lot 4 pas encore commité)** : les 14 tests de Codex passent (A, B, C ; numpy,
Pillow, scipy 1.18 et node présents ; lancer chaque script depuis son dossier, pas avec `python -I`) ; mission A : **résultats identiques** à
son rapport ; mission C : mêmes 106 boîtes aux lettres en conflit. Le lot 4 ne change rien au tracé ni au décor.

Tri de ses constats :
| Constat | Verdict de Claude | Où |
|---|---|---|
| Deux Ponts : `bord_vide` « dans l'eau » (−31, −131), contrôle du moteur en échec | **vrai défaut des lots 1-2** (le bord du vide posé le long de l'eau ou d'un pont, qui a déjà son parapet) : à corriger dans la règle, pas dans le contrôle | lot 4b |
| Petit col : `TOUR_VRAI` 1 662 m pour ~1 555 m roulés | **vrai, petit** : à vélo le décor avance au pas de `ALL0` (sans tricherie de pente) mais `VR`/`TOUR_VRAI` suivent `ALL` ; la distance comptée (`S.dist`) est juste, **le menu (distance, durée), l'élan et tout ce qui lit `vrai()` sont faux de ~7 % sur un col** ; corriger par des mètres vrais propres aux machines physiques, records gardés | lot 4b |
| Raccords à 263, 346, 478 m (pas de 0,10 à 0,26 m) | à revoir en roulant (vitesse régulière ?) ; pas d'action sans à-coup vu | lot 4b, contrôle |
| 106 boîtes aux lettres qui recoupent une clôture (bourg 10, quais 96) | **juste** ; faire sa règle C1 : réserver portail, accès, puis la boîte, découper la clôture avant ses segments | lot 4b |
| `selle.py` nomme les images `int(s)` | à garder décimal (comparateur B) | lot 4b |
| Interrupteur de visibilité seul + 3 séries ref/témoin/essai | **retenu** tel quel (`?visi=0`), comparateur `visibilite.py` | lot 6 |
| Végétation D1-D5, lisières C2 | **retenu**, d'abord deux secteurs pilotes du petit col ; mais **par des règles** (repère isolé, clairières, fenêtres de vue, densité qui s'étale sur 8-20 m), jamais des arbres posés au mètre près | lot 10a |
| Règles du Bourbonnais C3 (bocage, cultures, vergers, bois, rivière, ferme, hameau, bourg, crête), ordre C4 | **retenu** pour les générateurs ; c'est la réponse à la monotonie et aux villages qui se répètent | lot 10b |
| Bâtiments D6, place D8, ferme D7 | retenu (niveau de simplification de la place D8) ; vaches et clients du café plus tard | lot 10b (vivants : 12) |
| Pont du fanion D9 (dessous puis dessus) | **retenu** comme premier prototype du lot 7 : la verticalité | lot 7 |
| Mesurer chaque variante 3 fois (A/B/C) sur le vélo, médiane et p95 | **en partie** : une mesure courte par lot reste la règle (vélo pas toujours libre, Kiki veut voir tôt) ; `velo-ecran/diag.py` (lot 4) pour comparer quand un choix en dépend | toutes |

**Décision de Kiki (12/12)** : Claude prime ; ce sur quoi Claude n'est pas d'accord ne se fait pas (placements au mètre près, trois mesures
par variante, vaches et clients du café avant le lot 12), en attendant un consensus ; compte rendu envoyé à Codex par Kiki, avec la demande
de partager les images D1-D9 en fichiers.

**Le plan consolidé (ordre conseillé)** : 4 (finir, commit, essai de Kiki) → **4b** (corrections du relais) → **10a** (végétation pilote du
petit col, dans la DA validée : on voit tôt et on mesure le coût réel de la densité) → **6** (visibilité, qui paie la densité) → **9** (ciel et
crêtes) → **7** (cols, ponts, tunnels : le pont du fanion d'abord) → **10b** (paysages et villages crédibles dans les générateurs) → 8, 11, 12.

| Lot | Contenu | Après | Modèle | Réflexion | Codex en parallèle |
|---|---|---|---|---|---|
| 4b | `bord_vide` hors de l'eau et des ponts ; mètres vrais des machines physiques (menu, élan, `vrai()`) ; boîtes aux lettres à leur place (C1 : bourg m 2, 19, 34, 46, puis les quais) ; `selle.py` décimal ; raccords 263/346/478 vus en roulant ; **portes dégagées** (contrôle Codex du 12/12 : Deux Ponts, lampadaire 197 au pied à 0,60 m devant la porte de la maison en brique 5 ; d'abord le voir depuis la selle (45 m du parcours) et vérifier l'échelle, puis règle générique : un passage de 1,5 m × 1 m réservé devant chaque porte, 3,8 m pour une grange, **avant** de poser le mobilier, qui glisse sur le trottoir sinon) ; ferme `allier-kit` m 121 (à 12,7 m du tracé) : accès aux deux portes à regarder | 4 | Opus 5.5 | élevée | rejoue A, C et `douane.py` sur le commit du 4b |
| 10a | Le chêne du pré (~200 m : fourche décentrée, 3 variantes stables de `allier_chene`, même arbre de près et de loin), la lisière (~430 m, vue sur le lacet du dessus), le sous-bois (300-430 m : arbres et ombres d'abord, détails au sol seulement s'ils se voient en roulant) ; tout en règles réutilisables | 4b | Opus 5.5 | élevée | images cibles en fichiers ; fiches platane, peuplier, saule |
| 10b | Paysages et villages : règles C3 et ordre C4 dans les générateurs (parcelles et haies partagées, ferme avec cour et accès, hameau en groupes, bourg à front bâti et place, rivière par hauteur au-dessus de l'eau), bâtiments D6 au niveau de D8 ; un village jamais deux fois le même (lieu central et côté de l'ouverture tirés) ; **douane des paysages de Codex passée après chaque changement d'un générateur** (`paysages.py` puis `douane.py` : haies doublées, portes bouchées, fruitier dans un bois, ferme sans accès ; alertes, jamais bloquantes, à confirmer à l'image) ; fermes à revoir : Allier m 359, Deux Ponts m 432 et 939 (à plus de 50 m du tracé) ; garder l'identifiant de parcelle d'origine de chaque fruitier au précalcul (sans lui, un fruitier sorti de sa parcelle échappe au contrôle) | 7 | Opus 5.5 | très élevée | rejoue la douane sur chaque générateur modifié |

## Coordination avec Codex (rubrique permanente)

**22/12 : 16 rapports** (1re à 1,5 m, la moulinette ; `riviere/CAPTEUR.md`, « Combien de rapports »). **⚠️ 21/12 (Claude, pour Codex) : la résistance est refaite** (`jambesMaj` et `DEVELOPPEMENTS` de `jeu/capteurs.js`, `appliquerChargeCable` et le ventilateur
de `jeu/cable.js` ; `riviere/CAPTEUR.md`, « La résistance refaite »). Rien dans le graphisme. Repartir du dernier commit de la branche ; à garder ;
contrôles : `node tests/ressenti_dkn.cjs`, `node tests/ressenti_col.cjs` (refuse tout recul), `node tests/ventilateur.cjs`. Précision de Kiki : **le petit col est le seul circuit suivi**, « Les huit paysages »
est abandonné.

**⚠️ 19/12 après-midi (Claude, pour Codex) : repartir du dernier commit de la branche, qui suit ta 19R.2 (0fea1ff, intacte).** Deux corrections demandées
par Kiki : le cœur (`coeurDuVelo` de `jeu/montre.js`, appelée par `jeu/cable.js` et `jeu/capteurs.js` : dès que la montre a donné le cœur, celui du vélo
est ignoré ; avant, l'écran sautait de 140 à 50) et la phrase du départ (`hPretGeste` d'`index.html`, `jeu/seance.js` : « coup de pédale » à vélo).
À garder ; contrôle : `node tests/test_coeur_velo.cjs`.

**⚠️ 19/12 (Claude, pour Codex) : la base de travail est le dernier commit de la branche (code : 3b98074), plus 53bc6cc (19P.2).** Depuis 19P.2 ont été
ajoutés et mis en ligne : le menu BD (`menu_bulle.*`), l'écran de course simplifié (`planche.*`), le jeu à deux (`duo.js`, `ami.js`, `cloudflare/salle/`), le
Tacx Flow (`tacx.js`), le ventilateur (`cable.js`, et `velo-ecran/` sur `main`). Ne jamais recopier une copie 19P.x par-dessus la branche ; partir du dernier
commit et reporter ses changements. Détail et contrôles : `Bulle-Relais-Claude\Claude-Retours\2026-12-19-Base-a-jour\`.
Règles : Codex ne touche **jamais** au dépôt ni aux worktrees ; il travaille sur une copie figée d'un commit nommé ici et rend ses résultats
dans un nouveau sous-dossier daté de `Bulle-Relais-Claude\` (ex. `Retour-2026-12-13\`). Claude seul intègre, commit, mesure sur le vélo,
publie. Aucun échange automatique : Kiki porte le message (« Codex, relis la coordination de PLAN-BULLE.md »). Codex relit cette rubrique à
chaque reprise ; Claude la met à jour à chaque lot (date, commit, fichiers réservés, mesures, décision, prochaine mission).

| Date | Commit de référence | État |
|---|---|---|
| 12/12 | 3b7d31a | Codex : missions A, B, C, D1-D9 **terminées** ; rejouées par Claude (mêmes résultats) ; triées ci-dessus |
| 12/12 | 3b7d31a | **Consensus** (`Retour-2026-12-12\REPONSE-CLAUDE.md`) : Codex accepte les trois arbitrages et l'ordre des lots. Retenu pour le 10a : pas d'arbre « tous les N m » (cadence visible) ; **un « chêne de belvédère » au plus par circuit**, choisi au précalcul parmi les ouvertures en sortie de bois (emprise libre, pas de conflit avec la route ni de masque sur le lacet suivant ; classé par durée de visibilité depuis la selle, dégagement sur le ciel, distance au dernier repère ; graine du circuit ; zéro si aucun candidat), il remplace un arbre prévu, aucun calcul par image ; pas de format général de « lieu signature » avant un deuxième cas. Mesures : un tour par lot ; répétitions seulement pour une décision réversible au gain incertain, deux variantes en AB, BA, AB, médiane des retards affichés, version simple si les écarts changent de sens. Vivants au lot 12 (pose fixe d'abord) ; au 10b, pré fermé, portail relié, place pour la terrasse. Images D1-D9 : `importer_visuels.py` du même dossier copie les PNG des Téléchargements dans `Visuels\D1-D9\` (0/10 le 12/12 : pas encore téléchargées par Kiki) |
| 12/12 | 3b7d31a | Codex : missions **2** (positions du lot 6, `lot6.py`, `visibilite.py` décimal) et **3** (douane des paysages, `paysages.py`, `douane.py`, `diagnostic.json`, schéma `Deux-Ponts.html`) **terminées** (`Retour-2026-12-12-Controles\`) ; 13 tests rejoués par Claude : OK. Constats rangés : lampadaire devant une porte et ferme `allier-kit` → 4b ; plan de captures → 6 ; douane et trois fermes lointaines → 10b. 334 haies, 270 seuils, 179 fruitiers contrôlés, pas d'autre alerte |
| 12/12 | 3b7d31a | **Images D1-D9 reçues** (10 PNG, `Visuels\D1-D9\`), regardées par Claude et copiées hors dépôt dans `riviere/outils/planches/codex/` (ignoré par git) : aplats sans trait sur le décor, ombres franches, ciel et montagnes bleu-gris, route ardoise : cohérent avec la DA validée ; références des lots 10a (D1-D5), 10b (D6-D8), 7 (D9 : arche, pin penché, tunnel court, fanion) |
| 12/12 | 3b7d31a | Codex : **lots 7, 9, 10 préparés** (`Retour-2026-12-12-Lots-7-9-10\`, lu par Claude avant le 10a) : vues de lacet à garder (396→576 m, 234→314 m), approche du chêne (1 398-1 452 m, repère vers 1 467 m) : **retenues comme vérification** (le chêne est posé par la règle, pas à ces mètres ; il tombe au bout de la même ligne droite) ; fanion du huit pas installable tel quel (lot 7) ; 9 panoramas (lot 9) ; 5 études de village (lot 10b). `Visuels\` complété (Lot-09 : `09-Allier.png`, `09-Col.png`) |
| 12/12 | 510b4de | **Lots 4b et 10a faits par Claude** ; mission 1 ci-dessous à faire sur ce commit |

**Livraisons lues** (empreintes de `nouveautes.py`) : `Retour-2026-12-12` cd3f5f8faa795cff (2 fichiers) ; `Retour-2026-12-12-Controles`
b88d1c1528b5d560 (18 fichiers) ; `Visuels` 9961df8dbef5395c (10 fichiers), puis 89d549ce6b93191a (12 fichiers) ;
`Retour-2026-12-12-Lots-7-9-10` 6e3eb9db7226de48 (39 fichiers).

**En cours chez Claude** : rien après les lots 4b et 10a ; prochain : le lot 6. **Fichiers réservés** (ne rien proposer qui les réécrive
sans passer par Claude) : `riviere/jeu/jeu.js`, `jeu/parcours.js`, `jeu/vitesse.js`, `jeu/diag.js`, `jeu/allure.js`, `jeu/records.js`,
`jeu/menu.js`, `moteur/zone_mailles.js`, `moteur/zone_plan.js`, `moteur/piste.js`, `moteur/decor.js`, `moteur_velo/rendu.js`,
`contenu/montures/figurine.js`, `contenu/objets/monde-allier.js`, `contenu/styles/allier.json`, `velo/jeu/coureur.js`, `velo-ecran/*`.

**Résultats des tests** : 12/12, lots 4b et 10a : contrôle moteur OK sur les 6 circuits, douane et mission C rejouées (voir État) ;
dernière mesure sur le vélo : 29,1 images/s à 30, 3,0-3,1 % d'images en retard à l'écran, gel de la première annonce du sommet toujours là.

**Prochaines missions possibles pour Codex** (indépendantes, sans fichier commun) :
1. **sur le commit 510b4de (lots 4b et 10a)** : rejouer A, C et `douane.py`, rapport daté, dire ce qui a disparu ou est apparu ; attendu
   (rejoué par Claude) : plus de `bord_vide` dans l'eau, lampadaire 197 parti, 0 boîte aux lettres sur une clôture, ferme d'`allier-kit` reliée,
   pas de 0,99-1,00 m partout (le petit col fait 1 552 points au lieu de 1 555), `TOUR_VRAI` 1 552 m à vélo ; restent les fermes lointaines (10b) ;
2. ~~positions du lot 6~~ et 3. ~~douane des paysages~~ : faites le 12/12 ;
4. images cibles en fichiers pour le lot 9 (ciel et crêtes en aplats, dans le style du cycliste) et silhouettes platane, peuplier, saule à trois distances ;
5. la géométrie du pont du fanion (D9) proposée en voies de zone (JSON, format de `outils/zones/`), pour la tester au lot 7.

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
- 12/12, après-midi (Kiki absent 2 h, carte blanche : « 4b, puis 10a, puis 6 s'il reste du temps ») : **lots 4b et 10a faits** (branche `pathetico-monde`,
  rien en ligne ni dans `main` ; pas encore vus par Kiki). Mode d'emploi : `riviere/MOTEUR.md`, « Les corrections du relais et le bois du petit col ».
  - **4b** : plus de bord du vide au-dessus de l'eau ni sur un pont (Deux Ponts) ; à vélo, les vrais mètres suivent le pas du décor (`VR0`) : le petit
    col fait 1 552 m au menu et pour l'élan (avant 1 662), records gardés par `TOUR_CLE` ; **piste en pas égaux de ~1 m** dans Bulle (plus de pas de
    0,1-0,26 m aux raccords 263, 346, 478 m ; `?pas_regulier=0`) : l'empreinte du petit col change, **ses records de Bulle repartent de zéro** ;
    **portes dégagées** : un seuil réservé devant chaque porte avant le mobilier (lampadaires qui glissent, clôtures et quais qui s'en écartent),
    portes déclarées par recette (`PORTES_OBJETS`), chemin jusqu'à la route (ferme d'`allier-kit` reliée) ; boîte aux lettres à côté de l'allée, la
    clôture ouverte pour elle (0 conflit au lieu de 106) ; `selle.py` décimal ; seuils, portes et boîtes : Bulle seulement (les autres mondes identiques) ;
  - **10a** : le petit col en bois et prés qui alternent (carte de bois à 62 m, prés presque nus), **fenêtres de vue** gardées libres d'un lacet sur
    l'autre, **un chêne repère** posé par la règle (pré ouvert, le plus longtemps vu en arrivant : il tombe au bout de la ligne droite du bas, là
    où Codex l'attendait), feuillage olive des images de Codex (`arbres` de `styles/allier.json`), plus d'essences vert pomme ; 687 → 617 arbres ;
    `?bois=0`, `?chene=0` ; avant / après : `riviere/outils/planches/bulle10a/avant.jpg`, `apres.jpg` (hors dépôt) ;
  - contrôle du moteur : 0 erreur sur les 6 circuits ; douane de Codex : lampadaire 197 parti, ferme d'`allier-kit` reliée (restent deux fermes
    lointaines, 10b) ; mission C : 0 boîte aux lettres sur une clôture ; tous les tests passent (une ligne avalée par un commentaire, les rampes
    du rameur, attrapée par les tests et corrigée avant le commit) ;
  - **mesuré sur le vélo (banc d'un tour, `/dist/monde/?cable=0`, plafond 30)** : 29,1 images/s, 3,0-3,1 % d'images en retard à l'écran
    (lot 4 : 2,4-2,8 %), 46-47 °C ; **le gel de la première annonce « SOMMET À 500 m » n'est pas corrigé** (0,35 à 0,8 s selon le tour, un plus
    petit à l'annonce du col) : l'annonce écrite entre deux images et « chauffée » au départ (`?annonce_tot=1`, `?chauffe=0` pour l'ancienne
    façon) n'y change rien (ancienne façon : 0,55 s, 4,1 % en retard) ; piste : la première peinture du grand texte détouré (`-webkit-text-stroke`
    + ombre, 11 % de la hauteur, calque animé) ; essayer l'annonce peinte une fois dans une image (canvas 2D) avant la montée, puis seulement
    déplacée. Vélo rangé (onglets de test fermés, Menu perso, liens adb retirés).
  - Pas fait : le lot 6 (pas assez de temps pour le finir proprement ; prochain lot).
- 12/12, soir (Kiki : « SOMMET À 500 m », il s'en moque ; le supprimer ou l'écrire en tout petit, en bas à gauche, en texte normal) : **le sommet en
  petit** : « SOMMET À 500 m » et le nom du col s'affichent 4 s en petit texte simple sans contour, en bas à gauche (`#note`, `noteSommet` de
  `jeu/vitesse.js` ; `?annonce_sommet=1` = la grande annonce d'avant, `=0` = rien), plus de « chauffe » au départ (`?chauffe=1`). Banc d'un tour
  sur le vélo : 29 images/s, 3,4 % en retard ; **la plus longue pause tombe de 0,55-0,8 s à 0,24 s** (restent quelques à-coups de 0,2 s, comme
  au lot 4, dont un vers l'annonce). Si un jour ça gêne encore : supprimer l'annonce (`?annonce_sommet=0` en règle), Kiki est d'accord.
  Publié sur `/monde/` le 12/12 au soir à sa demande (lots 4b, 10a et ce changement ; `main` inchangé).
- 16/12 (Kiki : le menu « n'est pas beau, pas dans la DA » ; deux maquettes, puis « Oui, fais-le ») : **le menu de Bulle refait en planche de BD**,
  `tilleuls19/menu_bulle.js` et `.css`, images et polices dans `tilleuls19/menu/` (copiées à côté de la page, `menu-<empreinte>/`). Pathetico garde
  son menu. Accueil : circuit choisi (profil, record, fantôme allumé ou éteint, « Rouler » qui se remplit), l'autre circuit, « Tous les circuits »,
  les sorties de `GET /api/velo`, le coureur (photo de sa vraie tenue, prise une fois par tenue) (le point rouge « Vélo non relié » retiré le soir même, voir dessous).
  Essayé sur PC (1280 × 720 et 1920 × 1080, séance interrompue, hors ligne, 30 circuits inventés), **pas sur le vélo**.
  **Publié le 16/12 à la demande de Kiki** (c349546), avec sur `main` (7288e85) le circuit de chaque sortie en 7e valeur de `dernieres`
  (`cloudflare/logique.js` ; le Menu perso l'ignore). Essayé par Kiki sur le vélo. Mode d'emploi : `riviere/MOTEUR.md`, « Le menu de Bulle ».
- 16/12 au soir (retours de Kiki, sur le vélo) : **« Vélo non relié » supprimé partout** (il s'affichait à tort, le vélo marchait par le câble) ; **l'écran de
  course rangé** (`planche.js`, `planche.css`) : plus de boutons − et + (le guidon les remplace), « Rapport 4/15 » sous la cadence ; télé, drapeau et fin =
  trois petites icônes sans texte en haut à droite (`#pOutils`) ; son et plein écran seulement au menu ; images par seconde cachées d'office (Options). Pas encore revu sur le vélo.
- 19/12 (Kiki) : **le ventilateur souffle selon la vitesse** (`VENT`, `ventMaj` de `jeu/cable.js`, `?vent=0` pour l'éteindre ; mode d'emploi :
  `velo-ecran/ADB.md` sur `main`, « Le ventilateur »). Seulement sur l'écran du vélo ; rien dans le rendu ni dans la boucle d'image. Essai :
  `node tests/ventilateur.cjs`. Commande essayée sur le vrai ventilateur depuis l'écran du vélo ; pas encore en roulant.
- 21/12 (Kiki) : 1 km/h = **1,5 %** (à fond dès 67 km/h) ; il ne démarrait pas toujours : cause et correction dans `velo-ecran/ADB.md` sur `main`.

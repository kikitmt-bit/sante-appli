# Bulle B : le jeu de vélo de Kiki

Cycliste peint · Ombres plus lisibles, maillot pétrole et plis préparés dans la texture existante. Sur PC, fichier de 31 582 à 18 644 octets, sans dessin ni triangle supplémentaire. Pas de surcoût reproductible sur quatre vues fixes du prototype. Version isolée sur 10d2aef, circuits et chargement inchangés. Toutes les pages construites, démarrage du col vérifié sur PC. Fluidité sur le vélo non mesurée.

Un jeu à part entière (Kiki, 22/12/2026 : « totalement indépendant ») : home trainer, dessin de bande dessinée, **un seul circuit, le petit col**
(2,3 km, +68 m, environ 5 à 6 min le tour). Kiki n'est pas développeur : répondre en français, simplement. **Dépôt public : jamais de donnée,
de jeton ni de mot de passe ici.** Bulle, le jeu géré par ChatGPT (branche `pathetico-monde`, page `/monde/`), est un autre jeu : ne jamais y toucher.

Cette branche (`bulle-b-jeu`) n'a pas d'histoire commune avec `main` : elle ne peut pas y être fusionnée par erreur, et ne doit jamais l'être.

## Se servir du dossier
- `python fabriquer.py [dossier]` : fabrique la page (par défaut `dist/`) ; `code/ordre.json` = l'ordre des fichiers.
- `python tests/page.py [bluetooth cable tacx duo faux_ami ligne fantome ambiances adversaires] [--images dossier]` : le jeu entier dans Chrome sans fenêtre, avec de faux appareils (~1 min 40).
- `python tests/poids.py` : le poids de chaque pièce du vestiaire (~35 s) ; à lancer dès qu'on touche à une pièce du cycliste ou du vélo.
- `node tests/cable.cjs`, `coeur_vent.cjs`, `resistance.cjs`, `tacx.cjs`, `masse.cjs`, `effort.cjs`, `salle.mjs` : les règles seules, sans image. `page.py` a aussi besoin de node dans le PATH (duo, faux_ami).
- `outils/essai.py` : ouvrir le jeu dans un script ; `outils/salle_locale.mjs 8791 --ami` puis `?salle=8791` : rouler à deux sur ce PC.
- `python outils/images_menu.py [nuit …]` : les images du menu, dans chaque ambiance.
- `python outils/velo/tour.py --libre nom=dossier [nom=dossier …] [--sec 40]` : la mesure sur l'écran du vélo (par ADB), deux cyclistes, câble et ventilateur coupés ; il referme tout. PC au repos ; 560 s au plus (`--de 1450` : partir de ce mètre).
  Seulement quand Kiki vient de dire que le vélo est libre.
- `python outils/velo/visite.py --libre` : la voie verte sur l'écran du vélo en mode de test (`?test=1`, `code/ecrans/visite.js`) : vitesse, pause, reculer, sauter, drapeau ; les images signalées arrivent dans `dist-club/signalements/`. « Fini » referme tout. `--pc` : pareil, sur ce PC. `--page dist/japon` : un autre circuit ; `--plus "ombre=0"` : un réglage de plus dans l'adresse ; `--minutes 40` : se referme seul.
- `python outils/velo/detail.py --libre dist/japon 1480,3270 [matières]` : ce que coûte chaque matière sur l'écran du vélo, en un endroit précis (millions de tours de la carte graphique par image ; ~27 au plus à 30 images/s). `python outils/japon_surpeint.py` : combien de fois les feuilles repeignent l'écran, sur le PC.
- `python outils/velo/combien.py --libre dist/voie-verte 3000 2,4,6,8` : combien de cyclistes l'écran du vélo peut montrer d'un coup à cet endroit, et ce qui bloque, le calcul ou la carte graphique (1 min 30).
- `python outils/alleger.py japon|voie-verte|grece [morceaux] [--controle] [--page=nom]` : retire du décor ce qui ne se voit pas ; 3 min par kilomètre, deux à la fois au plus sur ce PC (`--page=` différent pour chacun ; pas pour l'île grecque, qui a son propre outil derrière la même commande, `outils/grece_vues.py`, pour ses trois lumières à la fois).
- `python outils/promenade.py dossier "grece=L'après-midi@84" "grece-soir=Le couchant" "grece-nuit=La nuit étoilée@27" --titre "L'île grecque" --sans "ambiances/(?!nuit-etoiles)|coureur/vie-(?!lieux-grece|chat|hirondelle|passereau|papillon)"` : une page à part où l'on se promène dans un circuit de `dist/`, sans vélo et sans rien mettre en ligne (le vrai jeu en mode de visite ; à poser dans une page privée).
- `python outils/vues_grece.py dossier 40 330 1420` : l'île grecque, telle qu'on la voit à ces mètres-là (aussi un œil posé n'importe où ; `--soir` : au couchant, `--nuit` : la nuit ; `--accueil` : l'image du menu et la vignette). `python outils/grece_scintille.py` : ce qui clignote, d'un bout à l'autre (2 min). `python outils/grece_surpeint.py 1410,2657` : combien de fois les plantes repeignent l'écran.
- Adresse : `?leger=1` (réglages de l'écran du vélo), `?diag=1` (mesures : `__diag`), `?s=600` (partir du mètre 600), `?faux_trainer=200`, `?faux_cable=1`, `?faux_ami=1`, `?ambiance=nuit`, `?adversaires=0|1` (avec `?diag=1` : aucun, sauf si on le demande), `?hasard=7` (le même tirage à chaque fois), `?tableau=0|1`.

## Ce qu'il y a dedans
| Dossier | Rôle |
|---|---|
| `code/monde` | l'image, la route, les matières, le ciel, la lecture du décor |
| `code/cycliste` | le vélo sur la route, la caméra, le vestiaire, les matières du cycliste ; `second.js` : l'autre cycliste (le fantôme ou l'ami), le même code pour les deux ; `adversaire.js` : les cyclistes qu'on croise, allégés |
| `code/course` | départ, tours, records, fantôme, séance, fin de sortie, rouler à deux, l'écran de course ; `peloton.js` : les adversaires, qui l'on croise et comment on se double, `tableau.js` : la place et les écarts, à droite |
| `code/appareils` | le vélo (câble, Bluetooth, Tacx), la résistance et les 16 rapports, le ventilateur, le cœur, le rapport de sortie, les faux appareils |
| `code/ecrans` | menu, options, salon, signaler, plein écran, veille |
| `coureur` | le cycliste et son vélo, fabriqués par le code (squelette, gestes, habits, pièces) |
| `niveau` | le décor **tout fait** : formes et couleurs (`monde.gz`), six images, la route (`route.bin`) |
| `ambiances` | les images des autres heures et de la neige (ciel, nuages, lumière du sol), faites par `atelier/ambiances.py` |
| `menu` | images et polices |
| `atelier` | refaire `niveau/` |
| `serveur` | la salle « rouler à deux » |

**Le décor n'est pas construit au chargement** : il est lu. Il est fabriqué par `python atelier/niveau.py` (40 s à 2 min ; `--essai` : fichiers moins serrés ; il faut
numpy, scipy, opencv, Pillow), qui réécrit `niveau/` en entier. Rien ne se retouche à la main dans `niveau/`.

| Fichier de `atelier/` | Ce qu'on y change |
|---|---|
| `trace.py` | les routes : des points de passage (x, z, hauteur, rayon). Le ruisseau est une ligne aussi (« eau ») ; `pays()` pose le pont là où la route de la vallée le croise ; un carrefour se fait dès que deux routes se touchent |
| `relief.py` | le paysage : `PAYSAGE` (des hauteurs à atteindre), `BOSSES` (la plaine) |
| `foret.py` | `BOSQUETS` : où poussent les arbres, combien, lesquels ; buissons, herbe en plages, ombres |
| `planche.py` | le dessin des arbres (chêne, hêtre, tilleul, bouleau, sapin) ; les herbes et les buissons viennent de `dessins.png` |
| `ouvrages.py` | ponts, barrières (sans trait noir), panneaux |
| `visibilite.py` | ce qui se voit depuis chaque bout de route de 8 m : le reste, caché par une colline, n'est jamais dessiné (`auxYeux` de `blocs.js`) ; hors de la route (menu, film de fin), tout se dessine |
| `sommet.py` | le sommet du puy de Dôme, une petite image derrière la crête : ce qu'on voit, et ce qui s'allume la nuit |
| `peinture.py` | la lumière du sol et les ombres |
| `adversaires.py`, `adversaires.js` | les adversaires : leurs silhouettes (`MODELES`), leurs vélos ; écrit `coureur/adversaires.gz`, à refaire si le cycliste ou son vélo changent |
| `batiment.py`, `motifs.py`, `club.py` | les maisons de la voie verte (branche `voie-verte`, `PLAN-VOIE-VERTE.md`) : les outils, les dessins fins (planches, tuiles, vitres), le club et le chalet ; à regarder par `python outils/maisons.py club dossier` |
| `voie_verte.py`, `voie_trace.py`, `voie_nappe.py`, `voie_peinture.py`, `voie_plantes.py`, `voie_dessins.py`, `voie_ouvrages.py`, `voie_horizon.py`, `voie_sud.py`, `voie_lieux.py` | la voie verte (branche `voie-verte`), du club de l'aviron de Vichy au parc de Saint-Yorre, 7,4 km ; après 4 km, ce qui est bâti est dans `voie_lieux.py`, les places et le sol dans `voie_sud.py`, les tables, poubelles, lampadaires et panneaux dans `voie_mobilier.py` : `python atelier/voie_verte.py` écrit `niveau-voie-verte/`, puis toujours `python outils/alleger.py voie-verte`, `fabriquer.py` en fait une page cachée, `dist/voie-verte/` ; `python tests/voie_verte.py`. Ses plantes sont dessinées par le code (`voie_dessins.py`), sa vue au loin aussi (`voie_horizon.py`) ; son eau : `code/monde/eau.js` ; son viaduc, son petit pont : `viaduc.py` ; son décor est en sept morceaux, échangés en roulant (on garde celui d'ici, le suivant et le premier ; `?diag=1&morceaux=3` : celui-là seulement) : `code/monde/suite.js` ; dans un seul sens, chrono du premier coup de pédale au portail : `code/course/ligne_arrivee.js` ; les photos de la fin attendent le décor de l'endroit (`decorDe`) ; tous chargés par cette page seulement. Rien n'y touche au petit col |
| `japon.py`, `japon_*.py` | le parcours japonais, 5,2 km, on roule à gauche : `python atelier/japon.py` écrit `niveau-japon/`, puis toujours `python outils/alleger.py japon` ; page à part, `dist/japon/` ; `python tests/japon.py`. Tout est dans `PLAN-JAPON.md`. Rien n'y touche aux deux autres circuits |
| `grece.py`, `grece_*.py` | l'île grecque, 4,1 km, +151 m, du petit port au monastère : `python atelier/grece.py` (10 à 15 min, il faut aussi embreex et mapbox_earcut) écrit `niveau-grece/`, page à part, `dist/grece/` ; `python atelier/grece.py --soir` : le même pays au couchant, `niveau-grece-soir/`, `dist/grece-soir/` ; `--nuit` : la nuit, avec ses lanternes, `niveau-grece-nuit/`, `dist/grece-nuit/` ; les mêmes records : **toujours refaire les trois ensemble**, puis toujours `python outils/alleger.py grece` (les trois d'un coup) et `python atelier/grece_vie.py` (où ses quelques bêtes se posent). `python tests/grece.py`. Sa lumière est calculée par lancer de rayons, une fois pour toutes ; ce qui se voit de la route aussi (`grece_camera.py` : des rayons dans l'image de la vraie caméra du jeu, essai `visibilite`). Tout est dans `PLAN-GRECE.md`. Rien n'y touche aux trois autres circuits |
| `croquis/plan.py`, `croquis/relief.py` | voir le tracé, son profil et le relief sans lancer le jeu |

`niveau.py` refuse un tracé où les roues passent à moins de 45 cm de l'herbe. **Si le tracé change** : reporter dans `code/course/records.js` l'empreinte qu'il affiche et la
longueur (records et fantôme repartent de zéro), les lieux de `code/monde/route.js`, et refaire les images (`atelier/ambiances.py`, `outils/images_menu.py`). Après chaque essai, `python fabriquer.py` avant de regarder.
**Pièges** : un commentaire `//` dans le texte d'un shader avale la fin de la ligne (écran vide, sans erreur) ; `outils/essai.py` avec `dossier="dist"` ne refabrique pas la page.


## Le cycliste, son vélo, ses gestes (allégés le 23/12, sans perte visible)
- **Une nouvelle pièce du vestiaire** (Kiki, 23/12) : jolie d'abord, légère, une par une. La fabriquer dans `coureur/figurine.js` ou `velopop.js`, passer `tests/poids.py` (2 500 triangles de plus que le choix le plus léger de l'emplacement, 47 000 pour la
  tenue la plus lourde), la regarder de dos à la distance du jeu et de près, puis la montrer à Kiki. Les pièces gag ont été retirées, sauf le casque de foot US (refait). Une pièce retirée, gardée sur un appareil, redevient celle de base.
- **Ne jamais dessiner ce qui ne se voit pas** : `enfouis` (velopop.js) retire les triangles enfermés dans une autre pièce ; `cache` (gabarit.js) ne fait pas les cases d'une nappe cachées sous une autre (le crâne sous les cheveux, les cheveux sous le casque) ;
  `tuyau` fait un tube d'un seul tenant ; pas de couture sur la tête. Un bord découpé porte `coupe` : ni couture ni trait dessus.
- **La pose** (`coureur.js`) : un os qui tourne se note « à refaire », avec tout ce qu'il porte ; sa place n'est calculée que si on la lit (`frais`, `tour`). Écrire une rotation par `ecrire` ou `reposer`, jamais directement : sinon l'os garde son ancienne place.
  `poser` met aussi à jour les places de tout l'équipage (`aJour` : image.js ne les refait pas).
- **Boire et s'étirer** partent seulement au calme (`momentCalme`) : personne à moins de 25 m, et moins de triangles à l'image que la moyenne des deux dernières minutes. Une règle générale, valable sur tout circuit.
- **Ses ombres** (26/12, `TONS`, `NOIR_CLAIR`, `adoucir` de `matieres.js`) : une couleur chaude fonce vers l'orange et le brun, jamais vers le kaki ; les autres vers le bleu, et toutes la nuit. Un noir prend un peu de lumière du côté
  du soleil, sinon il n'a plus de forme. La limite de l'ombre descend d'un trait net dans le dos : on adoucit la forme du torse, et ce qui est posé dessus (les poches) prend celle du dos. Jamais les bras ni les jambes : ça y fait de fausses ombres.
- **Le dessin en dégradés** (27/12, en ligne le 28/12 ; Kiki : « le décor, une PS4 ; le cycliste, une PS2 » ; `code/cycliste/lumiere.js`, `PEINT` ; `?bd=1` = l'ancien, deux tons et trait noir) : la lumière du décor sur lui, son vélo et les adversaires.
  Quinze formes simples posées sur les os (`FORMES`) cachent le ciel et le soleil (`creux`) et fondent les orientations là où deux parties du corps se touchent (`fondre`) : ni boule au genou, ni cassure au coude, sans un triangle de plus.
  Plis, coutures et mèches : une seule image, `coureur/plis.webp` (`atelier/plis.py`) ; `reperer` (`figurine.js`) dit à chaque coin où la lire et de quoi il est fait (`sorteDe`, d'après le nom de la pièce et l'endroit du corps) ; reflets par matière (`SORTES_GL`).
  Une pièce neuve sans pli ou au mauvais reflet : c'est là. Plus de trait noir : un bord d'un point, à moitié transparent, de la couleur de la pièce (`matiereFrange`, `?frange=0`).
- **Son ombre sur la route : l'ovale**, choisi par Kiki le 28/12 (« je n'aime pas la nouvelle ombre floue ») ; ne plus proposer d'ombre à sa forme. L'essai refusé reste dans `ombreAuSol`, éteint (`?ombre=1` pour le revoir) : chacune de ses formes, chaque tube et chaque roue couche une bande sur la route, foncée au milieu et plus rien au bord ; où elles se recouvrent, la plus sombre compte seule (pochoir puis profondeur, trois dessins à la toute fin, `ORDRE.lisse + 28`). Aussi forte que celles du décor à ce moment-là (`AMBIANCE.A.ombre`) : pâle dans le brouillard et sous la lune, effacée sous les arbres et par la pluie. Jamais à bords nets (refusé le 23/12).
  Sur l'écran du vélo (28/12, le Japon à 290 m) : 0,23 ms par image. Tout le nouveau dessin : 30,5 ms par image contre 29,0 pour l'ancien, 34,4 au plus pour tenir 30 images/s ; en roulant, 29,0 images/s et 6 à 9 à-coups de 0,1 s en 34 s, comme l'ancien (7) ; carte graphique à ~90 % (l'ancien 82 %). La voie verte : 29,1 images/s, 5 à-coups, ~72 %. La Grèce : 29,1, 5, ~57 %. Le petit col (330 à 650 m) : 29,1, aucun, ~60 %. Au Japon, il reste peu de place pour autre chose sur lui.
- **Il montre ton effort** (26/12, `code/cycliste/effort.js`) : tes watts comparés à ta puissance de tous les jours (la moyenne de tes 90 dernières minutes de pédalage, `bulle_effort_v1`), et le cœur de la montre quand il arrive (ni gardé, ni envoyé).
  Il se met debout 10 à 16 s dans une côte quand tu forces, puis se rassied. C'est de l'image : la résistance et `JAMBES.pref` n'y sont pour rien.
- **Il bouge assis** (26/12, `poser` de `coureur.js`) : `elan(calme, à fond, fatigue)` donne une ampleur, `onde(retard)` l'endroit du coup de pédale ; le bassin part, le dos, les épaules et la tête suivent avec retard. `RIENS` : toutes les 15 à 35 s, il se recale
  sur la selle, décontracte les épaules ou étire sa nuque. Garder des angles de vrai cycliste (à fond, la tête bouge de 2 cm), les mains à 0 mm du cintre. Après un changement ici : `python atelier/adversaires.py`, puis `python outils/vignettes.py`.
- **Une coiffure en mèches** (26/12, « Dégradé », choisie par Kiki ; `TOUFFES` de `figurine.js`) : quelques grandes mèches en relief, chacune sa racine, sa pointe, son épaisseur et son ton, sur une couche mince ; dessous, des cheveux ras qui s'éclaircissent
  jusqu'à la peau. De dos, le soleil n'éclaire que le flanc droit d'une mèche épaisse : une grande au milieu et des petites autour, jamais dix pareilles. Un bandeau ou l'élastique d'un masque les arrête (`serre`). À regarder de dos à la distance du jeu,
  de profil (jamais d'angle derrière la tête) et sous chaque couvre-chef. Après une retouche : `fabriquer.py`, `outils/vignettes.py coiffure`, puis `fabriquer.py` encore, sinon le vestiaire garde les petites images d'avant.
- **Écran de course** : chaque cadre de `#planche` garde sa propre petite couche (`will-change: transform`, `page.css`) ; sans ça, une couche transparente plein écran est recopiée à chaque image (mesuré sur le vélo le 23/12). Pour connaître son coût : `tour.py --libre avec=dist "sans=dist?sans_ecran=1"`.

## Les adversaires (chantier 10, 23/12)
Des cyclistes tirés au sort sur la route, jamais les mêmes ni au même endroit. On les coupe dans les Options (« Les adversaires »). Aucun à deux joueurs, ni pendant le film de fin.
- **Allégés** (`atelier/adversaires.py`) : un vrai cycliste du jeu, « photographié » en volume. Le corps et le vélo ne font qu'une forme, en trois finesses (13 000, 7 000 et 2 700 triangles ; changement à 12 et 42 m de la caméra),
  et ses gestes sont enregistrés : 24 poses par tour de manivelle, assis, en haut du cintre, en bas, en danseuse, plus l'arrêt et le salut. Le jeu mélange deux poses (`Adversaire.poser`). Mêmes couleurs, même lumière que le vrai ; leurs formes (`FORMES`) sont enregistrées avec chaque posture : si elles changent, refaire `adversaires.gz` et les `gens-….gz`.
  Les couleurs sont à part (`teintes`) : `ficheAdversaire` tire la peau, le maillot, le vélo. Mesuré sur l'écran du vélo (23/12, 60 s de montée) : 29,1 images/s dans les trois cas. Deux cyclistes complets : calcul 14,4 ms, carte graphique 69 % ; moi + deux adversaires : 12,1 ms, 65 % ; moi + un cycliste complet + deux adversaires : 15,3 ms, 69 %.
- **La course** (`code/course/peloton.js`) : quatre allures (`ALLURES` : promeneur, compagnon, costaud, fusée). Leur force est une part de TA puissance habituelle, fixée quand ils arrivent : **jamais d'élastique**, personne n'attend ni ne triche.
  Même physique que toi. Ils arrivent toujours là où l'on ne voit pas (`seVoit`), sauf au départ. Au plus deux à l'écran (`VUS`), le troisième patiente derrière la caméra.
- **Se doubler** : celui qui passe va à gauche, celui qu'on passe se serre de 35 cm à droite, un mètre d'écart ; trois de front tiennent (quatre en se serrant). Un adversaire qui n'a pas la place reste dans la roue. Le joueur aussi s'écarte tout seul
  (`PELOTON.moi.x`), et rien ne le ralentit jamais. **Règle pour tout futur circuit** : au moins 2,4 m de chaussée à gauche de la trajectoire (`PLACE_GAUCHE`), et 1 m à droite.
- **Le tableau de course** (`code/course/tableau.js`, `#pCourse`, réglage `bulle_tableau`, coupable dans les Options) : le premier devant, toi, le premier derrière, ton record ; la pastille a la couleur du maillot. Une ligne appartient à quelqu'un :
  quand on le double, sa ligne glisse sous la tienne. Celui qui vient de te doubler (ou que tu viens de doubler) reste affiché six secondes, même si un autre est plus près. Mesuré sur l'écran du vélo (23/12, 50 s de montée, deux adversaires) : sans le tableau 29,1 images/s, calcul 12,2 ms, carte graphique 64 % ; avec 29,1, 12,1 ms, 65 % ; quatre lignes qui changent d'ordre toutes les 2 s (`outils/velo/tour.py`, `&glisse=1`) 29,0, 11,8 ms, 72 % : pendant qu'une ligne glisse, Chrome dessine l'écran à 58 images/s ; `ecran.py` relit donc chaque seconde, sinon il perd des images et les compte en accrocs. Absent à deux joueurs. Sans adversaires, il reste ton record et le temps du tour ; sans record non plus, rien.
- **La place est vraie** : `PARTANTS` = 12 ; on ne fait rouler que les plus proches, les autres sont comptés devant (`PELOTON.avant`) ou derrière (`apres`). Elle ne change qu'en doublant ou en se faisant doubler, jamais quand quelqu'un arrive ou s'en va hors de vue.
- **Les écarts sont de vraies secondes** : chacun note l'heure de son passage tous les 5 m (`noter`, `quand`), l'écart est le temps entre deux passages au même endroit. Ne jamais le remplacer par des mètres divisés par une vitesse : au sommet, le premier
  descend pendant que l'autre monte encore, et l'écart sauterait. Pour le record : `tFantome`. « Se rapproche » / « s'éloigne » : plus d'une seconde en vingt secondes (`lisserEcart`).
- **L'équilibre** (30 sorties simulées de 7 min par cas) : à sa puissance habituelle, 1,5 doublé et 1,5 fois doublé, on garde sa place ; à 120 %, 2,6 et 1,5 (une place de gagnée) ; à 80 %, 0,7 et 1,5. Il se règle par la distance d'arrivée
  (`pelotonRouler`, le départ et la relève), jamais en changeant la force de quelqu'un en route. Il y a toujours quelqu'un à rattraper et quelqu'un derrière, tant qu'il en reste.
- L'essai `adversaires` de `tests/page.py` : 60 croisements serrés, deux sorties de sept minutes ; jamais l'un dans l'autre, toujours sur la route, personne n'apparaît sous nos yeux ; le compte du tableau est toujours bon, les écarts sont rangés et ne sautent pas.

## L'heure et la saison (chantier du 23/12)
Cinq ambiances, choisies au menu par de petites images, plus « Vraie heure » : fin d'après-midi (celle de toujours, par défaut), matin brumeux, coucher de soleil, nuit étoilée, neige. **Rien d'autre que l'image ne change** : même route, mêmes records, même résistance.
- Tout est dans `code/monde/ambiances.js` : une ligne par ambiance (couleurs au soleil et à l'ombre, brume, ciel, feuillages, astre, phare). La fin d'après-midi garde son texte d'origine (`JOUR`) : ne jamais y toucher.
- `LUMIERE` dans un shader est remplacé par la lumière de l'ambiance quand la carte graphique le prépare ; ce qui est entre `@NUIT` et `NUIT@` n'existe que la nuit, entre `@NEIGE` et `NEIGE@` que sous la neige. Toute matière qui
  s'en sert passe par `matiere(…)`, jamais par `new THREE.ShaderMaterial` (elle disparaîtrait sans erreur ; l'essai `ambiances` compte les programmes ratés).
- Le calcul se fait aux sommets, sauf le phare sur le sol : sur l'écran du vélo, une opération par point coûte ~0,15 ms par image.
- **Une autre ambiance** : une ligne dans `AMBIANCES`, ses images dans `atelier/ambiances.py`, son bouton dans `HEURES` (menu.js), `python outils/images_menu.py`. Après chaque `atelier/niveau.py` : relancer `atelier/ambiances.py` (la lumière du
  couchant et de la neige est peinte sur le relief).
- Vraie heure (`ambianceDehors`) : la hauteur du soleil au milieu de la France, d'après l'horloge de l'appareil. Rien ne demande où l'on est. Jamais de neige tirée toute seule.
- Le phare et les feux rouges : `phare.js` ; un feu par cycliste, accroché au vélo. Mon phare se calcule à chaque point du sol ; ceux des autres sont un maillage posé sur la route (`lueurDevant`), avec une rangée de coins sur chaque bord du goudron (`PISTE.GAUCHE`, `PISTE.DROITE`, écrits par `niveau.py`).

## Le choix du circuit (Kiki, 24/12, croquis A)
Quatre vignettes en haut à droite du menu (`CIRCUITS` de `menu.js` : le petit col, la voie verte, le Japon, l'île grecque) : chaque circuit est une page ; toucher une vignette y va en gardant les réglages de l'adresse. **Un circuit de plus** : une ligne dans `CIRCUITS`, sa vignette `menu/<id>-p.webp` (480 × 270), sa page dans `fabriquer.py`, son nom dans `BULLE` de `riviere/cloudflare/logique.js` (branche `main` : le nom de la sortie au Menu perso). L'essai : `python tests/voie_verte.py choix` (après `python fabriquer.py`).

## Les règles d'un circuit (Kiki, 22/12 : « c'est le b.a.-ba, on en aura partout, il faut être carré »)
Valables pour le petit col et pour tout circuit à venir, tiré au sort compris. Elles sont écrites une fois pour toutes les routes, jamais route par route ; `regles`, `bosses` et `marge` de `niveau.py` arrêtent la fabrication sinon.
- **Une route, un marquage.** La grande route a une ligne pointillée d'un bout à l'autre : un trait de 3 m tous les 8 m, les mêmes partout, sur le pont, devant un chemin et devant un carrefour. La petite route n'en a pas.
- **Une route qui arrive sur une autre** part d'équerre, a un trait plein de 12 m au milieu et un « cédez le passage » en travers de sa voie. Celle qui porte le carrefour garde son marquage. Le sol du carrefour est le sien aussi, au centimètre près (`raccorder` de `trace.py`) : jamais de marche.
- **Un chemin de terre arrive à fleur de route** : le bord de la route continue tout droit devant lui, à peine adouci (10 cm, `FONDU`) ; son herbe finit en pointe nette contre la route (`POINTE`, `affiner`, `accrocher`) ; et le goudron reste plat sur toute sa largeur : ni vague, ni encoche, ni creux (Kiki, 23/12 : « qu'on voie bien le tracé de la route »).
- **Glissières et bornes** (Kiki, 23/12, `securite` d'`ouvrages.py`) : une grande ligne droite (60 m au moins) avec du vide d'un côté (2,2 m de chute) a une glissière de ce côté **sur toute la ligne droite, ou pas du tout**. Un virage a des bornes à l'extérieur, d'un bout à l'autre, tous les 8 m ; jamais de glissière. Une borne = la vraie borne française : cylindre blanc, sommet en pointe ; bande **argentée** dans un virage (balise J1), **rouge** de chaque côté d'un carrefour ou d'une entrée de chemin (balise J3) ; à un carrefour, elle est au milieu de l'arrondi, jamais devant une pancarte.
- **Jamais de bosse en face d'un chemin qui arrive** (Kiki, 24/12 : « tu le fais trop souvent, même sur d'autres circuits ») : à un croisement, le bord d'en face continue tout droit, comme si rien n'arrivait ; seul le côté du chemin s'ouvre. Les deux branches ont la même couleur au croisement ; si l'une doit changer, c'est plus loin, par un dégradé long et discret.
- **La ligne d'arrivée** (Kiki, 24/12, pour tous les parcours) : un bandeau à damier, léger et transparent, du sol à un mètre, en travers du passage ; il s'efface quand on le franchit. Un parcours d'un endroit à un autre se fait dans un seul sens : le chrono part au premier coup de pédale, s'arrête au bandeau, et la sortie se termine toute seule (`ligne_arrivee.js`). Le petit col ne l'a pas : à lui proposer.
- **Une maison a une rue et un jardin**, jamais posée dans un pré ; **un mur, une clôture ferme quelque chose** et ne s'arrête jamais dans le vide (`parcelles` de `voie_ouvrages.py`). Le bout d'une glissière ou d'un mur de soutènement rejoint le sol en quelques mètres, jamais coupé en l'air. Un escalier relie deux chemins.
- **La largeur d'un chemin peut changer** en route (`LARGEURS` de `voie_trace.py`), en douceur.
- **Un chemin qui part du nôtre a d'abord sa largeur**, puis prend la sienne en quelques mètres (`depart` de `voie_trace.py`). **Le pied d'une plante suit la pente** (`penche` de `voie_plantes.py`) : jamais un buisson coupé droit sur un talus, ni couché en traînée : il penche d'un tiers de la pente et passe devant le sol. **Deux sols qui se touchent** se séparent par une ligne nette ou un long dégradé, jamais par une tache floue.
- **Deux carrefours** sur la même route : 25 m entre eux au moins. **Une route ou un chemin ne s'arrête jamais au milieu d'un pré** : il va quelque part ou sort du pays.
- **Le bord de la route** ne fait ni bosse, ni cassure, ni « droite, angle, droite ». **Un pont** a une raison d'être, une arche dégagée, et on ne repasse pas dessous juste après être passé dessus.

## À ne jamais casser
- **Les clés gardées sur l'appareil** et leur format : records et fantôme (`riviere_` + `CLE_CIRCUIT` de `records.js`), réglages (`riviere_…`), vestiaire, sorties, séance en
  attente (`pkm_rameur`, lue par Poké Fit). La clé finit par l'empreinte du tracé : changer la route remet les records à zéro. Une donnée nouvelle = une clé nouvelle.
- **La résistance, les 16 rapports, la vitesse d'après les watts** (`jambes.js`) : validés par Kiki (« sensations très bien »). Rien n'y change sans
  `resistance.cjs` et `tacx.cjs` ; changer alors la date `RESISTANCE`.
- **Les 16 rapports, relus le 25/12** sur sept vraies sorties et en simulation (12 à 30 rapports) : en garder 16 ; au-delà, plus d'appuis pour moins d'effet. **En descente, le réalisme d'abord** (Kiki, 25/12) : la roue file plus vite que les jambes =
  presque rien ; l'appui revient quand on la rattrape. Avis de Kiki en roulant attendu.
- **Les pentes d'un circuit** : 12 % se sent bien plus dur que 8 %, à condition d'être sur un petit rapport (le frein est au bout vers 40 Nm : à 8 % dès le 8e rapport, à 12 % dès le 6e, à 15 % dès le 4e). Jusqu'à 12 % sans réserve ; de 12 à 15 %, de courts passages ;
  au-delà de 15 %, jamais : le 1er rapport ne suffit plus à un cycliste moyen. En descente, au-delà de −10 % les jambes ne sentent plus la différence, seule la vitesse change.
- **Ton poids** (Kiki, 24/12 ; `PESEE` et `MASSE` de `jambes.js`, réglage dans les Options) : celui réglé à la main (`bulle_poids`), sinon la dernière pesée de Poké Fit (`D.poids`, écrite par `montre.py` de `main` dans le dossier privé du joueur, donnée par `/api/moi` à lui seul), sinon 75 kg ; plus 10 kg de vélo. Ta taille (`TAILLE`, `bulle_taille`, Options seulement, sinon 1,75 m) et ton poids donnent la prise au vent (`AIR`). Jamais envoyés à l'autre joueur, jamais écrits dans le dépôt.
- **Le câble du vélo** : un ordre toutes les 500 ms au plus vite, jamais de pente à 0 % pile en Bluetooth (le vélo l'ignore), ventilateur 1 km/h = 1,5 %, éteint en pause.
- **La fluidité se mesure avec DEUX cyclistes à l'écran.** L'écran du vélo : 1920 × 1080, 30 images par seconde ; ce qui coûte, ce sont les points peints, les dessins, et les triangles au-delà de 200 000 par image (petits trous : `PLAN.md`, « Le passage de 420 à 565 m »).
- **Le fond se peint après le reste, du plus proche au plus lointain** (`fondDuCiel` de `ciel.js`, `ORDRE` d'`image.js`) : le décor occupe la profondeur de 0 à 0,99, le ciel et les montagnes de 0,99 à 1. Une matière nouvelle du ciel passe par là, sinon elle disparaît ou se repeint pour rien.
- **Alléger est la dernière étape de tout niveau, sans exception** (Kiki, 25/12 : « il faut bien la noter pour l'appliquer sur tous les futurs niveaux ») : `python outils/alleger.py <circuit>`, puis le même avec `--controle` (l'image ne doit pas bouger : 0,1 % au plus). Il roule partout dans le vrai jeu et garde seulement ce qui se voit. Quatre gestes, dans cet ordre :
  1. **Découper** chaque plaque de feuilles au plus près du dessin, à quatre coins (`japon_contours.py`) : une plaque est vide à 70 %, et l'écran du vélo paie chaque point vide. 2. **Ranger** du plus proche au plus lointain (`ranger` de `japon_vert.py`, fait d'avance ; ou `rangerCartes` de `blocs.js`, en roulant). 3. **Retirer** ce qui ne se voit jamais. 4. **Ne montrer** un feuillage que depuis les bouts de route d'où on le voit : c'est ce qui soulage le calcul.
  Ça ne rend pas un circuit déjà à 29 images/s plus rapide : ça fait de la place pour autre chose (décor, animaux, cyclistes). Une matière qu'on voit au travers (grillage, liseré) ne cache rien : `marque` d'`alleger.py` ne lui donne qu'une partie des points ; sinon les buissons derrière une clôture disparaissent (25/12). Toujours regarder les plus grosses taches du contrôle (`dist/trous/`), même quand la moyenne est bonne. **Un circuit qui a des bêtes** : lancer `atelier/vie_lieux.py` AVANT d'alléger (il cherche les haies et les arbres dans le décor entier, gardé dans `dist/<circuit>-brut/`) ; sur la voie verte, alléger ne découvre aucune cachette (25/12 : 18 800 repères cachés dans les prés, 58 dépassent un peu plus, de 10 points au pire). Un nouveau circuit : une ligne dans `REGLAGES`, et son atelier garde ses fichiers entiers dans `dist/<circuit>-brut/`. Les mesures : `PLAN-VOIE-VERTE.md`, « L'allègement ». Pas encore fait sur le petit col (il n'est pas en morceaux : l'outil ne le lit pas).
- **Jamais de dessin dans une image à part (`WebGLRenderTarget`) pendant qu'on roule** (28/12, mesuré) : même minuscule, il arrêtait l'écran du vélo 0,1 s environ une fois par seconde, alors que le compteur du jeu disait 29 images/s. Ces images-là se font au chargement.
- **Un `uniform` lu au coin et au point** doit avoir la même précision des deux côtés (`uniform highp vec3 …` au point), sinon la matière ne s'affiche pas du tout ; l'erreur n'est que dans la console.
- **À chaque point, couleurs en `mediump`** ; `highp` seulement pour une place dans une image, une position ou une dérivée fine (la carte graphique du vélo distingue les deux, pas celle du PC : le vérifier sur le vélo).
- **Ce qui est plus fin qu'un point au loin pétille** : `loin` de `Solides.quads` (`ouvrages.py`) dit la part de clarté qu'une face claire garde passé 80 m. Une glissière est un profil fermé : aucun poteau ne se voit au travers.
- Ses goûts : net, sobre, rien qui clignote, pas de décoration inutile, jamais d'objet grossier, bruitages sans musique ; une pente douce se dit par un dégradé,
  jamais par une tache ; ombres d'arbres douces ; pas d'ombre dessinée du cycliste. Montrer chaque changement d'image par une page avant / après à trait déplaçable,
  et un croquis avant un nouvel écran. **Mettre en ligne seulement avec son accord.**
- **Rien de plus fin qu'un point sur une roue qui tourne** : jamais deux anneaux l'un dans l'autre (la couleur se peint sur le pneu, avec un fondu d'un point), de vraies normales sur
  tout ce qui est rond (`rond` de `velopop.js`), pas de trait noir sur les petites pièces (étiquette « detail »). Si l'allure du cycliste change : monter `DESSIN` (`code/ecrans/menu.js`), la photo du menu se refait.
- **Le fantôme** = un vrai cycliste sur la vraie route, tout en blanc, avec les habits du jeu (`tenueFantome`, Kiki, 22/12) : jamais transparent, jamais dans l'herbe. À la ligne il revient à ta hauteur en roulant.
- **L'herbe est réunie en plages**, étalée loin de la route, jamais en bande le long du goudron (Kiki, 22/12) : `plage` de `atelier/foret.py`.
- **La route n'est jamais une boucle fermée** (Kiki, 22/12) : à chaque carrefour, la route continue tout droit et c'est nous qui tournons ; chemins de terre, échappées. Un buisson pousse droit, son pied
  coupé par la pente. Barrière en fer sans trait noir.
- L'écran du vélo : demander « vélo libre ? » avant d'y ouvrir quoi que ce soit, tout refermer ensuite.

## Ce qui reste commun avec les autres jeux (dans `main`)
Le petit serveur (`riviere/cloudflare/functions/api` : le joueur, les séances, les signalements), la connexion (Cloudflare Access), la salle à deux (`bulle-salle`),
la publication (`.github/workflows/pathetico.yml`, adresse `/bulle-b/`) et le programme posé sur l'écran du vélo (`velo-ecran/`). L'histoire des appareils : `riviere/CAPTEUR.md`
et `riviere/VELO-PLAN.md` de `main`. Three.js r128 est lu sur internet (cdnjs, sinon jsdelivr).

**Mettre en ligne** : envoyer cette branche, puis `gh workflow run pathetico.yml --ref main` (~2 min). Une fois envoyée, elle part aussi en ligne dès qu'un autre jeu est publié : ne jamais l'envoyer sans l'accord de Kiki. En cas d'ennui, l'ancienne Bulle B est toujours dans la branche `bulle-b`.

La suite : `PLAN.md`.

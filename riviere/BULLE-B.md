# Bulle B : la version parallèle (22/12/2026)

Kiki, 22/12 : une version à part de Bulle, carte blanche à Claude, par étapes : d'abord la fluidité, ensuite les graphismes. **Le Bulle géré par ChatGPT
(branche `pathetico-monde`, page `/monde/`) ne change pas.** Bulle B vit sur la branche `bulle-b`, à l'adresse `/bulle-b/`, avec sa tuile au Menu perso.
Point de départ : dd4f8e5 (étiquette `bulle-chatgpt-2026-12-22`). Réglages, records, fantôme, sorties : partagés (même site), donc **ne jamais changer
leur format, le tracé, la résistance ni les rapports ici**. Publier : envoyer la branche, puis `gh workflow run pathetico.yml --ref main`.

## Étape 1 : la fluidité (22/12, essai de Kiki attendu)
Même image, moins de travail : tout est dans `tilleuls19/blocs.js` (`?blocs=0` : comme avant), avec quelques appels d'une ligne ailleurs.
- **Le sol du petit col en 8 blocs** au lieu de 280 morceaux (`souderSol`), rangés par carreaux de 32 m ; un ordre par bloc avec la liste des carreaux
  vus (`WEBGL_multi_draw`, sinon les mêmes ordres à la suite) ; la liste sert tant que la caméra n'a pas avancé de 2 m ni tourné de 3°.
- **Les arbres** (`feuillage`, `enBloc`) : on ne dessine que ceux qu'on voit ; leur carte est découpée autour du dessin (42 % de la surface gardée) et
  rangée du plus proche au plus lointain (`?cartes=0`).
- **Le coureur et son vélo** : coins identiques partagés (`resserrerCoureur`, −42 864 sommets, `?coins=0`) ; le vélo en 2 dessins au lieu de 23
  (`veloEnUn`, l'ami aussi, `?velo_un=0`). Le fantôme garde ses pièces.
- **Les places** (`majPlaces`) : plus rien n'est recalculé pour ce qui est caché (fantôme, ami, ancien vélo).

Mesuré sur le PC en 1920 × 1080, dix endroits, les deux versions en alternance : **8,5 → 5,7 ms par image (−33 %, de −27 à −44 % selon l'endroit)** ;
dessins 95-183 → 23-35 ; calcul du jeu processeur ralenti 4 fois : 21,5 → 11,7 ms. **Pas encore mesuré sur le vélo.**
Images comparées à 39 endroits et dans 8 situations (fantôme, ami à 7, 16 et 40 m, de face, de côté, tenue changée) : 33 points sur 2 millions changent
visiblement (110 au pire), tous au bord des feuillages ; en roulant tout le tour, rien ne manque au bord de l'écran.

**Le relevé de toute la sortie** : le rapport du vélo dit « Bulle B », les images par seconde, les retards et le temps de calcul, par bout de 50 m
(`mesurerTour`, `rapportFluide` ; `python riviere/outils/sorties.py` l'affiche).

Pièges : une matière créée après le chargement doit recevoir l'étalonnage et la marque du ciel tout de suite (`etalGAMateriau`, `stencilCiel`), sinon le ciel,
peint en dernier, la recouvre (le vélo de l'ami sortait blanc) ; `preparer_sols.cjs` cuit les sols d'après le code de la page.

**Montrer à Kiki : une page avant / après avec un trait à déplacer, à chaque étape** (22/12, sa demande ; il jugeait déjà comme ça avec ChatGPT) :
`outils/comparer/` (`fabriquer.py`), dix endroits du petit col, loupe, points qui changent, temps mesurés. Étape 1 : https://claude.ai/artifact/3L8NVKK8Pup511np8TmnKq

## Étape 2 : les bords nets et le sol de près (22/12, sur la branche `bulle-b-etape2` ; pas dans le jeu avant l'accord de Kiki)
Lisser toute l'image était trop cher (FXAA ~6 ms, MSAA +11 à +23 ms sur le vélo). On ne repeint que le bord des formes : `tilleuls19/lisse.js`
(mode d'emploi en tête du fichier), dessiné après le ciel (`dessinerLisse`, appelé par `dessiner`), envoyé à la carte graphique au chargement (`envoyerLisse`).
- **Un liseré d'un pixel, à moitié transparent**, autour des feuillages, troncs, glissières, bornes, panneaux, du bord de la route, des crêtes et du cycliste
  (`?lisse=0` sans ; `?lisse=feuilles,aretes,route,cretes,coureur` un par un).
- **Les filets noirs de la glissière** ne se coupent plus en pointillés au loin (`traitFin`, col20.js).
- **Le sol** : un grain dans le goudron, des hachures dans l'herbe (`detailSol`, une image de 512 × 512 lue une fois par point ; `?sol_net=0` sans,
  `?sol_force=goudron,herbe`). Il s'efface au loin et pâlit avec la vitesse (plein jusqu'à 13 km/h, un tiers dès 42) : sinon il pétille en descente.

Mesuré sur le PC, dix endroits : **Bulle 5,98 ms, Bulle B 4,26 ms par image (−29 % ; −33 % à l'étape 1)**. En roulant, part du sol qui saute d'une image
à l'autre : 1,7 → 2,4 % à 20 km/h, 2,4 → 2,5 % à 40 km/h. Tour entier sans erreur. **Pas encore mesuré sur le vélo.**

Pièges : un liseré doit pâlir avant la distance où on cesse de le dessiner (vraie distance, pas la profondeur : au bord de l'écran elles diffèrent) ;
trop de décalage vers la caméra le fait passer par-dessus l'herbe.

## Ensuite, une étape à la fois, avec des images avant / après
3. Les bords de la route : vrais fossés, talus, buissons et arbres proches.

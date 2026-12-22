# Bulle B : la version parallèle (22/12/2026)

**(22/12, soir) Bulle B est devenue un jeu à part : branche `bulle-b-jeu`, copie `.claude/worktrees/bulle-b-jeu`, notes dans son `CLAUDE.md` et son `PLAN.md`. Ce fichier ne sert plus que d'histoire.**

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
dessins 95-183 → 23-35 ; calcul du jeu processeur ralenti 4 fois : 21,5 → 11,7 ms. Sur le vélo : voir l'étape 2.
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
à l'autre : 1,7 → 2,4 % à 20 km/h, 2,4 → 2,5 % à 40 km/h. Tour entier sans erreur.

**Mesuré sur l'écran du vélo le 22/12** (`velo-ecran/tour.py`, un tour entier à 45 km/h, 1920 × 1080, photos contrôlées, un seul tour par version) :

| | Bulle | Bulle B, 1re version | Bulle B, crêtes corrigées |
|---|---|---|---|
| images par seconde (plafond ~29) | 29,0 | 29,0 | 29,1 |
| calcul du processeur par image (moyenne / 95 %) | 14,7 / 18,9 ms | 12,2 / 15,1 ms | 11,7 / 14,4 ms |
| carte graphique occupée sur le tour (à 800 MHz) | 80 % | 88 % | **72 %** |
| une image sans la limite de 30 (`effets.py`, 560-960 m) | 26,4 ms | 30,1 ms | **24,2 ms** |

**L'erreur trouvée** (`effets.py` : les effets éteints un par un sur la page chargée) : les crêtes coûtaient 6,7 ms. Les triangles de l'herbe regardent vers
le bas, à l'inverse du terrain ; « dessiner l'autre versant » repeignait donc toute l'herbe visible (1 178 183 points, 3 303 maintenant). Le sens est
mesuré au chargement (`lisserCretes`), le terrain n'est plus repassé (ses crêtes ne changeaient aucun point), et une crête ne se dessine que si ce qui est
derrière est au moins 1 % et 10 cm plus loin. Ce que coûte le reste, sur le vélo : tous les liserés 2,8 ms (dont feuilles ~1,3), grain du sol 1 à 3 ms
(son image est en deux canaux, `RG8` : sans `internalFormat`, three r128 la refuse et le sol devient sombre). Sans liserés ni grain : 20,2 ms.
Sur les 300 premiers mètres, carte graphique à égalité (75-79 % contre 78-79 %).
**Pas compris :** les images montrées en retard par l'écran varient d'un essai à l'autre dans les deux versions (Bulle 4,7 / 7,4 / 6,0 % ; Bulle B 2,8 / 2,6 /
9,7 %) alors que le jeu les calcule toutes à temps (0 % en retard dans la page). Ne pas en tirer de conclusion ; à chercher à part.
Contrôlé : tour entier (4 054 images roulées, pire écart 159 points), scintillement d'avant à 3 % près, tests tous verts.

Pièges : un liseré doit pâlir avant la distance où on cesse de le dessiner (vraie distance, pas la profondeur : au bord de l'écran elles diffèrent) ;
trop de décalage vers la caméra le fait passer par-dessus l'herbe.

## Étape 3 : le décor de base et les bords de la route (22/12, chantiers 2 et 3 ensemble, carte blanche de Kiki ; branche `bulle-b-etape2`, pas en ligne avant son accord)
Après sa sortie de midi : buissons qui « flottent », branche de sapin en travers de la route et pixelisée ; « peaufiner le décor de base », ni maisons, ni animaux, ni décoration inutile.
**Premier essai refusé (le sol en trois aplats francs)** : « des taches immondes », « la même couleur pour l'ombre, le dénivelé et le fossé, on ne comprend pas », « l'ombre du cycliste est
horrible » ; les volumes en dégradés d'avant étaient plus cohérents. **Règles gardées : une pente douce se dit par un dégradé, jamais par une tache ; une couleur = une seule chose ;
pas d'ombre dessinée du cycliste ; montrer trois endroits avant de refaire tout le col.** Le mélange, montré le 22/12 (« c'est bien mieux »), puis les
ombres douces (« je préfère les anciennes ombres, plus réalistes, plus floues, plus dégradées », avis attendu) :
- **Le sol** (`tilleuls19/sol_bd.js`, mode d'emploi en tête) : le relief peint en dégradés comme dans Bulle, mais une pente à l'ombre reste verte (elle virait au bleu pétrole). L'ombre
  d'un arbre est douce, plus floue en s'éloignant du pied (`douce`), et une forêt serrée fait une pénombre, route comprise (`penombreBD`) ; un vert foncé à elle (`SOL_BD.ombre`).
  Une image de 1 024 × 1 024 (un point = 50 cm) : la couleur, et la force de l'ombre.
- **Fossés et talus** (`profilBord`, col20.js) : un fossé côté montagne seulement, rien en plaine ni côté vide, de la couleur de l'herbe : on le voit à son creux (`ZONE.coupeBord`).
  Grille du sol fine jusqu'à 7 m du bord (`zone_mailles.js`).
- **Les objets se posent sur le sol vraiment dessiné** (`solY`, relevé sur les triangles) : `hauteur()` s'en écartait jusqu'à 30 cm. Buissons : 32 cm d'écart au plus avant, 8 maintenant.
  Buissons en haies courtes en haut du talus (20 au lieu de 38 épars), fougères au pied des sapins, touffes sur les lèvres du fossé. Cailloux isolés retirés, deux éboulis gardés, plus bas.
- **Aucune branche sur la route** (`eloignerArbres`) : rameaux de sapin à 2 m du bord au moins, cime des autres à 60 cm ; 34 arbres étaient trop près. Feuillages en trois tons tranchés au
  pixel (`plancheBD`) : nets même en très gros ; ils se fondent de 30 à 100 m, sinon la forêt au loin pétille.
- **Sous le vélo** : la petite tache d'avant (`tacheCoureur`), pour l'ami aussi.
- **Le cycliste ne s'envole plus** après un gel (`monture.js`, `S.ecoule`).

Mesuré sur le PC (six endroits) : 1 à 9 % de calcul par image en moins que la version en ligne. Chargement du premier essai : +0,4 s ; pas remesuré avec le mélange.
**Pas encore mesuré sur l'écran du vélo, à deux cyclistes.**
Pièges : la clé du niveau cuit contient la version de la page : toute nouvelle fabrication demande de refaire `sols/`, sinon le chargement recalcule tout (deux fois plus long). Un réglage
d'essai qui ne change pas le sol doit être dans `OPTIONS_SANS_MONDE`. Un texte de shader qui finit par `#endif` doit finir par un retour à la ligne.

## Ensuite
Le plan par chantiers (« Bulle B : chantier N ») : `BULLE-B-PLAN.md`, à lire d'abord.

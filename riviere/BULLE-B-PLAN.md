# Bulle B : le plan par chantiers (22/12/2026, demandé par Kiki)

**(22/12, soir) Bulle B est devenue un jeu à part : branche `bulle-b-jeu`, copie `.claude/worktrees/bulle-b-jeu`, notes dans son `CLAUDE.md` et son `PLAN.md`. Ce fichier ne sert plus que d'histoire.**

Kiki ouvre une nouvelle conversation par chantier et écrit : « Bulle B : chantier N ». **Lire ce fichier en entier, puis `BULLE-B.md`** (état, réglages, pièges),
proposer le plan court du chantier en quelques lignes, attendre son accord, faire, montrer, et noter l'état ici à la fin.
Page illustrée du plan, pour Kiki : https://claude.ai/artifact/R9REJwi4bvyfNrupQew9mR

## La vision
Une bande dessinée qu'on pédale. Le petit col, une montée courte et dure (1,55 km, +54 m, 8,9 % au plus), qu'on a envie de refaire demain, et qui laisse une trace.
Avis donné à Kiki (notes de l'audit du 21/12) : lien avec le vélo 8/10, image 7/10, **jeu 3/10**. L'effort est allé dans l'image ; ce qui manque le plus,
c'est une raison de repartir et un moment fort à l'arrivée (chantiers 4 et 5).

## Les règles de tous les chantiers
- **Bulle B = le petit col, rien d'autre.** Ne jamais parler à Kiki des autres circuits ni des tests du rameur ou des villes.
- Travail dans `.claude/worktrees/bulle-b`, une branche par chantier (`bulle-b-<nom>`), fusionnée dans `bulle-b` puis publiée **seulement après son accord**.
  Ne toucher ni à `pathetico-monde` ni à `/monde/` (la version de ChatGPT). **Le cycliste est chez ChatGPT** (atelier 21.1) : ne pas le refaire.
- Partagés avec l'autre version, donc intouchables : tracé, résistance, rapports, format des réglages, records, fantôme et sorties. Une donnée nouvelle = une clé nouvelle.
- Budget : aux dix endroits de `duel.py`, **jamais plus lent que Bulle** (5,98 ms par image en moyenne sur le PC ; Bulle B est à 4,26 après l'étape 2).
- Montrer : la page avant / après avec le trait (`outils/comparer/`), et pour un écran, un croquis avant de coder.
- Ses goûts : net, sobre, rien qui clignote, rien au hasard, jamais d'objet grossier, de vrais chiffres, bruitages sans musique, enlever l'inutile.
- Sur l'écran du vélo : demander « vélo libre ? », tout refermer ensuite. Un seul chantier à la fois (ils touchent les mêmes fichiers).
- Données de ses sorties : `python riviere/outils/sorties.py 6 --detail`. Jamais dans ce dépôt public.

## Les chantiers, dans l'ordre conseillé
| N | Chantier | Sujet | Taille | État |
|---|---|---|---|---|
| 1 | Le vrai essai sur ton vélo | jouabilité | court | fait le 22/12 : résistance et 16 rapports validés par Kiki (« très, très bien »), netteté à garder |
| 2 | Un seul coup de crayon | graphisme | court | fait le 22/12, à montrer à Kiki (`BULLE-B.md`, étape 3) |
| 3 | Les bords de la route | graphisme | long | fossés, talus, haies, arbres : faits le 22/12, à montrer ; murets, bornes et barrières seulement là où ils servent (Kiki) |
| 4 | La montée comme un défi | jouabilité | moyen | |
| 5 | La planche de BD à l'arrivée | jouabilité, interface | moyen | |
| 6 | L'écran de course et le menu | interface | moyen | |
| 7 | Les sensations dans les jambes | jouabilité | court | après une dizaine de sorties |
| 8 | Des lieux dont on se souvient | graphisme | long | |
| 9 | Le son | ambiance | court | |
| 10 | Un monde vivant | graphisme, ambiance | moyen | |
| 11 | Rouler à deux | jouabilité | moyen | avec l'ami |

**1. Le vrai essai sur ton vélo.** Deux parties (Kiki, 22/12 : « tu peux le faire directement toi-même », il a raison pour la première).
*a) Claude seul, vélo libre, ~5 min, rien à publier :* la page `bulle-b-etape2` servie par le PC à l'écran du vélo (adb), un tour entier sans pédaler, câble et ventilateur
coupés : images par seconde, retards et temps de calcul par bout de 50 m, Bulle contre Bulle B. Tout refermer ensuite. Ce chiffre donne la vraie marge pour les chantiers 2 et 3.
L'outil : `velo-ecran/tour.py` (mode d'emploi en tête). 1er essai du 22/12 à JETER, ne citer aucun de ses chiffres : le toucher « plein écran » avait ouvert le vestiaire,
dont l'image 3D tournait par-dessus le jeu, et Bulle B avait baissé sa finesse à 1600 × 900. Corrigé (plus de toucher, 1080 forcé, refus si un autre écran est ouvert), vérifié sur PC,
refait le 22/12 et corrigé dans la foulée (les crêtes repeignaient toute l'herbe) : 29,1 images/s, carte graphique 72 % contre 80 pour Bulle : chiffres dans `BULLE-B.md`.
Mis en ligne le 22/12 avec son accord. Marge pour les chantiers 2, 3, 8, 10 : ~2 ms par rapport à Bulle, ~5 ms avant la limite à froid ; mesurer chaque ajout avec
`velo-ecran/effets.py`. `court.py` (worktree pathetico-monde) fait le même toucher : ses mesures d'après le menu du 16/12 sont à vérifier.
*b) Kiki, à sa prochaine sortie normale, rien de spécial à faire :* la résistance et les 16 rapports ne se jugent qu'en pédalant (jamais roulés : dernière sortie le 21/12 à
18 h 53, avant leur mise en ligne). Le rapport part tout seul ; le relire avec `sorties.py`. Seul le chantier 7 en dépend.
Vérifier aussi qu'une fabrication ratée de Bulle B ne passe pas inaperçue dans `pathetico.yml`.

*c) Deux petites choses vues le 22/12 (la première est corrigée, branche `bulle-b-etape2`) :*
- **Le cycliste s'envole après un gel de l'image** (plus de ~0,25 s, en montée ; vu sur PC en habillant l'ami en pleine course, 8 m de haut). `riviere/moteur/monture.js`, l. 50 :
  la position avance du vrai temps écoulé, mais `vSol` divise par un temps borné à 0,05 s, donc la route semble bondir. Diviser par le vrai temps écoulé. Le défaut est aussi dans
  Bulle. Pire gel mesuré sur le vélo : 0,15 s (rien ne se voit). Contrôle : hauteur du cycliste au-dessus de la route pendant `habillerAmi`.
- **Les images montrées en retard** par l'écran (3 à 10 % selon l'essai, dans les deux versions) : cause inconnue.

**2. Un seul coup de crayon.** Aujourd'hui deux dessins dans la même image : arbres et cycliste en aplats au bord net, sol en dégradés avec des ombres floues.
Essai : ombres portées à bord net, prairies et versants en deux ou trois tons francs, même trait, même lumière. Le sol du petit col est peint par `peindreCol20`
(1 point = 50 cm, `uChemins18`) et `CUIT_FS`. Deux ou trois versions sur la page au trait ; Kiki choisit. À faire avant le 3, pour ne pas dessiner deux fois.
Attention : le pastel doux vient d'un choix fait avec ChatGPT (20J à 20N) ; garder le doux si Kiki le préfère.
**Tranché par Kiki (22/12) : non aux aplats pour le sol** (« des taches immondes », une même couleur pour l'ombre, la pente et le fossé). Les collines restent en dégradés ;
les ombres des arbres aussi sont douces ; pas d'ombre dessinée du cycliste. Montré, avis attendu (`BULLE-B.md`, étape 3).

**3. Les bords de la route.** 1 070 m sur 1 552 sans arbre à moins de 13 m (trous : 100-290, 310-450, 560-840, 1140-1290, 1410-1500 m) ; fossés presque invisibles.
Vrai fossé creusé, talus, murets de pierre sèche, buissons, rochers, arbres au-dessus de la route, piquets : ce qui défile près donne la vitesse. Par règles, pas à la main.
Garder des ouvertures sur la vue. Budget : les dessins comptent, pas les triangles (tout dans les blocs de `blocs.js`).

**4. La montée comme un défi.** Aujourd'hui : un fantôme sans l'écart affiché, un record du tour, rien d'autre. Couper le col en trois ou quatre morceaux aux noms des
lieux ; à chaque passage, l'écart avec son fantôme ; avant de partir, un but choisi d'après SES dernières sorties (jamais un seuil fixe) : battre un morceau, tenir une
cadence, monter régulier ; après la montée, la descente pour souffler. L'historique vient des sorties déjà enregistrées.
Le vestiaire est tout ouvert : proposer quelques maillots à gagner en plus, sans rien refermer. Tests de calcul sans navigateur.

**5. La planche de BD à l'arrivée.** L'écran de fin est le plus faible du jeu : bandes noires, ancienne police, plan vide. Le remplacer par une page de BD composée
avec 4 ou 5 vrais moments de la sortie (départ, plus gros effort, sommet, vitesse maxi, ligne), ses chiffres, un titre ; gardée dans un album au menu.
Les images sont redessinées par le jeu à la fin (`film.js` sait déjà rejouer un moment), en petite taille, gardées sur l'appareil. C'est l'idée signature.

**6. L'écran de course et le menu.** En course : Arial, chiffres partout, la vitesse en plus gros alors qu'en côte on regarde ses watts, sa cadence et son écart.
Même lettrage que le menu, trois chiffres lisibles à un mètre en plein effort, le reste sur demande. Au menu : l'image du petit col montre un village qui n'existe
pas dans le jeu ; « Les huit paysages » est abandonné ; la case « Tes sorties » peut montrer les progrès sur le col et l'album. Croquis d'abord.

**7. Les sensations dans les jambes.** Après une dizaine de sorties avec la nouvelle résistance : la régler d'après ses relevés (accepté par Kiki le 21/12), en
prévenant qu'elle est partagée avec l'autre version. Et ce que l'œil ajoute aux jambes : caméra qui se resserre quand ça monte dur, danseuse au bon moment,
bascule au sommet, vraie sensation de vitesse et de freinage dans la descente. Dire quand le frein du vélo est au maximum.

**8. Des lieux dont on se souvient.** Quatre noms (La vallée, L'épingle de l'est, Le dernier lacet, La descente), mais rien à y voir. Un repère fort par morceau :
le hameau du départ (celui de l'image du menu), un vieux chêne à l'épingle, un sommet qui se mérite (table d'orientation, vue ouverte), une chapelle ou une fontaine
en bas. Peu d'objets, très soignés. Images cibles de ChatGPT, une par lieu, validées par Kiki avant de construire.

**9. Le son.** À vélo, le jeu est muet (il n'a de bruitages que pour l'eau et la rame). Pneus sur la route, chaîne, déclic du rapport, vent qui monte dans la descente,
oiseaux dans la sapinière, cloche au sommet. Doux, jamais de musique, coupable d'une touche, et muet d'office quand une vidéo tourne.

**10. Un monde vivant.** Rien ne bouge à part le cycliste. Quelques présences rares et bien placées (rapace, vaches qui lèvent la tête, un promeneur, un cycliste qu'on
double), un peu de vent dans les branches, et la même montée à une autre heure ou une autre saison. D'abord un essai pour savoir ce que coûte une autre lumière.

**11. Rouler à deux.** Techniquement prêt, jamais essayé en vrai. Il manque une arrivée et un résultat ; l'écart ne compte pas les tours (`ami.js`, `ecart`) ;
rien n'équilibre deux niveaux différents. Partir d'une vraie sortie avec l'ami (Tacx Flow).

**Règle de Kiki (22/12) : le décor se règle avec DEUX cyclistes à l'écran.** Le décor est encore très vide, il faut l'enrichir, mais il y aura souvent deux vélos à l'image : toute
mesure de fluidité se fait donc à deux, au plus près (3 m devant). `velo-ecran/tour.py` et `effets.py` le font par défaut (le vrai ami du jeu ; `--seul` pour comparer). Les chiffres
du 22/12 sont à un seul cycliste : **avant d'ajouter du décor, refaire la mesure à deux**, c'est elle qui donne la vraie marge.

## Ce que je ne ferais pas maintenant
Un deuxième circuit (`col20.js` est posé à la main : il faudrait tout refaire), chercher plus de 30 images par seconde (l'écran du vélo plafonne là),
un rendu plus réaliste, des effets sur toute l'image.

## Le point d'étape, après le chantier 5
Comparer les deux versions et n'en garder qu'une. Deux Bulle qui avancent chacun de leur côté, c'est du travail fait deux fois.

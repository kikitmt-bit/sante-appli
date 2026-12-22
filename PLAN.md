# Bulle B : la suite

Kiki écrit « Bulle B : chantier N ». Un seul chantier à la fois : plan court, son accord, faire, montrer, noter ici.
Avis donné à Kiki (21-22/12) : lien avec le vélo 8/10, image 7/10, **jeu 3/10** : il manque surtout une raison de repartir et un moment fort à l'arrivée.

| N | Chantier | État |
|---|---|---|
| 1 | Le vrai essai sur le vélo : résistance et rapports | validé le 22/12 |
| 2 | Le décor de base, les bords de la route | fait le 22/12 (« bien mieux »), en ligne le 22/12 au soir ; le 22/12 au soir : nouvelles silhouettes d'arbres, plaine vallonnée, buissons en pente, barrière sans trait noir (en ligne le 22/12 au soir) |
| 2 bis | Le nouveau circuit : ponts, carrefours, petite boucle | fait le 22/12 au soir (ci-dessous), en ligne le 22/12 au soir |
| 3 | Un jeu indépendant et léger | fait, en ligne et mesuré sur l'écran du vélo le 22/12 au soir ; la correction des images en retard (ci-dessous) est en ligne depuis le 22/12 au soir |
| 4 | La montée comme un défi : le col en 3 ou 4 morceaux, l'écart avec le fantôme, un but tiré de ses dernières sorties (jamais un seuil fixe) | |
| 5 | La planche de BD à l'arrivée : 4 ou 5 vrais moments, ses chiffres, un album au menu | |
| 6 | L'écran de course : trois chiffres lisibles à un mètre, les watts et l'écart plutôt que la vitesse en côte | les annonces, la fin et les options ont le lettrage du menu ; reste l'écran de course (Arial) |
| 7 | Les sensations : après une dizaine de sorties, régler d'après les relevés ; caméra et danseuse au bon moment | |
| 8 | Des lieux dont on se souvient : un repère fort par morceau, images cibles validées d'abord | |
| 9 | Le son : pneus, chaîne, déclic, vent, cloche au sommet ; jamais de musique, coupable | |
| 10 | Un monde vivant | |
| 11 | Rouler à deux, avec l'ami | en ligne, pas encore essayé pour de vrai |

## Les règles du moment (Kiki, 22/12 au soir)
On arrête le code et la fluidité. On améliore le jeu par sa route et sa DA, **pas encore par le décor** : ni cabane, ni joli bâtiment. Ordre : le fantôme (fait), la base du paysage
validée une dernière fois (montagnes, bas-côtés, herbe, buissons, arbres, diversité), la route qui passe sur elle-même. Aucune porte fermée sur les arbres (3D ou 2D).

## Le nouveau petit col (22/12 au soir)
Accord de Kiki : changer le circuit, records et fantôme à zéro, un pont, une petite boucle plate en bas, des routes qui continuent sans nous, de nouvelles silhouettes d'arbres, du relief dans la plaine.
Le tour : la grande route de la vallée (pointillés, vallons) ; à droite au panneau « Le Petit Col » ; la montée ; **le lacet noué** (on passe sous un pont à trois arches, on tourne, on repasse dessus 9 m plus
haut) ; le balcon et sa barrière ; l'épingle des bois, où un chemin continue dans la forêt ; sous le mont ; **le col** (la route des crêtes continue tout droit, on tourne à droite devant le volcan) ; la descente ;
un pont au-dessus de la route de la vallée ; **la petite boucle** autour d'un grand chêne ; le stop, et on repasse sous le pont. 2 328 m, +68 m, 6 à 9 % en montée, −9 % au plus raide en descente.
Le décor est entièrement refabriqué par `atelier/` (avant : relu depuis l'ancienne version). Plus riche et plus léger : 135 000 triangles par image en moyenne au lieu de 169 000, 30 dessins au lieu de 33.
**Pas encore mesuré sur l'écran du vélo.**

## Le cycliste : l'audit (22/12 au soir ; Kiki aime le trait fin et a demandé l'audit AVANT toute modif : ne rien changer sans son accord)
Bon, à garder : la posture de côté, les gestes, le volcan dans le dos, le vélo orange, le casque et les chaussettes clairs. Pas de nouveau personnage, pas de vrai réalisme.
À la taille du jeu (300 pixels de haut), ce qui se voit, dans l'ordre : la couleur du maillot, les épaules, le trait. Le visage ne se voit pas. Essais faits sur une copie, rien dans le jeu :
1. **Le dessin** (`code/cycliste/matieres.js`) : trait 1,15 pixel au lieu de 2 (liseré 2,1 au lieu de 2,95), encre (.13, .19, .25) ; `smoothstep(.06, .42, vJour)` ; ombre teintée par le ciel et l'herbe,
   `color * mix(vec3(.6, .7, .62), vec3(.72, .77, .9), ciel)` ; couleurs à 60 % vers `etalonner`.
2. **Le corps** (`coureur/figurine.js`, `habiller`) : l'épaule est une boule posée à côté du torse. Un trapèze (sphère étirée de (±.085, 1.468) jusqu'à l'épaule, rayon .062, os `clavicle`) et un deltoïde plus long
   (.060, .092, .058, descendu à .034) la relient au dos : l'effet poupée disparaît. Mollet `G[2]` .073 / .084, cheville .032, 12 côtés au lieu de 8. +2 300 triangles.
3. **La nuque et le casque** : casque trop haut (bande de front devant, bande de peau derrière). Changer `BORD.route` ne suffit pas, c'est `couvreChef` qui place la coque. Cheveux plus bas dans la nuque.
4. **Les couleurs par défaut** : maillot bleu nuit et cuissard presque noir sur une route grise. Essayé : #2B7F9A et #22405E.
5. **Le visage**, en dernier : seulement pour le film et le vestiaire.
6. **Le mouvement** : épaules et bassin qui vivent davantage en montée, à juger en roulant.

## Chantier 3 : ce qui a été fait (22/12)
Mesuré sur le PC (processeur ralenti deux fois, 1920 × 1080, deux cyclistes, les deux versions en alternance) :

| | avant | maintenant |
|---|---|---|
| page | 2 906 Ko | 325 Ko |
| tout ce qui est chargé, compressé | 7,1 Mo | 5,0 Mo |
| prêt à rouler | 20 à 22 s | 4 à 5 s |
| mémoire | 204 à 245 Mo | 47 à 50 Mo |
| calcul du jeu par image | 3,0 à 3,4 ms | 1,7 à 3,1 ms |

L'image est la même (0,00 à 0,06 % de points différents en réglages du vélo), sauf ce qui a été corrigé : le fantôme roule sur la route (il était dans l'herbe), départ
doux sur un Tacx (il bondissait à 12 km/h), film sans plans vides, annonces, fin et options avec le lettrage du menu, le menu montre la vraie route. Ces deux premiers défauts existent aussi dans Bulle.
Pas repris : le second circuit, les raretés du ciel (avion, montgolfière).

Mesuré sur l'écran du vélo (`outils/velo/tour.py`), un tour entier à deux cyclistes, 1920 × 1080, 45 km/h :

| | avant | maintenant |
|---|---|---|
| prêt à rouler | 38 s | 8 s (17 s la toute première fois) |
| images par seconde | 29,1 | 29,1 |
| carte graphique, moyenne | 77 % | 67 à 69 % |
| images montrées en retard par l'écran | 1,2 % | 7,4 %, puis 1,9 % après correction (1,1 % seul) |

**Les images en retard** : le calcul allégé finissait pile à l'instant où l'écran prend l'image, tantôt avant, tantôt après. L'image se fait maintenant juste après l'appel de
l'écran (`horsAppel`, `uneImage` de `code/course/jeu.js`, écran du vélo seulement) : livrée toujours au même moment. Essayé pour rien : figer ou cacher les chiffres, envoyer
le travail en deux fois, trier les arbres d'avance. Les chiffres internes de la page ne voient pas ce défaut (0,0 % de retard) : regarder `ecran_tard_pct` et `en_trames`.

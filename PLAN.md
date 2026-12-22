# Bulle B : la suite

Kiki écrit « Bulle B : chantier N ». Un seul chantier à la fois : plan court, son accord, faire, montrer, noter ici.
Avis donné à Kiki (21-22/12) : lien avec le vélo 8/10, image 7/10, **jeu 3/10** : il manque surtout une raison de repartir et un moment fort à l'arrivée.

| N | Chantier | État |
|---|---|---|
| 1 | Le vrai essai sur le vélo : résistance et rapports | validé le 22/12 |
| 2 | Le décor de base, les bords de la route | fait le 22/12 (« bien mieux »), en ligne le 22/12 au soir ; reste le ménage : fleurs, rangée de rochers, buissons, touffes, et des collines dans la plaine, sur un seul tronçon à montrer d'abord |
| 3 | Un jeu indépendant et léger | fait, en ligne et mesuré sur l'écran du vélo le 22/12 au soir ; la correction des images en retard (ci-dessous) attend l'accord de Kiki pour être en ligne |
| 4 | La montée comme un défi : le col en 3 ou 4 morceaux, l'écart avec le fantôme, un but tiré de ses dernières sorties (jamais un seuil fixe) | |
| 5 | La planche de BD à l'arrivée : 4 ou 5 vrais moments, ses chiffres, un album au menu | |
| 6 | L'écran de course : trois chiffres lisibles à un mètre, les watts et l'écart plutôt que la vitesse en côte | les annonces, la fin et les options ont le lettrage du menu ; reste l'écran de course (Arial) |
| 7 | Les sensations : après une dizaine de sorties, régler d'après les relevés ; caméra et danseuse au bon moment | |
| 8 | Des lieux dont on se souvient : un repère fort par morceau, images cibles validées d'abord | |
| 9 | Le son : pneus, chaîne, déclic, vent, cloche au sommet ; jamais de musique, coupable | |
| 10 | Un monde vivant | |
| 11 | Rouler à deux, avec l'ami | en ligne, pas encore essayé pour de vrai |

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

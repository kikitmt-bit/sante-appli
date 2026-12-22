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

## Le cycliste : on ne change rien pour l'instant (Kiki, 22/12 au soir)
Essayés et mis de côté, chacun sur sa branche locale : le trait fin, l'ombre douce, les épaules et les mollets repris (`bulle-b-cycliste` ; Kiki les trouvait mieux, à lui redemander) ; les visages
(`bulle-b-visage` : refusés ; « une tête en V, un cou tout petit » de dos). La prochaine fois : les visages TÊTE NUE, sans casque ni lunettes, et avec SA tenue (cheveux bruns, sans casque, maillot jaune uni,
cuissard noir, vélo blanc), de dos d'abord ; garder la forme de tête et le cou d'aujourd'hui.
À corriger alors : la sangle de serrage du casque fait le tour par l'intérieur de la tête et ressort sur les joues (réparé sur `bulle-b-cycliste`).

## La revue des 14 drapeaux du 22/12 (rien de corrigé, accord de Kiki attendu)
Les captures : dépôt privé, `data/riviere/signalements/20261222-*.json`. Page « Bulle B : tes quatorze drapeaux ».
- **5 (m 620) et 8 (m 1134), sûrs** : bosses de 50 à 70 cm au bord de la route. Deux lignes mises bout à bout (le lacet coupé à `milieu`, `R` collée sur `C`) : `fondu` de relief.py arrondit le raccord comme
  un carrefour. Ne pas arrondir entre deux lignes qui se prolongent ; ajouter à `niveau.py` un contrôle de la largeur, mètre par mètre (aucun saut de plus de 35 cm hors carrefour).
- **1 (m 78)** : buissons = une carte plate au pied coupé droit. **6 (m 889), 11 (m 2058)** : chemins de terre flous, orange ou brun-vert selon le pré. **2 (m 220), 12 (m 2153)** : « cédez le passage » de trois
  petits traits ; au 12, le cycliste coupe aussi la ligne de la grande route. **13 (m 2245)** : pied du pont brun et flou, gros plis sombres.
- **Probables** : 3 (m 379) la route au loin réduite à un fil ; 9 (m 1171) la route coupée net sur l'horizon ; 10 (m 1409) la glissière, une grosse barre avec peu de poteaux.
- **À lui demander** : 4 (m 513) le pont aux trois arches ; 7 (m 957) la montée ; 14 (m 15) l'arrivée, sans aucune ligne au sol.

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

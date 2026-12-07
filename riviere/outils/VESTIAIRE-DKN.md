# Ton coureur · relevé du lot 1A

La tuile « Ton coureur » du menu vélo appelle `ouvrirVestiaire()` dans `riviere/jeu/vestiaire.js`. Le parcours mesuré comprend le vrai menu, le podium Three.js, le modèle du grimpeur et les modèles du lot 1B.

## Test commun avec les dernières selles et le nouveau menu

Référence finale `360d6ba28e5751d0090f82db7d039c414fe41b87`, suivie du même essai avec le lot 1A. Même fenêtre Edge, même circuit et mode léger, 463 × 262 pixels de rendu et MSAA 4×. Le scénario ouvre le vestiaire depuis le menu pendant la construction du circuit. Les temps de choix s'arrêtent à la première soumission WebGL montrant le bon modèle.

| Épreuve PC | Main | Avec 1A |
| --- | ---: | ---: |
| Première image manipulable | 621 ms | 371 ms |
| Animation seule, FPS / intervalle p95 | 8,1 / 306 ms | 30,3 / 34,6 ms |
| Rotation simulée, FPS / intervalle p95 | 5,8 / 295 ms | 30,0 / 34,1 ms |
| Intervalles > 50 ms en 2,1 s, auto / rotation | 13 / 12 | 0 / 0 |
| Couleur de coiffe, médiane | 400 ms | 228 ms |
| Haut, médiane | 391 ms | 217 ms |
| Cadre, médiane | 428 ms | 273 ms |
| Dix réouvertures, médiane | 490 ms | 6 ms |

Délais corrigés en ms pour les couleurs (274, 216, 228), les hauts (217, 212, 218) et les cadres (336, 279, 267, 280, 261, 263). Cinq des six choix de tenue passent sous 250 ms sur cette série. Après interruption d'un changement de cadre, la première réouverture prend 266 ms et les neuf suivantes entre 5 et 9 ms.

La rafale demande un BMX et un costume. Trois constructions sur main donnent un cadre route, une construction avec 1A donne le BMX attendu. Le changement suivant, vers le cadre ville, est conservé malgré la fermeture en plein chargement, aux dix réouvertures et au départ en sortie. La cadence simulée fait partir le coureur au premier coup de pédale et les deux événements de guidon font passer le rapport de 4 à 5 puis de 5 à 4.

Sur six changements de cadre, les compteurs du renderer passent de 43 à 143 géométries et de 2 à 7 textures sur main. Avec 1A, les géométries suivent le cadre (22, 24, 25, 24, 22, 25), avec une seule texture. L'habillage synchrone prend encore 199 à 257 ms sur la version corrigée.

À pose et caméra fixes, l'empreinte de l'image complète vaut `695b751a` avant et après. Sur la branche, le dessin synchronisé prend 12,3 ms en médiane à la qualité retenue, 2,4 ms à demi-résolution avec MSAA et 2,9 ms à pleine résolution sans MSAA. Dans un habillage de 223 ms, la soudure des sommets en prend 131.

**Contrôle avec le circuit entièrement prêt avant d'ouvrir.** Sur ce PC, main tourne alors déjà à 60 FPS en rotation (p95 de 18,2 ms). La branche tourne au plafond du mode léger, 30 FPS (p95 de 33,7 ms). Aucun des deux parcours ne dépasse 50 ms pendant la rotation. Ce contrôle situe les fortes saccades reproduites sur PC pendant la préparation du circuit. L'ouverture passe de 533 à 525 ms dans ce cas. Les médianes avant/après sont de 257/228 ms pour la couleur, 240/220 ms pour le haut et 250/284 ms pour le cadre. Le gain sur le cadre dépend donc de l'état de la route à l'ouverture.

## Première référence conservée sur PC (`0d12082`)

Edge Windows, onglet au premier plan, circuit « La boucle des Quais », paramètres `?machine=velo&leger=1`, vitre WebGL de 461 × 285 pixels, ratio 1 et MSAA 4 échantillons. Page générée avec les dépendances disponibles localement et un compte d'essai. Ouverture dès que le coureur est prêt, pendant la préparation du circuit. Une série par version. Les intervalles sont mesurés à la fin des appels de rendu de la vitrine. Les délais vont du clic à la soumission de la première image contenant la bonne tenue et le bon cadre. La présentation physique par la dalle reste à mesurer.

| Épreuve | Référence | Avec 1A |
| --- | ---: | ---: |
| Première ouverture, première image manipulable | 753 ms | 517 ms |
| Animation seule, FPS / intervalle p95 / maximum | 7,8 / 311 ms / 311 ms | 30,1 / 34,5 ms / 36,0 ms |
| Rotation simulée, FPS / intervalle p95 / maximum | 5,6 / 314 ms / 314 ms | 30,0 / 33,8 ms / 34,4 ms |
| Intervalles > 50 ms sur deux fenêtres de 2,1 s (auto / rotation) | 13 / 11 | 0 / 0 |
| Couleur, médiane (3 choix) | 403 ms | 250 ms |
| Haut, médiane (3 choix) | 392 ms | 235 ms |
| Cadre, médiane (6 choix) | 408 ms | 305 ms |
| Dix réouvertures, médiane | 558 ms | 9 ms |

Délais chauds individuels en ms, dans l'ordre des essais, arrondis à l'unité.

| Choix | Référence | Avec 1A |
| --- | --- | --- |
| Couleur de la coiffe | 478, 386, 403 | 287, 250, 232 |
| Haut | 392, 453, 374 | 280, 235, 228 |
| BMX, ville, route, ville, BMX, route | 418, 406, 419, 411, 402, 403 | 318, 290, 328, 308, 280, 302 |
| Réouvertures après fermeture en pleine construction | 696, 699, 575, 541, 581, 399, 393, 542, 950, 427 | 313, 7, 11, 23, 6, 10, 8, 10, 8, 6 |

Un second passage sur la branche finale avec le banc ci-joint donne 654 ms à l'ouverture, 30,2 et 30,0 FPS, zéro intervalle > 50 ms, zéro rendu du monde derrière le vestiaire et dix réouvertures correctes. Les médianes sont alors de 293 ms pour la couleur, 250 ms pour le haut et 334 ms pour le cadre. Le seuil de 250 ms reste à atteindre régulièrement.

## Ce qui occupait le temps

- Une fois prêt, le monde saute déjà son rendu derrière le menu. En revanche, si l'on ouvre le vestiaire tôt, le chantier de préparation du circuit continue à construire et à envoyer les objets au GPU. Le correctif suspend ce chantier à son prochain point de pause et le reprend à la fermeture. La vitrine utilise le même plafond de cadence que la sortie.
- Changer une couleur ou un vêtement appelle l'habillage. Changer un cadre construit aussi un équipage, puis l'habille. Sur la référence, cet habillage seul prend environ 204 à 353 ms. Un profil indépendant sur la version corrigée mesure 166 ms dans la soudure des sommets pour 304 ms d'habillage. Les changements rapides sont maintenant regroupés, le résultat d'un chargement dépassé est écarté et les réouvertures réutilisent le dernier équipage compatible.
- Avec un résultat de construction retardé de 100 ms pour reproduire la course, la série BMX → ville → BMX puis costume affichait costume + route. Avec le correctif, elle affiche costume + BMX, avec un seul équipage construit. Un changement vers ville suivi d'une fermeture pendant la construction donne bien ville + costume aux dix réouvertures.
- Sur les six cadres successifs, le compteur Three.js de géométries de la vitrine évoluait de 47 à 157 et celui des textures de 2 à 7. Après correction les nombres de géométries sont 24, 26, 27, 26, 24, 27, avec une texture tout au long de l'essai. Le contexte de la vitrine est libéré en partant en sortie. Ces compteurs portent sur les ressources vues par ce renderer.
- Un contrôle à pose fixe donne la même empreinte RGBA avant et après (`4ff127ac`). Sur la référence, un dessin synchronisé par lecture d'un pixel donnait en médiane 12,0 ms à pleine résolution avec MSAA, 8,5 ms à demi-résolution avec MSAA, et 3,6 ms à pleine résolution sans MSAA. Sur la version corrigée, les mêmes mesures donnent 8,7, 5,4 et 8,3 ms. Chaque variante compte 20 mesures après cinq échauffements. L'écart varie entre séries. Le correctif conserve le ratio de pixels et l'anticrénelage.
- Sur la route PC, les entrées série simulées traversent le gestionnaire câble du jeu. Le vélo reste arrêté à cadence nulle, démarre au premier événement de pédalage et passe de 4 à 5 puis revient à 4. L'équipage de route porte le costume et le cadre ville.

## Rejouer sur la DKN

Sur une page d'essai du serveur PC, utiliser la même version du banc sur le commit de référence puis sur la branche 1A. Choisir le même circuit, les mêmes dimensions et le même mode léger. Depuis la racine du dépôt, dans un onglet vélo neuf et au premier plan, lancer le banc assez tôt pour que le circuit soit encore en construction.

```sh
python velo-ecran/cdp.py fichier riviere/outils/banc_vestiaire.js "mesurerVestiaire()"
```

Sur une nouvelle page, répéter avec `mesurerVestiaire({circuitPret:true})` pour isoler le cas du monde entièrement préparé. Conserver les JSON des deux versions. Le banc essaie les contrôles du menu, lit l'état du modèle dessiné, compte les ressources et les rendus du monde pendant l'ouverture, puis restaure les préférences. Utiliser un onglet d'essai pour écarter toute écriture d'activité réelle.

La DKN n'était pas joignable en ADB lors du relevé. Restent à chronométrer sur sa dalle la première ouverture, les intervalles d'image en animation et sous le doigt, les blocages > 50 ms, les touches jusqu'au bon choix visible et les dix réouvertures. Pour inclure la latence du tactile et de la dalle, filmer le doigt et l'écran ensemble. Vérifier sur le vélo les contours des vêtements et accessoires, la fermeture pendant un chargement, le cadre et la tenue au départ, le premier coup de pédale et les deux boutons physiques du guidon.

Le poste restant pour le test commun avec le lot 1B est l'habillage synchrone, y compris lorsque seul le cadre change. Une optimisation localisée de la soudure dans le constructeur du maillage peut conserver l'interface actuelle. Comparer positions, couleurs, normales, poids et pose avant de l'intégrer.

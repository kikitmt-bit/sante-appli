# Le parcours japonais (chantier 15) : le plan

**État (24/12, 17 h 55) : étape 1 ACCEPTÉE par Kiki (« carte blanche, le plan a l'air très bien pensé »), sauf la lumière qui changeait dans le tunnel. Étape 2 en cours.**
Page montrée (privée) : https://claude.ai/artifact/U4jjNfjQXcK2mqPDaCqkGM : carte en relief, profil, 16 moments en croquis, trois questions.
Style à atteindre : `essai-japon/image-essai.jpg` du cerveau (validée par Kiki). Les croquis de la page ne jugent que la route et les points de vue.

## Ce que Kiki veut
- Un monde riche et détaillé, chaque plan soigné, une balade exceptionnelle de A à Z. Ne pas se presser.
- Assez court (15 à 20 min), un peu de dénivelé, une récompense en haut. **On roule à gauche.**
- Ses priorités (24/12, soir) : « des décors magnifiques, des détails partout, une diversité, des beaux lieux, des belles architectures, des belles routes ».
- Pas de personne ni d'animal ajoutés sans demander (les animaux = chantier 16, l'autre compte).
- Dépôt public : jamais d'image de la vidéo, de coordonnée GPS ni de donnée ici.

## Le tracé (en mètres depuis le départ)
5,2 km, 836 m au départ, 921 m au tunnel, 902 m à l'arrivée, +86 m, 7,7 % au plus raide, −7 % en descente. 18 min à 120 W, 15,5 à 150 W, 20,8 à 100 W (85 kg vélo compris).
La rive du premier lac, le vieux tunnel et le relief viennent de la vraie route ; le village est rapproché, la montée redessinée, le « hameau plat » d'après le tunnel supprimé.

| Mètre | Moment | Vu dans la vidéo | À construire |
|---|---|---|---|
| 0-200 | 1. La petite gare du lac | ajout | quai, hortensias, train rouge et crème qui part avec toi, entre route et lac |
| 265 | 2. Le passage à niveau | ajout | le train coupe la route et entre dans la montagne à droite ; la barrière se relève devant toi |
| 460-580 | la route file vers la grande montagne, tête dans les nuages | 19:30 | nuages devant elle |
| 601 | 3. Le vieux tunnel taillé dans la roche (48 m) | 21:50 | roche brute, fraîcheur, sortie sur le lac |
| 480-1180 | 4. L'ancienne route brun-rouge au ras de l'eau, érables, garde-corps noir | 21:20 | reflets, feuilles au-dessus de la route |
| 1215 | 5. La cabane du pêcheur sur pilotis | ajout | passerelle, barques |
| 1430-1660 | 6. Le passage dans les bambous | ajout | tiges hautes des deux côtés, rayures de soleil sur la route |
| 1939 | 7. Le pont rouge et les rizières pleines d'eau | ajout | terrasses, reflets du ciel |
| 2207-2567 | 8. Le village | 24:50, 26:10 | tuiles, murets, potagers, épicerie, abri de bus en tôle, miroir orange, fils |
| 2609-2888 | le vallon de thé (ajouté le 24/12 au soir) | ajout | des haies rondes qui suivent la route, dans le creux du lacet, et sur la grande pente au-dessus |
| 2742 | 9. Le virage au sol rouge (premier lacet) | 27:20 | mur de pierre, miroir |
| 3039 | 10. Le belvédère | ajout | trouée à droite : toits, rizières, tout le premier lac |
| 3238 | deuxième lacet, sous les cèdres | 28:10 | |
| 3419 | 11. **Le portail rouge = l'image validée** | 26:20 | lac et village en bas à GAUCHE, portail, escalier, hortensias à droite, sommet de la montagne dans l'axe ; replat jusqu'à 3687 |
| 3690-4030 | 12. La rampe aux lanternes (6 %, jusqu'à 7,7) | 30:40 pour les murs moussus | cèdres, lanternes de pierre |
| 4034-4199 | 13. Le tunnel orange (165 m) | 30:05 | lampes qui défilent |
| 4310 | 14. Le lac d'en haut, la montagne entière et son reflet | 32:00 | descente vers l'eau |
| 4856 | 15. La vieille maison à colombages, petit restaurant | 33:00 | lanternes allumées |
| 5203 | 16. L'arrivée au ponton, montagne en face, bandeau à damier | 35:20 | barques |

## Le fil conducteur
La grande montagne se fait attendre : dans les nuages au départ, son sommet au portail, entière à la sortie du tunnel. **Une seule lumière du départ à l'arrivée**, celle de l'image validée (Kiki, 24/12 : un ciel qui passe du bleu au doré en un tunnel de vingt secondes, « un peu abrupt »). Plus tard peut-être, une lumière qui avance très lentement sur toute la sortie : à lui proposer sur image, jamais d'office.

## Les points de vue déjà réglés (à garder en construisant)
- Le portail : la route y va vers le sud-ouest, l'œil est à ~896 m ; la branche du belvédère doit rester à 861-869 m et le sol entre les deux sous une ligne de −15 %, sinon le village et le lac disparaissent (premier tracé : le lac était derrière l'épaule).
- Le belvédère regarde à droite (est, sud-est), arbres écartés jusqu'au lac.
- Le lac est toujours à gauche au bord de l'eau : c'est pour ça que rouler à gauche est si agréable ici.

## Les fichiers de la maquette (hors dépôt)
`C:/Users/kikit/Documents/bulle-b-japon/` : `parcours.py` (tracé et profil), `terrain.py` (le sol, les deux lacs), `maquette.py` (objets, arbres), `web/maquette.js` (three.js), `rendu.py` + `vues.json` (les vues), `gouache.py` (l'air de croquis), `visi.py <mètre>` (la carte de ce qu'on voit), `donnees.py` et `page/` (la page). Copie des scripts dans le cerveau, `projets/bulle-b/japon/`.

## Les étapes
1. Tracé, profil, moments : **accepté le 24/12**.
2. Dans le vrai moteur, 400 m autour du portail (3230 à 3690) au plus près de l'image validée, en roulant à gauche ; capture à côté de l'image. Montrer à Kiki.
3. Le mesurer sur le vélo (« vélo libre ? » d'abord), avec deux cyclistes : 30 images/s, ~200 000 triangles au plus.
4. Le reste, morceau par morceau, dans l'ordre où il se voit le plus : village et rizières, sortie du tunnel et lac d'en haut, ancienne route et vieux tunnel, bambous, gare et train, rampe et tunnel, arrivée. Chaque morceau regardé tous les 10 m avant de passer au suivant.
5. Rouler à gauche partout (peloton, dépassements par la droite, caméra, panneaux, phare), réglage du circuit, les deux autres circuits inchangés.
6. Le son, l'image du menu, la mesure finale, puis la mise en ligne avec son accord.

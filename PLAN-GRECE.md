# L'île grecque : le plan du niveau

Décidé avec Kiki le 25/12 (« carte blanche », « privilégie la qualité », « un réel plaisir de rouler »). Branche `claude/elegant-ramanujan-e7dcpf`. **Rien n'est en ligne sans son accord.**

## L'idée
Une île blanche et bleue au-dessus de la mer, en fin d'après-midi. On part du petit port, au ras de l'eau, on monte la route en lacets, on traverse le village blanc,
on longe le bord de la falaise, et on finit en haut, au monastère, avec toute la balade à ses pieds. Du relief, un vrai passage en ville sans voiture (là-bas, les ruelles sont à pied), de la culture.

La base est vraie : le port d'Ammoudi, sa route en lacets, Oia et son chemin de crête (Santorin). Adaptée pour rouler : hauteurs aux trois quarts, virages élargis, arrivée inventée.
Sources : © les contributeurs d'OpenStreetMap, Overture Maps ; hauteurs « Terrain Tiles ». Rien n'est copié d'un film.

## Le parcours : 4,1 km, +151 m, environ 15 min, un seul sens
| Mètre | Lieu | Hauteur | Ce qu'on voit |
|---|---|---|---|
| 0 | le port | 2 m | quai de pierre, portes de couleur creusées dans la falaise rouge, tavernes, barques, îlot à la chapelle |
| 200 | la route de la falaise | 3 m | la mer à gauche, la roche rouge à droite, maisons troglodytes, murets blancs |
| 620 | 1er lacet | 28 m | le port vu d'en haut |
| 850 | 2e lacet | 45 m | figuiers de barbarie, agaves, herbe dorée |
| 1100 | 3e lacet | 59 m | les moulins sur la crête |
| 1250 | on entre dans le village | 69 m | la route continue, nous prenons la ruelle à droite |
| 1400 | les moulins | 75 m | deux moulins blancs, ailes de bois |
| 1540 | la place du couchant | 81 m | terrasse au bout du village, vue sur la mer et le port |
| 1770 | la place de l'église | 91 m | grande coupole bleue, clocher, bougainvilliers |
| 1800-2300 | la ruelle du bord | 93-100 m | maisons en cascade, coupoles bleues en contrebas, piscines, la mer partout |
| 2700 | les vignes | 99 m | terrasses de pierre sèche, vignes en corbeille, oliviers |
| 3000 | le cap à la chapelle | 99 m | une chapelle seule au bord du vide |
| 3100-3900 | la dernière montée | 101-146 m | cyprès, murets, la falaise en couches |
| 4083 | le monastère | 151 m | grande coupole, cour blanche, l'île entière devant soi |

## Les décisions
- **Trafic, personnes** : aucun. **Bateaux** : quelques petites barques à l'ancre dans le port (Kiki peut dire non ; une ligne à retirer).
- Le bord de la route : murets blancs bas, comme là-bas, à la place des glissières et des bornes ; la règle « toute la ligne droite ou pas du tout » reste.
- La mer est peinte par point, dans la profondeur du ciel (`code/monde/grece.js`), sans triangles sous l'eau.
- Le sol a ses couleurs finales dans l'image peinte ; la nappe a une couleur neutre.
- Les maisons ont deux finesses : la fine près de la route, une simple au loin, choisies par les bits de visibilité.

## État
- [x] tracé, rivage, relief (`atelier/grece_trace.py`)
- [ ] nappe (`grece_nappe.py`)
- [ ] peinture du sol (`grece_peinture.py`)
- [ ] mer, lumière, ciel (`code/monde/grece.js`, `grece_ciel.py`)
- [ ] premières images dans le jeu
- [ ] port
- [ ] montée (murets, falaise, maisons troglodytes)
- [ ] village (maisons, coupoles, église, moulins)
- [ ] bord de la falaise, cap à la chapelle
- [ ] vignes, oliviers, cyprès, bougainvilliers, plantes
- [ ] monastère, arrivée
- [ ] vue au loin (l'île d'en face, le volcan)
- [ ] poids par image (moins de 200 000 triangles avec deux cyclistes)
- [ ] essais (`tests/grece.py`), petit col et voie verte inchangés
- [ ] menu, images du menu
- [ ] page d'images pour Kiki

## Ce qui restera après
La mesure sur l'écran du vélo (avec Kiki, vélo libre), les bruitages, et la mise en ligne, seulement avec son accord.

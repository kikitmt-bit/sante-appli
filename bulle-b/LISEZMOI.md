# Bulle B, le jeu indépendant (CHANTIER EN COURS, 22/12 : pas encore lancé une seule fois)

But (Kiki, 22/12) : un jeu à part entière, sans rien de La Rivière, du rameur ni de Pathetico : le petit col, le vestiaire, le menu, les options,
le vélo (câble, Bluetooth, Tacx), le ventilateur, le cœur, rouler à deux, le fantôme, la séance, le film, signaler.
La version en ligne (branche `bulle-b`, dossier `riviere/`) n'a pas changé. Ne jamais fusionner cette branche dans `main`.

- `page.html`, `page.css` : la page. `page.css` est sorti tel quel de `atelier/css.py` : à relire (restes : #carte, #profil, .machine, .circuit).
- `code/monde` : neuf (la route, l'image, les matières, le ciel, la lecture du décor) ; `code/cycliste/matieres.js` : neuf ; le reste : réécrit d'après l'ancien.
- `niveau/` : le décor tout fait (monde.gz, six images, route.bin), écrit par `atelier/ranger.py` d'après une capture de l'ancienne version (`atelier/capture*.py`).
- `atelier/code` : l'ancien code qui construisait le décor ; il ne va plus dans le jeu.
- `coureur/` : le cycliste (4 scripts, 2 modèles ; vérifier si grimpeur_habits.glb sert encore).

Reste à faire :
1. `code/ordre.json` (outils, route, image, matieres, ciel, blocs, monde, puis cycliste/matieres, velo, camera, figurine…) et `fabriquer.py`, qui remplace
   __STYLE__, __MENU__, __JEU__ et fournit ROUTE (route.bin en base64), DOSSIER_NIVEAU, POIDS_NIVEAU, DOSSIER_CYCLISTE, le dossier du menu ;
   coureur.js cherche encore ses modèles dans `../modeles/`.
2. Premier lancement, puis comparer point par point à l'ancienne version, écran léger et PC.
3. Menu, options, vestiaire, câble, Tacx, cœur, ventilateur, jeu à deux, fantôme, film, signaler ; les tests de Bulle ; l'empreinte du tracé reste 1p3y3en.
4. Chargement et fluidité, avec DEUX cyclistes à l'écran ; nouvelle image du menu ; notes. Mise en ligne seulement avec l'accord de Kiki.

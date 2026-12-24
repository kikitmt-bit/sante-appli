# Le monde vivant (chantier 16, compte en ligne, commencé le 24/12/2026 au soir)

**Branche `claude/admiring-newton-0urkv8`. Jamais d'envoi sur `bulle-b-jeu` ni sur `main`, rien en ligne sans l'accord de Kiki.**
Reprendre après une coupure : `git status`, puis la première case non cochée. Enregistrer et envoyer la branche après chaque case.

## Ce que Kiki veut (24/12, 17 h 30)
- « On fait le même circuit 2 fois, mais on n'a pas l'impression d'avoir fait la même sortie. » Jamais deux sorties pareilles.
- **Les animaux d'abord**, très bien faits, dans notre style (celui des personnages et du décor), jamais ridicules, dans des endroits discrets.
- **Pas de gens** (ni promeneurs ni voitures) : sinon il en faudrait partout. Seuls au loin : les rameurs du club, un tracteur.
- **Ce qui passe au loin, rarement** : le train sur le viaduc d'Abrest une sortie sur dix environ, « et ça, c'est exceptionnel » ; les rameurs ; un tracteur ; des choses très loin, presque cachées.
- Le ciel, les nuages, la météo changent. La pluie, si l'écran du vélo a la puissance.
- Sans prendre trop de ressources. Sans gêner l'autre compte (Japon : `atelier/japon_*`, `fabriquer.py`, `peloton.js`, `velo.js`).
- Le reste : carte blanche.

## Les règles que je me donne
- Rien que des fichiers neufs (`code/vie/`, `atelier/vie_*.py`, `vie/`, `tests/vie.py`), branchés par une ligne dans `code/ordre.json`. Ce qui change une matière du décor se fait depuis `code/vie/`, sans toucher à `code/monde/`.
- Un animal n'est jamais sur la route ni en travers ; il est là où il vivrait ; il n'apparaît ni ne disparaît sous nos yeux.
- Sobre : la plupart du temps, une ou deux rencontres par sortie. Rien qui clignote.
- Le prix : une bête = une forme déjà pliée en images de mouvement (rien à calculer), un seul dessin pour toute une espèce ; moins de 12 000 triangles de vie à l'image, moins de 0,5 ms de calcul.
- Tout se coupe dans les Options (« La nature »), et `?vie=0`.

## Les étapes
- [x] 1. L'atelier des bêtes : sculpter en volumes fondus, os, gestes, trois finesses ; la matière (même lumière et même trait que les cyclistes)
- [x] 2. La vache (Salers et autres robes) : brouter, regarder, ruminer couchée, marcher. L'étalon de qualité : la regarder de près et à la distance du jeu
- [x] 3. Mouton, cheval, chevreuil, renard, lièvre, chat, écureuil, hérisson, marmotte
- [x] 4. Les oiseaux : milan qui tourne, héron, canards, chouette, petits oiseaux qui s'envolent, hirondelles, grues en V
- [ ] 5. Le tirage : qui est là, où, selon l'heure et le circuit ; `code/vie/vie.js` ; petit col et voie verte
- [ ] 6. Au loin : le train du viaduc, les rameurs, le tracteur, la montgolfière, les parapentes du puy de Dôme, l'avion et sa traînée, l'étoile filante
- [ ] 7. Les ciels : plusieurs sortes de nuages, qui avancent ; le vent dans les arbres et l'herbe
- [ ] 8. La pluie et l'averse qui passe, l'arc-en-ciel
- [ ] 9. Le menu : « au hasard » et la pluie (montrer avant à Kiki), l'option « La nature »
- [ ] 10. Les sons qui vont avec, sobres (`PLAN-SON.md`)
- [ ] 11. Essais (`tests/vie.py` et tous les autres), poids, triangles, temps de calcul
- [ ] 12. La page pour Kiki : chaque bête en image et en mouvement, les ciels, la pluie ; garder ou jeter

## Notes

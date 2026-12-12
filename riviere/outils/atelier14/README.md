# Bulle · Mission 14 · Atelier du cycliste · 12 décembre 2026

Branche codex/bulle-atelier-14, base 0d2da18. Aucun changement de la page vélo ni de ses modèles. Le banc de Claude reste sur codex/bulle-duo-pilote.

## Reproduire sur PC

Utiliser un dossier temporaire indépendant. Y copier les trois fichiers studio.html, build.py et audit.cjs de ce dossier ainsi que velo/jeu/ et velo/modeles/grimpeur.glb du dépôt, en conservant leur arborescence. Ajouter au même niveau que build.py les fichiers Three r128 utilisés par le jeu, avec leur nom de base, depuis build/three.min.js, examples/js/loaders/GLTFLoader.js et examples/js/utils/{BufferGeometryUtils,SkeletonUtils}.js de three@0.128.0.

- `node audit.cjs velo` vérifie les assemblages avec les véritables modèles Three.js sans WebGL. Un retour non nul signale une erreur.
- `python build.py` produit Bulle-Atelier.html autonome. Ouvrir dans Chrome ou Edge, cliquer Duo. Le bouton Deux tons change le shader d’étude. Le modèle géométrique reste identique. Pour examiner les appuis, choisir Profil puis Pause et Image suivante. Pour la chemise, choisir Test chemise et pantalon puis Taille et Danseuse. Glisser pour tourner, molette pour zoomer.
- Le PC charge quatre équipements pour changer de vue immédiatement. Ne pas mesurer les performances du jeu dans cet outil. Les ombres au sol sont des repères graphiques. L’éclairage et la caméra sont propres à l’atelier.

## Résultats sur la copie de référence

Grimpeur SHA256 C23977BA526A49F5F66DBD7A491895BD4046AB181AD8D71E162D92E98D0ACEA1. Deux squelettes distincts, 120 pas à 30 Hz, cadences demandées 68 et 97. Les matrices et la visibilité du premier restent identiques après animation du second dans chaque pas. 48 combinaisons guidon × position × compteur, 20 combinaisons haut × bas. Zéro alerte des contrôles existants. Ces contrôles échantillonnent les contacts avec pneus et plateau, puis les accessoires avec la peau. Ils ne garantissent ni la continuité du support GPS ni le dégagement chemise / pantalon en flexion.

| Profil à 9 m/s, équipement par défaut | Maillages visibles | Triangles | Sommets stockés visibles |
|---|---:|---:|---:|
| Proche | 24 | 23 772 | 58 285 |
| Intermédiaire | 18 | 22 728 | 55 377 |
| Lointain | 18 | 14 129 | 31 814 |
| Retour proche | 24 | 23 772 | 58 285 |

Comptage des géométries visibles dans le graphe, hors passes et occultations. Corps seul de 13 048 à 4 449 triangles. Par soustraction, le vélo représente 9 680 triangles au loin, soit 68,5 % du total. Attention, le niveau intermédiaire coupe aussi des calculs d'animation. Les triangles ne donnent pas son gain en ms.

La réindexation exacte testée hors jeu ne récupère que 47 048 octets sur 1 081 440 pour les pièces admissibles du vélo de route, hors pneus et chaîne. Écarter cette solution coûteuse à construire pour le moment. Pour le futur partenaire à distance, tester d'abord une variante simplifiée des petites pièces et des roues en gardant rayons ou voile, profil du cadre et couleurs. Ne pas dégrader les deux personnages proches.

## Suite

1. Vérifier le retour DKN de Claude. En cas de perte, isoler animation et rendu à deux avant de modifier la géométrie.
2. V2 en premier sur casque, nuque, emmanchures, articulation des genoux et jonction maillot/cuissard. Préserver les identifiants de personnalisation et les points d'appui. Contrôler de dos à la taille du jeu, puis de profil et en danseuse. Garder les tenues existantes récupérables.
3. Compléter le contrôle des vêtements avec des échantillons déformés par les os. Distinguer une superposition volontaire d’une traversée visible.
4. Isoler l'état du partenaire, sa fiche et sa progression sur la piste. Tester sur une trace enregistrée avant d'ajouter un transport réseau. Toute résistance physique appartient au joueur local.

# Bulle · 14E · Portrait et stabilité des ombres

Étude isolée de 14D. Les trois profils BD sont validés par le joueur. Pas de modification de la version jouable, de la résistance ni des paramètres de la DKN. Claude poursuit 14H-1 sur 4b65ea1, en dehors de cette branche.

## Essai PC

Suivre la préparation de Three r128 du [guide d’atelier](README.md) et copier test_portrait.cjs à côté de build.py, avec les sources velo/jeu de cette branche. Lancer `node test_portrait.cjs velo` puis `python build.py`. Ouvrir Bulle-Atelier.html dans un navigateur WebGL2.

- Portrait suit la tête. Avant / après affiche à gauche les proportions historiques et à droite le profil BD choisi, avec la même tenue. La comparaison inclut les changements de 14D.
- Essayer Sans casque, puis Rouge de course. L’option Regard sportif correspond à l’identifiant ovale historique « ovales ». Les points et les grands yeux restent disponibles pour les styles fantaisie.
- Mollets cadre le pédalage. Utiliser Pause et Image suivante à plusieurs cadences, puis la danseuse. Les choix ne sont pas sauvegardés. Éclairage de portrait distinct de celui du vélo en sortie.

## Modifications et limites

Silhouette du menton et des joues, nez en relief, sourcils, pupilles et paupières, sourire, implantation de la mèche et pattes. Nouvelle bande axiale à la couleur de la tenue sur le casque de route. Les lunettes utilisent le gabarit commun de la tête. Reste à surveiller en gros plan un petit élément sombre sous la branche près de l’oreille. Les attaches des casques et les barbes demandent un contrôle visuel par combinaison. Corps de référence en maillot à écharpe et casque de route, 14 580 triangles proches pour Sportif contre 13 932 dans 14D et 4 418 au loin contre 4 502. À mesurer séparément des expériences de Claude.

Le calcul des normales sur les bras et jambes suit la courbure de deux anneaux voisins, sauf aux marches de tissu. Le shader PC remplace le seuil abrupt par une courte transition sans passe supplémentaire. Vérifier séparément le shader utilisé par le jeu lors de l’intégration.

## Résultats

132 assemblages sur trois gabarits, dont 48 variantes d’yeux, lunettes, coiffure, barbe et bouche. Attributs finis, niveaux de détail proche / lointain / proche. Mains, pieds et bassin comparés sur 120 poses par gabarit au modèle historique. Le test ne garantit pas l’absence d’intersections.

Sur 180 poses simulées à 78 tr/min, 192 triangles du mollet gauche. Comparaison sur la même géométrie des normales planes et du seuil de 14D avec le lissage et la transition 14E. 516 changements de teinte complets entre images consécutives contre 0. Le critère nécessite que les trois sommets quittent un plateau lumineux pour le plateau opposé, il exclut les transitions partielles. C’est un indicateur sur géométrie, sans occlusion, sans mesure de pixels ou de performance DKN.

# Mission 14D · Silhouette et personnalisation · 12 décembre 2026

Choix artistique validé par le joueur après les études 14C. Base B Sport BD, bras et jambes affinés vers C. Gabarit indépendant des tenues. Le style A est écarté. L'objectif est que les récompenses permettent de mêler cyclisme et accessoires décalés. Aucun changement de résistance, de progression ou de sauvegarde sur le vélo.

## Reproduction

Suivre la préparation de Three r128 du [guide 14](README.md) dans une copie isolée avec les sources de cette branche. Copier aussi test_silhouette.cjs à côté de build.py. Lancer `node test_silhouette.cjs velo` et `python build.py`. Ouvrir Bulle-Atelier.html sur PC. Choisir Sportif puis Avant / après pour une vue arrière synchronisée. Origine à gauche, étude à droite dans la vue initiale. En solo, tester Prolongations puis Personnaliser. Le sélecteur de tenue remplace les réglages de tenue et de vélo. Les choix sont temporaires. Le trait via texture de profondeur et le suréchantillonnage sont réservés au PC. Ne pas extrapoler les performances sur la DKN.

## Fonctionnement

- Dans la fiche passée à Figurine.habiller, profilBD accepte fin, sport, solide. Champ absent ou inconnu = proportions historiques. Les fiches sauvegardées ne changent pas. Le menu du jeu ne propose pas encore ce réglage.
- Le volume change à la construction. Le torse et ses couches sont ajustés ensemble. La tête et les équipements changent autour d’une même base à la nuque. Les bras, cuisses et mollets utilisent des sections adaptées. La hauteur du squelette reste fixe. Un réglage de taille nécessitera une étude de position sur le vélo.
- Le contrôle historique des contacts de tête et torse utilise un gabarit fixe. Les coordonnées modifiées ne doivent pas être comparées directement à ce gabarit de référence. Les tests de cette étude vérifient les données géométriques et les matrices, sans garantir l'absence d’intersections de tissus.
- Défaut antérieur reproduit sur les aérations du casque de route. Un sinus très légèrement négatif à une extrémité donnait une racine invalide. Borne inférieure à zéro pour toutes les formes. Si besoin, isoler cette ligne lors d’une intégration ultérieure.
- Les objets de fantaisie et modèles de cadre proviennent du catalogue existant. Les ensembles sont de nouvelles associations. Les pièces peuvent être mélangées librement dans le panneau. Le futur inventaire devra référencer les identifiants de pièces et couleurs, sans dupliquer de modèle complet par récompense. Prévoir un aperçu avant déblocage, des ensembles favoris et le retour à une apparence connue si une pièce manque chez le partenaire.

## Contrôles sur PC

- 3 profils × (5 hauts × 4 bas + 8 couvre-chefs associés à la chemise, à la coupe afro et à la cape) = 84 assemblages. Attributs géométriques finis et visibilité des niveaux proche, lointain, proche.
- 120 images simulées par profil et référence, passage assis à danseuse. Matrices des deux mains, des deux pieds et du bassin inchangées. Ce contrôle conserve les appuis du modèle de base, il ne vérifie pas leur précision absolue.
- Maillot à écharpe, corps seul, version proche après correction du casque. Origine 13 764 triangles, profils 13 932 (+168, environ 1,2 %). Aucune mesure de coût GPU déduite de ce chiffre.
- Captures PC de face trois quarts et de dos. Les proportions restent perfectibles, surtout la jonction nuque / casque, les épaules et le dessin des genoux. Étapes suivantes 14E visage et casque, 14F vêtements en flexion, puis validation sur tablette. Ne pas mélanger ces tests avec le diagnostic duo en cours.

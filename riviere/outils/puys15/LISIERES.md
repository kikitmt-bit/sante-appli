# Bulle · Les lisières du Petit col

Prototype dérivé de 11e4625 (15C), réservé à la visite des Puys. Aucun déploiement DKN. Le tracé, la résistance et les préférences du vestiaire ne changent pas.

## Essai

Pour construire la visite, suivre riviere/outils/puys15/README.md. Le départ est désormais dans la descente. Le bouton Ancien décor recharge le secteur avec la végétation et la route précédentes. Le secteur de départ et le choix du duo sont conservés. Les améliorations des vélos et de l’ombre restent actives des deux côtés.

Sur une page vélo de test isolée, employer ?monde=bd&puys=1&diag=1&duo=1&cable=0&veille=0. Ajouter &lisiere=0 pour le décor précédent, &jantes=0 pour le montage précédent ou &tache_duo=0 pour cacher l’ombre du partenaire. Le correctif expérimental de Claude est disponible avec &flush=1 uniquement. Attendre la validation sur DKN avant toute activation par défaut. Ne pas cumuler un second exemplaire du patch.

## Rendu

- 14K bis. Les maillages opaques non étiquetés de chaque roue sont réunis avant leur création. Deux maillages de moins sur chacun des deux vélos d’essai, sans toucher aux rayons, aux pneus déformables, aux pièces mobiles ni aux contours.
- 14L. Le partenaire a sa propre ellipse au sol. Sa hauteur est corrigée localement quand le sol échantillonné diffère de moins de 45 cm de la référence. Reste à vérifier les dévers marqués et les ponts. Sa trajectoire reste décalée de 1,10 m. Aucun réseau.
- 16A–B. Trois silhouettes principales (chêne, feuillu élancé et conifère), quatre palettes, une variante pour le chêne repère. Trois niveaux de géométrie choisis au chargement selon la distance à la route. Les arbres se regroupent par bosquets en conservant les fenêtres entre lacets.
- 16C–D. Touffes et fleurs dans deux cases inutilisées de la planche, lots de 64 m. Genêts et rochers sur les talus. Gravier plus chaud et reprises de goudron atténuées. La géométrie de la chaussée ne change pas.
- 16E–F. Couloir de vue sur le dôme pendant les montées orientées vers lui. Le cap artistique de 7° est commun au relief et au placement. Aucun arbre placé à un kilométrage imposé.

## Vérification

Depuis la racine, lancer node riviere/outils/test_duo.cjs, node riviere/outils/test_puys.cjs et node riviere/outils/test_lisieres.cjs DOSSIER_LIBS (Three r128). Le dernier test compare notamment les sommets, normales, couleurs et étiquettes des deux vélos.

Relevés ponctuels sur PC dans Edge avec rendu logiciel, à deux, vitesse simulée 8 m/s, cadence du partenaire 72 tr/min. Position du décor maintenue pour chaque vue. La caméra animée varie légèrement entre prises. Comparaison de deux versions complètes, incluant la fusion des jantes et la seconde ombre.

| m | Dessins 15C | Dessins 16 | Triangles 15C | Triangles 16 |
|---|---:|---:|---:|---:|
| 195 | 253 | 238 | 270325 | 244251 |
| 315 | 205 | 201 | 259642 | 233273 |
| 580 | 277 | 244 | 326577 | 253224 |
| 900 | 205 | 200 | 229149 | 201188 |
| 1230 | 208 | 203 | 226333 | 205015 |

Ces instantanés ne mesurent ni le débit de la tablette ni les pauses de présentation. Le contrôle qualité suivant doit porter sur les mêmes passages en mouvement, les pieds des arbres et rochers sur pente, les changements de visibilité et les ombres dans les virages. Les contours des cimes et des rochers restent très géométriques.
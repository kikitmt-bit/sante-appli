# Bulle · La montée des Puys

Prototype 14I, 14K et 15A–C issu de f3dbe9c. 14J reportée à la demande de Kiki. Codex garde l’intégration et Claude ses diagnostics 14H-2 à 5 sur 4b65ea1. Ne pas mélanger les mesures des deux branches.

## Voir la scène

Sur la page vélo BD du Petit col, ajouter ?monde=bd&puys=1&diag=1&duo=1&cable=0 sur une origine de test, puis lancer __diag.course(548,140,8) après chargement et await __diag.duo(true,72). Ajouter &horizon=0 pour comparer au paysage précédent ou &tenue=aydat pour échanger les équipements. Retirer puys pour retrouver les fiches du vestiaire.

Pour produire la visite PC autonome depuis la racine du dépôt, exécuter python riviere/outils/puys15/build.py DOSSIER_LIBS Bulle-Puys.html. Fournir dans DOSSIER_LIBS les scripts Three r128 three.min.js, GLTFLoader.js, BufferGeometryUtils.js et SkeletonUtils.js. Les fichiers d’équipement et grimpeur.glb viennent de velo/. La visite utilise le moteur assemblé par page.py, un stockage temporaire et un pilote simulé. Elle ne sert pas au chronométrage DKN. Les commandes changent de secteur, activent le duo, arrêtent et relancent la visite ou doublent la vitesse de défilement. Les mètres affichés sont les abscisses du décor.

## Choix techniques

- 14I. Les deux fiches temporaires route Laschamps et VTT Aydat réemploient le squelette animé, les niveaux de détail et le système d’éclairage du jeu. Aucun stockage du vestiaire modifié. Cadence de visite distincte de la télémétrie.
- 14K. Peinture segmentée du tube oblique, flanc caramel sur la route, sacoche et compteur du prototype précédent. Le dessin du GPS reste décoratif.
- 15A. Palette de ciel, nuages, brume et vignettage revue. La lumière cuite du terrain est conservée.
- 15B. Dôme, landes et antenne intégrés à la couronne médiane. 110 triangles supplémentaires, aucun objet de rendu ou traitement plein écran ajouté pour le relief. Cap artistique de 7 degrés dans les coordonnées locales du Petit col. Ce circuit reste fictif.
- 15C. Cadrage relevé progressivement après le départ. Comparer les vues en montée vers 190 et 590 m. Vérifier la réapparition du sommet et la silhouette des deux maillots.

## Contrôle et suite

Exécuter node riviere/outils/test_duo.cjs et node riviere/outils/test_puys.cjs. Vérifier aussi les arrêts, relances et la disparition du second. Les tests de données ne remplacent pas le contrôle visuel. Le partenaire suit un décalage latéral fixe sans ombre propre. Le réseau est hors de ce prototype. Les rangs d’arbres, les taches de chaussée et les talus du Petit col restent à retravailler. Avant fusion, vérifier les nouvelles fiches et les accessoires sur DKN à référence identique, en solo et à deux, après lecture du rapport de Claude. Aucune publication vers la version jouable.
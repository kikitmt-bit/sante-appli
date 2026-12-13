# Bulle · Atelier 14F et 14G
Étude isolée issue de 6d65e11. Ne pas déployer sur le vélo avant rapprochement avec les mesures du duo sur 4b65ea1. Pas de changement des tenues par défaut du jeu.

## Essai
Ouvrir l’atelier autonome dans Chrome. Comparer Laschamps (route) et Aydat (VTT). Dans les vues Maillot, Compteur et Sacoche, tourner à la souris puis activer Danseuse. Vérifier en Duo à distance de jeu. Dans Personnaliser, enregistrer une combinaison, changer de tenue et rappeler le favori. Les trois emplacements sont locaux au navigateur, dépendants de l’accès au stockage et du chemin du fichier. Aucun lien avec les récompenses du jeu.

## Répartition
Codex conserve les fichiers figurine.js, velopop.js et l’atelier. Claude poursuit séparément le diagnostic 14H-1 sur sa référence. Le visage reste en l’état. Le motif puys suit le torse, les trois couleurs pilotent le fond, les crêtes et le premier plan. Le compteur relief a un affichage décoratif fixe. La sacoche est optionnelle.

## Contrôles
Depuis le dossier de l’atelier avec les dépendances Three locales, exécuter node test_nuit.cjs /chemin/vers/velo puis les tests test_expressions.cjs et test_portrait.cjs avec le même chemin. Le test de nuit couvre 96 montages et 48 tenues, vérifie les nombres finis, les pièces, les changements de niveau de détail et les alertes existantes du vélo. Il ne garantit pas l’absence d’intersection visuelle à chaque phase.

Par rapport à l’écharpe sur le profil sportif, le motif ajoute 254 triangles de près et 32 au loin. Sur le montage à rayons, le compteur ajoute 380 triangles par rapport au GPS et la sacoche 96. Ces nombres ne prédisent pas la fluidité sur la DKN.

## Suite
Vérifier en situation le raccord des motifs aux flancs et aux poches, les combinaisons avec dossard, les attaches de profil et les ombres sur les jambes. Puis mesurer le duo réel sur une seule référence intégrée en comparant avec et sans accessoires. Décider ensuite des simplifications à distance avant intégration.
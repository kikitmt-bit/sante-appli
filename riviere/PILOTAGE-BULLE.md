# Bulle · Reprise du 12 décembre 2026

Cette décision remplace les anciennes consignes de coordination. Codex pilote les choix, le moteur, le cycliste, les parcours, le plan et les intégrations. Claude est chargé des essais indépendants sur DKN et de la revue technique. Une seule personne modifie chaque fichier. Aucune publication ou intervention matérielle dans cette mission.

## Mission immédiate de Claude · mesurer deux vélos

1. Lire la branche `codex/bulle-duo-pilote` issue de `pathetico-monde` à `c418514`. Utiliser une copie séparée, noter son SHA, exécuter `node riviere/outils/test_duo.cjs`. Ne toucher ni aux worktrees actifs ni au plan partagé.
2. Générer localement la page vélo avec les ressources habituelles, niveau `velo-col`, option Python `velo=True`. Utiliser une origine de test distincte (autre port local, stockage séparé). Le paramètre câble efface une préférence sur l'origine visitée. Ne jamais le tester sur la page habituelle. Ajouter `?monde=bd&diag=1&duo=1&cable=0`. Aucun vrai entraînement, fantôme, capteur ou changement d’APK. Si le vélo est occupé, faire la revue PC et signaler les mesures en attente.
3. Dans la console de la page, après chargement du cycliste, lancer `__diag.course(250,220,10)` puis `await __diag.duo(true,72)`. Vérifier de visu les deux vélos complets, vérifier la cadence en passant de 60 à 100 tr/min et contrôler que le premier garde son geste. Captures solo et duo au même endroit hors mesure. Vérifier également l'absence de doublon après désactivation. Si le second reste invisible, arrêter et transmettre la console.
4. Après chauffe des deux personnages, conserver caméra, définition, tenue et cadence de référence. Sur le même build, exécuter le bloc ci-dessous. Le compteur de poses confirme l'animation, seule l'image confirme la visibilité.

```js
for (const duo of [false,true,false]) {
  await __diag.duo(duo,72)
  __diag.course(250,220,10)
  await new Promise(resolve => setTimeout(resolve,2000))
  const avant = __diag.duoEtat()
  const mesure = await __diag.mesurer(15)
  const apres = __diag.duoEtat()
  console.log(JSON.stringify({duo,avant,apres,mesure}))
}
```

5. Rendre les JSON, captures, version de Chrome, résolution, SHA, éventuels défauts et interprétation dans le dossier local `Bulle-Relais-Claude/Claude-Retours/Duo-<SHA>/`. Relever ips, retard, intervalles p95/p99/max, JS, dessins et triangles. Si disponible, joindre la cadence réellement présentée à l’écran via les outils existants. Si les deux solos divergent sensiblement, répéter après refroidissement. Ne jamais déduire le temps GPU du seul débit plafonné. Aucun push ni correction du moteur. Signaler un blocage avec la commande et l'erreur exactes.

## Décisions de Codex

- Le lot 6 reste à vérifier séparément. Éviter de mélanger optimisation de visibilité et coût du second personnage.
- Le banc mesure deux équipages proches de même tenue, trajectoire commune décalée, pédalages indépendants. Pas de connexion, collisions, ombre individuelle supplémentaire ni simulation des écarts. Le modèle reste en mémoire entre essais. Recharger sans les paramètres de diagnostic pour sortir du banc.
- Viser la cadence solo du DKN proche du plafond de 30, puis vérifier les à-coups sur un tour entier et une séance prolongée. Si les retards augmentent, isoler animation et rendu avant de simplifier. Garder la qualité des deux silhouettes côte à côte.
- Cycliste et vélo V2. Vérifier de dos et de trois quarts la silhouette, les appuis mains/pieds/selle, les ourlets, les attaches du compteur et le pédalage assis ou en danseuse. Prévoir des emplacements de personnalisation stables et des apparences indépendantes. Séparer état de chaque joueur, animation et entrée capteur. Le partenaire n'agit jamais sur le vélo local.
- Le Petit col sert de référence technique. Les autres circuits restent des cas de test. Nouvelle tranche jouable d’environ 500 m inspirée de Laschamps, avec ouverture sur le puy de Dôme et son antenne, lisière et virage de révélation. Mesurer à deux dans la scène réelle avant de multiplier les régions.
- Plus tard, rejouer une trace avec écarts et dépassements, puis simuler latence et pertes avant le réseau réel. À chaque lot, conserver commande de reproduction, résultat, limites et marche arrière pour permettre la reprise par Claude.

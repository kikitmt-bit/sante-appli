# Échappée Belle : le plan beauté (6 décembre 2026)

Kiki, après le 2e essai sur le vélo : « c'est toujours un peu triste », les bêtes mal faites et en décalage avec le cycliste,
le décor vide, Pathetico est plus beau. Il veut être content dès le lancement : un beau jeu, de jolis décors, de jolis effets,
de la diversité, et du jeu.

Pour démarrer une étape : « Échappée Belle beauté : étape X ». Claude relit ce fichier, propose le plan court de l'étape, attend
l'accord de Kiki, et note l'état ici à la fin.

## Pourquoi c'est triste aujourd'hui
1. **Tout le soin est allé au coureur.** Il a eu cinq étapes : corps, visage, vélo, animations, garde-robe. Le monde a eu une
   journée : la Promenade pose le catalogue tel quel. D'où le décalage : un coureur fini dans un décor d'essai.
2. **Il n'y a pas de vraie lumière.** Le soleil est bas, à 8 h, mais rien ne fait d'ombre au sol, sauf le coureur. Sans ombres,
   les arbres et les maisons flottent, et tout paraît plat.
3. **C'est vide.** De grands prés unis, une rangée d'arbres, puis directement les collines. Il manque le plan du milieu, les
   forêts, les champs cultivés, les murets, et les détails au bord de la route.
4. **Rien ne bouge.** Les arbres et les bêtes sont figés. Il n'y a ni oiseaux, ni habitants, ni autres cyclistes. Seuls trois
   canards, un moulin et une montgolfière bougent.
5. **Les bêtes sont restées à l'état d'essai.** Elles datent du catalogue du 5/12 : la vache, c'est trois blocs immobiles. Elles
   n'ont jamais été refaites au niveau de la figurine.
6. **Il n'y a rien à faire.** On roule 2 km, sans but et sans surprise. Pathetico a les fourches, Ronflex, la faune qui vit, le
   film de fin et les ambiances.

Oui, c'est un prototype. Mais il ne s'améliorera pas tout seul : chaque point demande son étape.

## La méthode
- **D'abord 500 m parfaits.** On rend la sortie du village, les prés et l'étang aussi beaux que possible, au niveau final, avant
  de toucher au reste. Tant que ces 500 m ne font pas « waouh » à Kiki, on n'étend pas.
- **À chaque étape, une comparaison honnête.** Des captures prises sur l'écran du vélo (adb), à côté d'une scène semblable de
  Pathetico.
- **La beauté d'abord, la fluidité ensuite.** Mais on choisit en priorité les techniques qui ne coûtent rien en jeu. Le soleil ne
  bouge pas pendant une partie, donc les ombres peuvent être calculées une fois, au chargement, et peintes dans le décor.
- **Les règles déjà apprises :**
  - jamais de monde dessiné sous la finesse de l'écran ;
  - jamais d'effet qui change au hasard d'une image à l'autre ;
  - `precision highp sampler2D` dans toute passe qui lit la profondeur ;
  - un objet neuf se décrit sur le gabarit et se contrôle de près avant d'être montré.

## Les étapes, dans l'ordre conseillé

### A. La lumière (le plus d'effet pour le moins d'effort)
- **Les ombres portées.** Les arbres, les maisons, les haies et les bêtes projettent leur ombre sur le sol et sur les façades.
  Elles sont calculées au chargement (le soleil est fixe pendant la partie), avec un bord net de BD. Elles ne coûtent rien en jeu.
- **Le contact au sol.** Une ombre douce au pied de chaque objet : plus rien ne flotte.
- **Le ciel et la profondeur.** Une brume colorée par couches : le lointain bleuit, la lumière du soleil dore l'air de son côté.
  Des nuages en volume qui défilent lentement, un halo autour du soleil.
- **Le contre-jour.** Un liseré de lumière sur le bord des feuillages et du coureur, quand on roule vers le soleil.
- **Sous les platanes.** Des taches de lumière qui défilent sur la route.

Ce que Kiki verra : la même scène, mais en relief, avec de la profondeur. C'est souvent ce qui sépare un prototype d'un jeu.

### B. Un monde plein, en trois plans
- **Le premier plan, au bord de la route :** touffes d'herbe, fleurs des bas-côtés, bornes, fossés, murets de pierre, clôtures en
  bois, poteaux, panneaux.
- **Le plan du milieu :** des champs cultivés en bandes de couleur (blé, colza, lavande, tournesols, vignes), des fermes, des
  chemins de terre, des bosquets, des vergers en rangées.
- **Le fond :** des forêts en masse, épaisses, et un horizon découpé (un village perché, un château, un clocher, des montagnes
  plus franches).
- **Le sol lui-même :** des nuances, des tracteurs passés dans les champs, des chemins, et plus jamais de grandes plaines unies.

### C. Le vivant, au niveau du coureur
- **Les bêtes refaites dans la langue de la figurine :** carrées comme Kiki les préfère, mais aussi finies que le coureur (yeux,
  museau, sabots, robe, encre épaisse) et animées. La vache broute, lève la tête quand on passe, remue la queue. Les moutons
  s'éparpillent. Le chien court le long de la clôture. Les canards s'envolent.
- **Des habitants :** ce sont des figurines, la technique déjà faite pour le coureur. Le boulanger sur le pas de sa porte, des
  enfants qui applaudissent, des gens au café, une foule au départ et à l'arrivée. Tout le monde a la même finition : plus aucun
  décalage.
- **D'autres cyclistes :** un groupe qui roule devant, quelqu'un qu'on double, un fantôme de son meilleur tour. Cinq figurines à
  vélo ont déjà été mesurées à 29 images/s sur le vélo.
- **Les petites vies :** des oiseaux qui passent, des papillons, la fumée des cheminées, du linge et des drapeaux au vent.

### D. Le vent et les petits mouvements
- Les arbres, les haies, les herbes et les champs ondulent. C'est fait dans le dessin des sommets, donc presque gratuit.
- L'étang scintille, les roseaux se penchent.
- Quelques feuilles volent derrière le coureur.

### E. Les ambiances : un lancement différent à chaque fois
- **L'heure :** un matin doré, un midi franc, une fin d'après-midi chaude, un coucher de soleil avec les fenêtres qui s'allument.
- **Le temps :** un matin de brume qui se lève, un ciel d'orage, une averse suivie d'un arc-en-ciel.
- **La saison, plus tard :** un printemps fleuri, un automne aux feuilles rousses, un hiver sous la neige.
- **Le départ mis en scène :** un plan de drone qui plonge du ciel sur le coureur, la foule, l'arche et le compte à rebours. C'est
  ce qui donne le sourire dès le lancement.

### F. Le jeu : des buts pendant la balade
- **Des sprints et un col.** Des banderoles chronométrées, le maillot à pois au sommet, et ses records à battre.
- **Des rivaux.** Trois à cinq coureurs réglés sur l'allure de Kiki : les rattraper, ne pas se faire doubler. On peut aussi se
  mettre dans leur roue. **L'aspiration se sent pour de vrai** : le vélo durcit moins quand on est abrité, grâce au câble qui pilote
  la résistance.
- **Des défis d'effort,** dans l'esprit des fourches de Pathetico que Kiki aime : « Le troupeau traverse ! » (sprinter pour passer
  avant), un tracteur à doubler, une fourche à l'effort (la route ou le chemin des vignes).
- **Des choses à ramasser** le long de la route, qui débloquent des habits au vestiaire. Kiki doit encore décider comment on gagne
  les habits.
- **Le film de fin,** repris de Pathetico : les plus beaux moments de la sortie, puis une photo souvenir.

### G. La diversité : des parcours et des paysages
- Des biomes construits avec le même kit : la campagne, le bord de mer, la montagne et ses lacets, la forêt, les vignes, une
  petite ville, la rivière.
- Un parcours tiré au sort à chaque partie (ou celui du jour, comme Pathetico), avec une ambiance tirée elle aussi.

### H. La fluidité sur le vélo
Une fois que c'est beau : un banc d'un tour, deux fois. Ensuite, on allège là où ça ne se voit pas : versions simplifiées au loin,
objets répétés dessinés d'un coup, forêts du fond en silhouettes.

## Le tableau

| Étape | Ce que Kiki verra | Modèle | Effort |
|---|---|---|---|
| A | La lumière : ombres, profondeur, ciel vivant | Opus 5.5 | élevé |
| B | Un monde plein, en trois plans | Opus 5.5 | élevé |
| C | Les bêtes, les habitants et d'autres cyclistes, au niveau du coureur | Opus 5.5 | très élevé |
| D | Le vent, l'eau, les petits mouvements | Sonnet 5.5 | moyen |
| E | Les ambiances et le départ en plan de drone | Opus 5.5 | élevé |
| F | Le jeu : sprints, col, rivaux, aspiration, défis, film de fin | Opus 5.5 | élevé |
| G | Des biomes et des parcours tirés au sort | Opus 5.5 | élevé |
| H | La fluidité sur le vélo | Opus 5.5 | élevé |

Ordre conseillé : **A, puis B et C sur les 500 m d'essai**. C'est là que se joue « je suis content quand je lance le jeu ». Ensuite
D et E (le waouh), F (le jeu), G (la diversité), et H pour finir.

## État
- 6/12 : plan écrit ; Kiki : « Oui, étape A ».
- 6/12 : **étape A, premier lot fait (pas encore publié ni vu sur le vélo)** :
  - **les ombres portées** sont calculées une fois au chargement (`cuireOmbres` de `velo/jeu/pop.js`) : une carte de profondeur vue
    du soleil, de 4 096 × 4 096 points (32 cm par point) sur la route ±90 m. Le monde la lit avec un bord net de BD
    (comparaison sur 4 points puis seuil). L'ombre garde la couleur de l'objet, un peu bleutée. `?ombres=0` les retire,
    `?ombres_res=` règle la finesse ;
  - **l'ombre du coureur** (`ombreCoureur`) est une ombre longue dans l'axe du soleil (corps et vélo). Elle ne s'ajoute pas là où
    une ombre fixe tombe déjà ;
  - **le soleil** est monté à 24° (avant 11° : la rue était presque toute à l'ombre). Les ombres du dessin gardent la couleur de
    l'objet ;
  - **la brume** dore du côté du soleil, et les nuages défilent lentement ;
  - **la planche avant / après** : `velo/planches/etapeA-avant-apres.jpg` (hors dépôt) ;
  - **reste à faire** : la mesure sur le vélo (une seule passe en plus au chargement, rien de plus en jeu à part une lecture de
    texture par pixel), le liseré de contre-jour, l'ombre douce au pied des objets.

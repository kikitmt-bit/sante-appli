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
- [x] 5. Le tirage : qui est là, où, selon l'heure et le circuit ; `code/vie/vie.js` ; petit col et voie verte
- [x] 6. Au loin : le train du viaduc, les rameurs, le tracteur, la montgolfière, les parapentes du puy de Dôme, l'avion et sa traînée, l'étoile filante
- [x] 7. Les ciels : plusieurs sortes de nuages, qui avancent ; le vent dans les arbres et l'herbe
- [x] 8. La pluie et l'averse qui passe, l'arc-en-ciel
- [x] 9. Le menu : « au hasard » et la pluie (montrer avant à Kiki), l'option « La nature »
- [x] 10. Les sons qui vont avec, sobres (`PLAN-SON.md`)
- [x] 11. Essais (`tests/vie.py` et tous les autres), poids, triangles, temps de calcul
- [x] 12. La page pour Kiki : chaque bête en image et en mouvement, les ciels, la pluie ; garder ou jeter

## Les choix de Kiki (25/12, 1 h 40) et la deuxième passe
Ses mots, en bref : les oiseaux sont globalement bien ; **toutes les bêtes à quatre pattes sont à retravailler** (arrière-train trop gros, visage bizarre, pattes bizarres, surtout celles qui se tiennent assises ou dressées : chat, lièvre) ; **la plupart se voient de loin** ; **les vaches forcément derrière une clôture** ; **rare** : « une balade d'une heure, il y a de grandes chances que je voie 0 animal, ou alors un de temps en temps » ; **chaque bête à sa place et à son heure**.
- Gardés : moutons, chevaux, hérisson, petits, moineaux, cygnes, milan, hirondelles, papillons, grues, train, aviron, ballon, parapentes, avion, étoile, averses (deux circuits), nuages qui arrivent, neige ; ciels d'origine, pommelé, voiles ; pluie, tonnerre, train (sons) ; le menu en entier.
- À revoir : chat, lièvre, écureuil, marmotte, renard, chevreuils, vaches, veau ; canards, corneilles, pies, héron, effraie ; arc-en-ciel, lucioles, tracteur ; ciels « beau » et « pur », les nuages qui avancent ; route mouillée et vache (sons).
- Jetés : le ciel « grand » ; les sons des grues, de la marmotte, du mouton.
- [x] 13. Refaire les quatre-pattes : proportions, têtes, pattes, positions assises. Assis et debout sont deux sculptures (`chat` et `chat_assis`…) ; le jeu passe de l'une à l'autre en un dixième de seconde (`prendre`, `muer` de `vie.js`)
- [x] 14. Les oiseaux à revoir : canard, corneille, pie, héron, effraie
- [x] 15. Rare, loin, à sa place, à son heure ; des clôtures fermées autour des vaches, des chevaux et des moutons (`pres.js`, `atelier/vie_lieux.py`). La fréquence se mesure : `python tests/vie.py rare` ; de jour 0,6 à 0,7 rencontre par heure, aucune plus d'une heure sur deux ; à l'aube 1,2 à 1,4
- [x] 16. Ciels « beau » et « pur » calculés en volume (`tracer` de `atelier/vie_ciels.py`), nuages quatre fois plus lents ; arc-en-ciel sur le gris qui reste ; treize lucioles à la lisière ; tracteur resculpté ; vache et route mouillée refaites ; ciel « grand » et trois sons retirés
- [x] 17. Essais (25/12) : tous bons, `visibilite` de `page.py` en quatre morceaux (`DE=10|55|100|145 PAS=180`, le rapport de triangles se juge sur la moyenne des quatre). La page de Kiki est mise à jour, en avant / après ; ses nouvelles réponses y sont gardées sous `b_<nom>` et `mot2`

## Les choix du 25/12 au matin et la troisième passe
Ses mots, en bref : « globalement c'est mieux » ; **la marche des quatre-pattes est souvent à revoir** ; « les sons c'est toujours pas ça » ; la remorque du tracteur est mal faite, « mais si c'est que au loin ça peut aller » ; **le chevreuil, la vache et le veau ont encore un énorme fessier**, la vache et le veau une tête bizarre ; les nuages plus lents, c'est bien, mais **« pas une règle absolue »** : selon les niveaux ils avancent, presque pas, ou pas du tout.
- Gardés en plus : ciel « beau », chat, corneilles, effraie, héron, lucioles, marmotte, pies. Rien de jeté.
- [x] 18. La marche, refaite pour toutes les bêtes (`atelier/vie_marche.py`) : quatre os par patte, le pied posé reste sous la bête et ne glisse pas, chaque allure a son ordre de pose (`au_pas`, `au_trot`, `au_galop`, `BOND`). **La cadence se vérifie** : vitesse ÷ longueur d'un cycle = 0,5 à 1 par seconde au pas, 3 à 4 en fuite (avant : dix pour le lièvre). Un troupeau avance à la vitesse de ses pieds (`b.va * b.marche`)
- [x] 19. Les formes : croupe rentrée (chevreuil, vache, veau), têtes de la vache et du veau, canard, remorque à foin (deux essieux, ridelles, dix balles)
- [x] 20. Arc-en-ciel entier dans l'image, et **devant nous** : `regardArc` cherche si la route va dans le bon sens ; l'éclaircie attend jusqu'à 32 s ; un seul par sortie, une fois sur deux. Mesuré sur quarante sorties : 30 s devant soi au petit col, jamais dans le dos (avant, 35 fois sur 56 sur la voie verte). Ciel « pur » en longs bancs. Nuages : `bouge` de chaque ciel, tiré à chaque sortie (immobile, à peine, avance) ; `NUAGES_DU_CIRCUIT` (`ciels.js`) pour le fixer sur un circuit ; `?nuages=0|.25|1`. Sons : une gorge de vache calculée battement par battement (`gorge` de `atelier/sons.py`), les cloches du troupeau à sa place deux fois sur trois, la route mouillée plus feutrée
- [x] 21. Essais (25/12) : tous bons, version finale. La page de Kiki est mise à jour ; ses réponses y sont gardées sous `c3_<nom>` et `mot3`
  - Sur la machine lente du compte en ligne, `tests/japon.py course` dépasse ses 30 s d'attente (le bout du décor met trop longtemps à arriver) ; la version en ligne échoue de la même façon. Avec 240 s d'attente, il va au bout. `fantome` et `loin` de `page.py` se passent seuls, jamais à côté d'autres calculs
  - `devantLui` (`vie.js`) : deux bêtes d'une troupe ne se passent plus au travers en sautillant ou en fuyant (vu une fois sur une quarantaine de sorties)
  - Pas vérifié : les sons à l'oreille, la fluidité sur l'écran du vélo

## Où est quoi (`code/vie/`, dans l'ordre de `ordre.json`)
- `temps.js` (entre `monde/ambiances` et `monde/matieres`) : l'ambiance « pluie » (« Averses ») ; `METEO` (gris, mouillé, pluie, arc, neige), que toutes les matières savent lire.
- `ciels.js` : cinq ciels en plus de celui de l'heure (`coureur/vie-ciel-*.webp`, faits par `python atelier/vie_ciels.py`), le vent dans les arbres et l'herbe, les ombres des nuages. `?ciel=beau|pommele|voiles|pur|origine`.
- `pluie.js` : l'averse passe et repart ; gouttes, ronds dans l'eau, flaques, route mouillée, arc-en-ciel, neige qui tombe (une sortie de neige sur deux). `?temps=averse|soleil|arc|neige`. Tout est préparé avant le départ.
- `betes.js` : dessiner une troupe en un seul dessin, trois finesses ; une seule bête à la fois en finesse de près, aucune si l'image est déjà chargée (186 000 triangles).
- `vie.js` : `SCENES` (qui, où, à quelle heure, ses gestes), le tirage, les places. `loin.js` : train, rameurs, tracteur, ballons, parapentes. `lueurs.js` : étoile filante, avion, lucioles. `?vie=0|1|<nom>`.
- `pres.js` : les clôtures, et le troupeau de la sortie (un seul, une sortie sur huit). `sons_vie.js` : meuglement, pluie, tonnerre lointain, train. `menu_vie.js` : « Averses », « Au hasard », « La nature » dans les Options.
- Voir : `python outils/vie_scene.py dossier vaches heron@voie-verte` (une image), `python outils/vie_film.py dossier renard --fuite 1` (un petit film : du vélo, puis de près), `python outils/vie_menu.py` (l'image « Averses » du menu).
- **Le haut de l'image, vu du vélo, est à 0,30 radian au-dessus de l'horizon** : ce qui vole doit passer plus bas, sinon personne ne le voit (grues à 0,23, avion et étoile filante sous 0,28 ; le train traverse 48 m avant le viaduc, pas au-dessus de nos têtes).
- Une bête qui attend plus loin sur la route reste, même si un lacet la met un moment derrière nous à vol d'oiseau.
- Le veau a son propre corps (`veau` de `atelier/vie_betes.py`), jamais une petite vache à cornes ; il se tient près de sa mère.
- Les ombres des bêtes sont un peu rapprochées de l'œil (`TACHES_VIE`), sinon une pente les coupe.
- Seul fichier d'avant touché : `code/cycliste/adversaire.js` (`deplier` renommé `deplierNombres`). Sur la voie verte, `suite.js` a une fonction du même nom : les adversaires n'y arrivaient jamais. **La version en ligne a encore ce défaut** (`?adversaires=1` seulement : ils y sont coupés d'office).

## Notes
- **Un circuit de plus** : la nature ne se pose que sur les circuits de `LIEUX_VIE` (`vie.js`), reconnus à leur nom (`COL.id`). Ailleurs, rien : ni bêtes, ni ciel tiré au sort, ni réglage dans les Options. Pour l'y amener : `python atelier/vie_lieux.py` pour ce circuit, une ligne dans `LIEUX_VIE`, et choisir ses bêtes (`SCENES`) : pas de vache de Salers au Japon.
- **L'île grecque a les siennes** (25/12) : cinq rencontres déjà validées, aussi rares qu'ailleurs, un chat, des hirondelles, des moineaux, de petits oiseaux, des papillons. Où elles se posent : `python atelier/grece_vie.py`, à refaire après chaque fabrication de l'île ; qui vient : « la nature, sur l'île » dans `code/monde/grece.js`. Ni averse, ni autre ciel : sa lumière est peinte. L'essai : `python tests/vie.py grece grece-soir`. Le reste est dans `PLAN-GRECE.md`.
- La page à regarder (privée, à Kiki) : « Le monde vivant de Bulle B », avec Garder, À revoir, Jeter sous chaque film. Elle garde ses réponses. Jeter une bête : retirer sa ligne de `SCENES`, puis son fichier `coureur/vie-….gz`.
- Essais du 24/12 au soir : tous bons (petit col à toute heure, voie verte morceau par morceau, à deux, fantôme, adversaires, vestiaire, appareils). Calcul de la nature : 0,04 à 0,2 ms par image sur une machine sans carte graphique ; 22 000 triangles au plus.
- **Mesuré sur l'écran du vélo le 26/12** (petit col, 60 s, deux cyclistes) : sans bête ni averse, 29,1 images/s, calcul 11,0 ms, carte graphique 58 % ; un troupeau de vaches (`?vie=vaches`), 29,1, 11,5 ms, 57 % ; l'averse avec son bruit (`?son=1&vie=1&ambiance=pluie&temps=averse`), 29,1, 11,2 ms, 55 %. Rien ne ralentit. Reste à écouter les sons en roulant.
- Regarder une bête de près dans un film : `outils/vie_film.py … --recul 3` (plus haut que long : `--recul 8.5 --vise .2`, la chouette).
- Deux essais butent sur la lenteur de cette machine : `voie_verte.py photos` dépasse son délai, et rate de la même façon sur la version en ligne ; `vestiaire.py temps` a dépassé deux fois sur sept sa limite de 450 ms, jamais en six passages de la version en ligne, mais quatre mesures alternées donnent la même vitesse (117 ms contre 119 par choix). À repasser sur le PC.

## Les choix du 25/12 à midi et la quatrième passe
Kiki (`c3_`, `mot3`) : « Globalement c'est beaucoup mieux. Attention à la tête des animaux, notamment […] la vache, le veau, le mouton. L'arc-en-ciel est beaucoup trop marqué. »
Gardés : canards, chevreuils, lièvre, renard, tracteur, ciel presque pur, nuages, son de la vache, route mouillée. À revoir : vaches, veau, moutons, chevaux, écureuil, arc, cloches.
- [x] 22. Les têtes (`atelier/vie_quatre_pattes.py`). Ce qui clochait : museau qui pend, mâchoire noyée dans le cou, œil collé au front, bille au bout du nez du mouton. Règles à garder pour toute nouvelle bête :
  - la mâchoire se dessine d'un trait, du dessous de l'oreille au menton : sans lui, de profil, la tête se perd dans le cou ;
  - `paupiere` pose une paupière sur l'œil. Inclinée vers le nez, elle donne un air fâché ; vers l'arrière, un air triste ; presque à plat (`penche` de −10 à −16), un regard doux ;
  - un naseau se pose sur la peau (`s.peau`) puis s'y enfonce un peu : jamais une bille ;
  - si l'inclinaison de la tête change, recaler le bout du nez (`NEZ`, `MUFLE`, `MUSEAU`), sinon la bête ne broute plus au ras de l'herbe.
  - bêtes couchées : voir la cinquième passe
- [x] 23. L'arc-en-ciel : un voile, plus fin, plus pâle, presque effacé en haut (`arcEnCiel` de `pluie.js`). `long` est un mot réservé du langage de la carte graphique : l'arc disparaissait sans erreur. Les cloches (`clarines` de `atelier/sons.py`) : tôle, vers 500 à 800 Hz, très courtes ; deux autres au choix sur la page (`s_cloche_a`, `s_cloche_c`)
- [x] 24. Essais bons ; page de Kiki mise à jour, réponses sous `d4_<nom>` et `mot4`.
  - Pas vérifié : les sons à l'oreille, la fluidité sur l'écran du vélo

## Les choix du 25/12 après midi et la cinquième passe
Kiki (`d4_`) : tout gardé, les trois cloches comprises, sauf la vache blanche et les bêtes couchées, à revoir ; rien à jeter.
- [x] 25. La vache blanche (`court` de `tete_vache`, `cornes`) : ses cornes avaient la couleur de son front et retombaient comme un chapeau. Un croissant plus foncé, au-dessus des oreilles, qui remonte ; tête plus courte, touffe frisée. La limousine partage cette tête. **Une pièce claire posée sur une robe claire se perd** : lui donner sa couleur à elle.
- [x] 26. Les bêtes couchées (`atelier/vie_couchees.py`) : sculptées couchées, quatre fichiers de plus (`vie-vache_couchee.gz`, `charolaise_couchee`, `veau_couche`, `mouton_couche`, 257 Ko en tout, lus seulement quand un troupeau est là). Une bête debout qu'on plie reste une planche. Dans le jeu : `coucher` de `pres.js`. Le veau se couche près de sa mère. Les têtes n'ont pas bougé.
  - Les trois cloches sont dans le jeu (`clarines`, `clarine_seule`, `clarine_ronde`) : chaque troupeau a la sienne pour toute la sortie
- [x] 27. Essais bons (17, puis 4 sur la version finale) ; page de Kiki mise à jour, réponses sous `e5_<nom>` et `mot5`. `outils/vie_film.py --qui vache_couchee` : la bête à suivre de près
  - Pas vérifié : les sons à l'oreille, la fluidité sur l'écran du vélo

## Validé par Kiki (25/12, 14 h 20)
Cinquième passe (`e5_`) : les sept choses gardées, rien à revoir ni à jeter. **Plus rien n'attend un choix d'image dans le monde vivant.** Reste, avant la mise en ligne : l'accord de Kiki, et la mesure sur l'écran du vélo par le compte du PC (`?vie=0` contre `?vie=1`, deux cyclistes ; puis l'averse).
- Dernière série, le 25/12 après midi : 44 essais du jeu entier (petit col, voie verte, Japon, à deux, vestiaire, appareils), tous bons, à deux réserves près, les mêmes qu'avant ce chantier. `japon.py course` dépasse ses délais sur une machine sans carte graphique : le décor se déplie d'un bout par image, à 5 images par seconde il lui faut plus de deux minutes ; même chose sur la version en ligne, et bon avec un délai plus long. `page.py visibilite` coupé en quatre : un quart est à 0,804 pour une limite de 0,8 ; les quatre ensemble font 0,74.

## Trois degrés de rareté (30/12, choix de Kiki) : EN LIGNE le 30/12 (`d4f0c75`), carte blanche de Kiki
Kiki : 0,6 rencontre par heure, « c'est peut-être un peu extrême » ; les oiseaux un peu plus souvent ; chaque animal à sa place et à son heure ; « je veux pas que ça ait l'air scripté ». **Remplace la fréquence de l'étape 15.** Distances, lieux, gestes et troupeaux : inchangés.
- `DEGRES` et `PAR_HEURE` (`vie.js`), un tirage par degré. Courant (petits oiseaux, moineaux, pies, corneilles, canards, hirondelles) : 3 par heure le jour. Peu courant (tous les autres) : 0,7. Rare (chevreuils, renard, hérisson, chouette, grues) : 0,3 ; 0,9 la nuit.
- Mesuré (`python tests/vie.py rare`, soixante heures par cas) : petit col 4,1 par heure le jour, 1,4 la nuit, 1,8 sous l'averse ; voie verte 4,7 le jour ; île 3,8 le jour, 0,3 la nuit (un chat). Les 33 sorties de `tests/vie.py` : bonnes.
- La voie verte n'a que le jour ; les chiffres de ses autres heures sont prêts si elles y viennent.
- Pas remesuré sur le vélo (mêmes bêtes que le 26/12, seulement plus d'oiseaux) : si Kiki sent un accroc, regarder d'abord l'arrivée d'une espèce. Revenir en arrière : `git revert d4f0c75`. Reste : son avis en roulant. Plus tard : des bêtes propres au Japon, rares, à choisir avec lui.

## Le carnet de photos (idée de Kiki, 30/12) : EN LIGNE le 30/12 (`69d0725`), pas mesuré sur l'écran du vélo
Toucher une bête à l'écran du vélo la prend en photo ; le but, les collectionner toutes. Décidé avec lui :
- Pendant la sortie : **seulement le petit clic de l'appareil**, rien qui alourdisse. Les photos se font après la sortie.
- **La bête en grand, jamais un point au loin** ; cadrage moyen permis. « Ce qui est important, c'est d'avoir une jolie photo, même si elle est un peu trichée » : herbe ôtée ou ajoutée, fond flou, carte blanche.
- Fait ainsi (carte blanche) : toucher large (la bête la plus proche du doigt) ; quatre photos gardées par animal, la plus récente devant ; un indice pour ceux qui manquent, sans leur nom ; ni points ni niveaux ; aucune bête qui vienne exprès. Pas fait, à lui demander après quelques sorties : une petite icône quand une bête qu'il n'a pas est à l'écran.
- **Rien que des animaux** (Kiki, 30/12) : ni train, ni tracteur, ni ballon, ni parapente, ni rameurs ; les toucher ne fait rien.
- **Style validé par Kiki le 30/12** (« là où tu as triché, c'est très bien ») : ce qui suit est la règle, pour toute bête présente ou à venir.

**La règle d'une photo** (`outils/vie_carnet.py` la suit)
1. **La bête en grand et entière**, de trois quarts avant, sous l'angle où rien ne la cache ; l'œil fait le tour et compte ce qu'on en voit.
2. **La tête haute** : une bête qui broute, picore ou dort se redresse pour la photo.
3. **Rien entre elle et l'objectif** : jamais un brin flou collé devant ; si l'herbe la cache, on ôte l'herbe à sa hauteur. Un autre du groupe ne se montre que derrière, et seulement chez les grandes bêtes.
4. **Le fond flou, peu à peu** avec la distance ; elle et ce qui la touche restent nets.
5. **En vol** : vu d'en dessous sur le ciel, les ailes ouvertes, jamais par la tranche. Un papillon, lui, est posé sur sa fleur, ailes ouvertes, vu d'en haut et de tout près, le fond très flou.
6. **Dans l'eau** : son reflet, un rond autour d'elle, des rides à plat et la berge d'en face qui s'y reflète. Jamais une eau unie.
7. **La nuit** : un petit flash sur elle seule, le décor reste sombre, l'œil ne luit pas.
8. Le lieu, l'heure et le temps sont ceux de la rencontre : on triche sur l'herbe et la lumière, jamais là-dessus.

**Une bête de plus** (le Japon) : la passer dans l'outil et la regarder avant de la mettre dans le jeu.
`python outils/vie_carnet.py dossier renard@petit-col heron@voie-verte:4 herisson@petit-col/nuit chat@grece` (le numéro : le morceau de décor ; `--k 1` : un autre endroit). Essayé : les 21 scènes d'animaux, plus le tracteur et l'aviron ; au petit col, aussi le soir, la nuit, la neige et la pluie. Les quatre papillons : `papillons@petit-col --robe citron|blanc|azur|orange`.
**Le papillon redessiné** (30/12, carte blanche de Kiki, `atelier/vie_papillon.py`) : quatre espèces de nos prés, le citron, la piéride, l'argus bleu et la petite tortue. Les ailes sont découpées, pas sculptées : un contour, puis des taches posées l'une sur l'autre. La forme fine et la fleur (posture « pose ») ne servent qu'à la photo ; en roulant, 80 triangles, et l'aile garde la lumière même levée. EN LIGNE le 30/12 (`7720c4f` ; revenir en arrière : `git revert 7720c4f`), pas mesuré sur l'écran du vélo.

**Dans le jeu** : `code/vie/photo.js` (toucher, noter, développer, ranger), `code/vie/tirage.js` (le flou et l'eau, sur un autre fil), `code/ecrans/album.js` (« Mes animaux » : le bouton de l'accueil, l'album, les tirages de l'arrivée).
- **En roulant** : le clic (`declic`, `atelier/sons.py`) et 300 caractères notés (`bulle_photos_attente`) ; aucune image, aucun calcul. Son coupé : un petit appareil photo, une seconde. Une photo par animal et par rencontre, 12 au plus par sortie.
- **À l'arrivée**, après les trois images de la sortie, une photo après l'autre. « Reprendre » ou « Rouler » arrête tout de suite, la photo en cours attend. S'il en reste, elles se font au menu, sur le même circuit et à la même heure : jamais une photo de nuit refaite en plein jour ; l'album dit lesquelles attendent. Trois échecs : on l'oublie.
- **Envolée ou enfuie**, elle est photographiée là où on l'avait trouvée. Enfoncée dans le sol dessiné, elle est remontée juste assez.
- **L'album** : 28 animaux, cinq pages (`PAGES_ALBUM`). Les images restent sur l'appareil où l'on roule (base « bulle_album »), jamais envoyées ; un autre appareil a donc son propre album.
- **Une bête de plus** : sa ligne dans `PAGES_ALBUM`, et dans `QUI_EST` si sa sculpture ne porte pas son nom ; un engin va dans `PAS_BETES`. `tests/carnet.py cases` le vérifie.
- `python tests/carnet.py [scènes] --images dossier` : toucher, finir, développer, ranger, dans le vrai jeu ; `tout1` puis `tout2` : chaque animal ; `suite`, `menu1`, `menu0` : repartir au milieu, ce qui attendait, l'appareil qui refuse de garder.
- **Reste** : mesurer sur l'écran du vélo le temps d'une photo (4 à 6 s sur un ordinateur sans carte graphique) ; le Japon, quand il aura ses bêtes.

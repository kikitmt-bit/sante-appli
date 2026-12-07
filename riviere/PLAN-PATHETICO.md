# Pathetico : le plan (7 décembre 2026)

Kiki, après le 3e essai d'Échappée Belle (« rien n'est beau, rien n'est bien ») : **on met Échappée Belle de côté** et on améliore
Pathetico, en y apportant ce qu'Échappée Belle avait de meilleur. Ce plan prime sur `riviere/VELO-GRAPHISMES.md` (phases 2 à 8) et
sur `velo/PLAN-BEAUTE.md`. Rien d'Échappée Belle n'est effacé (`velo/`).

Pour démarrer un lot : « Pathetico : lot N ». Claude relit ce fichier, propose le plan court du lot, attend l'accord de Kiki, et note
l'état ici à la fin.

## Ce que Kiki a dit (7/12)
- **Plus aucun Pokémon dans Pathetico.** Le style des personnages ne colle pas avec celui du cycliste.
- **La ligne de départ et d'arrivée** : l'arche est énorme et moche. À la place, un damier en filigrane, transparent.
- **La nuit** : autour des lampadaires, des points bizarres.
- **La ville est convenue** : des cubes avec une fenêtre, pas d'architecture, pas de vie, on n'y croit pas.
- **On se lasse vite** : c'est toujours la même ville, le même style, les mêmes enchaînements. Par exemple, à la fin d'une forêt,
  il y a souvent une descente, puis les barrières, puis on rejoint la route principale.
- **Il veut de la variété** : du relief, un pont d'où l'on voit la ville en contrebas, une montagne qu'on attaque, un tunnel ou une
  grotte, un train qui passe à côté…
- **Le point fort d'Échappée Belle** : le personnage habillable et le vélo qu'on change pièce par pièce. Prendre le meilleur des
  deux mondes.
- **Voir les images par seconde** à l'écran, pour savoir à quel point c'est fluide ou non.

## Ce que je retiens d'Échappée Belle (pour ne pas recommencer)
1. **Rien ne se montre sans avoir été contrôlé de près.** Les haies et les moutons qui flottaient, les balcons qui scintillaient,
   les bancs sans pieds, l'ombre ridicule : tout ça se voyait sur une capture rapprochée. Il faut un contrôle automatique et une
   inspection, avant que Kiki voie quoi que ce soit.
2. **On garde ce que Pathetico a déjà appris** : jamais de faces superposées, des objets posés au sol (`PIED_OBJET`), jamais de hasard
   par sinus sur le vélo, le monde construit pendant le chargement, les mesures sur le vrai vélo.
3. **Le personnage était bien, parce qu'il a eu du temps** (5 étapes). Le monde doit avoir le même soin, objet par objet.

## Les règles qui ne bougent pas
- 30 images/s qui tiennent sur l'écran du vélo, et une mesure sur le vrai vélo à chaque lot.
- Sur le PC/tablette : rien ne change sans images avant / après.
- **Un objet neuf passe la douane avant d'entrer dans le jeu** (voir le lot 1) : posé au sol, aucune face superposée, encre stable
  d'une image à l'autre, vu de près et de loin.
- On ajoute du contenu, on ne casse pas le moteur : la piste, le terrain, la ville libre, les tronçons et le câble restent.
- Le dépôt est public : jamais de donnée perso, et jamais d'image ou de musique qui ne soit pas à nous.

## Les lots, dans l'ordre conseillé

### Lot 1 — Les corrections visibles tout de suite, et les garde-fous (Opus 5.5, effort élevé)
- **Le compteur d'images par seconde** : ⚙ Réglages → « Afficher les images/s ». Il existe déjà (`jeu.js`), mais seulement par
  l'adresse ; il passe dans les réglages, gardé sur l'appareil.
- **La ligne de départ et d'arrivée** : plus d'arche. À la place, un damier peint au sol, en transparence, et une fine bande en
  filigrane au-dessus de la route.
- **Les lampadaires la nuit** : le halo en points tramés devient une lueur douce et ronde, avec une flaque de lumière nette au sol.
- **Les Pokémon retirés du mode vélo** : faune, Ronflex, compagnon, Pokémon du décor, raretés du ciel. En attendant le lot 5, les
  coins de faune restent vides plutôt que mal remplis.
- **La douane du décor** (`riviere/outils/douane.py`, sur le modèle de celle du personnage). Pour chaque recette d'objet :
  - est-ce qu'il touche le sol ?
  - a-t-il des faces superposées (les balcons et les volets qui scintillent) ?
  - quelle est sa taille, et combien de triangles ?
  Puis une **chasse au scintillement** : deux captures à une demi-seconde d'écart, caméra immobile, et on compare les pixels
  (fenêtres, balcons, contours au loin). Tout ce qui clignote sort en rouge.
- **L'encre au loin** : le contour s'affine avec la distance, au lieu de garder les gros traits sur les collines du fond.

### Lot 2 — Ton coureur et ton vélo, ceux d'Échappée Belle (Opus 5.5, effort élevé)
Je recommande de **reprendre ce qui est fait**, plutôt que de le refaire :
- la figurine habillable (`velo/jeu/figurine.js`) ;
- le vélo par pièces (`velo/jeu/velopop.js`) ;
- les animations (`velo/jeu/coureur.js`).

Ils sont faits avec le même three.js que Pathetico, et déjà mesurés sur le vélo (5 coureurs à 29 images/s).

Ce qu'il faut faire :
- **les éclairer comme le monde de Pathetico** (même soleil, même heure, même nuit), pour qu'ils ne fassent pas « collés » ;
- **une vraie ombre sous le vélo** : une ombre douce aux contours du vélo et du coureur, jamais une forme inventée ;
- **le vestiaire dans le menu** : la garde-robe et l'atelier du vélo (cadre, roues, pneus, selle, guidon, compteur, valves, petits
  plus, couleurs) ;
- **les points noirs relevés par Kiki sur le vélo** : la selle reliée à sa tige et visible (plus de noir sur noir), un vélo net, la
  caméra bien dans l'axe.

Le dresseur B, le vélo de ville, le VTT et le vélo de course de Pathetico restent dans le code, mais ne se montrent plus.

À décider avec Kiki plus tard : comment on gagne les habits et les pièces (kilomètres, défis, cols, jours d'affilée…).

### Lot 2b — Un coureur plus beau (Opus 5.5, effort élevé)
Kiki, 7/12, en lançant le lot 2 : « le rendre un peu plus réaliste, un peu plus beau, un peu moins prototype », parce que toute la
direction artistique part du coureur. À faire avant le lot 3 (et avant la charte du monde) :
- regarder le coureur d'Échappée Belle dans Pathetico, de près, en roulant, de dos (la vue du jeu) et de trois-quarts (vestiaire,
  film de fin), et lister ce qui fait « prototype » : proportions, plis des habits, mains, chaussures, casque, cheveux, la façon
  dont il est assis, les gestes ;
- le corriger dans l'atelier (`velo/atelier/`, Blender par script) et dans `velo/jeu/coureur.js` (la pose), jamais à la main ;
- le vélo aussi s'il fait jouet (épaisseurs, jonctions, roues) ;
- montrer à Kiki des images avant / après sur le même plan, et mesurer sur l'écran du vélo (un coureur proche : 15 000 triangles
  au plus, 30 images/s qui tiennent).

**Fait (7/12, « chantier 1B », branche `pathetico-1b-cycliste`, pas encore fusionnée ni vue sur le vélo)**, dans `velo/jeu/figurine.js`,
`gabarit.js`, `velopop.js` (le vestiaire n'a pas bougé : mêmes identifiants, mêmes choix gardés) :
- **le banc de captures** `velo/essais/banc/` (`python velo/essais/banc/banc.py <étiquette>`, riviere/serveur.py lancé) : mêmes vues,
  même lumière, même pose à chaque fois (vue du jeu à la vraie taille, dos, trois-quarts, profil, face, bassin, têtes, compteurs sur
  les quatre guidons et guidon tourné, un tour de pédale assis et en danseuse en GIF) ; images dans `velo/planches/banc/` (hors dépôt) ;
- **maillot et cuissard** : le torse suit deux os à la fois (fini les marches et le maillot qui traverse le cuissard quand il se
  penche) ; maillot à ourlet plus bas derrière qui couvre le haut du cuissard, bande élastique, trois poches dans le dos, nouveau
  motif « Écharpe » (motif par défaut), cuissard à bande sur le côté et petit élastique en bas, fesses et hanches plus pleines ;
- **le compteur** sur un vrai support : deux colliers sur le cintre, deux bras, une platine, le boîtier quart de tour, le compteur
  relevé vers le coureur ; il tourne avec le guidon, sur les quatre guidons (chopper compris) ; le compteur à aiguille regarde enfin
  le coureur, la banane est tenue par un élastique ;
- **la tête** : coiffure courte (nuque dégagée, pattes) et mèche (longue, couvre la nuque, dépasse du casque en épis) qui se
  reconnaissent de dos, même casquées ; vraies lunettes de vélo enveloppantes ; casque de route à longues fentes dans un rebord et
  molette de serrage derrière ; oreilles arrondies, sourcils décidés ;
- **coût** : coureur par défaut 10 981 → 13 836 triangles (sous les 15 000) ; contrôle de la figurine : 0 défaut sur toutes les vues.
- ~~reste : épaules, casque aéro~~ : faits à la 2e passe ci-dessous ; mesure sur l'écran du vélo à faire.

**2e passe (8/12, Kiki : « le vestiaire, le personnage et le vélo, un des points les plus importants » ; un seul vélo dont on change
le cadre, la position, le guidon, la largeur des pneus, et tout s'emboîte)**, même branche :
- **le coureur** : épaules en vrai deltoïde lisse ; casque aéro qui dégage le visage (coque plus étroite, bosse pour les oreilles,
  visière qui descend sur les côtés) ; chaussures d'une seule forme galbée (vélo à molette et cale, baskets à semelle épaisse,
  bottes) ; short et pantalon qui ne débordent plus aux hanches ; tutu qui reste à plat quand il se penche ; sac à dos au milieu du dos ;
  cape d'une couleur qui tranche sur le maillot ;
- **les mains serrent le guidon** (`serrer` de `coureur.js`) : les doigts en deux morceaux se replient en trois phalanges, le pouce
  passe dessous, et la main tourne sur elle-même selon la prise : chaque prise du vélo dit où regarde le dos de la main
  (`userData.dos`, `dosMains` de velopop.js : dessus sur un guidon plat, dehors sur des cocottes ou des cornes) ;
- **le vélo modulable** (`velopop.js`, deux nouvelles pièces, le vestiaire les montre tout seul) :
  - « Position » (Allongée, Sportive = le vélo d'avant, Droite) : bagues et potence (`cockpit`) ; le coureur s'y penche tout seul ;
    le chopper ne bouge qu'à moitié ;
  - « Largeur des pneus » (Fins, Mixtes, Larges) : le pneu grossit vers l'intérieur (même diamètre, le coureur ne bouge pas), la
    jante rétrécit, les crampons passent sur trois rangs ; la fourche, les bases et les haubans s'écartent juste assez
    (`degager` : ils contournent la vraie forme du pneu), les bases s'allongent et le plateau s'écarte pour ne jamais se toucher ;
  - un cadre « Tout-terrain » : tube horizontal plongeant, tubes plus gros, fourche suspendue (fourreaux clairs, jambes sombres) ;
  - sonnette, trompe et rubans posés sur la vraie ligne de chaque guidon (`guidonLigne`, `barreEn`), rubans au bout du guidon ;
    panier devant le compteur, jamais sur le pneu ni sous les mains ; fanion qui penche en arrière (il coupait le dos du coureur) ;
  - **le contrôle** (`contacts`, `userData.contacts`, `__mesures.contacts` du banc) : aucun tube ne touche un pneu ni le plateau,
    sur les 144 vélos (4 cadres × 3 largeurs × 4 guidons × 3 positions, tous les petits plus) ; il a trouvé que le col de cygne
    traversait la roue avant de 2 à 3 cm et que les bases frôlaient le pneu : corrigés ;
- **banc** : planches `planche-velo-cadres`, `-guidons`, `-extras`, `-danse` (vues `veloprofil`, `pneuar`, `veloav`, `cockpitnu`,
  `mainsface`, `profilg`, `mainav`, `mainext`) ; 0 défaut du coureur sur tout le banc ;
- **coût** : coureur par défaut 14 548 triangles, vélo par défaut 8 708 (6 772 avant : bases qui contournent, serrage de potence,
  pattes) ; au-dessus des 15 000 : casque de football (16 564), costume (15 576), cape (15 280), sac (15 208), baskets (15 060) ;
- **allègement (8/12, Kiki : « alléger les pièces »)** : même dessin, moins de triangles : cheveux en 7 rangées au lieu de 10
  (mêmes 72 colonnes : sinon la frange de la mèche se hache), écharpe du maillot, chaussures (10 côtés), veste du costume, grille,
  bande, logo et bagues du casque de football ; coureur par défaut 14 548 → **13 784**, toutes les pièces sous 15 000 (la plus
  lourde : casque de football, 14 952) ; avant / après : `velo/planches/banc/comparaison/7-allegement.png` ;
- **reste** : mesure sur l'écran du vélo ; mains encore un peu « pavés » de près ; deux pièces lourdes ensemble (casque de football
  + cape) dépassent encore 15 000.

### Lot 2c — Le cycliste vivant et le vélo fin (Opus 5.5)
Kiki, 8/12 : des gestes réalistes calculés à chaque image, et un vélo et un coureur plus fins, sans rien casser.

**Fait (8/12, branche `pathetico-2c-vivant`, partie de `pathetico-1b-cycliste` ; pas encore fusionnée, publiée ni vue sur le vélo)**,
dans `velo/jeu/coureur.js`, `figurine.js`, `velopop.js` (le vestiaire n'a pas bougé : mêmes identifiants, mêmes choix gardés, même
interface) et un petit branchement dans `riviere/contenu/montures/figurine.js` :
- **les gestes** (`Equipage.poser`) :
  - la cheville travaille : talon bas pendant la poussée, pointe basse en remontant, un peu plus en danseuse ; la pédale suit la
    semelle (une seule courbe pour le pied et la pédale) ;
  - dans un virage, le vélo penche et le coureur un peu moins (le buste se redresse d'un quart, la tête garde l'horizon) ;
    Pathetico passe maintenant l'inclinaison au coureur (`virage`) au lieu de tout pencher d'un bloc ;
  - les mains changent de prise seules, après 1,2 s de la même envie (pas de va-et-vient) : en haut du cintre dans les côtes, en
    bas en descente rapide et au-dessus de ~49 km/h, sur les cocottes sinon ; avant un virage serré (Pathetico regarde 8 à 20 m
    devant : `virageProche`), l'index et le majeur s'allongent vers les leviers de frein, et la main quitte le haut du cintre ;
  - de temps en temps (60 à 150 s), il boit au bidon : la main droite le prend dans son porte-bidon, le porte aux lèvres, tête en
    arrière, le remet ; seulement sur le plat, à allure régulière, en ligne droite, et seulement si le vélo a un bidon ; après une
    côte (20 s de montée puis 3 s de plat), il s'étire : redressé, mains en haut, le bras gauche au ciel, la nuque qui roule ; si la
    route change, le geste s'abrège (`GESTES_VELO`, `gestesAuto`, `e.jouer("boire" | "etirer")`) ;
  - l'effort monte dans les épaules (haussées, avancées), la tête marque chaque coup de pédale quand ça force ; en danseuse les
    épaules roulent à l'opposé du vélo ;
  - la fourche suspendue du tout-terrain s'enfonce (2,5 cm au plus, ressort amorti) aux réceptions (`VELO.choc`) et sur les pavés
    et la terre (`cahots`), l'avant du vélo s'abaisse d'autant ;
  - à grande vitesse, les bâtons et les rayons des roues laissent place à un voile translucide (dès ~25 km/h, plein vers 47 km/h).
- **le vélo plus fin** (`velopop.js`) : la chaîne tourne avec le pédalier (de vrais maillons qui avancent ; `VeloPop.lienChaine`
  pour un vélo cloné), cassette de pignons, dérailleur arrière (chape et galets) et avant, leviers de frein sur les quatre guidons,
  étriers sur jante (pneus fins) ou disques et étriers (pneus mixtes et larges, tout-terrain), gaines de câbles jusqu'aux freins et
  au dérailleur ; pédales automatiques avec des chaussures de vélo, pédales plates à picots sinon (le vélo porte les deux,
  `Figurine.habiller` choisit) ; le té de la fourche du tout-terrain ne touche plus le pneu (douille plus courte) ;
- **le coureur plus fin** (`figurine.js`) : mollet galbé qui s'affine en tendon d'Achille, rotule, index à part (il se tend vers le
  frein), pavés des mains plus légers pour rester sous le budget ;
- **contrôles** : 0 contact tube / pneu / plateau sur les 144 vélos (avec freins, câbles et transmission), `Figurine.controler` à 0 ;
  tests `test_pathetico`, `test_velo` bons ;
- **banc** : vues `transmission`, `chaine`, `freins`, `freinar`, `pedalier(d)`, `jambe(dos)`, caméra libre `?vues=cam&cam=px,py,pz,cx,cy,cz,fov` ;
  réglages `virage`, `frein`, `vitesse`, `fourche`, `geste` + `gt` ; planches `2c-*` et GIF `tour2c-*` ; `__tousContacts()` ;
  images dans `velo/planches/banc/2c-avant/` et `2c-apres/` (hors dépôt) ;
- **coût** : coureur par défaut 13 784 → **13 768** triangles (la pièce la plus lourde, le casque de football : 14 952 → 14 936, toujours sous 15 000) ; vélo par défaut 8 708 → **11 304** (chaîne 224, freins, câbles, dérailleurs, cassette, disques ; le plus lourd : 11 220 → 13 864) ; la chaîne se recalcule à chaque image (~56 maillons, rien de mesurable sur ce PC) ;
- **pas encore** : vu par Kiki, regardé en roulant dans Pathetico à pleine vitesse (le panneau de Claude tournait à ~1 image/s :
  chargé, sans erreur, posé), mesuré sur l'écran du vélo.
- **pour plus tard (rien fait)** : taille des roues réglable (BMX), lumières la nuit, garde-boue et sacoches, versions allégées au
  loin, vélos spéciaux (cargo, tandem) après « rouler à deux ».

### Lot 2d — Les vitesses, le fantôme, le coureur au loin, le vent (Opus 5.5)
Kiki, 8/12, après le lot 2c : « tu peux enchaîner les 4 chantiers » (mesure sur l'écran du vélo plus tard).

**Fait (8/12, même branche `pathetico-2c-vivant` ; pas fusionnée, publiée ni vue sur le vélo)**, dans `velo/jeu/coureur.js`,
`figurine.js`, `velopop.js`, le banc, et `riviere/contenu/montures/figurine.js` (`coureurSuitTes`) ; le vestiaire n'a pas bougé :
1. **Les vitesses qu'on voit** : 8 pignons, et deux plateaux sur les vélos de route et tout-terrain (un seul en ville et en BMX) ;
   la vitesse du jeu (`BT.braquet` sur 15, ou devinée d'après la vitesse sans vrai vélo) choisit plateau et pignon (`rapport`) ;
   quand on change, la chape du dérailleur glisse, la chaîne glisse d'un pignon à l'autre (on calcule le trajet de la chaîne pour
   chaque combinaison et on passe en douceur de l'un à l'autre) ; le plateau d'abord, puis les pignons un par un, et seulement en
   pédalant. Cadence des jambes lissée (0,45 s). **Danseuse et sprint d'après les watts** comparés à ton effort habituel
   (`JAMBES.pref`, moyenne sur ~0,7 s) : en côte (plus de 4 %), danseuse au-delà de 1,55 fois (il se rassoit sous 1,3) ; sur le
   plat, sprint au-delà de 2,3 fois (fin sous 1,9) ; sans vrai vélo, d'après la pente et une grosse accélération ; sprint = mains
   en bas, vélo qui balance plus fort, tête basse. **La fatigue** monte quand l'effort reste haut (environ 2 min), redescend au calme ou à
   l'arrêt : buste qui s'affaisse, épaules basses, tête qui tombe, bassin qui roule plus, souffle plus ample.
2. **Le fantôme et les grands moments** : quand ton fantôme revient de 2,5 à 15 m derrière toi, il jette un coup d'œil par-dessus
   l'épaule de son côté (toutes les 20 s au plus) ; quand tu le doubles, un petit salut de la main (toutes les 30 s au plus) ; au
   passage de la ligne, le bras gauche levé, les deux bras sur un record (`S.fete`, gestes `fete` et `feteRecord`, `salut`) ; à
   l'arrêt, pied à terre et il regarde autour de lui après 2,5 s ; au départ, 1,1 s debout sur les pédales pour relancer.
3. **Le coureur au loin plus léger** (prépare « rouler à deux ») : de 12 à 30 m, plus de chaîne, câbles, cassette ni dérailleurs, et
   les roues en voile ; au-delà de 30 m, une figurine simplifiée (`figurineLoin`, même squelette, mêmes gestes : 4 657 triangles au
   lieu de 13 768) ; le fantôme aussi (`e.detail(n)`).
4. **Le vent et les pneus** : la cape, la cravate et le bas du dos du maillot ondulent avec la vitesse (dans le shader, rien à
   calculer en plus : attribut « flotte » ; aussi dans Pathetico, éclairé par le monde) ; les pneus s'écrasent un peu sous le poids
   (4 mm pour les fins, 1 cm pour les larges, le vélo descend d'autant). La poussière existait déjà dans Pathetico (rien ajouté).
- **banc** : planches `2d-braquet-01|07|08|15` (planche `2d-vitesses`), `2d-fatigue0|1`, `2d-sprint`, `2d-regard`, `2d-salut`,
  `2d-fete`, `2d-feterecord`, `2d-arret`, `2d-loin0|1|2`, `2d-cape0|1`, `2d-maillot1`, `2d-pneus`, `2d-pneus-route` ; réglages
  `braquet`, `fatigue`, `sprint`, `vent`, `detail`, `regard=d|g` ; images dans `velo/planches/banc/2d-apres/` (hors dépôt).
- **vérifié dans Pathetico** (velo-quais, Auto) : jambes à la cadence du jeu (63 à 70 tr/min), passage du grand au petit plateau puis
  des pignons quand ça accélère, fête du record, aucune erreur.
- **coût** : coureur par défaut inchangé (13 768 triangles de près, 4 657 au loin) ; vélo par défaut 11 304 → **11 632** (3 pignons
  et un plateau de plus), **9 388** au-delà de 12 m ; la chaîne passe d'un trajet à l'autre à chaque image (rien de mesurable sur ce PC).
- **défauts connus** : en ville (un plateau, 8 pignons pour 15 vitesses), certains changements ne bougent pas la chaîne ; le vent dans
  le maillot et l'écrasement des pneus sont discrets ; certaines tenues lourdes ensemble (chemise hawaïenne + casque viking + cape +
  short) dépassent 15 000 triangles de près (déjà avant ce lot) ; rien mesuré sur l'écran du vélo.

### Lot 2e — Moins mais mieux : selles, carré, ni câbles ni ombre (Opus 5.5)
Kiki, 8/12, après son essai sur le vélo (lots 2c et 2d dans `main`) : câbles de frein invisibles, coûteux et pas beaux ; selles
« pas très belles et buggées » (pas la forme d'une selle, le coureur rentre dedans, ressorts à côté ; les fantaisies buggées) ; cheveux
longs buggés derrière, ils touchent les vêtements ; l'ombre du vélo fait bizarre (rien d'autre n'a d'ombre) ; 25 images/s au lieu de 29.

**Fait (8/12, branche `pathetico-2e`, partie de `main` ; pas fusionnée)** :
- **plus de câbles** (`velopop.js`) : ni frein ni dérailleur ; leviers, freins et dérailleurs restent ;
- **plus d'ombre sous le coureur** (`contenu/montures/figurine.js`) : ni sa silhouette vue du soleil (une passe de dessin en moins à
  chaque image) ni l'ellipse de surfaces.js ; `?ombre=1` la rend pour comparer (`OMBRE_ACTIVE`) ;
- **deux selles refaites, les autres retirées** : une vraie coque tirée d'un plan vu de dessus (`coque` : largeur, dessus, dessous le
  long de la selle, bouts arrondis et fermés), le dessus à la couleur choisie, le dessous noir, et le dessus de l'assise à la même
  hauteur pour toutes (`SELLE_DESSUS`), avancée de 3 cm (l'arrière ne dépasse plus des fesses) : la **selle de course** (longue,
  fine, l'arrière un peu relevé, le nez étroit, deux rails sur le chariot) et la **selle à ressorts** (large, épaisse, deux ressorts en
  spirale SOUS l'arrière, un fil d'acier du nez aux ressorts) ; la banane et la licorne retirées (une selle retirée gardée sur un
  appareil devient la selle de course ; le vestiaire n'a pas bougé, il lit la liste) ;
- **les cheveux longs deviennent un carré** (`figurine.js`, même identifiant `longue`, nommé « Carré ») : coupé à la mâchoire sur les
  côtés et à la nuque derrière, du volume en bas, les oreilles couvertes ; il ne descend plus jusqu'au col ; sous un casque, il dépasse
  sous le bord ;
- **banc** : plusieurs caméras libres (`cam`, `cam2`, `cam3`…), planches `2e-selle-course(-noire)(-assis)`, `2e-selle-confort(-assis)`,
  `2e-carre(-casque)` dans `velo/planches/banc/2e-apres/` (hors dépôt) ;
- **contrôles** : 0 défaut sur toutes les pièces du coureur, 0 contact sur les 144 vélos, vu dans Pathetico (vestiaire : deux selles ;
  course : pas d'ombre, aucune erreur) ; tests `test_pathetico`, `test_velo`, `test_regles` bons ;
- **coût** : vélo par défaut 11 632 → **10 724** triangles (sans câbles, selle plus fine malgré sa vraie forme) ; avec la selle à ressorts
  11 640 ; au-delà de 12 m 9 680 (avant 9 388 : les câbles étaient déjà cachés de loin, la vraie selle coûte un peu plus que l'ancien
  ovale) ; le carré 11 168 triangles sans casque (avant, cheveux longs : 11 404) ; plus de passe d'ombre ;
- **pas encore** : mesuré sur l'écran du vélo (images/s), vu par Kiki.

### Lot 3 — Une architecture qui a de la gueule (Opus 5.5, effort très élevé)
Aujourd'hui, un bâtiment est un cube percé de fenêtres. À la place, **un kit de façades** : un bâtiment s'assemble par étages, et
chaque étage tire ses pièces dans le style de la ville.
- **Les pièces** :
  - un soubassement (vitrine, porche, porte cochère, arcades) ;
  - des étages (fenêtres à encadrement, volets, balcons à garde-corps, jardinières, bow-windows) ;
  - une corniche ;
  - des toits variés : à deux pans, à quatre pans, mansardés, en terrasse, à pignon, avec lucarnes, cheminées et antennes ;
  - les détails : enseignes, stores, gouttières, linge, climatiseurs, plaques de rue.
- **Les styles de ville**, au moins six :
  - le bourg de pierre ;
  - le village provençal (crépi ocre, tuiles rondes, volets pastel) ;
  - les colombages de l'Est ;
  - les immeubles haussmanniens (balcons filants, toits de zinc) ;
  - le chalet de montagne ;
  - le port breton (granit, ardoise).
  Plus tard : la ville moderne et la zone d'activités.
- **Les lieux qui font une ville** : église et clocher, mairie et son drapeau, halle du marché, fontaine, café en terrasse, gare, pont
  de pierre, square avec kiosque, monument.
- **Les fenêtres vivantes** : de faux intérieurs (une lampe, un rideau) qui s'allument le soir, sans ajouter de géométrie.

Chaque pièce passe la douane. Un bâtiment de la rue ne coûte pas plus qu'aujourd'hui : on fusionne les pièces, et une version simple
sert au loin.

### Lot 4 — La diversité des parcours : de vrais grands moments (Opus 5.5, effort très élevé)
Aujourd'hui, un circuit à vélo = une ville + une campagne, avec des raccords qui se répètent. À la place, **un parcours est un
enchaînement de grands moments**, tirés dans un grand catalogue, avec des règles pour ne jamais se répéter, ni dans la sortie, ni
d'un jour à l'autre (la mémoire des derniers circuits est gardée sur l'appareil).

Le catalogue de départ, une trentaine de grands moments :
- **le relief** :
  - le col en lacets ;
  - la montée en forêt ;
  - le belvédère d'où l'on voit la ville en contrebas ;
  - la descente vers la vallée ;
  - les gorges ;
  - la crête ;
- **les ouvrages** :
  - le viaduc au-dessus de la vallée ;
  - le pont suspendu ;
  - le tunnel dans la montagne ;
  - la galerie à arcades au bord d'une falaise ;
  - le barrage ;
- **l'eau** :
  - le tour d'un lac ;
  - le bord de mer et sa falaise ;
  - le port ;
  - la rivière qu'on longe ;
  - le gué ;
- **la campagne** :
  - les vignes en terrasses ;
  - les champs de lavande, de colza, de tournesols, de blé ;
  - le verger ;
  - la ferme et sa cour ;
  - la forêt dense ;
  - la lande ;
- **ce qui passe** :
  - **la voie ferrée qu'on longe, avec un train qui passe** ;
  - le passage à niveau ;
  - l'autoroute qu'on enjambe ;
  - l'aérodrome et son petit avion ;
- **la ville** :
  - l'entrée par le faubourg ;
  - la grand-rue ;
  - la place du marché ;
  - le village perché qu'on voit de loin, puis qu'on atteint ;
  - le château.

Chaque grand moment arrive avec son relief, son décor, ce qu'on voit au loin, et son raccord avec le suivant. Les raccords sont
nombreux et tirés au sort (fini « descente, barrière, route principale » à chaque fois).

Le circuit du jour et le générateur à vélo (« Créer un circuit ») piochent dans ce catalogue. Réglages : longueur, relief, ville ou
nature, et des cases (« avec un col », « avec la mer », « avec un train »…).

### Lot 5 — La vie (Opus 5.5, effort très élevé)
Tout le monde est fait dans la même langue que ton coureur : **les figurines**. Plus aucun décalage de style.
- **Les habitants** : le boulanger sur le pas de sa porte, des gens en terrasse, des promeneurs avec leur chien, des enfants qui
  applaudissent dans les côtes, des jardiniers, des pêcheurs au bord de l'eau. Ils sont animés (ils marchent, se retournent sur ton
  passage, font coucou). Au loin, ils sont simplifiés.
- **Les autres cyclistes** : un groupe qui roule devant, quelqu'un qu'on double, un cycliste qui te dépasse dans une descente.
- **Les bêtes, refaites avec le même soin** : vaches qui broutent et lèvent la tête, moutons, chevaux au pré, chien qui court le long
  de la clôture, poules dans la cour de ferme, canards sur l'étang, oiseaux qui s'envolent, chat sur un muret.
- **Ce qui roule** : les voitures (le garage existe déjà), un tracteur, un bus, le train du lot 4, un vélo garé contre un mur.
- **Ce qui bouge tout seul** : la fumée des cheminées, les drapeaux, le linge, les fontaines, les éoliennes.

On remplit les places laissées par la faune Pokémon (une rencontre tous les 100 à 200 m), avec la même règle : une scène qui va avec
l'endroit, gardée seulement si on la voit en arrivant.

### Lot 6 — Le jeu, sans Pokémon (Opus 5.5, effort élevé)
- **Les défis d'effort** remplacent Ronflex et gardent l'esprit des fourches que Kiki aime :
  - « Le train arrive ! » : sprinter pour passer le passage à niveau avant la barrière, sinon on attend qu'il passe ;
  - « Le troupeau traverse ! » ;
  - un tracteur à doubler dans une côte ;
  - la fourche : la route, ou le chemin des vignes.
- **Des sprints et des cols chronométrés** : banderoles légères, maillot à pois au sommet, records à battre.
- **Des rivaux à ton allure**, dans la roue desquels on peut se mettre. **L'aspiration se sent pour de vrai**, par le câble qui
  pilote la résistance.
- **Le film de fin** (déjà fait) rejoue ces moments avec ton coureur.

### Lot 7 — Les ambiances et le départ (Opus 5.5, effort élevé)
- Les heures et la météo existent déjà. On les enrichit et on les rend plus belles :
  - le matin doré ;
  - la brume qui se lève ;
  - la fin d'après-midi ;
  - le coucher de soleil, avec les fenêtres qui s'allument ;
  - l'orage puis l'arc-en-ciel.
- **Un départ mis en scène** : un plan qui plonge du ciel sur ton coureur, quelques habitants, et le compte à rebours.
- Plus tard : les saisons (printemps fleuri, automne roux, hiver sous la neige).

### Lot 8 — Le rameur et le marcheur elliptique, sans Pokémon (Opus 5.5, effort élevé)
Les mêmes figurines :
- au rameur, ton personnage dans un skiff ou un kayak (qu'on change comme le vélo) ;
- au marcheur, ton personnage qui court.
Les décors des lots 3 à 5 servent aussi sur l'eau et à pied.

## Le tableau

| Lot | Ce que Kiki verra | Modèle | Effort |
|---|---|---|---|
| 1 | Images/s à l'écran, damier au lieu de l'arche, lampadaires propres, plus de Pokémon à vélo, plus de scintillement | Opus 5.5 | élevé |
| 2 | Son coureur habillable et son vélo à pièces dans Pathetico | Opus 5.5 | élevé |
| 2b | Un coureur plus réaliste, plus beau, moins prototype | Opus 5.5 | élevé |
| 3 | Des villes qui ont une architecture, six styles | Opus 5.5 | très élevé |
| 4 | Des parcours faits de grands moments : cols, viaducs, tunnels, train, mer… | Opus 5.5 | très élevé |
| 5 | La vie : habitants, cyclistes, bêtes, train, voitures | Opus 5.5 | très élevé |
| 6 | Le jeu : défis d'effort, sprints, cols, rivaux, aspiration | Opus 5.5 | élevé |
| 7 | Les ambiances et le départ en plan du ciel | Opus 5.5 | élevé |
| 8 | Le rameur et le marcheur sans Pokémon | Opus 5.5 | élevé |
| — | Petites retouches | Sonnet 5.5 | moyen |

Ordre conseillé : **1, puis 2**. C'est rapide, et Kiki voit tout de suite la différence, avec un personnage qui lui plaît. **Ensuite 3
et 4 ensemble sur un circuit d'essai.** C'est là que se joue « je ne me lasse pas ». Puis 5, 6, 7, et 8 pour finir.

## État
- 7/12 : plan écrit, en attente de l'avis de Kiki.
- 7/12 : Kiki : « Oui, lot 1 ». **Lot 1 fait (pas encore publié ni vu sur le vélo)** :
  - **images par seconde** : ⚙ Réglages → « Les images par seconde » : Les afficher / Les cacher (`riviere_ips_ecran`, `IPS_ECRAN`,
    `majIpsEcran` de jeu.js) ; affichées par défaut, comme avant ;
  - **départ** : sur une route, plus d'arche, deux rangées de carrés blancs de 50 cm peints en travers de la voie (`damierDepart` de
    `contenu/objets/kanto.js`) ; sur l'eau, l'arche reste (pas de sol où peindre). La bande en filigrane au-dessus de la route n'est
    pas faite (le damier suffit, à revoir avec Kiki) ;
  - **lampadaires la nuit** : une lueur douce et ronde, qui ne palpite plus (halo de `ambiance.js`) ; la flaque au sol n'est pas faite ;
  - **sans Pokémon à vélo** : `SANS_POKEMON` (depart.js, vrai à vélo ; `?pokemon=0|1`) : plus de Pokémon ni d'habitants de Rouge
    Feu dans le décor, plus de faune, de Ronflex, de raretés du ciel, d'adversaires Pokémon ni de compagnon (panier vide), plan
    du circuit avec un rond jaune, plus de crédit Pokémon en bas, menu « Ton cycliste » / « Ton vélo » ; le dresseur reste
    jusqu'au lot 2 ;
  - **la douane du décor** (`python riviere/outils/douane.py [circuits]`, sans circuit : ceux du jour à vélo) : faces du même
    objet dans le même plan qui se recouvrent et se battent, objets qui flottent. Le moteur corrige tout seul à la construction
    (`ranger` de `moteur/forme.js`) : une face cachée derrière une autre est effacée, une petite face posée sur une grande avance
    de 1,2 cm. Résultat : velo-quais 1 382 → 9, ville-bois 0, rame-ile 20 (sous-face des ponts de pierre, petits morceaux), 3
    circuits du jour à vélo : 0 ; nénuphars et porte d'écluse corrigés dans leur recette ; aucun objet ne flotte. Coût : +0,7 à
    1,1 s de construction du décor sur ce PC (à mesurer sur le vélo). La comparaison de captures pixel par pixel n'est pas faite ;
  - **encre au loin** : le contour s'efface entre 22 et 110 m (avant : 55 et 120), sur tous les appareils ;
  - **page plus légère** : `page.py` retire aussi les commentaires en bout de ligne (2 502 → 2 399 Ko, budget 2 500).
- 7/12 (nuit), Kiki : « Oui, 1 à 4 », après sa question sur les 2 500 Ko (une alarme posée par Claude le 14/11, pas une limite) :
  1. **le mode vélo du Menu perso** : 12 applis du menu d'origine désactivées tant qu'on est dans le Menu perso, rallumées par « Menu
     d'origine » (`velo-ecran/ADB.md`, « Le mode vélo ») ; installé sur le vélo et essayé (aller-retour) ;
  2. **les planches des Pokémon hors de la page** sur Cloudflare (`page(…, planches_a_part=)`, `planches-<empreinte>.json`, `LOT_URL`,
     `lotAPart` de sprites.js) : la page passe de ~2,4 Mo à 1 731 Ko ; le fichier n'est lu que si un Pokémon en a besoin (rameur,
     marcheur), jamais à vélo (`changerNageur` ne fait rien sans Pokémon) ; l'alarme du test passe à 2 000 Ko ;
  3. **le rapport du vélo** dit en plus le temps pour recevoir et lire la page, l'heure du menu et la mémoire du jeu
     (`pageEtMemoire` de capteurs.js ; le temps entre « Commencer » et la première image jouable y était déjà) ;
  4. **la veille** : 5 minutes sans pédaler ni toucher, et le jeu arrête de dessiner (séance mise en pause, écran autorisé à
     s'éteindre) ; un coup de pédale ou un toucher le réveille (`REPOS`, `veilleMaj` de jeu.js, `?veille=2`, `?veille=0`).
- 7/12, Kiki : « Oui, tu peux faire le lot 2 ». **Lot 2 fait (pas encore publié ni vu sur le vélo)** :
  - **le coureur d'Échappée Belle à vélo** (`contenu/montures/figurine.js`) : le grimpeur, sa figurine habillable et le vélo par
    pièces (`velo/jeu/coureur.js`, `figurine.js`, `velopop.js`, lus à `/velo/jeu/`, copiés dans la page Cloudflare par
    `pathetico.py`) remplacent le dresseur B et ses vélos (restés dans le code, cachés) ; chargés pendant la construction du monde
    (0,6 à 2,4 s sur ce PC, ~11 000 triangles), sinon l'ancien cycliste ; posé à chaque image par `e.poser` (cadence, vitesse,
    pente, danseuse) ; `?coureur=0` = l'ancien ;
  - **éclairé comme le monde** : même matière que le décor (soleil, heure, nuit, brume, ambiance « ciné »), peau des os comprise ;
  - **une vraie ombre** : la silhouette du coureur et du vélo vue du soleil (128 × 128, adoucie), posée au sol, plus forte au
    soleil, effacée la nuit, par temps couvert et à l'abri ; plus d'ellipse ; `?ombre=0` ;
  - **le fantôme** : la copie du coureur en blanc translucide ;
  - **le vestiaire** (`jeu/vestiaire.js`) : au menu, la vignette « Ton coureur » ouvre « Le coureur » / « Le vélo », chaque pièce
    et chaque couleur, « 🎲 Au hasard », aperçu qui tourne au doigt ; gardé sur l'appareil (`pathetico_coureur`,
    `pathetico_velo`) ; tout est ouvert pour l'instant (comment on gagne les pièces : à décider avec Kiki) ;
  - **les points de Kiki** : selle claire par défaut et tige de selle argentée avec son chariot (plus de noir sur noir), vélo net
    (passe du héros sur l'écran léger), caméra du jeu dans l'axe (celle du 30/11, inchangée) ;
  - pas encore : la fluidité sur l'écran du vélo, un vrai tour en roulant (danseuse en côte, virages) regardé de près.

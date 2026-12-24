# Le garage (chantier 14) : où j'en suis

Branche de travail du compte en ligne (`claude/sweet-franklin-8qa82l`). La consigne est dans le cerveau de Kiki (`CHANTIER-GARAGE.md`).

**Au 24/12, midi : le garage est en ligne** (`bulle-b-jeu` = 8939cb5), à la demande de Kiki. **Depuis : « Les retouches »** (jambes, coudes, chaîne, rondeurs au vestiaire, étiquette), en ligne aussi depuis le 24/12 après-midi, avec son accord (`bulle-b-jeu` = bb54653 ; retour en arrière : `git revert --no-edit bb54653`).
Ce qui reste à mesurer sur le vélo : « Pas vérifié », en bas.

## Le socle du vélo (étape 2, fait)
- **Ce qui ne bouge jamais** : la selle, les pédales, le guidon. Tout le reste se mesure à partir d'eux (`coureur/velopop.js`), donc le coureur est toujours bien assis.
- **Chaque roue a sa taille** (`TAILLES`, 33,6 ou 25,4 cm de rayon), `ROUES.av` et `ROUES.ar` : rayon, largeur, axe, places. Aucune longueur n'est écrite pour une roue de 33,6 cm. `coureur.js` fait tourner chaque roue à sa vitesse
  (`userData.rayons`).
- **L'avant** (`AVANTS`) : la fourche seule, ou deux roues. Plus aucune pièce n'a deux roues avant (Kiki a jeté le trois-roues et le triporteur), mais le socle sait toujours le faire : à deux roues, chacune monte et descend au bout de son bras (`bras_l`, `bras_r`) : quand le vélo penche, elles penchent avec lui et restent posées par terre.
- **Un accessoire par emplacement** (`PIECES.extras.lieux`) : le dernier choisi prend la place.
- **Ce qui est gardé** : `bulle_vestiaire_v1` garde son format ; tout emplacement nouveau va dans `bulle_garage_v1`. Seules `lireTenue` et `ecrireTenue` (`code/cycliste/figurine.js`) y touchent.
- **Le trait noir d'un pneu** a sa propre forme, plus simple (`contourPneu`) : 960 triangles de moins par roue, même contour. La tenue de base passe de 39 121 à 37 201.

## Les pièces du vélo (étape 3, faites ; votes de Kiki appliqués)
Une famille = un fichier, une pièce = une ligne ou un petit bloc dans ce fichier. En ajouter ou en retirer une ne demande rien ailleurs. Une pièce retirée, encore gardée sur un appareil, redevient celle de base.

| Fichier de `coureur/` | Ce qu'il y a dedans |
|---|---|
| `cadres.js` | dix cadres, en plus de celui de route (dans `velopop.js`) |
| `roues.js` | dix roues ; `voile` : ce qui s'efface à grande vitesse |
| `guidons.js` | neuf guidons ; chacun dit où vont les mains et comment elles se tournent (`mains`, `dos`), et où se pose la sonnette (`cloche`) |
| `selles.js` | cinq selles |
| `accessoires.js` | neuf accessoires, plus le bidon, la sonnette et la petite sacoche. `lieu` : un seul par emplacement ; `porte` : vient avec un porte-bagages ; `attache(…)` : ce qui se fixe sur le vélo a le droit d'y toucher |
| `finitions.js` | sept peintures. Elles travaillent sur les formes déjà faites, donc vont sur tous les cadres et toutes les fourches |

- Les pneus (sept sortes, quatre largeurs), les fourches et le compteur restent dans `velopop.js`.
- **Le reflet, le caméléon et la rouille** passent par `motif` (`code/cycliste/matieres.js`), le même calcul que le flanc des pneus : aucune opération de plus par point.
- **Le moulin à vent** tourne avec la vitesse, au plus un tour et demi par seconde.
- **Le corps est plus léger, sans changement visible** (984 points différents sur 1,8 million, sur les bords) : le trait d'encre du tronc et des mollets a moins d'étages, le buste n'est plus fait sous le short ni sous l'écharpe, l'épaule n'a plus ce qui est enfermé dans la manche.
- **Le poids** : la tenue de base passe de 37 201 à 33 587 triangles ; la plus lourde, à cette étape, 46 847 (47 000 au plus). `tests/poids.py` ne prenait pas toujours l'accessoire le plus lourd de chaque emplacement : corrigé.

## Les habits (étape 4, faits ; votes de Kiki appliqués)
- **`coureur/habits.js`** : tout ce qui se porte. **La coupe et le dessin du haut se choisissent à part** : `HAUTS` (sept coupes) et `MOTIFS` (quatorze dessins), toute coupe va avec tout dessin. Puis `BAS`, `CHAUSSETTES`, `CHAUSSURES`, `GANTS`, `PLUS`.
  **`coureur/chapeaux.js`** : `COIFFES` et `LUNETTES`. Chaque fichier explique son vocabulaire en tête ; `etabli` (`figurine.js`) donne de quoi poser une forme sur le tissu (`forme`, `rond`, `bande`, `lame`, `ruban`…).
- **Un petit plus par endroit** (`lieu` : le dos, le cou) : le dernier choisi prend la place. Avant, le dossard et le sac à dos pouvaient aller ensemble ; plus maintenant.
- **Un pan de tissu qui vole** (`voile`) : l'écharpe, les bouts du bandeau ; il part avec le vent de la vitesse, et n'a pas de trait d'encre (il resterait en l'air).
- **Moins lourd, sans changement visible** : ce qui est à plat sur le tissu (dessins, boutons, montures : `PLAT`) n'a plus son propre trait d'encre, il était caché sous celui du tissu (186 points différents sur 2,3 millions) ; le tissu et ses dessins ne sont
  plus fabriqués sous la salopette, un sac ou un dossard (`cache`). La tenue de base passe de 33 587 à 32 915 triangles ; la plus lourde possible, à cette étape : 46 952.
- **Corrigé en passant** : la tache noire sur la joue avec le casque de route (la sangle passait par le visage), le short trop bouffant, la poignée qui traversait la main nue. `Figurine.controler`, périmé, est retiré : `tests/habits.py` le remplace.

## Les votes de Kiki (24/12, page « Les nouvelles pièces »)
Quinze pièces retirées : triporteur, deux roues avant, volant, siège de tracteur, peau de mouton, panier fleuri, panier à pain, grand sac de selle, maillot de laine, marinière, collant, bottes, casque bol, sac de coursier, moufles. Gardées sur un appareil,
elles redeviennent celles de base. **Le poids aujourd'hui : 33 436 triangles pour la tenue de base, 43 811 pour la plus lourde possible** (47 000 au plus) : il y a de nouveau de la place.

## Les têtes (refaites le 24/12)
Kiki : « la tête, c'est vraiment pas notre point fort » ; il a lui-même demandé qu'on y touche.
- **Le crâne** (`TETE`, `gabarit.js`) : une vraie forme (crâne rond, arrière plein, joues, mâchoire, menton), plus un cube arrondi. **Un casque, un bonnet ou des cheveux sont la tête elle-même, épaissie** (`moule`) : ils épousent toujours le crâne, jamais ovales, jamais gros.
- **Le visage** (`visages.js`) : nez rond, oreilles à ourlet, `YEUX` (six), `BOUCHES` (sept) ; une bouche porte son humeur (`HUMEURS`), donc les sourcils disent la même chose qu'elle.

## Les pieds (refaits le 24/12)
Kiki : « le talon fait une espèce de grosse bosse exagérée ». Il dépassait de 5 cm derrière la jambe, qui se plantait au milieu de la chaussure.
- **`chaussure`** (`figurine.js`) : le talon finit à 1,5 cm du tendon ; un col entoure la cheville (`col_`, `ouverture` pour une pièce de `habits.js`), plus long que la jambe n'est épaisse : elle plie dedans sans le traverser.
- **Une chaussure montante** (baskets) : sa tige est portée par la jambe, jamais par le pied, et un rond (`cheville`) fait le joint. Portée par le pied, la tige partait en arrière à chaque tour de pédale.
- **`bande(t, l, couleur)`** : une sangle ou une bride qui épouse le pied ; **`lacet(t, l, couleur)`** : un lacet posé dans la pente ; `t` va du talon (0) à la pointe (1).
- Les adversaires et les habitués sont refaits avec ces pieds. `DESSIN` passe à 4.

## Un visage à soi (24/12)
Kiki : « le nez que tu as mis est bien, donc rester dans le même style, un style un peu sobre », et carte blanche pour les détails.
- **21 pièces nouvelles** (`visages.js`) : cinq nez de plus (`NEZ` : l'arête, la bosse, le bout, les ailes), trois oreilles (`OREILLES` : taille, écart), sept barbes et moustaches (`BARBES`, `LAMES`), six petits détails (`MARQUES` : un seul par endroit, `lieu`). Champs nouveaux de la fiche : `nez`, `oreilles`, `marques` ; une tenue gardée sans eux prend les valeurs de base.
- **Ce qui est peint sur la peau suit ses facettes** (`peauFacettes`, `plat`), sinon on le voit flotter de profil. Une marque s'appelle « marque » : ni trait ni couture autour (`PLAT`).
- **La tête en plus fin** (`finesse` de `gabarit.js`, 2 : deux fois plus de cases dans chaque sens) : au vestiaire et pour les vignettes, jamais en jeu. Depuis, tout le cycliste et son vélo en font autant : voir « Les retouches ».
- **La couture d'un dessin à plat vu de derrière ne se dessine plus** (`matiereCouture`) : c'était le trait perdu au-dessus de l'épaule. Les deux bouts d'un trait décident ensemble, sinon il s'étire à travers l'image.
- Les habitués ont leur visage à eux (`GENS` d'`adversaires.py`). `Teintes.une` sait maintenant qu'une peau rosie n'est pas des cheveux. `DESSIN` passe à 5.

## Ce qui est nouveau est mis en avant (24/12, `code/cycliste/nouveautes.js`)
- Une pièce est nouvelle tant qu'on n'a pas quitté sa famille après l'avoir ouverte. On le voit au menu (« 21 nouveautés »), sur le rayon (un compte), sur l'onglet (un point), sur la pièce (un point rouge devant son nom ; avant, une étiquette « Nouveau » posée sur l'image cachait des visages), et l'entrée du vestiaire en montre six ; en toucher une ouvre son rayon et la met. Rien ne clignote.
- Gardé : `bulle_vus_v1` (clé nouvelle), les pièces déjà vues. La première fois, tout passe pour déjà vu sauf `ARRIVAGE`. **Une pièce ajoutée plus tard s'annonce toute seule**, sans rien écrire.
- **Une pièce gagnée aussi** : tant que `GAINS` la ferme, elle n'est notée nulle part ; le jour où elle s'ouvre, elle est nouvelle.
- **Gagner des pièces en roulant : rien n'est codé.** Trois croquis et trois règles (au temps, aux défis, les deux) sont montrés à Kiki, qui choisit. `GAINS` reste vide.

## Les retouches (24/12 après-midi, Kiki : « fais toutes les retouches que tu as signalées »)
- **La chaîne** (`chaine` de `velopop.js`) ne se voyait pas : ses deux faces regardaient en dedans. En roulant, sa teinte est presque unie (de loin, des maillons contrastés feraient un pointillé qui scintille) : de dos, deux points de l'image changent quand elle tourne. Au vestiaire, on voit ses maillons.
- **Les jambes, vues de dos** (`G`, `anneauxC` de `figurine.js`) : le genou se resserre, le mollet gonfle (plus haut dehors, plus bas et plus rond dedans : `dx`), la cheville est fine. Avant, une colonne. Chaussettes, collant et baskets suivent (`galbe`). Le bas du mollet reste plus fin que le col de la chaussure : sinon une chaussette de couleur ressort à travers (vu avec des rouges ; regarder un tour de pédale entier).
- **Coudes et genoux ronds** : `fuseau(…, bouts)` accepte 2, un bout en boule. Deux tubes bout à bout y tournent l'un sur l'autre sans faire d'angle.
- **Tout est deux fois plus rond au vestiaire**, et sur la photo du menu : `VeloPop.fabriquer(fiche, CP, 2)`, `Figurine.partie(…, 2)` ; `doux` fait passer une courbe par les anneaux d'un bras ou d'une jambe. **En roulant, rien ne change** : le jeu garde ses formes légères.
  Un choix se voit d'abord tout de suite, puis `affiner` (`vestiaire.js`) arrondit un morceau à la fois, celui qu'on regarde d'abord, dès qu'on s'arrête une demi-seconde. Sur un ordinateur ralenti quatre fois : 0,1 à 0,45 s par morceau (la tête, comme avant). Cinq morceaux fins gardés par sorte (`FINES`).
- **Le poids** (`tests/poids.py`) : la tenue de base passe de 33 436 à 34 173 triangles, la plus lourde de 43 811 à 44 728 (limite 47 000). À mesurer sur l'écran du vélo : moi et deux adversaires.
- **Un pli, un trait sur la peau** : jamais en roulant, plus fin qu'un point, il pétille. Le pli derrière le genou n'existe qu'au vestiaire.

## Les mains et les gestes (refaits le 24/12)
- **La main** (`figurine.js`) : une paume, quatre doigts et un pouce, d'une seule peau. **La prise** (`coureur.js`, `saisir`) : chaque doigt se replie jusqu'à toucher la barre ; calculée une fois par prise et par posture, puis gardée dans le repère du guidon. En route, rien n'est refait et la main ne glisse jamais.
- **Un guidon neuf** dit seulement où vont les mains (`mains`) et où regarde leur dos (`dos`) : tout le reste s'adapte. `tests/melanges.py` assoit un cycliste sur chaque guidon avec chaque cadre et vérifie paumes, doigts, poignets, pieds et genoux.
- **Les gestes** (`GESTES`) : boire, s'étirer, saluer, fêter, remettre ses lunettes, regarder le paysage, secouer une main. Un geste lâche la barre et la reprend en douceur (`_bras`, `_main`). Les semelles sont à plat sur les pédales ; dans un virage en roue libre, la pédale intérieure est en haut.

## Le vestiaire (étape 5, refait le 24/12 ; carte blanche de Kiki)
Son croquis 1, « l'établi » (les rayons à gauche, les images à droite), avec l'idée du 3 : on touche directement une pièce sur le cycliste.

| Fichier de `code/cycliste/` | Rôle |
|---|---|
| `vestiaire.js` | l'écran : rayons, images, couleurs, annuler (40 choix), au hasard, quatre tenues gardées (`bulle_tenues_v1`), moi ou mon fantôme |
| `rayons.js` | ce qui se range où, d'où on le regarde (`VUES`), ce qu'on ôte le temps de choisir (`sans`), les couleurs de chaque pièce (`teintes`), les harmonies du hasard ; `GAINS` : de quoi dire un jour comment une pièce se gagne (aujourd'hui tout est ouvert) |
| `essayage.js` | habiller vite : le corps en quatre parties, le vélo d'un bloc, chacun gardé en mémoire. Aucune liste à tenir : pendant qu'une partie se fabrique, on note ce qu'elle lit de la fiche (`espionner`) ; tant que rien de tout ça n'a changé, elle resservira |

- **La vitesse**, sur un ordinateur ralenti quatre fois : 60 ms par choix en moyenne, 97 % sous 150 ms, 175 au pire (l'allure du corps, qui refait tout). Avant : 1 500 à 1 750.
- **Habiller un cycliste va 2,5 fois plus vite partout**, donc au chargement aussi, avec des formes identiques.
- **Les images des pièces** : `python outils/vignettes.py [famille …]` (toutes : ~45 s), une bande `coureur/v-<famille>.webp` par famille, 1,1 Mo en tout.
- **Ajouter une pièce** : sa ligne dans le catalogue (elle apparaît seule au vestiaire), `python outils/vignettes.py <famille>`, `python fabriquer.py`, puis `tests/vestiaire.py`, `tests/poids.py`, et `tests/habits.py` ou `tests/melanges.py`.
- Une couleur qui ne changerait rien n'est pas proposée ; l'essai pose chaque couleur sur chaque pièce.

## Le fantôme (étape 6, faite ; votes de Kiki appliqués)
- **`coureur/fantomes.js`** : ses deux garde-robes, la combinaison (`liseres`, celle de départ) et le drap (`drap`), toutes blanches, avec un liseré bleu pâle qui luit la nuit (`luit`, `matieres.js`). « Tout en blanc » (`simple`) reste au choix. Son vélo est le tien, repeint. Même physique, même route, jamais transparent.
- La garde-robe est gardée dans `bulle_fantome_v1` (`GARDEROBE`, `fantome.js`) ; `?fantome=liseres|drap|simple` pour essayer.
- Quatre pièces de plus au vestiaire, nées des personnages : caisse de livreur, cape, boyau de rechange, chignon ; puis l'étui à guitare. `drap()` (`figurine.js`) fait une nappe à deux faces ; une cape ondule, et son trait d'encre avec elle.

## Les rencontres (étapes 7 et 8, faites ; Kiki a tout gardé sauf Odette)
- **`code/course/gens.js`** : qui, quand, à quelle allure. Environ une sortie sur trois, un des sept habitués ; une sur dix, un engin (la trottinette le jour, la mobilette la nuit) ; jamais les deux, jamais le même deux fois de suite (`bulle_rencontres_v1`).
  Pour en retirer un : effacer sa ligne dans `GENS`. Pour le voir : `?rencontre=nino` (gilbert, marcel, sami, lucie, titi, augustin, trottinette, mobilette) ; `?rencontre=0` : personne.
- **Un habitué est un adversaire comme un autre** : même physique, sa place compte. Sa force est tirée au départ et fixée quand il arrive ; Gilbert et Nino craquent un temps décidé d'avance après t'avoir passé. Aucun élastique.
- **Un engin est hors course** (`hors`) : ni place, ni tableau. Il se double comme les autres.
- **Leur fichier (240 à 400 Ko) n'est lu que s'ils sont tirés** : `coureur/gens-….gz`, faits par `python atelier/adversaires.py gens [nom …]`. Les fiches sont dans `atelier/adversaires.py` (`GENS`, `ENGINS`), les engins et leurs gestes dans `atelier/adversaires.js` (`ENGINS`, `GESTES_ENGIN`) : le cycliste du jeu
  se pose tout seul sur l'engin, qui a les mêmes prises qu'un vélo. Les refaire si le cycliste change.
- **Deux à l'écran, toujours** : une rencontre a sa place réservée (`aLEcran`), les autres attendent hors de vue.
- **Corrigé en passant** : les plus tranquilles s'arrêtaient net au milieu d'une côte raide (la physique du jeu ne tient pas sous 4 km/h) ; ils montent maintenant au pas (`AU_PAS`).
- Le moteur de la mobilette (`sonMoteur`) : fabriqué par le code, coupé avec les bruitages. **Personne ne l'a encore écouté** : seul son niveau est vérifié (plus discret que le vent).

## L'arrivée en trois images (chantier 5, fait le 24/12)
Remplace le film de fin et l'écran de résumé. Kiki, 24/12 : il passait le film à chaque fois ; « que 3 cases, les moments percutants, ne pas noyer l'information » ; les bulles font « un peu ringard » ; le classement « ça sert à rien, on ne fait pas la course avec les autres » ;
« un joli visuel avec une stat qui correspond au visuel », « pas les mêmes à chaque sortie », et dessous les chiffres classiques.

**En roulant non plus, plus de place** (Kiki, 24/12) : le tableau de droite (`tableau.js`) dit qui est devant, qui est derrière et où est ton record, en secondes ; plus de « 3e », plus de « sur 12 ». Sans adversaires, la ligne « Toi » garde le temps du tour. Le compte des partants reste dans `peloton.js` (il sert à faire venir les cyclistes et au rapport de mesure), jamais à l'écran. À reporter dans `CLAUDE.md` à l'assemblage (« Le tableau de course », « La place est vraie »).

- **Tout est dans `code/course/arrivee.js`** (`film.js` est supprimé). À « Fin », un seul écran, tout de suite : une phrase, trois images, puis temps, distance, moyenne, dénivelé, cadence (et tours s'il y en a deux). Les boutons marchent avant même que les photos soient là.
- **Une image = un fait vrai, sur une vraie photo du jeu**, refaite sur place : le même endroit, la même ambiance, ta tenue, ceux que tu as croisés. Jamais de bulle, d'onomatopée, de trait de vitesse **ni de place**.
- **Seize sortes de stats, chacune avec sa prise de vue** (`PLANS`) : record (bras en l'air, le fantôme derrière), rencontre, ami, col (le panneau), descente (penché dans le virage), pointe de vitesse, minute la plus forte (en danseuse), puissance moyenne, électricité produite, cadence (les jambes de près),
  cœur (le visage de près), pente, mètres grimpés (la vallée derrière), cyclistes doublés, meilleur tour, plus longue sortie (pouce levé). Une stat sans vraie mesure (cadence, cœur, watts) n'est jamais montrée.
- **Le choix** (`arriveeMoments`) : ce qui est notable passe d'abord (`rare` : record, rencontre, ami, meilleure valeur battue, plus longue sortie) ; une stat ordinaire laisse sa place si elle est passée aux trois dernières sorties (`USURE`) ; jamais deux fois la même sorte, et on évite deux gros plans ou deux paysages.
  Un inconnu compte très peu, et jamais quand c'est lui qui passe.
- **Ce qui est gardé** : `bulle_arrivee_v1` (clé nouvelle, sur l'appareil seulement, au bouton « Enregistrer ») : les sortes montrées aux trois dernières sorties, et les meilleures valeurs du circuit (vitesse, minute, cadence, col, descente). Jamais le cœur, jamais une image. Une meilleure valeur ne s'annonce qu'à partir de la quatrième sortie gardée.
- **Une nouvelle sorte** : `moment("nom", {…})` là où elle arrive (ou une mesure dans `arriveeNoter`), une ligne `ajoute(…)` ou `stat(…)` dans `arriveeMoments`, une prise de vue dans `PLANS`. Marche sur tout circuit : le col, la descente et l'endroit le plus raide viennent du relief.
- En roulant, aucune image : quelques nombres notés. Une photo est faite d'une traite, puis tout est remis comme avant (`photographier`) : « Reprendre » marche.
- **Voir l'écran sans rouler** : `__arriveeEssai()` dans la console. L'essai : `python tests/page.py arrivee` (~40 s), dont quinze sorties qui se suivent.
- Dans `CLAUDE.md` et `code/monde/blocs.js`, « film de fin » reste écrit : au compte du PC de le changer à l'assemblage.

## Partager sa sortie (24/12, `code/course/partage.js`)
Kiki veut envoyer l'image de fin à ses amis, mais le vélo n'a ni WhatsApp ni Messenger. Donc : **le vélo fabrique l'image, le téléphone la partage.** Croquis montrés, image 1 choisie (« très bien »).
- **Le chemin** : « Enregistrer », puis « Partager » (jamais avant : l'écran de fin reste léger) ; l'image se fait, part à `/api/partage`, et un code à scanner s'affiche. Le téléphone ouvre la même adresse, derrière la même porte (Access), voit l'image, et « Partager » donne le fichier aux applis du téléphone (`navigator.share`). « Garder l'image » marche partout.
- **L'image** : JPEG 1080 × 1440, 250 Ko environ. Le moment au plus gros score en grand, les deux autres dessous, quatre chiffres. Les trois photos sont refaites à ces formats par `photographier(c, toile, larg, haut)`, avec la même prise de vue qu'à l'écran. Elle parle à la première personne (`aMoi` : « J'ai repris Nino »). **Le cœur peut y être** (Kiki, 24/12 : « c'est pas grave ») ; s'il n'en veut pas ce jour-là, il n'envoie pas.
- **Ce qui est gardé** : la dernière image seulement, une boîte par joueur, dans le Worker de la salle à deux ; rien sur l'appareil, rien dans GitHub.
- **Le code à scanner** (`codeQR`) est fait sur place, sans bibliothèque ; `tests/partage.mjs` le compare carré par carré à un autre fabricant.
- **Le serveur** : prêt dans `serveur/`, à poser dans `main` par le compte du PC ; les quatre étapes sont dans `serveur/LISEZMOI.md`. Tant qu'il n'est pas posé, « Partager » répond « L'image n'est pas partie » : **poser le serveur avant, ou en même temps que le jeu.**
- **Pas vérifié** : la connexion et le partage sur le vrai téléphone de Kiki ; la durée de l'image sur l'écran du vélo (trois photos de plus, faites seulement quand il touche « Partager »).

## Les essais
- `python tests/habits.py [N] [--voir]` (~45 s) : toute coupe avec tout dessin, chaque pièce, puis N tenues au hasard ; une pièce avalée par une autre se voit au nombre de points qu'il en reste.
- `python tests/vestiaire.py` (~1 min 30 ici, quatre fenêtres à la fois ; `python tests/vestiaire.py temps` : une seule partie, leurs noms sont en tête du fichier) : images, choix posés puis annulés, hasard, tenues gardées, fantôme, boutons sur quatre tailles d'écran, formes gardées contre formes refaites, chaque couleur se voit, nouveautés, vitesse.
- `python tests/melanges.py [N]` : toutes les pièces deux à deux (2 503 paires), puis N vélos au hasard, toutes les peintures sur tous les cadres ; plusieurs fenêtres à la fois ; rien dans un pneu (même fourche enfoncée ou vélo penché), rien dans les pieds, 90 cm de large au plus ; puis les mains et les pieds
  avec chaque guidon. À lancer dès qu'on touche au vélo, avec `tests/poids.py`.
- `python tests/page.py bluetooth` demande plus de 8 km/h au bout de huit secondes ; dans la session en ligne (sans carte graphique), on obtient de 7,9 à 8,5, avant comme après ces changements : il rate parfois sans raison. Rien changé, à regarder sur le PC.
- `python tests/page.py rencontres` (~30 s) : dix sorties de sept minutes, une par rencontre, puis 20 000 tirages.
- `python tests/page.py partage` (~30 s) : l'image, l'envoi, la panne, le code ; `node tests/partage.mjs` : le code à scanner, la première personne, la boîte du serveur.
- `outils/studio.py` : photographier un vélo ou une tenue, de près et de dos à la distance du jeu.

## Fichiers touchés hors du dossier du cycliste (pour l'assemblage)
- `code/ecrans/menu.js` et `code/course/ami.js` : un mot chacun, `lireReglage(CLE_TENUE_BULLE, null)` devient `lireTenue()`. Dans `menu.js`, `DESSIN` passe à 6 : la photo du menu se refait, et en plus fin ; deux petits ajouts pour l'étiquette des nouveautés (`mbNeuf`, `majNouveautes`).
- L'arrivée : `film.js` retiré ; un ou deux mots dans `jeu.js`, `ami.js`, `mesure.js`, `vitesse.js`, `peloton.js`, `cable.js`, `ecran.js`, `velo.js`, `figurine.js` (la condition du film) ; la fin de `seance.js` et la partie « film » de `page.css` refaites.
- Le partage : une ligne dans `seance.js` (le bouton), une dans `serveur/salle.js` ; **et trois fichiers et deux réglages à poser dans `main`** (`serveur/LISEZMOI.md`).
- `code/ordre.json` : les nouveaux fichiers. `outils/essai.py` : deux réglages pour jouer les essais en ligne, sans effet sur le PC.

## Pas vérifié : à faire sur l'écran du vélo
- **La vitesse** : la tenue la plus lourde, moi et deux adversaires, puis une rencontre (`?rencontre=nino`, sa cape ; `?rencontre=mobilette&ambiance=nuit`).
- **L'arrivée** : combien de temps prennent les trois photos après « Fin » (0,5 à 2 s ici, sans carte graphique), et si l'écran tient d'un seul coup en 1920 × 1080.
- **Le vestiaire au doigt** : ouverture, vitesse d'un choix, les petites pauses quand tout s'arrondit (0,1 à 0,45 s par morceau sur un ordinateur ralenti quatre fois), tourner autour, défiler dans les images.
- Les peintures brillante, caméléon et rouillée sur sa carte graphique (elle distingue `mediump` et `highp`) : le reflet ne doit pas pétiller.
- L'écharpe, le bandeau, la cape et le drap en mouvement : regardés en images fixes seulement.
- **Le son de la mobilette** : personne ne l'a écouté.

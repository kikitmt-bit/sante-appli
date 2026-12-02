# Le vélo DKN : l'audit et le plan (30/11)

Plan validé par Kiki le 30/11. Copie dans le cerveau commun : `projets/sante/VELO-DKN-PLAN.md` (garder les deux identiques).

## Pour démarrer une étape (n'importe quel compte)
1. Ouvrir une **conversation neuve** dans le dossier `sante-appli` (Claude Code, PC de Kiki).
2. Choisir le **modèle et l'effort** indiqués pour l'étape (tableau « Quel modèle, quel effort » plus bas), dans le
   sélecteur de modèle de l'appli, AVANT d'écrire le message.
3. Écrire : « Vélo : étape N du plan ». Claude lit ce plan, rappelle l'étape en trois lignes (but, essai, ce qu'on fait si
   c'est raté) et attend l'accord de Kiki.
4. À la fin : mettre à jour « État des étapes » dans `riviere/VELO-PLAN.md` (sante-appli) ET dans `projets/sante/VELO-DKN-PLAN.md` (cerveau), puis
   `cerveau.py fin sante "…"`.

| Étape | En bref | Modèle | Effort |
|---|---|---|---|
| 0 | L'atelier : Claude se branche à l'écran du vélo par le Wi-Fi (ADB + scrcpy) | Opus 5.5 | élevé |
| 1 | L'essai décisif : lanceur par l'icône télé, Chrome trouve le vélo, FTMS qui tient, boutons sur la page FTMS | Opus 5.5 | très élevé |
| 2 | Les boutons du guidon changent les vitesses du jeu | Opus 5.5 | élevé |
| 3 | L'écran d'accueil du vélo (Pathetico, Kodi, Stremio) | Opus 5.5 | élevé |
| 4 | Notre appli pilote le vélo (Bluetooth d'Android, chiffres au jeu, bandeau par-dessus les vidéos) | Opus 5.5 | très élevé |
| 5 | Un seul geste : le vélo s'allume sur notre accueil (toujours réversible) | Opus 5.5 | très élevé |
| 6 | D'autres jeux | plus tard | — |
| — | Petites retouches (texte, couleur, réglage) | Sonnet 5.5 | moyen |
| — | Une étape bloquée après deux essais | Opus 5.5 effort maximal, ou contre-expertise par un autre modèle | maximal |

À lire avant toute séance de travail sur le vélo. Quand Kiki écrit « Vélo : étape N », lire ce fichier, rappeler l'étape en
trois lignes (but, essai, ce qu'on fait si c'est raté), attendre son accord, et mettre ce fichier à jour à la fin.
Le détail de ce qu'on a observé est dans `riviere/CAPTEUR.md`, « Le vélo DKN » et « Le faux Kinomap ».

## Ce que veut Kiki
- Jouer à Pathetico **sur l'écran du vélo** ; plus tard d'autres jeux, et regarder Kodi, Stremio…
- **Simple** : envie de pédaler → quelques secondes, pas de manipulation.
- **Tout le vélo** : cadence, vitesse, watts, niveau, cœur, la résistance pilotée par le jeu, les deux boutons + et − du guidon.

## Ce qu'on sait (sûr)
| | Comment | État |
|---|---|---|
| Écran | Android 10, MediaTek mt8365, peu de mémoire, **droits administrateur libres** (`su`), autorisation « par-dessus » | sûr |
| Bluetooth FTMS | émis par le **boîtier du vélo** (`iConsole+0007`), pas par l'écran ; allumé seulement quand la **page FTMS** d'iConsole+ est ouverte | sûr |
| Dans le FTMS | cadence, vitesse, distance, **vrais watts**, niveau, temps ; **la pente marche et se sent** (le boîtier change sa résistance tout seul) | sûr, essayé par Kiki |
| Garder le FTMS | l'icône **télé** de la page FTMS ouvre une autre appli (BQ Cast, `com.boqun.aircast`) **sans couper le FTMS** | sûr (Kiki) |
| Le câble, en lecture | cadence, tours, cœur (`D1`), niveau (`D2`), **boutons du guidon** (`E8 01 01` = +, `E8 01 02` = −) ; l'outil d'observation (`observe`) les voit sans rien prendre à iConsole+ | sûr en séance ordinaire |
| Boutons en séance ordinaire | c'est le boîtier qui change la résistance tout seul | sûr |
| Le câble, en écriture | **rien ne marche pour nous** (mêmes octets, même câble, mêmes réglages, iConsole+ gelé) | sûr, sans explication |
| Pathetico dans Chrome sur l'écran | ~30 images/s (essai sans vélo) | sûr |

## Ce qu'on ne savait pas (réponses de l'étape 1, 1/12)
1. Notre lanceur s'ouvre-t-il par l'icône télé ? → **oui** (iConsole+ demande « l'appli principale de `com.boqun.aircast` »).
2. Le FTMS reste-t-il allumé quand **Chrome** passe devant ? → **oui** : 4 h 30 d'affilée, iConsole+ jamais tué (priorité 200).
3. **Chrome sur l'écran du vélo trouve-t-il `iConsole+0007`** ? → **oui** (Chrome 158, Android 10), et il pilote la pente :
   essai éclair réussi sur l'écran du vélo (durci en 1 s, léger en 1 s).
4. Sur la page FTMS, les boutons du guidon arrivent-ils par le câble ? → **non** : ni `E8`, ni `D2`, ni rien en Bluetooth, et
   Kiki ne sent rien. **Sur la page FTMS, le boîtier ignore ses boutons** (il ne se battra donc jamais avec la pente du jeu).

## Le bilan d'hier (29-30/11)
- 31 versions de l'appli d'essai en ~10 h. À 18 h 12, **le bon chemin existait déjà** (le lanceur sous l'icône télé qui ouvre
  Pathetico dans Chrome) ; à 19 h 02, on est parti sur l'écriture par le câble, qui a pris tout le reste de la soirée sans
  résultat, et qui **n'est pas nécessaire** : la résistance se pilote déjà par la pente du FTMS, et les boutons se lisent.
- Ce qui a coûté : aucune règle d'arrêt (« 3 essais ratés → on réévalue ») ; chaque essai = fabriquer un APK, l'installer à la
  main, manipuler, envoyer le journal ; une seule conversation très longue (Claude y perd le fil) ; des hypothèses jamais
  vérifiées tout de suite (`ttyS3`, nom de paquet de BQ Cast découvert à la fin).
- Ce qu'on garde : la carte complète du protocole, l'outil d'observation (il servira pour les boutons), l'accès administrateur.

## Les chemins possibles
| Chemin | Pour | Contre | Verdict |
|---|---|---|---|
| **A. Tout sur l'écran du vélo** : page FTMS → icône télé → notre lanceur → Chrome (Pathetico) ou Kodi, Stremio | rien d'autre à allumer, le jeu est déjà prêt pour le FTMS, la pente marche | 30 images/s ; Chrome demande de choisir le vélo à chaque séance | **plan A** |
| B. L'écran du PC sur le vélo (Moonlight + Sunshine) | 60 images/s, tout le PC sur le vélo | PC allumé obligatoire ; Sunshine pour Windows ARM : « à l'essai », encodage sans carte graphique probable (saccades) | secours, pour un jeu lourd |
| C. Écrire sur le câble (ou faire écrire iConsole+ à notre place) | indépendance totale d'iConsole+ | 10 h perdues, inexpliqué, inutile tant que le FTMS marche | **abandonné** (recherche seulement si un jour indispensable) |
| D. Remplacer iConsole+ | | impossible sans le câble en écriture | non |

## Ce que Kiki veut avant tout (30/11, après ses essais) : réactivité et réalisme
Quand il arrête de pédaler, ça s'arrête tout de suite ; les pentes se sentent ; une vitesse passée se ressent immédiatement.

## Idée à évaluer, carte blanche de Kiki (30/11) : le système hybride câble + Bluetooth
Les chiffres viendraient du câble (lu par notre appli sur l'écran du vélo, sans gêner iConsole+, comme l'outil d'observation `observe`),
la résistance resterait pilotée par le Bluetooth FTMS (la pente). Pourquoi : le vélo, en Bluetooth, répète sa dernière cadence et ses derniers
watts 6-7 s quand on s'arrête (le jeu le repère en 3-4 s par un petit test de résistance, `repetitionVelo` de `jeu/capteurs.js`).
Ce que donne le câble, une trame `D1` par seconde : un compteur (tours de pédale ou distance, à confirmer), la cadence, le cœur des poignées ;
`D2` le niveau ; `E8` les boutons du guidon, à l'instant de l'appui. Pas les watts (iConsole+ les tire d'une table cadence × niveau).
- Regardé (3e essai, 30/11) : dans la trame Bluetooth, à l'arrêt, seules la cadence et la vitesse se figent ; la distance continue d'avancer,
  les watts suivent le niveau : aucun signe plus rapide. Le Bluetooth seul plafonne à ~3-4 s (5 cadences identiques) : **le câble devient le
  seul moyen d'un arrêt quasi immédiat**, à tester en priorité à l'étape 2.
- Sinon : à l'étape 2 (le même tuyau que les boutons), vérifier avec `observe` si `D1` se fige aussi à l'arrêt et si son compteur compte les
  tours ; si non, l'arrêt se voit en 1-2 s. Transport vers le jeu : direct si le jeu tourne sur l'écran du vélo (étape 1), sinon un relais
  (MQTT comme la montre ; une page https ne peut pas parler à `ws://` sur le réseau local).
- **Regardé (1/12, page FTMS, observation pendant l'arrêt de Kiki)** : dans `D1`, le compteur (5e octet après la longueur) **compte
  les tours de pédale et se fige dès l'arrêt (en 1 s)**, alors que l'octet de cadence répète sa dernière valeur ~7 s (comme le
  Bluetooth). Le câble donne donc l'arrêt en 1 s, une trame `D1` par seconde, sans rien prendre à iConsole+. Le jeu tournant sur
  l'écran du vélo (étape 1), le transport peut être direct (notre appli → le jeu).
- Ne garder que si c'est nettement plus réactif ; ne jamais repartir sur l'écriture par le câble.
- **Fait et gardé (1/12, étape 2)** : `velo-ecran/app/src/main/jni/cable.c` (`libcable.so` de l'appli d'essai, lancé en administrateur par le
  lanceur de l'icône télé à chaque ouverture) lit ce qu'iConsole+ reçoit (ptrace, comme `observe`, mais ne garde accroché que le fil qui lit
  le câble) et sert les trames au jeu sur `http://127.0.0.1:8781/flux` (Server-Sent Events) ; `riviere/jeu/cable.js` (seulement avec
  `&cable=1`, que le lanceur ajoute, gardé ensuite sur l'appareil) : le câble décide « tu pédales / tu t'es arrêté » et passe avant la
  cadence répétée du Bluetooth. **Essai de Kiki, 4 arrêts sur 4 à 80-85 tr/min : câble 2,0 s après le dernier tour, Bluetooth 4,0 s, Bluetooth
  à 0 en 6-7 s, aucun faux arrêt** ; puis, au-dessus de 75 tr/min, une seule trame sans tour suffit : **1 s** (essayé sur le faux vélo,
  pas encore par Kiki) ; sous 75 tr/min, 2 s. Mesure en direct : Tester le vélo → « Arrêts mesurés ».

## Le plan d'attaque
Une **conversation neuve par étape**, avec ce fichier. Règle d'arrêt : 3 essais ratés sur la même idée → on s'arrête, on relit
ce fichier, on choisit une autre branche. Chaque essai dit avant : l'hypothèse, ce qu'on fait si c'est réussi, si c'est raté.

### Étape 0 — L'atelier : Claude parle directement à l'écran du vélo (Opus 5.5, effort élevé)
Bouton « Ouvrir ADB par le Wi-Fi » dans l'appli d'essai (`su` : `setprop service.adb.tcp.port 5555`, redémarrer `adbd`), puis
`adb connect <ip-du-vélo>:5555` depuis le PC (comme pour la montre, `montre/ADB.md`) et **scrcpy** pour voir et toucher l'écran
du vélo depuis le PC. Ensuite Claude installe, lance, lit les journaux et observe lui-même : plus d'APK à installer à la main
ni de journal à envoyer. Kiki : ~5 min, une seule fois (à refaire si le vélo redémarre, sauf si on le rend permanent).
Réseau de la maison seulement ; le bouton « Fermer ADB » le coupe.

### Étape 1 — L'essai décisif (Opus 5.5, effort très élevé)
Sans rien coder si possible, par ADB :
1. sauvegarder BQ Cast, le retirer, installer notre lanceur (`velo-ecran/cast`) ; lire dans la sauvegarde le nom de sa page
   principale ;
2. page FTMS → icône télé : notre lanceur s'ouvre ? → « Pathetico sur le vélo » → « Relier le vélo » : Chrome trouve
   `iConsole+0007` ? La pente durcit ? Images/s ? Le FTMS tient-il 20 min ?
3. pendant ce temps, `observe` sur iConsole+ : appuis sur + et − → des `E8` ? des `D2` sans pente demandée ?
Arbre de décision :
- tout marche → étape 2 ;
- l'icône télé n'ouvre pas notre lanceur → lui donner le nom de page de BQ Cast (15 min) ;
- le FTMS s'éteint quand Chrome passe devant → le jeu dans notre propre appli (WebView) au lieu de Chrome, puis réessayer ;
- Chrome ne trouve pas le vélo → c'est notre appli (Bluetooth d'Android, plus fiable que celui de Chrome) qui se relie au
  vélo et passe les chiffres au jeu (étape 4 avancée) ;
- rien ne marche sur l'écran → chemin B (Moonlight), en vérifiant d'abord Sunshine sur le PC.

### Étape 2 — Les boutons du guidon dans le jeu (Opus 5.5, effort élevé)
**À repenser (1/12)** : sur la page FTMS, les boutons n'envoient rien (étape 1). Ce qui suit ne marche donc pas tel quel.
**Décidé avec Kiki (1/12)** : pour l'instant, les boutons − et + de l'écran du jeu (rien à faire) ; plus tard, quand Kiki l'aura
achetée, une petite télécommande Bluetooth fixée au guidon (type « tourne-page » qui envoie flèches ou Page préc./suiv., que le
jeu comprend déjà) ; à terme les deux, au choix selon le jeu et la position des mains. Les boutons du vélo ne marchent qu'en
séance ordinaire d'iConsole+ (`E8`), jamais avec le FTMS allumé, et la pente ne passe que par le FTMS : on ne peut pas avoir les
deux. Le câble reste utile pour l'arrêt rapide (voir l'idée hybride).
Ancien texte : un petit service administrateur dans notre appli : il observe ce qu'iConsole+ reçoit (comme `observe`), et à chaque `E8`
appuie sur une touche dans Chrome (le jeu comprend déjà −/+, flèches et Page préc./suiv. pour les vitesses). D'abord avec
`input keyevent` (simple, mesurer le délai), un clavier virtuel (`uinput`) si c'est trop lent. Si le boîtier change aussi la
résistance sur la page FTMS : le jeu renvoie sa pente aussitôt (à mesurer à l'étape 1).

### Étape 3 — Le Hub : l'écran d'accueil du vélo (Opus 5.5, effort élevé)
Le lanceur devient un vrai accueil, aux couleurs du jeu : grandes tuiles Pathetico, Kodi, Stremio (APK installés par ADB, version
32 ou 64 bits selon l'écran), autres applis ; le service des boutons démarre avec lui.

### Étape 4 — Notre appli pilote le vélo (Opus 5.5, effort très élevé)
Notre appli devient le seul conducteur du vélo : elle se relie au FTMS par le Bluetooth d'Android, tout seul, sans choisir le
vélo à chaque séance ; elle donne au jeu (Chrome, par `ws://127.0.0.1`, ou WebView) cadence, vitesse, watts, niveau, cœur,
boutons, et reçoit la pente. Dans `jeu/capteurs.js`, une source de plus, « le Hub », à côté du Bluetooth de Chrome.
C'est aussi elle qui affiche **un bandeau par-dessus Kodi ou Stremio** (temps, cadence, watts, calories) et qui donne aux
boutons + et − la résistance pendant une vidéo. Une séance faite en regardant une vidéo s'enregistre comme une séance de vélo
(sans double compte avec la montre, comme le rameur).

### Étape 5 — Un seul geste (Opus 5.5, effort très élevé ; prudence)
Au démarrage du vélo, notre appli ouvre la page FTMS puis l'icône télé toute seule (`am start`, `input tap`) : le vélo
s'allume sur le Hub. Toujours réversible : jamais de modification d'iConsole+ ni du démarrage du système qui pourrait empêcher
le vélo de démarrer ; un bouton « Retour à iConsole+ normal ».

### Étape 6 — D'autres jeux (au choix, plus tard)
Ils lisent les mêmes chiffres que Pathetico (le Hub), sans rien refaire côté vélo.

## Quel modèle, quel effort
- **Opus 5.5, effort très élevé** : les étapes où l'on décide ou diagnostique (1, 4, 5). C'est là que Claude doit prendre du
  recul et comparer les chemins au lieu de foncer sur le premier essai.
- **Opus 5.5, effort élevé** : construire d'après un plan clair (0, 2, 3).
- **Sonnet 5.5, effort moyen** : petites retouches (un texte, une couleur, un réglage).
- **Effort maximal, ou une contre-expertise par un autre modèle** : seulement si une étape bloque après deux essais.
Hier, le plafond du modèle n'était pas le vrai problème : c'est la méthode (pas de règle d'arrêt, une conversation trop longue,
un essai trop lent à faire). L'atelier ADB et une conversation par étape comptent plus que l'effort.

## État des étapes
- Tâche n° 1, le banc d'essai : **fait (30/11 au soir)**. Le Bluetooth (0,1 s) et le boîtier (0,5 s, le niveau change d'un seul coup) sont
  rapides ; le retard vient surtout du jeu : **une pente de 0 % sans frottements est ignorée par le vélo** (résistance figée jusqu'à 20 s :
  les « ordres pas appliqués » du 3e essai), lissage de 0,8 s, pas d'anticipation. Recommandation : corriger le 0 %, anticiper la route de
  1,5 s, retirer le lissage, vitesse = ordre immédiat, la pente plutôt que les watts (détail : `riviere/CAPTEUR.md`, « Le banc d'essai »).
- Tâche n° 2, le réglage de la réactivité : **fait (30/11, nuit), pas encore essayé sur le vrai vélo** : jamais de 0 % pile (0,1 %), route
  anticipée de 1,5 s (`DELAI_VELO`, `?delai_velo=`), lissage 0,3 s, watts remis au niveau en cours (sa table), faux vélo refait d'après le
  banc, « ⚡ L'essai éclair (1 min) » dans Tester le vélo. Essai de Kiki : l'essai éclair, puis un tour de circuit (rapport envoyé tout seul).
  1er essai éclair (30/11, 22 h 56) raté : le vélo ignore aussi les pentes négatives, et un ordre reçu roue arrêtée le laisse au niveau 1 ;
  corrigé le soir même (0,1 % au moins, pente renvoyée quand on repart et toutes les 3 s) ; 2e essai éclair réussi ; une seconde au moins
  entre deux ordres. **Tour de circuit (1/12) : « de loin la meilleure version »** ; ses deux remarques corrigées (descentes à moitié pour la
  dureté, l'élan qui porte au lieu du mur en fin de descente) ; à réessayer sur un tour avec des descentes. Kiki donne carte blanche sur les
  délais et la physique (sensations réalistes, agréables, fluides) : régler d'après les rapports, sans lui redemander.
- Étape 0, l'atelier : **fait (1/12)**. Claude se branche à l'écran du vélo depuis le PC (`adb connect 192.168.0.42:5555`), liste ses
  applis, fait des captures, lance une appli, voit et touche l'écran (scrcpy), installe l'appli d'essai qu'il fabrique sur le PC
  (`velo-ecran/fabriquer.sh`, plus de GitHub). Découverte : **ADB par le Wi-Fi est ouvert par le fabricant à chaque démarrage**
  (rien à refaire après un redémarrage) ; pas de droits administrateur depuis le PC (`su` refuse ADB) : ils passent par notre appli.
  Marche à suivre : `velo-ecran/ADB.md`.
- Étape 1, l'essai décisif : **fait (1/12)**. Le chemin A marche sur l'écran du vélo : page FTMS → icône télé → notre lanceur →
  « Tester le vélo » ou Pathetico dans Chrome → « Relier mon vélo » en un toucher → `iConsole+0007` → **essai éclair réussi**
  (Kiki sur le vélo : durci en 1 s, léger en 1 s, en côte, à plat et en descente). **Les boutons + et − du guidon n'envoient rien
  sur la page FTMS** (ni câble ni Bluetooth, Kiki ne sent rien) : l'étape 2 est à repenser. **Piège** : après une mise en veille du
  vélo, le FTMS est éteint et le bouton ON ne répond plus : ressortir de la page FTMS (flèche) et y revenir, puis ON (à
  automatiser à l'étape 5). Détail de l'étape : BQ Cast sauvegardé (`C:\Users\kikit\Android\velo-sauvegarde\`
  et `/sdcard/Download/bq-cast-origine.apk` du vélo) puis retiré ; iConsole+ ouvre « l'appli principale de `com.boqun.aircast` »
  (pas de nom de page à imiter) ; **notre lanceur s'ouvre par l'icône télé** (targetSdk 34 : à 28, Google Play Protect bloquait
  l'installation) ; **Chrome 158 du vélo trouve `iConsole+0007` et pilote la pente**, page FTMS derrière ; bug corrigé : le plein écran
  du premier toucher prenait le geste et « Relier » échouait (`jeu.js`) ; 20 à 33 images/s ; iConsole+ protégé par Android (service
  au premier plan, priorité 200), jamais tué ; **relié 4 h 30 d'affilée** (1 h 27 → 5 h 58, décroché quand Kiki a endormi le vélo) ;
  câble observé 20 min sur la page FTMS sans pédaler : un `B5` écrit et un `D1` + `D7` lus par seconde, rien d'autre. Outils :
  Chrome du vélo pilotable depuis le PC (`adb forward tcp:9222 localabstract:chrome_devtools_remote`, protocole DevTools),
  observation lançable par ADB (`am start -S -n fr.kiki.pathetico.velo/.Essai --ei observer 1200`, v33, relue par
  `run-as fr.kiki.pathetico.velo cat files/observe.txt`). En allumant le FTMS, iConsole+ écrit `B0 01 04`, `B0 01 00`, `B0 01 03`.
  Prochaine : décider avec Kiki ce que deviennent les boutons (étape 2), ou passer à l'étape 3 (l'accueil du vélo).
- Étape 2 : **faite (1/12), refaite en « l'arrêt par le câble »** (les boutons du guidon : décidé avec Kiki, − et + de l'écran du jeu, puis une
  télécommande Bluetooth au guidon que le jeu comprend déjà ; rien à coder). L'arrêt du pédalage se voit en 1 à 2 s au lieu de 4 (voir « le
  système hybride » plus haut). **Pièges** : (1) Chrome demande une fois « pathetico.pages.dev souhaite accéder à d'autres applis et services
  sur cet appareil » et **refuse tant qu'une appli dessine par-dessus** : le petit rond flèche d'iConsole+ ; le masquer le temps de toucher
  « Autoriser » (`adb shell appops set com.iconsole.tft SYSTEM_ALERT_WINDOW ignore`, puis `… default`), fait le 1/12, Chrome s'en
  souvient ; (2) si la page s'ouvre avant l'autorisation, le jeu réessaie seul toutes les 3 s ; (3) une redirection `adb reverse` sur la
  porte 8781 empêche le programme du câble de démarrer. Journal du câble : `adb shell cat /data/local/tmp/cable.txt` ; flux :
  `adb forward tcp:8781 tcp:8781` puis `curl -N http://127.0.0.1:8781/flux`.
  Le rapport de séance (parti tout seul à la fin) porte le câble : ses arrêts mesurés et, chaque seconde, `cable_tours`, `cable_cadence`,
  `cable_arret`, `cable_age`. Séances du vélo envoyées par Pathetico : chemin vérifié le 1/12 (6 séances des 29-30/11 rangées, écran du vélo
  reconnu et inscrit).
- **La fluidité sur l'écran du vélo (1/12, à côté du plan)** : mesurée sur place (Chrome du vélo par DevTools) : c'est la carte graphique
  (Mali-G52 MC2) qui freine, par la quantité de monde à dessiner. **L'écran léger** (`LEGER`, reconnu tout seul, `?leger=0|1`) : 30 images/s
  visées, sans ombres portées ni forêt en masse, image un cran moins fine, brume à 260 m, HUD 10 fois/s. Même course : avant 26 en moyenne
  (19 à 32, à-coups de 86 ms), après 28, collé à 29-30. Reste lent : la construction du monde (~55 s). Détail : `riviere/MOTEUR.md`,
  « L'écran léger ». Vu par Kiki (2 tours, 1/12) : 30 images/s stables, ça va ; décor pixelisé acceptable, personnage trop pixelisé.
  Deuxième passe le même jour : le héros redessiné net par-dessus le monde, plus d'à-coups au premier passage (tout envoyé à la carte
  graphique au chargement, faune comprise), détail de la ville simplifié plus tôt ; banc d'un tour : 28,1 images/s, 3,5 % en retard.
  Reste : la construction (~57 s).
  **Deuxième chantier (1/12 au soir, étapes 2 et 3 du bilan, accord de Kiki)** : mesuré sur place que le frein était la carte graphique, par le
  nombre de **sommets** (le monde en triangles « en vrac » : 3,1 millions), pas le nombre de dessins (70 à 150 par image) ni un coût fixe (les
  « 18 ms » venaient du plafond de l'écran et de la carte graphique qui ralentit quand elle a peu à faire). Fait : sommets partagés et monde
  immobile (`moteur/immobile.js` : 3,17 → 1,12 million), contour calculé à la finesse du monde (960 × 540 depuis l'étape 4, 640 × 360 après un cran de moins), passe du héros allégée ; monde identique au bit près.
  **Banc d'un tour sans limite, plein écran : 42,7 → 54,5 images/s, images en retard 30,7 → 6,3 %** ; au départ 34 → 46-50. Avec la limite à 30 : 28,9 images/s, 0,6 % en retard (avant 6,7 %). Découvert : l'écran
  bride sa carte graphique (800 → 560 MHz) quand il atteint 55 °C : la limite à 30 images/s et un monde plus léger le gardent plus frais.
  Pas fait (mesuré, pas nécessaire) : visibilité calculée d'avance (~2,4 ms au mieux au départ), versions simplifiées au loin. Outils :
  `velo-ecran/cdp.py`, `velo-ecran/banc.sh`, `riviere/outils/mesures.js`. Détail : `riviere/MOTEUR.md`, « L'écran léger ».
  **Étape 4 faite (2/12) : le décor proche plus net** : monde en 540 de haut (1,5 fois plus fin), cycliste net à 1080 (×2 exact sur l'écran),
  sans perdre les 30 images/s (29,0 en moyenne, 0,5 % en retard, deux tours à chaud : 0,3 à 0,5 %, 50 °C). Ce qui l'a permis : le frein du sol
  de la ville était son **bruit procédural** (une dizaine de sinus par pixel) : lu maintenant dans une petite texture de hasard (écran léger
  seulement ; PC et tablette inchangés : shaders identiques). **Au passage : sur la carte graphique du vélo, l'ancien hasard par sinus était
  dégradé** : le chemin de terre de la digue sortait lisse et beige-gris ; il est maintenant brun, grenu, aux bords effilochés (comme sur PC).
  Le régulateur baisse la finesse à 360 (héros 720) sous 26,4 images/s pendant 3 s. Avant / après : `riviere/outils/planches/velo-etape4-*.png`
  (hors dépôt). **Suite, le même jour : l'eau.** La carte graphique du vélo renvoie 0 pour tout sinus d'argument > ~500 000 (`riviere/outils/hasard_gpu.js`) : le hasard par sinus est constant dès ~2 000 cases ; l'eau sortait en mosaïque de carreaux clairs, les routes sans graviers. Un hasard sans sinus (`H21_GLSL`, rendu.js) : eau calme, rides et reflets clairsemés, écume propre ; **étendu au PC et à la tablette le 2/12 avec l'accord de Kiki** (leur carte graphique, Adreno 685, déforme aussi le hasard par sinus : l'eau d'un circuit en ville se couvrait de traits blancs loin du départ) ; le sol de la ville et le ciel y gardent leur texte d'avant. Pas fait : le monde en 720 (34 images/s au pire endroit). Détail : `riviere/MOTEUR.md`.
  **Relecture du 2/12 (Opus), cinq défauts corrigés** : le fantôme à vélo n'était plus dessiné sur l'écran du vélo (rétabli, images avant / après
  `riviere/outils/planches/velo-fantome-*.png`) ; le régulateur défaisait à tort une baisse de finesse (il fallait 30 pile) ; `/hasard.html` dit
  le pire état et où chacun commence (ce PC = la tablette : déformé dès 500 cases, pratiquement constant dès 10 000) ; `velo-ecran/cdp.py` ne
  touche plus jamais l'onglet du vrai jeu ; `ouvrir.sh` et `banc.sh` n'attendent plus sans fin. Banc d'un tour ensuite : 29 images/s, 0,4 % en
  retard, 51,6 °C. **Question pour Kiki** : corriger aussi le hasard sur le PC et la tablette (sol et eau dégradés loin du départ sur un grand
  circuit) ? À décider sur des images avant / après (variante `robuste` de `riviere/outils/mesures.js`).
- Étapes 3 à 6 : à faire. Prochaine : l'étape 3 (l'écran d'accueil du vélo).

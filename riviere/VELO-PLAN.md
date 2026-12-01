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

## Ce qu'on ne sait pas encore (et qui décide de tout)
1. Notre lanceur, installé à la place de BQ Cast, s'ouvre-t-il par l'icône télé ? (si iConsole+ appelle une page précise de
   BQ Cast, il faudra lui donner le même nom de page : facile).
2. Le FTMS reste-t-il allumé quand **Chrome** passe devant (et qu'Android manque de mémoire) ?
3. **Chrome sur l'écran du vélo trouve-t-il `iConsole+0007`** quand la page FTMS est derrière ? (localisation allumée, version
   de Chrome à noter)
4. Sur la page FTMS, les boutons du guidon arrivent-ils par le câble (`E8`) ? Le boîtier change-t-il aussi la résistance tout
   seul (il se battrait avec la pente du jeu) ? Aucune des observations du 30/11 sur la page FTMS n'a eu d'appui sur un bouton.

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
- Ne garder que si c'est nettement plus réactif ; ne jamais repartir sur l'écriture par le câble.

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
Un petit service administrateur dans notre appli : il observe ce qu'iConsole+ reçoit (comme `observe`), et à chaque `E8`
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
- Étapes 1 à 6 : à faire.

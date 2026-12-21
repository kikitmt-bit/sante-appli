# Le capteur de « La Rivière » : la montre, pas le téléphone

Décidé par Kiki le 10/11/2026 : quand ce moteur sera branché à de vraies séances, **les coups viendront de la Pixel
Watch**, plus du téléphone sous le siège. Ne pas brancher l'ancien lien téléphone → tablette (`rameur.js`, PeerJS)
sur ce moteur, sauf en secours.

## Pourquoi c'est possible (analyse du 10/11)
- Rameur, 10 min, montre et téléphone en même temps : la montre retrouve 256 des 258 coups du téléphone (3 en trop,
  ~0,1 s d'écart), le même compte minute par minute. Méthode : accéléromètre filtré 0,2-1,5 Hz, axe principal, un
  pic tous les 1,4 s au plus.
- La force d'un coup se lit mal au poignet (corrélation 0,4 avec la vitesse du siège) : la distance s'apprend séance
  par séance sur ce qu'affiche le rameur (même principe que `seances_rameur.modele`).
- Elliptique, 10 min : un tour net par pic (0,3-2,5 Hz, régularité 2 %), 53 à 59 tours/min ; l'allure se lit surtout
  dans l'ampleur du geste (×1,5). Mains sur les poignées mobiles obligatoires. Meilleurs tours et classements
  **séparés par machine**.

## Fait le 11/11 : une première version qui marche, sans Bluetooth
Pour pouvoir jouer tout de suite, la montre envoie ses coups **par Internet** (Wi-Fi de la maison, ou le téléphone) :
- montre v19, appli « Capteurs », Rameur, ● Enregistrer : en plus du fichier CSV, `Rameur.kt` (`Detecteur` : filtre
  0,2-1,5 Hz en direct, axe principal suivi en continu, un sommet au-dessus de 0,8 × l'ampleur habituelle et de 2 m/s²,
  1,2 s au moins entre deux ; rejoué sur l'enregistrement du 10/11 : 256 coups retrouvés sur 258, aucun en trop) ;
- chaque coup part sur **deux relais MQTT publics** (broker.hivemq.com et broker.emqx.io, TLS, `Relai`), état toutes
  les 5 s (cœur compris) ; sujet `pokefit/rameur/<seances_rameur.lien>` ; messages : numéro du coup, force relative, cœur ;
- le jeu (`riviere/js/montre.js`) écoute les deux relais par WebSocket, garde chaque coup une fois, coupe « Auto » et
  avance ; « MONTRE RELIÉE · ♥ » en bas à droite. Essai du 11/11 : 6 coups envoyés, 6 reçus, ~20 ms par relais.
- Essai sur le PC sans Streamlit : `python riviere/serveur.py` (le lien est calculé avec `montre/secret.properties`).
Le Bluetooth direct ci-dessous reste le but (rien à ouvrir sur la montre, pas d'Internet) ; cette version sert à jouer.

## Critère n° 1 : rien à faire (Kiki, 10/11)
Kiki ne veut rien connecter : idéalement il lance le jeu sur la tablette et la montre se relie toute seule, en
arrière-plan, **sans ouvrir d'appli sur la montre**. Le plan qui y répond :
- **la tablette = un PC Windows sur ARM** (Xiaomi Book S 12.4, Bluetooth Qualcomm, le PC de Kiki) : le jeu reste
  dans Chrome ; **un petit programme invisible démarre avec Windows** (Python + `bleak`, à vérifier sur ARM64), se
  relie tout seul en Bluetooth à la montre dès qu'elle est à portée et passe les coups à la page par une connexion
  locale (`ws://localhost:<port>`, Chrome peut demander une seule fois l'accès au réseau local, puis s'en souvient).
  Chrome seul ne suffit pas : il impose de choisir l'appareil Bluetooth à chaque séance ;
- **la montre émet en permanence un signal Bluetooth très discret** (un service toujours prêt, capteurs éteints) ;
  quand la tablette s'y relie, la montre allume ses capteurs et envoie les coups ; quand le jeu se ferme, tout
  s'éteint ;
- **jamais relié pour rien (Kiki, 10/11 : la montre est toujours à portée dans l'appartement, et sa batterie est
  faible)** : le programme du PC ne se relie à la montre **que quand la page du jeu est ouverte** (la page lui ouvre
  sa connexion locale), et la lâche dès qu'elle se ferme ; capteurs de la montre allumés seulement pendant ce temps.
  Hors du jeu, la montre ne fait qu'émettre son petit signal, au rythme le plus lent (mode basse consommation) ;
  **mesurer son coût sur 24 h avant d'aller plus loin** ; s'il se voit, repli sur le toucher du cadran ;
- à vérifier avant de construire : que la Pixel Watch puisse émettre ce signal (BLE en mode périphérique), que
  Wear OS laisse ce service vivre sans le couper, et ce qu'il coûte en batterie par jour.
Replis, du plus simple au moins simple : un toucher sur le cadran de la montre (complication « Rameur ») ; un
toucher « Relier la montre » sur la tablette (Chrome seul, sans appli).

## Le chemin des coups (à choisir au branchement)
1. **Bluetooth direct montre → PC (à essayer en premier)** : la montre se déclare comme petit appareil Bluetooth
   (BLE, comme une ceinture cardio) et envoie chaque coup au programme du PC (voir plus haut), qui le passe à la page.
   Aucun réseau, latence la plus faible.
   À vérifier d'abord : la Pixel Watch accepte-t-elle d'être un appareil BLE (publicité + service GATT) ?
2. Repli : montre → téléphone en Bluetooth (Data Layer, appli `telephone`) → tablette par le lien PeerJS actuel.
3. Mode nomade (elliptique du parc) : montre → téléphone, le jeu tourne sur le téléphone.

Point de départ côté montre : appli « Capteurs » (`montre/…/Capteurs.kt`, service `Enregistreur`), qui enregistre
déjà accéléromètre, gyroscope et cœur à 50 mesures/s : il reste la détection des coups sur la montre et l'envoi.

## Depuis le 11/11 au soir (cœur refait)
- Un sujet par machine : `pokefit/<machine>/<lien>` (`rameur`, `elliptique`) ; un geste = `{"k": "coup"}` ou `{"k": "tour"}`, avec son numéro `n`.
- Les gestes perdus sont rattrapés : si le numéro saute (jusqu'à 12), ou si un message d'état annonce un numéro plus grand, le jeu compte les manquants, sans éclaboussure.
- Elliptique (12/11, montre v20) : `Detecteur.pour("elliptique")` (filtre 0,3-2,5 Hz, 0,45 s au moins entre deux tours, sommet ≥ 1 m/s²), rejoué sur l'enregistrement du 10/11 : 524 tours sur 527, la pause de 15 s bien vue, aucun tour en trop ; chaque tour part en `{"k": "tour"}` sur `pokefit/elliptique/<lien>` (même lien que le rameur). Dans le jeu : 1,3 m par tour, menu « Ton Pokémon à l'elliptique » : il court ou à vélo (`riviere_monture_elliptique`). Séances d'elliptique pas encore enregistrées dans l'appli.
- **L'amplitude du geste (18/11, montre v28, Kiki : de grands gestes appuyés n'allaient pas plus vite, des petits allers-retours de 15 cm filaient à 8-9 km/h)** : à chaque geste, la montre envoie aussi `"a"` = le chemin de la main en cm (accélération filtrée intégrée deux fois avec une fuite à 0,25 Hz, projetée sur l'axe du geste, max − min entre deux gestes ; 0 après une pause de plus de 3 s). Séance du 18/11 (36 min) : ~61 cm à son rythme normal (54 tours/min), 67-70 cm en grands gestes, 7-8 cm en tout petits gestes (113/min). Au marcheur elliptique, un geste vaut 1,3 m × (amplitude ÷ 61), entre 0,15 et 1,3 fois, médiane des 3 derniers (`MACHINE.ampli` d'allure.js, `facteurAmpli` de montre.js, `coup(…, fois)`) ; rejouée, la séance donne 4,3 km/h normal, 4,4 à 4,7 en grands gestes, 1,8 en tout petits (avant : 7,6). Le rameur ne s'en sert pas. Sans « a » (ancienne montre, essai) : × 1. Le nom affiché sur la montre : « Marcheur elliptique » (la clé reste `elliptique`).
- À essayer tôt au parc : la montre sans Wi-Fi passe par le téléphone pour atteindre Internet ; le retard des messages n'est pas mesuré.

## Le vélo DKN de Kiki (28/11, récupéré le 29/11)
DKN Upright Bike Pro (réf. 20720) : vélo droit autogénérateur, 32 niveaux de résistance magnétique, écran Android avec l'appli
iConsole+, tuile **FTMS** (« Service d'appareils de fitness ») qui diffuse les données en Bluetooth FTMS (service 0x1826).
**Premier essai de Kiki (29/11, Chrome de la tablette, `?machine=velo&test_velo=1`)** : il s'annonce `iConsole+0007`, fabricant ChangYow,
modèle SM4019 ; c'est l'écran (iConsole+, page FTMS) qui émet, **seulement tant que la page FTMS reste ouverte** (la quitter coupe le Bluetooth :
il faut rester dessus, le jeu tourne sur un autre appareil). Il annonce vélo ET elliptique, cadence, distance, niveau, énergie, temps, **de vrais
watts** (52 W à 56 tr/min, niveau 1) ; ordres acceptés : pente simulée, résistance (10 à 320 dixièmes, deux octets), puissance (0 à 999 W).
**La pente marche et se sent nettement** (0, 5, 10 % ; à 5 % et ~21 km/h le niveau monte à 28 puis 32, le maximum : à surveiller en vraie
séance, « Dureté des pentes » au besoin). La résistance à la main : il répond « d'accord » mais ne la suit pas (Kiki ne sent rien, le niveau
reste à 1) : inutile, on pilote par la pente. Le guidon : le niveau change pendant la pente, pas sûr que ce soient les boutons.
**Bug corrigé** : la réponse du vélo arrive avant la fin de l'écriture, l'ordre suivant partait trop tôt (« GATT operation already in progress »)
et la pente était refusée au branchement (on tombait sur la résistance, qui ne fait rien) : `commander` attend l'écriture et la réponse, et
réessaie si le Bluetooth est occupé.
**Première vraie séance (29/11, 4 min 35, circuit du jour)** : ça roule, mais une côte de 4-5 % (2-2,5 % envoyés au vélo, dureté 50 %)
est devenue « très très dur », Kiki a dû s'arrêter. D'où **les vitesses** (`VITESSES`, `changerVitesse`, `BT.braquet` de capteurs.js) : 9 crans,
le 5e = la pente de la route × la dureté, chaque cran ôte ou ajoute 1 % à la pente envoyée ; boutons − et + en bas à droite pendant la séance
(touches - et +), seulement avec un vélo piloté ; chaque séance repart du 5e. La vitesse du jeu vient toujours des watts du vélo et de la vraie
pente : en moulinant on force moins, on monte doucement ; sur un grand braquet, plus de watts, plus vite. Pas encore essayé sur le vrai vélo.
Les + et − du guidon ne pilotent pas les vitesses (on ne sait pas encore si le vélo les annonce).

**Jouer sur l'écran du vélo (29/11, l'enquête)** : Chrome sur l'écran du vélo ne voit aucun appareil Bluetooth, et ne le pourra pas :
le Bluetooth FTMS est émis par le boîtier du vélo (`iConsole+0007`, ChangYow SM4019), mais seulement quand l'appli iConsole+ le lui
demande, et c'est elle qui lui fournit les chiffres à diffuser. Pathetico tourne sur cet écran à ~30 images/s (essai sans vélo).
Accès trouvés par Kiki : réglages d'iConsole+ → « Construire » (bsk_r5_lvds.v1.14) touché plusieurs fois → code **1234** = réglages
d'usine du vélo (ne rien y changer : watts 21, roue 78, moteur LOAD 1 / ADC 44, retour moteur Normal) ; « Mise à jour du disque U »
ouvre ES Explorateur de fichiers (lancer une appli, sauvegarder un APK). L'APK d'iConsole+ (`com.iconsole.tft` 1.3.89, Android 5
au moins, appli ordinaire) a été envoyé par la page `/api/envoyer` de Pathetico (branche `fichiers` du dépôt privé, jamais ici) et lu
(décompilé hors dépôt) :
- l'écran parle au vélo par un **port série** : `/dev/ttyS3`, **38 400 bauds** ;
- une trame = `F0`, la commande, la longueur des données, les données, puis la somme de tous les octets précédents (sur un octet) ;
- envoyer : `B0 n` = arrêter 0 / démarrer 1 / pause 2 / **Bluetooth FTMS allumé 3 / éteint 4** ; `B1 n` = **niveau de résistance**
  (1 à 32) ; `B5` = les chiffres de la séance que le boîtier diffuse en FTMS (temps, vitesse, distance…) ;
- recevoir : `D1` = **tours de pédale (3 octets), cadence (2 octets), cœur (1 octet)** ; `D8` = le niveau qu'une appli FTMS demande
  (la pente qu'on envoie devient un niveau) ; `D2` / `A5` = le niveau changé (A5 : par les boutons) ; `D0` = l'état ; `E8` = une touche ;
- les **watts ne viennent pas du vélo** : iConsole+ les lit dans une table (cadence × niveau, réglage « watts » 21) ; la vitesse
  vient de la cadence et du diamètre de roue réglé (78).
Idée retenue, pas encore faite (attend l'accord de Kiki) : une petite appli Android à nous sur l'écran du vélo, Pathetico en plein
écran + le port série (cadence, niveau de résistance réglé d'après la pente et les vitesses), iConsole+ fermé pendant ce temps.

**Le « faux Kinomap » (29/11, état au soir ; à reprendre dans une conversation neuve)** : `velo-ecran/` (appli Android, fabriquée
par `.github/workflows/velo-ecran.yml`, téléchargement `…/releases/download/velo-essai/pathetico-faux-kinomap.apk`, nom de paquet
`com.kinomap.training.embedded` : le vrai Kinomap est désinstallé). Ce qu'on sait :
- **les droits administrateur sont libres** sur l'écran : `su 0 sh -c "…"` marche pour toute appli, sans rien demander ; SELinux
  « Permissive ». `/dev/ttyS3` n'est qu'un lien vers **`/dev/ttyS1`** (UART MediaTek mt8365, `ST16650V2`) ; broche `uart_power` (478) haute ;
  seuls iConsole+ (`com.iconsole.tft`) et notre appli ouvrent ce câble ;
- **lire marche** : pendant une séance d'iConsole+, le vélo envoie `D1` (tours, cadence, cœur) et `D7 01 00` chaque seconde ; les
  touches du guidon arrivent toujours (`E8`) ; hors séance, rien d'autre ;
- **nos ordres n'ont jamais eu d'effet** (`B1` niveau, `EA 01 p` pente, `B0 03` FTMS), même ouverts avec la bibliothèque d'iConsole+
  (`libFly_SerialPort2.so` prise sur le vélo, AppId = MD5(paquet + « speng2021 »)) ; pourtant ils partent bien (compteur `tx` de
  `/proc/tty/driver/serial` : +33 octets pour 33 envoyés) et le vélo ne renvoie rien (`rx` inchangé). iConsole+ ne reçoit pas non
  plus de réponse à ses questions de réglages (A1…A9) : ce silence-là est normal ;
- **pièges qui ont faussé les essais** : toucher la tuile KINOMAP fait lâcher le câble à iConsole+ (`setSerialPortEnabled(false)`) :
  ensuite ses séances n'affichent plus rien et ne durcissent plus, jusqu'au redémarrage du vélo ; et notre appli qui prend le câble
  vole les réponses du vélo à iConsole+, dont la file d'ordres (un ordre à la fois, attend la réponse) reste bloquée. Depuis la v20,
  l'appli ne prend le câble qu'au bouton « Prendre le câble » ; pour un essai, l'ouvrir **par ES Explorateur**, pas par la tuile ;
- **l'outil d'observation** (`velo-ecran/app/src/main/jni/observe.c`, compilé à part dans le workflow, rangé en `libobserve.so`,
  lancé en root par « Observer iConsole+ (75 s) ») s'accroche à iConsole+ (ptrace) et note chaque `write` / `read` / `ioctl` sur
  le câble, dans `observe.txt` (joint au journal envoyé) ; v21 : détaché de l'appli, point d'étape toutes les 10 s. **Prochaine
  étape : une observation réussie pendant une vraie séance où + et − durcissent**, puis comparer octet par octet avec nos envois ;
- **le journal arrive sans photo** : « Envoyer le journal à Claude » ouvre `pathetico.pages.dev/api/envoyer#texte=…`, qui le dépose
  dans la branche `fichiers` du dépôt privé (`envois/*-journal-velo.txt`) ;
- ce que le code d'iConsole+ dit encore : `A7` porte « contrôle manuel » (octet 8) ; en contrôle manuel iConsole+ n'envoie jamais
  `B1` ; en séance, une touche fait `setLoadLevel` → `B1` ; la page FTMS d'iConsole+ ignore les touches du guidon ; dans le mode FTMS,
  le boîtier envoie `D8` (niveau voulu) et iConsole+ répond par `B1`.
**Dernier essai du 29/11 (23 h 59, v21)** : aucune nouvelle observation (`observe.txt` resté celui de 23 h 00, qui ne contenait
que « observation de 50 fils ») et le journal de l'appli perdu, parce que l'appli avait redémarré. À faire en premier dans la
conversation suivante : garder le journal de l'appli dans un fichier (il survit au redémarrage) ; écrire dans le journal chaque étape
de l'observation (pid trouvé, commande lancée, code de retour, premières lignes) ; vérifier sur une boucle d'essai que `observe`
note bien les `read` et `write` d'un programme témoin (par exemple notre appli qui prend le câble) avant de le poser sur iConsole+.
**Fait le 30/11 (v22, pas encore essayé sur le vélo)** : cause trouvée : l'écran est en **Android 10** (`R5_LVDS_ICONSOLE`), peu de
mémoire : notre appli passée derrière iConsole+ est tuée, et Android tue tout son groupe de processus (`/acct/uid_…/pid_…`), outil
d'observation compris (d'où « 50 fils » puis plus rien à 23 h 00) ; à 23 h 59, l'appli attendait 5 s avant de lancer l'outil et
mourait avant. Donc : `observe` quitte le groupe de l'appli dès son départ (`sortirDuGroupe` : `/acct`, `/dev/cpuctl`, `/dev/stune`,
`oom_score_adj` −1000, avant / après notés), en-tête daté, 3e argument = un bout du nom du fichier à suivre ; l'appli le lance tout
de suite (90 s), note chaque étape (pid, commande, code, premières lignes), n'ouvre plus Chrome toute seule ; journal gardé dans
`journal.txt` et relu à l'ouverture ; en revenant dans l'appli, le bilan de la dernière observation s'écrit (écritures, lectures,
allée au bout ou non). **« Essai de l'observation (15 s) »** : un fil de notre appli écrit puis relit `temoin.txt` toutes les
0,3 s, l'outil observe notre appli en ne suivant que ce fichier ; verdict RÉUSSI / RATÉ dans le journal. Marche à suivre : ouvrir
l'appli par ES Explorateur → Essai (rester dessus) → si réussi, Observer iConsole+ → iConsole+, Média une seconde, séance, pédaler,
+ et − → revenir par ES Explorateur → Envoyer le journal.
**1re observation réussie (30/11, 00 h 13, v22 ; journal `envois/20261129231454-…-journal-velo.txt`)** : l'outil est resté en vie,
sorti du groupe de l'appli, 90 s au bout. Pendant une séance ordinaire avec + et − du guidon, **iConsole+ n'a écrit qu'une trame
de tout le temps, avant la séance : `F0 B0 01 00 A1`** (B0 00) ; le vélo répond `D0 01 00`, puis `D0 01 01` quand on pédale,
`D2 01 01` (niveau 1), `D9 03 01 00 00` (trois fois), puis chaque seconde `D1` + `D7 01 00`. **Chaque touche du guidon :
`E8 01 01` (+) ou `E8 01 02` (−), et ~50 ms après, le vélo annonce lui-même son nouveau niveau `D2 01 nn`** (monté à 10, redescendu
à 3). Fin de séance : `D0 01 00`. Donc **en séance ordinaire, c'est le boîtier du vélo qui change la résistance tout seul** ;
iConsole+ ne fait que lire (`D2` = le niveau en cours, à lire dans notre jeu) : nos `B1` restaient sans effet parce que ce mode ne
les écoute pas. `D1` : octets 3-4 = secondes de séance, 7-8 = un compteur lent (tours ou distance), 9-10 = cadence, 11 = cœur.
**Prochaine observation (v23, 3 min)** : la page FTMS d'iConsole+, avec la pente changée depuis le téléphone (« Tester le vélo »),
là où la résistance est pilotée par l'écran (la pente se sent) : on y verra l'ordre exact qu'iConsole+ envoie au vélo.
**2e observation (30/11, 00 h 26, v23, page FTMS + pente changée par le téléphone ; `envois/20261129232928-…`)** : en 3 min,
**iConsole+ n'écrit qu'une trame : `F0 E0 01 02 D3`** (E0 02) ; le vélo répond `E6 02 00 01`, puis `D0 01 03` (état 3) et `D8 01 01`.
Ensuite, à chaque pente changée par le téléphone, **le vélo envoie lui-même `D8 01 nn` (niveau voulu, par crans : 2, 3… 7) puis,
~50 ms après, `D2 01 nn` (niveau en cours)**, jusqu'à 32 ; iConsole+ ne répond rien (aucun `B1`, contrairement à ce que laissait
croire son code). **Donc le Bluetooth FTMS est celui du boîtier du vélo** (`iConsole+0007`, ChangYow SM4019) : c'est lui qui reçoit
la pente et change sa résistance ; la page FTMS d'iConsole+ ne fait que l'allumer par `E0 02`. Conséquence pour le faux Kinomap :
pas besoin de piloter la résistance par le câble, il suffit d'envoyer `E0 02` puis de jouer en Bluetooth FTMS (téléphone, PC, ou
l'écran du vélo lui-même s'il peut s'y relier). **v24** : boutons « Mode Bluetooth du vélo (E0 02) », « E0 01 », « E0 00 » (prennent
le câble au besoin). **Prochain essai** : iConsole+ hors de la page FTMS, notre appli envoie `E0 02` ; le téléphone voit-il
`iConsole+0007`, et la pente durcit-elle (des `D8` / `D2` dans notre journal) ? Puis quelle valeur de `E0` en ressort.
**Essai du 30/11 (00 h 37, v24 ; `envois/20261129233930-…`)** : raté. Notre appli a envoyé **exactement les mêmes octets**
qu'iConsole+ (`F0 E0 01 02 D3`), aucune réponse (ni `E6`, ni rien à nos 7 questions), et la tablette n'a pas trouvé le vélo. Donc ce
n'est pas le contenu de nos ordres qui cloche mais **le chemin** : le vélo entend iConsole+ et pas nous. Pistes : iConsole+ écrit
peut-être sur un autre câble que `/dev/ttyS3` → `ttyS1`, ou la ligne demande un réglage posé à l'ouverture (RS485 : une broche à
basculer pour parler). **v25** : l'observation note au début tout ce qu'iConsole+ tient ouvert dans `/dev` et, pour chaque câble,
vitesse, réglages, mode RS485 et signaux (ouvert en lecture seule) ; chaque ligne ÉCRIT / LU dit sur quel câble ; les autres appels
(`writev`, `pwrite64`, `fcntl`, `close`…) sont notés. Prochain essai : une observation sur la page FTMS, comme la 2e.
**3e observation (30/11, 00 h 45, v25, page FTMS ; `envois/20261129234824-…`)** : iConsole+ ne tient que **`/dev/ttyS1`** (fd 81),
comme nous ; réglages ordinaires : 38 400 bauds, 8 bits, `cflag cbf` (HUPCL, CLOCAL, CREAD), brut (`lflag a30` sans ICANON ni
ECHO), VMIN 1 VTIME 0, **RS485 éteint**, RTS 1 DTR 1 DSR 1 CTS 0 ; un fil lit en continu (il prend donc les réponses avant nous
tant qu'iConsole+ tourne). Cette fois **il n'a écrit que `B0 00`, pas `E0 02`**, et le FTMS a marché quand même : `E0 02` n'est pas
l'interrupteur. Le vélo passe en **état 3** (`D0 01 03` + `D8 01 01`) ~10 s après le départ, sans rien recevoir : sans doute quand la
tablette se relie en Bluetooth. Puis `D8` (voulu) et `D2` (en cours) à chaque pente, jusqu'à 32. **v26** : l'observation relève à
30 s le Bluetooth de l'écran (`settings get global bluetooth_on`, `dumpsys bluetooth_manager`, lignes `BT>` et `BT*`), pour
trancher : FTMS fait par Android (iConsole+) ou par le boîtier. Essai à faire aussi, sans rien : iConsole+ sur son accueil (pas la
page FTMS), la tablette voit-elle `iConsole+0007` ?
**Réponse de Kiki (30/11)** : non : sans la page FTMS, la tablette ne trouve pas `iConsole+0007`. C'est donc la page qui allume le
Bluetooth, et pas par le câble (rien de neuf écrit à son ouverture). Soit Android le fait (iConsole+ annonce le vélo), soit iConsole+
bascule un interrupteur ailleurs (réglages du boîtier `bsk_misc`, une broche). **v27** : en plus du relevé Bluetooth de la v26,
l'observation note ce qu'iConsole+ ouvre et écrit dans `/sys`, `bsk`, `gpio`, `/dev` hors câble (lignes OUVRE et ÉCRIT DANS, texte
et octets). Essai : observation lancée AVANT d'ouvrir la page FTMS, tablette reliée avant 30 s.
**4e observation (30/11, 01 h 00, v27 ; `envois/20261130000338-…`)** : **l'écran ne fait pas le Bluetooth** : Android allumé mais
« 0 BLE apps registered », aucun service annoncé, aucun serveur GATT, rien de relié ; pourtant la tablette s'est reliée (`D0 01 03`,
28 `D8`). **Le FTMS est donc celui du boîtier du vélo.** iConsole+ n'a rien ouvert ni écrit dans `/sys`, `bsk`, `gpio` : sa seule
action, en ouvrant la page FTMS, est **`B0 00` sur le câble** (`E0 02` à la 2e observation). Le boîtier allume donc son Bluetooth sur
un ordre du câble. Reste à comprendre pourquoi il ne nous entend pas : iConsole+ lit le câble sans arrêt (VMIN 1) et prend les
réponses avant nous ; nous envoyions toujours nos 7 questions `A1`…`A5` d'abord (iConsole+ ne les envoie jamais en route).
**v28** : « Essai sans iConsole+ (90 s) » : iConsole+ **gelé** (`kill -STOP`, il ne lit plus, réveillé par `kill -CONT` à 90 s ou par
« Rendre la main à iConsole+ » ; si l'appli meurt avant, il reste gelé jusqu'au redémarrage du vélo), le câble pris **sans nos
questions**, `B0 00` seul, à 40 s `E0 02` ; pendant ce temps la tablette cherche le vélo.
**Essai sans iConsole+ (30/11, 01 h 13, v28 ; `envois/20261130001515-…`)** : raté. iConsole+ bien gelé (`State: T (stopped)`),
câble ouvert sans nos questions, `B0 00` puis `E0 02` : **aucun octet reçu** (0 trame), la tablette n'a jamais trouvé le vélo
(Kiki a surveillé les 90 s). Ce n'est donc ni iConsole+ qui prend nos réponses, ni nos questions : **le vélo n'entend pas ce que nous
écrivons**, alors que les mêmes octets, sur le même câble, aux mêmes réglages (notre `cfmakeraw` 38 400 = les siens), écrits par
iConsole+, ont une réponse en 30 ms. Il reste un interrupteur qu'iConsole+ actionne et que nous ne voyons pas : sa bibliothèque
`libFly_SerialPort2.so` (et `setSerialPortEnabled`, qui coupe tout jusqu'au redémarrage quand il est mis à faux). **v29** :
« Lire iConsole+ (diagnostic 4) », lecture seule : textes de ses bibliothèques et de son code (`oat/arm/*.vdex`) qui parlent de
câble, `/sys`, `gpio`, `enable`…, qui tient quel câble (ttyS0, ttyS2…), réglages du boîtier `bsk_misc` ; le journal part tout seul.
**Diagnostic 4 (30/11, 01 h 22 ; `envois/20261130002252-…`)** : `libFly_SerialPort2.so` ne fait que 9 Ko (« Opening serial port %s
with flags 0x%x », « Configuring serial port », un `ioctl`, la clé `speng2021`) : aucun interrupteur caché. Seul iConsole+ tient un
câble : **`/dev/ttyS1`**. iConsole+ a aussi `libusb-lib.so` (`USBDEVFS_RESET`) et un `setFunctionEnable` qui crée ou efface un fichier
(sens inconnu). Boîtier : `bsk_uart_power = 1`, `bsk_usb2Hub_power = 1`, version `bsk_r5_LVDS.v1.14`. **Doute** : depuis le début,
notre appli ouvrait **`/dev/ttyS3`**, notée « lien vers ttyS1 » sans preuve sûre ; si c'est une autre ligne, tout s'explique.
**v30** : port par défaut `/dev/ttyS1` ; l'essai sans iConsole+ note `ls -l /dev/ttyS*` et nos descripteurs, envoie `B0 00` sur
`/dev/ttyS1`, à 30 s rouvre avec la bibliothèque d'iConsole+ et refait `B0 00`, à 60 s `E0 02`.
**Essai v30 (30/11, 01 h 29 ; `envois/20261130003133-…`)** : raté. `/dev/ttyS3` est bien un lien vers `/dev/ttyS1` (le doute est
levé : nous étions sur le bon câble). iConsole+ gelé, `/dev/ttyS1` ouvert par nous puis par sa bibliothèque, `B0 00`, `E0 02` :
aucun octet en retour, pas de Bluetooth. **Le câble reste fermé pour nous, sans explication** (mêmes octets, même câble, mêmes
réglages, même bibliothèque, iConsole+ arrêté). Piste mise de côté. **Autre chemin, sans câble** : le Bluetooth FTMS est celui du
boîtier, allumé par la page FTMS ; si la page peut passer derrière sans l'éteindre, **le jeu tourne dans Chrome sur l'écran du vélo**
et se relie au boîtier en Bluetooth, comme la tablette. Essai à faire : page FTMS, puis bouton accueil, Chrome, Pathetico, « Relier
le vélo » (Android 10 : la localisation doit être allumée pour chercher en Bluetooth).
**Décidé avec Kiki (30/11, nuit)** : pas de bouton accueil sur l'écran (quitter la page FTMS coupe le Bluetooth), mais l'icône
télé de la page FTMS ouvre une autre appli en gardant le FTMS allumé. **Le plan** : page FTMS démarrée → icône télé → notre lanceur
(`pathetico-tele-ftms.apk`) → l'écran du PC sur le vélo (le jeu tourne sur le PC, relié au vélo en Bluetooth FTMS : dureté,
watts, cadence) ; plus tard, les boutons + et − du guidon par l'observation (elle voit ce qu'iConsole+ reçoit sans rien lui
prendre), envoyés au jeu comme les gestes de la montre. Le lanceur ne s'installait pas (« application non installée ») : il porte le
nom de BQ Cast screen (`com.boqun.aircast`), qu'il faut d'abord retirer. **v31** : « Libérer la télé du FTMS » (copie de BQ Cast dans
`/sdcard/Download/bq-cast-origine.apk`, puis `pm uninstall` ; rien n'est retiré si la copie échoue ou si c'est une appli du système)
et « Remettre BQ Cast d'origine ». Reste à installer Moonlight sur le vélo et Sunshine sur le PC (PC en ARM : à vérifier).

Plan B si le câble reste fermé : jouer en Bluetooth FTMS (page FTMS d'iConsole+, la pente marche), l'écran du PC affiché sur le vélo
(Moonlight / Sunshine, lanceur `velo-ecran/cast` sous l'icône télé de la page FTMS), vitesses à l'écran du jeu.

## La résistance refaite (21/12, Kiki : « des fois trop dur, des fois trop mou, des fois la transition se faisait mal » ; prime sur la suite)
Cause principale : dès qu'on passait un rapport plus facile, les jambes demandaient un peu moins vite que la roue et la résistance tombait à
presque rien (niveau 32 → 7 en 1 s en pleine côte), puis revenait par marches de 4 crans : 2 à 3 s de vide, puis ça retapait. Désormais (`jambesMaj`
de `jeu/capteurs.js`, `appliquerChargeCable` de `jeu/cable.js`) :
- **la chaîne reste tendue** tant que jambes ÷ roue > 0,77 (deux rapports d'un coup), roue libre à 0,52, en douceur entre les deux ;
- **16 rapports** (22/12 ; 15 le 21/12) : 1,5 m par tour en 1re, ~14 % d'écart jusqu'au 9e (avant 18 à 25 %), plus espacés ensuite, 14,2 m au plus ; départ sur le 6e ;
- **ce que le jeu sait passe tout de suite** (pente, rapport : `tenue`) ; **ce qu'il corrige d'après les jambes passe en douceur** (`J.cor`, 3 Nm par
  seconde au plus) : l'inertie des 85 kg (2 à 4 Nm par rad/s d'écart entre jambes et roue) et la part des watts qui accélère le vélo (`tire`) ;
- **la cadence attendue** (`J.cad`, 1,5 s après un changement) : la mesure n'arrive qu'une fois par seconde ; sans elle le frein se corrige après coup ;
- **l'élan** : lancé dans une côte, on garde son effort et la pente prend sa force entre 25 et 13 km/h, sans marche (avant : d'un coup à 18 km/h) ;
- **le bon cran au premier ordre** (plus de limite +4 / −8 crans) ; toujours 500 ms entre deux ordres, le rythme que le boîtier accepte ;
- descente : un appui qui grandit avec le rapport (32 Nm au dernier, puis à proportion du développement depuis le 22/12), gardé en passant au précédent ; roue libre sur les petits ;
- repartir à l'arrêt dans une côte : 31 Nm au plus sur les petits rapports, puis la pente.

Mesuré par `node tests/ressenti_col.cjs` (petit col, vrai code, faux DKN, 9 cyclistes inventés ; référence = un vrai vélo avec son inertie) :

| | résistance fausse de plus de 25 %, en côte | secousses sans toucher au rapport | rebonds |
|---|---|---|---|
| avant le 21/12 | 5,9 % du temps | 3,8 % | 4 sur 370 |
| 21/12, 1er jet | 1,7 % | 0,3 % | 1 sur 329 |
| 21/12, 2e jet | 0,14 % (~0,3 s par montée) | 0,12 % | 0 sur 317 |
| 22/12, 16 rapports | 0,21 % | 0,15 % | 0 sur 310 |

Le 0 exact n'est pas atteignable avec ce vélo : cadence une fois par seconde, frein qui met ~0,5 s à changer, 32 crans, ~40 Nm au plus (sur un rapport trop
dur, une côte à 8 % ne durcit plus). Plus nerveux = moins d'erreur mais des secousses ; ne pas monter les gains sans relancer ce test. Avec un frein trois
fois plus lent que supposé, on reste meilleur que le 1er jet sur la résistance fausse. Le Tacx n'est pas touché (`tacx.js`). **Pas encore essayé en roulant.**

**Combien de rapports (22/12, Kiki : « de la moulinette en vitesse 1 »).** Un rapport n'est pas un cran du frein : le jeu calcule le cran (1 à 32) d'après le
rapport, la pente et la vitesse. Petit col simulé, cyclistes qui cherchent leur cadence, % du temps à plus de 8 tr/min d'elle :

| | en forme (150-250 W) | fatigué (95-125 W) | appuis par tour |
|---|---|---|---|
| 12 rapports, 1,9 à 14,2 m | 18 % | pas essayé | 41 |
| 15 rapports, 1,9 à 14,2 m (21/12) | 14 % | 63 % | 40 |
| 16 rapports, 1,5 à 14,2 m | 13 % | 30 % | 40 |
| 30 rapports, 1,9 à 14,2 m | 14 % | pas essayé | 63 |

Au-delà de 16 on n'y gagne rien : à 30, un rapport ne vaut plus que 0,9 cran sur le plat, certains appuis ne changeraient rien. Une 1re à 1,35 m demanderait
un 17e rapport et n'aide qu'en dessous de ~120 W. Les changements de rapport des sorties d'avant le 21/12 ne prouvent rien : les trois quarts suivaient un
bug de résistance.

**Relire les vraies sorties** : `python riviere/outils/sorties.py [combien] [--detail]` lit les rapports du dépôt privé (rien n'est écrit ici) et compte les
secondes fausses et les secousses, avec l'endroit et les ⚑. Depuis le 21/12 chaque ligne porte aussi le mètre, le rapport en mètres par tour, la cadence
attendue, la correction, le ventilateur et le ⚑ ; l'en-tête dit la version (`RESISTANCE` de `capteurs.js`, **à changer à chaque réglage des sensations**,
pour comparer avant / après) ; une sortie quittée sans « Fin » part au lancement suivant. Une nouvelle colonne s'ajoute toujours à la fin.

## Les vitesses (30/11 ; essais de Kiki le matin et à midi, refait deux fois)
Pourquoi : le DKN transforme la pente reçue en résistance comme s'il roulait toujours sur un gros braquet (sa vitesse = la seule cadence) ;
une côte à 4-5 % demandait ~300 W. Ce que fait le jeu (`jeu/capteurs.js`, « LA BOÎTE DE VITESSES », `jambesMaj`) :
- **16 vitesses** (`BOITE`, depuis le 2/12, Kiki : « la 1 en moulinette, la dernière dure, cohérent entre les deux » : de 1 à 14 m par tour de pédale, ~19 % entre deux, départ sur la 7e ; avant : 14 vitesses de 1,5 à 11,5 m ; descentes comptées à 30 % pour la dureté au lieu de la moitié), les mêmes pour ville, VTT et course
  (des dessins, décision de Kiki) ; − et + à l'écran, touches −/+, flèches, Page préc./suiv. ; petits pignons sous le numéro ; − clignote
  en jaune sous 50 tr/min, + au-dessus de 100 ou quand on mouline dans le vide ; la cadence en vert entre 60 et 90 (Kiki pédale à 60-70) ;
- **la vitesse vient des vrais watts** par la physique (poids, pente, air) : l'élan existe ; **la chaîne** : les watts ne poussent que si
  les jambes (cadence × développement) vont au moins aussi vite que la roue (`JAMBES.accroche`) ; sinon roue libre ; coup de pouce au
  démarrage (1 m/s² tant que la roue est à moins de 80 % des jambes) ;
- **la résistance** = force de la route (pente × « Dureté des pentes », 100 % par défaut, clé `riviere_durete`) × vitesse des jambes, plus
  un ressort au carré de l'écart jambes / roue (`RESSORT` 60 N : on appuie pour démarrer, presque rien quand on passe une vitesse) ;
  la pente envoyée = watts visés ÷ (75 kg × g × vitesse du vélo) × `JAMBES.gain`, sans frottements (`ordrePente(p, true)`) ; `gain`
  appris sur un effort régulier, gardé sur l'appareil (`riviere_velo_gain`). La barre « 50 % » de sa page FTMS : la laisser ;
- **les pédales du dessin à la vraie cadence** dès qu'il pédale (`pedalageReel`), arrêtées seulement quand il s'arrête ;
- **la caméra à vélo** (camera.js, `CAM.u`) : ~4,4 m derrière et champ serré lentement, ~7,5 m et champ ouvert vers 45 km/h ;
- **le rapport** : une ligne par seconde (`JAMBES.lignes`), « 📤 Envoyer le rapport du vélo » à la fin : branche `fichiers` du dépôt privé
  (`envois/*-rapport-velo.txt`) ; colonnes : t, cadence, vitesse, km/h, pente, pente ressentie, watts visés, watts, watts lissés, niveau,
  pente envoyée, pente calculée, gain, engagé, accroche, km/h du vélo.
**Le 1er essai (30/11 matin, 7 min, `envois/20261130092651-…`)** : le vélo suit bien les watts visés (gain appris 0,94 : il calcule presque
comme on l'avait deviné) ; niveau 1 = ~70 W à 65-70 tr/min (impossible plus facile) ; Kiki pédale à 60-70 ; défauts vus : pédales du dessin
arrêtées un tiers du temps (le jeu croyait à une roue libre), vitesse collée à la cadence (pas d'élan), garde-fou qui coupait la vitesse
pendant que la côte durcissait (le « fossé » entre 4 et 6 %), mur au niveau 32 en passant plusieurs vitesses vers le haut. Tout refait
l'après-midi et vérifié en rejouant sa séance seconde par seconde (cadence, vitesses, pentes) sur un faux vélo réglé d'après le rapport.
Le faux vélo du jeu (`fauxHomeTrainer`) imite le DKN : `__faux.pedaler(70)`, `__faux.stop()`.
**Le 2e essai (30/11 midi, 7 min, `envois/20261130105422-…`)** : un peu mieux ; surtout, **le vélo ment quand on s'arrête** : il répète
exactement sa dernière cadence et ses derniers watts pendant 6-7 s, puis tombe à 0 (deux fois : 67 tr/min 70 W, 58 tr/min 243 W) ; d'où
« 7 secondes avant que le personnage s'arrête » et la côte qui « freine en retard ». Désormais (`repetitionVelo`) : dès 3 mesures identiques,
le jeu durcit un peu 3 s (`JAMBES.ping`, au moins vers le niveau 4, +25 %) ; watts toujours identiques alors que la résistance a bougé de
2 crans = arrêt (`BT.figee` : cadence et watts à 0 pour le jeu). Rejoué sur ses deux arrêts : repéré en 4 s sur le plat, 3 s dans la côte,
aucun faux arrêt, ~9 petits tests en 7 min. Changement de vitesse : la nouvelle résistance tout de suite (`JAMBES.saut`), pente envoyée
toutes les 0,5 s ; reste le temps du vélo (~1 s). Ses sorties à vélo dans les données de la montre (479 depuis 2024, 10-25 min, cœur moyen
130-135) n'ont ni distance ni vitesse : rien pour caler les vitesses. Le rapport porte désormais aussi `arret_repere`, `test`,
`distance_velo` et la trame brute du vélo (pour trouver un signe d'arrêt plus rapide).
**Le 3e essai (30/11 début d'après-midi, 8 min 38, `envois/20261130114830-…`)** : « ressenti bizarre », côte régulière d'abord facile puis
d'un coup très dure, grosse résistance en descente, la 1re et la 4e vitesse pareilles, un arrêt vu vite et l'autre pas. Causes :
- **à deux ordres par seconde, le vélo n'appliquait plus certains ordres** : il gardait sa résistance (niveau 29 pendant 21 s, 32 pendant 5 s
  en descente, 16 pendant 5 s juste après le passage en 1re) ; avec un ordre par seconde (1er et 2e essais), presque jamais. Désormais :
  un ordre par seconde au plus, seulement si la pente change de 0,2 % ; un refus ou pas de réponse = renvoi ; niveau qui ne bouge plus 3 s
  alors que la pente demandée a changé de 1,5 % (hors bouts de plage) = renvoi toutes les 2 s (`STATS_ORDRES.relances`) ; le rapport donne
  le compte des ordres et les 300 dernières lignes du journal du Bluetooth. Simulé avec un vélo qui ignore la moitié des ordres : résistance
  fausse 3 à 10 s sur 110 (57 s sans la relance) ;
- **les trames brutes montrent qu'à l'arrêt seules la cadence et la vitesse se figent** ; les watts suivent encore le niveau (table cadence
  × niveau) : le « petit test » ne pouvait pas marcher et durcissait au hasard (retiré). Arrêt = 5 fois la même cadence au demi-tour près
  (`repetitionVelo`) : repéré en 3-4 s ; fausse alerte possible (~2 en 7 min, 1 s : dessin et vitesse seulement, la résistance n'est pas
  touchée tant que `BT.figee`) ; la distance du vélo continue d'avancer à l'arrêt (aucun signe) ; plus vite = le câble (VELO-PLAN.md) ;
- le ressort du démarrage durcissait les descentes : nul dès 18 km/h ;
- la pente se voyait mal : **à vélo, la pente en grand sous la vitesse et celle qui arrive dans les 60 m** (`majPenteVelo` de parcours.js,
  « ▲ 3 %  → ▲ 6 % », `body.pente-haut`) ;
- la 1re vitesse ne peut pas être plus légère que le niveau 1 du vélo (~75 W à 70 tr/min).
**Le 4e essai (30/11, ~14 h, 6 min 34)** : très mauvais (« de pire en pire », Kiki en vient à regretter l'achat) ; rapport oublié, perdu
(la séance et 6 signalements sont arrivés, sans les données du vélo). Bloqué en 1re dans une petite côte, impossible de pédaler 10 s et plus :
**ma faute** : quand le jeu croyait Kiki arrêté (cadence répétée), il n'envoyait plus d'ordre et gelait la résistance ; en peinant, la cadence
se répète, le « plus facile » ne partait plus, jusqu'à ce que le vélo dise 0. Corrigé : on ne gèle jamais la résistance. Le rapport part
désormais **tout seul** à la fin (`envoyerRapportAuto`), une copie de secours est gardée chaque minute (« Envoyer le dernier rapport de séance »
dans Tester le vélo).
**Changement de méthode (30/11, décidé avec Kiki)** : plus de réglages à l'aveugle sur des tours de circuit. D'abord **le banc d'essai**
(Tester le vélo → « Lancer le banc d'essai », `bancVelo` de velo_test.js, ~5 min) : Kiki pédale régulièrement ~70 tr/min sans rien toucher ;
le jeu envoie un ordre toutes les 12-15 s (pentes « sans frottements » 0→8→−2 par paliers, grands sauts 0↔8, puis **watts à produire** 100 à
200 W : FTMS 0x05, le vélo règle lui-même sa résistance) et note chaque trame et chaque ordre à la milliseconde ; le rapport
(`envois/*-banc-velo.txt`) donne pour chaque ordre la réponse, le délai jusqu'au changement de niveau, le niveau atteint, les watts et la
cadence. Ensuite seulement : choisir entre piloter par la pente ou par les watts, régler l'anticipation du terrain (viser la pente qui sera
sous les roues dans le délai mesuré du vélo, idée de Kiki), puis un tour de circuit. Pendant le banc, le jeu n'envoie rien d'autre (`BT.banc`).
**Le banc d'essai (30/11, 22 h 11, 4 min 47, `envois/20261130211606-…-banc-velo.txt` ; analyse : tâche n° 1)** : 22 ordres, tous acceptés.
Kiki n'a pas pu tenir 70 tr/min : à 6-8 % le vélo est au niveau 32, il est tombé à 30-40 tr/min et n'a pas pu remonter (les consignes du banc
étaient trop dures : à 70 tr/min, 6 % demande déjà plus que le niveau 32). Les délais n'en dépendent pas ; les mesures restent bonnes.
Attention, le résumé en tête du rapport est faux (cadence et niveau moyens divisés par deux, « undefined ») : le vélo envoie deux trames par
seconde (vélo, puis « elliptique » sans cadence ni niveau) et le résumé les mélange ; l'analyse a été refaite sur les seules trames du vélo.
- **Bluetooth** : réponse « d'accord » en 70 à 150 ms (85 ms en général). Négligeable.
- **Le boîtier** : il envoie une trame par seconde (intervalle 0,90 à 1,09 s). Le nouveau niveau est déjà dans **la première trame qui suit
  l'ordre** (0,2 à 0,9 s, 0,5 s en moyenne), **d'un seul coup, jamais cran par cran** : 1 → 32 (pente 8 %), 4 → 17 (4 %), 32 → 10 (2 %).
  Les crans « 2, 3… 7 » des observations du 30/11 venaient du jeu qui envoyait des pentes peu à peu, et du calcul du boîtier (ci-dessous).
- **Les watts ne sont pas mesurés** : c'est une table du boîtier (niveau de la seconde d'avant × cadence), donc une seconde de retard sur le
  niveau. Repères : niveau 1 = 76 W à 70 tr/min (impossible plus facile) ; niveau 32 = 307 W à 67 tr/min, 130 W à 41, 77 W à 31.
- **Ce que le boîtier fait d'une pente** : une force constante, comme sur un vrai vélo à un seul braquet (sa vitesse = cadence × 0,373 km/h,
  donc ~6,2 m par tour de pédale ; pente 2 % ≈ 100 W et 4 % ≈ 200 W à 69 tr/min, ce que donne 75 kg × g × pente × sa vitesse). Il recalcule
  son niveau chaque seconde : **quand on ralentit dans une côte, le niveau monte tout seul** (4 % : 17 à 69 tr/min, 29 à 55 tr/min). Au-delà
  d'environ 5 % (sans frottements) à 70 tr/min, il plafonne au niveau 32.
- **LA cause des résistances « gelées » : une pente de 0 % sans frottements est ignorée.** Le vélo répond « d'accord » et ne change rien :
  3 fois sur 3 au banc (resté 32 pendant 36 s malgré deux « 0 % », resté 7 pendant 12 s). Rejoué sur le 3e essai : 110 s sur 519 avec
  « 0 % » envoyé, et 11 fois le niveau est resté figé (29 pendant 20 s, 32 pendant 4 s en descente, 16 pendant 5 s, 5 pendant 14 s…) : ce sont
  exactement les « ordres pas appliqués » qu'on avait mis sur le compte de deux ordres par seconde. Les pentes non nulles, elles, ont toutes
  été appliquées. (Aux 1er et 2e essais, chaque « 0 % » est arrivé alors que le niveau était déjà à 1 : rien à en tirer. Le « 0 % » avec
  frottements, ordre `11 00 00 00 00 32 33`, n'a jamais été mis à l'épreuve.)
- **Piloter par les watts (FTMS 0x05)** : le boîtier règle son niveau chaque seconde d'après la cadence ; il tient les watts à ±10 % quand
  c'est possible (100 W : 99 à 116 W), mais met 5 à 14 s à se poser, oscille (150 W : niveaux 32, 30, 26, 27, 31) et reste au maximum dès qu'on
  pédale trop lentement pour les atteindre (100 W à 30 tr/min : niveau 32 pendant 12 s). Plus lent et moins naturel que la pente : **à écarter**.
- **D'où vient le délai ressenti** : (a) **le jeu**, surtout : le bug du « 0 % » (jusqu'à 20 s de résistance figée), le lissage de 0,8 s de
  la résistance visée (`J.pc`, 2,4 s pour 95 %), le créneau d'un ordre par seconde (0,5 s en moyenne), et aucune anticipation de la route ;
  (b) le Bluetooth : 0,1 s ; (c) le boîtier : 0,5 s en moyenne (1 s au plus), pas de crans ; (d) le moteur des aimants : pas mesurable par le
  Bluetooth (le niveau annoncé est la consigne, les watts une table) ; estimé à ~0,5-1 s, à confirmer à la sensation.
**Recommandation pour la tâche n° 2 (réglage de la réactivité)**, dans l'ordre :
1. ne jamais envoyer une pente nulle sans frottements : au moins ±1 centième de % (ou un roulement non nul) ; le vérifier dans la 1re minute
   (8 %, puis « 0 % » corrigé : niveau 1 en moins d'1 s) ;
2. **anticiper la route de 1,5 s** (un seul chiffre, indépendant du chemin FTMS ou autre : 0,1 s Bluetooth + 0,5 s boîtier + ~0,75 s aimants,
   arrondi) : envoyer la pente qui sera sous les roues dans 1,5 s (~10 m à 25 km/h) ; à affiner à la sensation entre 1 et 2 s ;
3. retirer le lissage de 0,8 s sur les changements de route (l'anticipation le remplace ; au plus 0,3 s si ça fait des à-coups) ;
4. passer une vitesse = un saut de pente envoyé tout de suite, sans attendre le créneau d'une seconde (le boîtier l'applique d'un coup) ;
   la règle « un ordre par seconde » reposait sur le mauvais diagnostic : à revoir une fois le « 0 % » corrigé (le boîtier ne relit qu'une
   fois par seconde : plus de 2 ordres par seconde ne sert à rien) ;
5. **piloter par la pente, pas par les watts** ;
6. en option : calculer les watts dans le jeu avec la table du boîtier et le niveau demandé, plutôt que d'attendre ceux du vélo (−1 s sur la
   vitesse à l'écran).
Un 2e banc n'est utile que pour la sensation des aimants ; s'il est refait : pentes de 0 à 4 % seulement, à la cadence habituelle de Kiki.
**La tâche n° 2, le réglage de la réactivité (30/11, nuit ; faite dans la même conversation, à la demande de Kiki)** (`jeu/capteurs.js`) :
- **jamais de 0 % pile** : `ordrePente` envoie 0,1 % à la place (tous les ordres de pente, jeu, test et banc) ;
- **la route anticipée** : la résistance vise la pente qui sera sous les roues dans `DELAI_VELO` = 1,5 s (`J.pa`, à la vitesse du décor
  `S.vd`) ; la physique de la vitesse reste sur la route d'ici (`J.pr`) ; à essayer entre 1 et 2 s : `?delai_velo=1.2` dans l'adresse ;
  colonne `pente_anticipee` à la fin des lignes du rapport, « anticipation 1.5 s » dans son en-tête ;
- **lissage de la résistance visée ramené de 0,8 à 0,3 s** ; passer une vitesse reste un ordre immédiat (`J.saut`, `BT.envoi = 0`) ;
  la règle d'un ordre par seconde est gardée pour la route (le boîtier ne relit qu'une fois par seconde) ;
- **les watts remis au niveau en cours** (`wattsAJour`, `tableNiveau`, `BT.nivW`) : sa table, W = (0,040 + 0,00482 × niveau) × cadence^1,75
  (1 % près sur les 290 trames du banc), donne le rapport entre l'ancien et le nouveau niveau ; seulement pour `iConsole+` et le faux vélo ;
  la vitesse du jeu réagit une seconde plus tôt à un changement de résistance ;
- **le faux vélo refait d'après le banc** (`fauxHomeTrainer`) : 6,2 m par tour, force constante, niveau d'un seul coup, la même table de watts
  avec le niveau de la seconde d'avant, 0 % pile sans frottements ignoré, l'air ignoré, cadence qui varie d'un demi-tour (sinon le jeu croyait
  à un arrêt) ;
- **« ⚡ L'essai éclair (1 min) »** dans Tester le vélo (`essaiEclair` de velo_test.js) : 3 %, plat, 3 %, −1 %, plat ; verdict RÉUSSI / RATÉ
  (redevenu léger, niveau ≤ 3, après le plat et après la descente) ; rapport envoyé tout seul (`envois/*-eclair-velo.txt`) ;
- le résumé du banc ne compte plus que les trames du vélo (`rapportBanc`).
Vérifié sur le faux vélo (le panneau de Claude, boucle du jeu entraînée à la main) : essai éclair réussi (léger en 1 s) ; sur une bosse de
« La boucle des Quais », la pente anticipée monte 1,5 s avant la route d'ici, le niveau suit, les watts arrivent avec le niveau ; sur le plat
et en descente, 0,1 % envoyé. **Pas encore essayé sur le vrai vélo** : d'abord l'essai éclair (1 min), puis un tour de circuit.
**1er essai éclair sur le vrai vélo (30/11, 22 h 56, `envois/20261130215710-…-eclair-velo.txt`) : RATÉ, deux défauts de plus du boîtier.**
Le 0,1 % marche (du niveau 13 au niveau 1 en 1 s). Mais : (1) **une pente négative est ignorée aussi** (−1 % : resté au niveau 13, figé,
12 s) : le boîtier ne fait rien d'une pente qui ne freine pas ; (2) **un ordre reçu roue arrêtée ne suit plus la cadence** : 3 % envoyés
pendant que Kiki ne pédalait pas encore, niveau 1, et resté au niveau 1 en pédalant à 70 tr/min ; même chose au banc (redescendu au niveau 1
à 51 tr/min sous 2 %, il n'en est plus remonté en accélérant) : **arrivé au niveau 1, il n'en bouge plus jusqu'au prochain ordre**. Le jeu, lui,
n'envoie jamais de pente négative à vélo (la résistance visée est toujours ≥ 0), mais le 2e défaut pouvait le bloquer au départ ou après un plat.
Corrigé (30/11, tard) : `ordrePente` envoie **0,1 % au moins** (plus jamais 0 ni moins ; le niveau 1 est le plus léger qu'il ait) ; le jeu
**renvoie la pente quand on se remet à pédaler, et toutes les 3 s au plus** même si elle n'a pas changé (`BT.tOrdre`, `BT.cadAvant`) ;
l'essai éclair fait pareil et juge aussi les côtes (« durci en N s ») ; le faux vélo imite ces deux défauts (`F.colle`). Vérifié sur le faux
vélo : roue arrêtée puis on pédale, le niveau suit en ~1 s. Pas encore réessayé sur le vrai.
**2e essai éclair (30/11, 23 h 09, `envois/20261130221010-…`) : RÉUSSI** (durci en 1 s et 4 s, léger en 1 s et 4 s). Les deux « 4 s » : le
1er ordre de l'étape n'a rien fait, la même pente renvoyée 3 s plus tard a marché ; les deux fois, un renvoi de l'étape d'avant était parti
juste avant (< 1 s) : **deux ordres trop rapprochés, le second peut être perdu** (soupçon, à confirmer sur le rapport du tour de circuit ;
le renvoi toutes les 3 s le rattrape, au pire 3 s de retard). **Corrigé le soir même (Kiki : « fais-la »)** : dans `commander`, un ordre
de pente, de résistance ou de watts attend qu'une seconde soit passée depuis le précédent (`BT.tReglage`) ; une vitesse passée juste après un
ordre de la route se sent donc au pire 1 s plus tard (au lieu de 3) ; le faux vélo perd un ordre arrivé moins de 0,9 s après le précédent.
Vérifié sur le faux vélo (deux ordres coup sur coup : le second part 1,0 s après et il est appliqué). Prochain essai : un tour de circuit.
**Le tour de circuit (1/12, 0 h 01, 5 min, `envois/20261130230119-…-rapport-velo.txt`) : « de loin la meilleure version de la journée »**
(Kiki : réaliste, agréable, bonnes sensations de vitesse en descente, côtes à la bonne vitesse). 170 ordres, 170 « d'accord », aucun perdu ;
le niveau suit la pente envoyée dans la seconde ; une vitesse passée se sent ~1 s après. Écart d'1 s entre deux ordres gardé (rien à gagner
en dessous tant que le boîtier ne relit qu'une fois par seconde). **Ses deux remarques** : (1) **en 14e dans une descente, pédales trop molles** :
la route (−5 %, 48 km/h) ne demande aucune force (la gravité vaut l'air), donc niveau 1, ~85 W à 78 tr/min, et avec ce vélo à table de watts,
sans résistance on ne peut pas mettre plus de watts : impossible de « bombarder » ; (2) **le mur en fin de descente** (resté en 14e) : à
50 km/h sur le plat ou une petite montée, tenir cette vitesse demande 600 à 850 W, le jeu demande donc le niveau 32 pendant 8-10 s ; puis, en
rétrogradant, les jambes tournent moins vite que la roue : roue libre (niveau 1) pendant 10-12 s, même dans une côte à 4 %. En vrai, l'élan
porte : on peut pédaler à son effort habituel pendant que le vélo ralentit, sans mur.
**Corrigé (1/12, nuit ; Kiki : « carte blanche, je veux des sensations réalistes, agréables, cohérentes, fluides »)**, dureté seulement, la
vitesse garde la vraie route (`jambesMaj`) :
- **les descentes à moitié** (`DESCENTE_DURETE` 0,5) : en 14e dans une descente, de quoi appuyer ; en plus petite vitesse, roue libre ;
- **l'élan** : `JAMBES.pref` = ton effort habituel (tes watts en prise, moyenne sur 30 s, entre 80 et 350 W) ; tant que tu vas plus vite que ce
  qu'il tiendrait sur cette route (`vitesseTenue`) et que tu pédales avec la roue, la dureté ne le dépasse pas ; les jambes 3 à 15 % plus vite
  que la roue (tu relances) : retour progressif à la vraie dureté ; colonnes `effort_habituel` et `elan` à la fin des lignes du rapport ;
- **le coup de pouce du démarrage seulement sous 18 km/h** : plus haut, tourner les jambes vite en 14e tenait 44 km/h avec 120 W.
Vérifié sur le faux vélo (son cycliste réglé pour pédaler avec la roue, comme Kiki), fin de la descente de « La boucle des Quais » en 14e :
descente à 140-155 W (niveau 9-11, avant : niveau 1, 85 W) ; puis sur le plat 200-250 W quelques secondes au plus (avant : 650-850 W, niveau 32
pendant 8-10 s) et le vélo ralentit en douceur de 47 à 34 km/h à ~155 W ; pas de saut au niveau 32 (un premier essai tout ou rien en faisait).
Pas encore essayé sur le vrai vélo : un tour de circuit avec des descentes.

**Le cœur de la montre à vélo (30/11, mis de côté par Kiki, à reprendre plus tard)** : le jeu écoute déjà la montre dès l'ouverture
(`montre.js`, sujet `pokefit/velo/<lien>`), mais l'appli « Capteurs » n'a que Rameur et Marcheur elliptique : au vélo, rien n'arrive.
Observation de Kiki pendant sa séance du 30/11 : au bout d'un moment, la montre (Fitbit) a proposé d'elle-même « vélo d'appartement »
(détection d'activité) ; il ne l'a pas validée, et c'est à partir de là que son cœur a semblé mesuré plus souvent. Piste : quand Pathetico
démarre (ou que le vélo se relie), faire démarrer une activité sur la montre, même sans l'enregistrer dans Fitbit, pour que le cœur soit
mesuré en continu, puis l'envoyer au jeu (un mode « Vélo » de Capteurs qui n'envoie que le cœur ; le jeu affiche « Montre reliée · ♥ »
au menu). Une montre Wear OS ne peut pas envoyer son cœur à une page web sans une appli lancée dessus.

Ce que fait le jeu (`jeu/capteurs.js`) :
- il lit ce que le vélo dit savoir faire (Fitness Machine Feature 0x2ACC, plages de résistance 0x2AD6 et de puissance 0x2AD8),
  écoute les réponses du point de commande (0x2AD9) et les statuts (0x2ADA), lit fabricant et modèle (0x180A) ;
- il prend la main (0x00), démarre (0x07), essaie la pente (0x11) ; si le vélo refuse, un niveau de résistance (0x04 :
  un octet ou deux selon sa plage, l'autre s'il refuse la valeur) : un quart de la plage à plat, la moitié vers 5 % × la dureté ;
  sinon il lit seulement (les + et − du guidon gardent la main) : `BT.pilote` = "pente", "resistance" ou null ;
- des watts toujours à 0 : il prend la vitesse du vélo ; un niveau qui change sans ordre est noté (bouton du guidon) ;
- le Bluetooth interdit dans le cadre de l'appli (Streamlit ne déclare pas « bluetooth ») : il ajoute « bluetooth » au cadre
  et recharge une fois, sinon « Ouvrir le jeu dans son onglet » (la page dans un onglet à part ; la séance gardée est envoyée en
  rechargeant l'onglet de l'appli, `OUVREUR` de seance.js).

**« Tester le vélo »** (`jeu/velo_test.js`) : Vélo → ⚙ Réglages → 🔧 Tester le vélo, ou `&test_velo=1` dans l'adresse.
En direct (vitesse, cadence, watts, niveau, trames brutes), ce qu'il accepte, des ordres à la main (pente 0/5/10 %,
résistance douce/milieu/dure, puissance fixe), le journal, **« Copier le rapport pour Claude »**.
Sans vélo : « Faux vélo (essai) », ou `&faux_trainer=200` ; `&faux_pente=0` = un vélo qui refuse la pente,
`&faux_pente=muet` = un vélo qui ne répond jamais ; `__faux.bouton(+1)` = un appui sur + du guidon.

Les essais sur place, dans l'ordre :
1. Sur le vélo, ouvrir la tuile FTMS.
2. Sur le téléphone (Chrome) : fitbing.streamlit.app/?ecran=rameur&machine=velo&test_velo=1 → « Relier mon vélo ».
   Rien dans la liste : « Voir tous les appareils Bluetooth ». Toujours rien : nRF Connect, pour voir qui émet.
3. Pédaler : les chiffres bougent ? Toucher Pente 10 %, puis Résistance la plus dure : ça durcit ?
4. Essayer + et − du guidon, puis « Copier le rapport pour Claude » et le coller dans la conversation.
5. Même chose dans le Chrome du vélo (et noter chrome://version) : si ça marche, le jeu tourne sur l'écran du vélo.
6. Une vraie séance : ▶ Commencer, quelques minutes, ■ Fin, Enregistrer.

## Le Tacx Flow de l'ami (16/12)

Dans `jeu/tacx.js`. Ce n'est **pas encore essayé sur un vrai Tacx** : seulement avec le faux (`tests/faux_tacx.js`).

- **La langue** : le tableau de Garmin donne au Flow Smart « FE-C sur Bluetooth » et pas FTMS. Le jeu parle donc FE-C (service `6e40fec1-…`, on écoute `fec2`, on écrit sur `fec3`) ; si ce service manque, il passe par FTMS, avec les mêmes règles. Un vieux Tacx Flow sans « Smart » n'a pas de Bluetooth.
- **Même vitesse à effort égal** : mêmes watts → même physique que le DKN (`physiqueVelo`, 85 kg pour les deux, même air, même abri). `node tests/ressenti_tacx.cjs --montrer` fait rouler les deux sur la même route : 1 à 4 % d'écart de distance, et l'essentiel vient du faux cycliste du DKN, qui donne quelques watts de moins.
- **Les sensations** : pas de rapports virtuels (il change sur son VTT). En côte, l'élan porte d'abord puis le frein durcit (`penteVraiVelo`, la même idée que `J.pref`) ; en descente, la moitié de la pente, pour garder un appui. Le Flow ne dépasse pas ~6 % : au-delà il ne durcit plus, mais la vitesse reste juste.
- **Accorder les deux vélos** : Options → « Accorder ton home trainer » (`BT.etalon`, 80 à 130 %). La puissance moyenne des 3 dernières minutes entières de la sortie s'affiche dans les Options des deux côtés. Le mieux : la même personne roule 5 min sur chacun, au même cœur ; réglage = ses watts sur le DKN ÷ ses watts sur le Tacx.
- **Chez lui** : Chrome ou Edge sur PC, Mac ou Android (pas iPhone ni iPad) ; un pneu lisse gonflé, toujours pareil ; l'étalonnage dans l'appli Tacx avant de jouer (puis fermer cette appli : un seul appareil relié à la fois). La taille de roue ne compte pas : le rouleau voit la vitesse du pneu.
- **Pas fait** : changer de circuit recharge la page, donc il faut relier de nouveau.
- **Après son premier essai** : le rapport du vélo compare ses watts à ce que le frein devrait demander à cette vitesse (`charge_cible_W`).

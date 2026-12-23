# L'écran du vélo par ADB (l'atelier, étape 0 du plan, faite le 1/12)

Claude parle directement à l'écran Android du vélo DKN depuis le PC de Kiki, par le Wi-Fi de la maison : installer, lancer,
lire les journaux, voir et toucher l'écran. Plus d'APK à installer à la main ni de journal à envoyer. Comme pour la montre
(`montre/ADB.md`). **Réseau de la maison seulement** : jamais d'APK ni de clé en ligne pour ça.

## Ce qu'on a trouvé (1/12)
- L'écran : `R5_LVDS_ICONSOLE` (BoshengkeMTK, Android 10), **192.168.0.42** sur le Wi-Fi de la maison (si la box en donne une autre :
  la lire en haut de l'appli d'essai, ou chercher qui répond sur la porte 5555 du réseau 192.168.0.x).
- **ADB par le Wi-Fi est déjà ouvert à chaque démarrage, par le fabricant** (`/vendor/etc/init/hw/init.mt8168.usb.rc` : dès que le
  débogage est allumé, `setprop service.adb.tcp.port 5555`). Rien à refaire après un redémarrage, ni à rendre permanent.
  Les boutons « Ouvrir / Fermer ADB » de l'appli d'essai servent seulement si ça se ferme un jour.
- ADB demande l'autorisation du PC (`ro.adb.secure=1`) : accordée une fois sur l'écran le 1/12 ; un autre ordinateur ne peut
  donc pas entrer sans qu'on touche « Autoriser » sur le vélo.
- **Pas de droits administrateur depuis le PC** : `adb root` ne fait rien et `su` refuse le shell d'ADB (il n'accepte que les
  applis). Une commande administrateur passe donc par notre appli (`racine()` d'`Essai.java`).

## Se brancher (Claude, depuis le PC)
```
export MSYS_NO_PATHCONV=1                      # sinon Git Bash change /system/… en C:/Program Files/Git/system/…
A=/c/Users/kikit/Android/sdk/platform-tools/adb.exe
V=192.168.0.42:5555
$A connect $V
$A -s $V shell pm list packages | sort         # les applis (170 le 1/12)
$A -s $V exec-out screencap -p > capture.png   # une capture d'écran (dans le scratchpad, jamais dans le dépôt)
$A -s $V shell monkey -p com.iconsole.tft -c android.intent.category.LAUNCHER 1   # lancer une appli (ici iConsole+)
$A -s $V shell am start -n fr.kiki.pathetico.velo/.Essai
$A -s $V shell dumpsys activity activities | grep mResumedActivity             # ce qui est à l'écran
$A -s $V logcat -d -t 200                      # le journal d'Android
$A -s $V shell run-as fr.kiki.pathetico.velo cat files/journal.txt   # le journal de notre appli (version debug)
$A -s $V shell input tap 900 500               # toucher l'écran (1920 × 1080)
```
**Voir et toucher l'écran** : scrcpy v5.0.1 (officiel, Genymobile, version x64 qui tourne sous émulation sur ce PC ARM ;
vérifié le 1/12 : 1280 × 720, décodage matériel). Lui donner l'adb du SDK, sinon les deux adb se battent :
```
ADB=$A /c/Users/kikit/Android/scrcpy-win64-v5.0.1/scrcpy.exe -s $V --max-size 1280 --no-audio
```
(une fenêtre sur le PC ; la souris touche l'écran du vélo).

## Fabriquer et installer l'appli d'essai (sans GitHub)
```
sh velo-ecran/fabriquer.sh                     # JDK, SDK, NDK 26.3 et Gradle 8.9 de C:\Users\kikit\Android, ~1 min
$A -s $V install -r velo-ecran/app/build/outputs/apk/essai/debug/app-essai-debug.apk
```
Même clé d'essai que l'ancienne version GitHub ; le numéro de version grandit toujours (100 000 + minutes depuis le 1/12/2026),
il passe donc par-dessus. Le workflow GitHub (`velo-ecran.yml`) ne se lance plus qu'à la main.
Si un jour il faut que Kiki installe à la main (ADB perdu) : `python -m http.server 8790 --bind 192.168.0.35` dans un dossier qui
contient l'APK, adresse `http://192.168.0.35:8790/<nom>.apk` dans le navigateur du vélo, puis ES Explorateur → Téléchargements.

## Applis désactivées pour la fluidité (1/12, accord de Kiki)

L'écran n'a que 1,8 Go de mémoire (43 Mo libres avant, il débordait déjà sur le disque). Désactivées, pas effacées
(`pm disable-user --user 0 <paquet>`) : Instagram (`com.instagram.android`), Facebook (`com.facebook.katana`), Prime Video
(`com.amazon.avod.thirdpartyclient`), ES Explorateur (`com.estrongs.android.pop`), Android Auto (`com.google.android.projection.gearhead`), puis YouTube (`com.google.android.youtube`, Kiki : il passera par
Chrome ou son propre APK). Après : 190 Mo libres, ~1 Go disponible. Les remettre : `pm enable <paquet>`.

## Le mode vélo du Menu perso (7/12, accord de Kiki)

Le Menu perso (`Lanceur.java`, `COUPEES`, `modeVelo`) désactive à chaque retour à l'écran (onResume) Play Store, l'assistant
d'installation, `partnersetup`, le vieux navigateur, Netflix, Twitter, Kinomap, la boutique Boqun, YouTube, Instagram, Facebook et
Prime Video. « Menu d'origine » les rallume avant d'ouvrir iConsole+ ; ils sont recoupés au retour dans le Menu perso. Spotify, Kodi,
SmartTube, Stremio, S0undTV, Moonlight, Chrome, iConsole+ et les services Google ne sont jamais touchés. Restent coupés en permanence,
comme avant : ES Explorateur, Android Auto, NFC. Mesuré le 7/12 vers 1 h, Pathetico ouvert : avant, 470 Mo disponibles, 47 Mo
libres et 283 Mo compressés ; après (Chrome relancé, jeu au menu, circuit prêt), 821 Mo disponibles, 485 Mo libres, 312 Mo
compressés. Play Store en tâche de fond (166 Mo) ne revient plus. Une partie de l'écart vient de Chrome relancé : le vrai verdict,
c'est le rapport du vélo (temps jusqu'au menu, mémoire du jeu) sur les prochaines séances.
Attention : « Menu d'origine » laisse iConsole+ ouvert, qui peut prendre le port du câble ; en revenant au Menu perso pour jouer, le
fermer s'il gêne (`am force-stop com.iconsole.tft`).

**15/12 (Kiki), quatre de plus dans `COUPEES`** : clavier Google (`com.google.android.inputmethod.latin` ; le clavier réglé par défaut est
celui d'Android, `com.android.inputmethod.latin`, à ne jamais couper : essayé dans la recherche de SmartTube), voix de synthèse
(`com.google.android.tts`), bien-être numérique, restauration Google : ~200 Mo au repos, en arrière-plan seulement (pas d'images par
seconde à attendre : ~1 Go disponible au repos, rien tué par manque de mémoire en 26 h). Les services Google (320 Mo) : ne pas couper.
Remplacées par les nôtres, pas coupées : BQ Cast (le Menu perso porte son nom) et Kinomap (notre ancien essai porte son nom ; le vrai
est dans `/sdcard/Download/kinomap.zip` du vélo).

## L'accueil du Menu perso (15/12, croquis validé par Kiki)
Critère de Kiki : toute la mémoire et la puissance pour Bulle. Que des vues Android ordinaires, jamais de page web sur l'accueil.
- **À gauche, ses sorties** (`PanneauSorties.java`, calculs dans `Sorties.java`) : Semaine (lundi à dimanche), Mois, Année, flèches pour les périodes
  d'avant. Deux familles jamais additionnées : « Sur la route » (Bulle, Pathetico : temps, km, dénivelé) et « Devant un écran » (vidéo, NBA,
  Red Zone : le temps seulement) ; graphique ; les 3 dernières sorties de la période (toucher = les 60 dernières).
- **D'où viennent les chiffres** : `GET /api/velo` du petit serveur (`statsVelo` de `riviere/cloudflare/logique.js` : `data/machines/seances.json`
  plus la boîte `a_ranger`, donc une séance à peine envoyée y est déjà). Le lanceur n'a pas de navigateur : il réutilise le cookie d'Access gardé par ses
  pages (`Reseau.garderPorte`, dans l'appli seulement). Expiré (un mois) : « Touche ici pour te reconnecter » (`Connexion.java`).
- **Le dénivelé** : `jeu.deniv`, calculé à la fin par `denivele` de `riviere/jeu/seance.js` (Pathetico et Bulle), depuis le 15/12 ; avant, 54 m par
  tour du petit col, « non noté » ailleurs.
- **À droite, les tuiles : `cast/src/main/assets/menu.json`, modifiable à distance** : rangées, noms, couleurs, tailles, icônes, contenu du ⚙. L'appli relit
  celui de la branche `main` au plus toutes les 10 min (`Disposition.java`) ; un fichier mal écrit est ignoré. Une nouvelle action demande une nouvelle appli.
- **NBA** : quatre choix (résumé de la nuit, NBA Extra, et ceux de la veille), grisés tant qu'ils ne sont pas là ; NBA Extra vient de
  `v2/videos.json` de Nocturne et se regarde comme une vidéo (pas d'analyse), noté « NBA Extra », compté en NBA.
- **Le menu se ferme pendant un jeu** : 6 s après le passage du jeu devant, son processus s'arrête (`seFermer`, ~55 Mo rendus) ; l'écouteur de
  notifications du résumé NBA est retiré d'abord, sinon Android relancerait l'appli. Retour en ~1,1 s. La tuile Bulle ramène le jeu resté ouvert.
- Le message rouge n'apparaît qu'en cas de problème, 15 s.

## La vidéo en petite fenêtre pendant Pathetico (7/12, Kiki)

- En course, bouton **📺 Vidéo** (seulement avec le Menu perso, `menuPersoVelo` de `riviere/jeu/menu.js`) : YouTube (= SmartTube,
  `org.smarttube.stable`) ou Stremio (`com.stremio.one`), par le lien `pathetico-velo://video?app=youtube|stremio` du lanceur.
- Le lanceur ouvre l'appli et pose par-dessus « ↩ Retour au jeu, la vidéo en haut » / « ✕ » (`RetourJeu`, autorisation
  « par-dessus les autres applis »). Le bouton force la petite fenêtre (`su 0 am stack move-top-activity-to-pinned-stack`), ramène le
  jeu (`moveTaskToFront`, réessayé : Android bloque tout changement d'appli 5 s après la touche accueil), puis pose la fenêtre en haut au centre
  (`am stack resize`, 640,14 → 1280,374, 16:9, entre le temps et la vitesse de l'écran de course : `Pip.COIN`, `Pip.placer`) : **seulement une fois le jeu devant**, sinon Android la renvoie en bas à droite sur « Fin ».
- S0undTV et Kodi refusent la petite fenêtre (ils ne la déclarent pas) : pour Twitch, plus tard, la vidéo dans la page du jeu.
- Le jeu plein écran du lanceur s'ouvre dans sa propre tâche (`FLAG_ACTIVITY_NEW_TASK`) : la touche accueil ne le ferme plus, la
  tuile Pathetico le ramène tel quel ; « ← Menu perso » du jeu le ferme toujours.
- Mesuré : course de velo-quais à 30 i/s, 28 avec ou sans vidéo (écran chaud) ; pendant le choix de la vidéo le jeu est caché et
  ne compte pas les mètres.

## La Red Zone NFL par-dessus Kodi (7/12, Kiki)

**v2 (13/12, Kiki), à la façon du résumé NBA** : Kodi ne passe pas en petite fenêtre, alors `RedZone.ranger` le met en **écran partagé**
(`am start --windowingMode 3`, relancé s'il était en plein écran) avec un fond noir (`RedZoneFond`, `--windowingMode 4` : sans lui, le Menu
perso reprend l'écran et replie Kodi sur le bord), puis redimensionne sa moitié (`am stack resize <pile> 360 0 1560 675`, vérifié jusqu'à 8 s).
La page, par-dessus tout l'écran, laisse ce trou transparent (les touchers y vont à Kodi) : à gauche ta semaine et tes pronos, à droite le
classement en direct (sons au changement de leader et de ton rang), en bas la bande d'effort (comme le résumé NBA : Tranquille / Normal /
Costaud, résistance réglée toute seule ; touchdown contre ton prono = « un peu plus dur » 30 s aux couleurs de l'équipe, pour toi = « plus
doux », field goal 20 s, perdre une place = la chasse 45 s, prendre la tête = 45 s plus doux ; jamais ±20 %) avec un petit cycliste casqué, et le
multiplex (score, quart, red zone, possession, ton choix souligné, choix des autres). Boutons du lanceur en bas de la colonne de gauche :
−10 s / +10 s, **Démo** (les vrais matchs et pronos de la semaine, des scores inventés toutes les 6 à 9 s ; rien d'enregistré), l'effort, ■ Fin
(ferme Kodi et le fond). Piège trouvé : en passant en écran partagé, Android recrée le Menu perso, qui cachait aussitôt la Red Zone
(`redZoneDemandee` est maintenant `static`, 15 s de garde). Essayé sur le vélo le 13/12 (démo, vraies données, Fin) ; pas encore un vrai dimanche.

**v3 (13/12 après-midi, d'après le croquis validé par Kiki)** : Kodi était **étiré** : il choisit la taille de son image une fois, au
démarrage, d'après sa fenêtre (950 × 1032 en écran partagé), puis Android l'étirait dans le cadre redimensionné. Maintenant `ranger` met
d'abord un fond noir (`RedZoneFond`) en haut de l'écran partagé et un autre (`RedZoneCote`) en bas, redimensionne la place du haut, puis
seulement ouvre Kodi dedans : son image naît à 1200 × 675 (Kodi garde 48 px pour la barre d'état : fenêtre de 360,0 à 1560,723, image de
48 à 723 ; vérifié par `dumpsys SurfaceFlinger`, couche « SurfaceView - org.xbmc.kodi » : activeBuffer = taille de la couche).
Écran : barre du haut (les boutons du lanceur sur une ligne, x 1000 à 1556), à gauche les perfs de la soirée (ESPN `summary?event=`,
boxscore : 3 meilleurs à la passe, à la course, à la réception avec leur visage, et les chiffres fous ; avant le coup d'envoi : tes pronos),
à droite le fil (Bluesky sans compte : flux public « NFL+ » filtré sur la NFL, @insidenflnews, @nflscorigami ; actus d'ESPN ; chaque point
marqué), en bas le tableau live comme la page Live du site (avatars et couleurs, médailles et 💩, flèches des places, possession, red zone,
le jingle du site au changement de leader : `redzone.py` le recopie de bada-bing-nfl dans data/redzone.json, jamais dans ce dépôt) et
l'effort (le cycliste casqué sur un terrain de football). Essayé sur le vélo le 13/12 en démo.
**v4 (13/12 soir)** : la place de Kodi part de y = 48 (`FENETRE` de `RedZone.java`) : collée en haut de l'écran, Android lui laissait un
encart de 48 px pour la barre d'état et Kodi recevait les touchers 48 px trop bas (on touchait la ligne du dessous). Une fenêtre
transparente du lanceur (`doigt`, 340 × 640 à 1570,80) est posée sur le fil d'actu : glisser = `RZ.defiler(dy)`, toucher = `RZ.filHaut()`.
`terminer()` ne joue qu'une fois (la sécurité de 15 s après « Fin » refermait aussi une Red Zone relancée entre-temps).

**v5 (13/12, nuit)** : plus de boutons au-dessus de Kodi : un ⚙ (46 × 40 en 1574,4) ouvre deux rangées sous lui (344 × 104 en 1568,50 : −10 s, +10 s, Démo ; effort, ■ Fin), repliées après 10 s sans toucher. Pour fermer par ADB : `input tap 1893 24` (le ⚙, tout en haut à droite depuis le 13/12) puis deux fois `input tap 1852 122` (depuis le calage, ■ Fin est le 3e bouton de la 2e rangée : ⏱ Caler, effort, ■ Fin ; −5 s, +5 s, Démo en haut). **Piège** : si l'écran du vélo s'est mis en veille (`dumpsys power | grep mWakefulness`), Kodi plante dès son démarrage (sa surface est détruite aussitôt) et les captures sont blanches : `input keyevent KEYCODE_WAKEUP` d'abord. Mesurer la fluidité de la page : `adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>` (`cat /proc/net/unix | grep devtools`), puis le protocole DevTools sur `localhost:9333/json` ; sur ce vélo, `toLocaleString` coûte ~0,7 ms par appel : formateurs `Intl` gardés.

- Tuile **Red Zone** du Menu perso, ou le lien `pathetico-velo://redzone` : Kodi s'ouvre, et par-dessus,
  en transparence, la page `https://pathetico.pages.dev/redzone/` (`riviere/redzone/index.html`) dans une fenêtre du lanceur qui ne
  prend aucun toucher (`RedZone.java`, autorisation « par-dessus les autres applis »). Seuls trois boutons en bas à droite se
  touchent : **−10 s / +10 s** (retarde les scores d'ESPN pour coller à l'image de la télé, 0 à 10 min, gardé : `rz_decalage`) et
  **■ Fin** (deux touchers : la sortie part dans Pathetico, puis retour au Menu perso).
- La page : en haut le profil de la route (un TD d'une équipe que tu n'as pas prise = une côte de 6 %, un field goal 4 %, un safety
  3 % ; ton équipe qui marque = une descente ; chaque pente porte son étiquette, ex. « TD · Ravens ») ; à gauche tes chiffres de vélo
  (même physique que Pathetico, le câble pilote la résistance, + et − du guidon = rapports) ; à droite tes points de la semaine, ton
  rang, tes pronos gagnés / perdus / en tête / menés / à venir, et le classement en direct (règles de bada-bing-nfl : cote, Match of
  the Week, lanterne, play-offs).
- Les pronos : `redzone.py` (tâche montre.yml, chaque heure) tire de `kikitmt-bit/bada-bing-nfl` un résumé de quelques Ko
  (`data/redzone.json`, dépôt privé), servi à Kiki seul par `GET /api/redzone` (Worker Cloudflare). Les scores : ESPN, toutes les 10 s.
- Le Menu perso revenu devant cache la Red Zone (la sortie continue) ; la tuile la remontre. Pendant la Red Zone, le mode vidéo
  (Bandeau) est arrêté : un seul pilote du câble à la fois ; les tuiles vidéo et « Menu d'origine » refusent tant qu'elle tourne.
- La première fois, Cloudflare Access demande de se connecter (code par mail) : la fenêtre devient pleine et touchable le temps de
  la connexion (elle dure un mois).
- Essai depuis le PC : `python riviere/serveur.py`, `adb reverse tcp:8780 tcp:8780`, puis
  `adb shell am start -a android.intent.action.VIEW -d "'pathetico-velo://redzone?adresse=http%3A%2F%2Flocalhost%3A8780%2Fredzone%2F%3Fdemo%3D1'"`
  (`?demo=1` : faux matchs, faux joueurs ; sans : vrais scores, et le résumé local `riviere/outils/redzone-essai.json`, jamais dans le
  dépôt). Mesuré le 7/12 : transparente par-dessus Kodi, reliée au câble, ~180 Mo pour le lanceur.

## Le résumé de la nuit NBA à vélo (8/12, Kiki)
- **Tuile « Résumé NBA »** du Menu perso (rangée de Stremio) : grisée (« pas encore là ») tant que Nocturne n'a pas fini d'analyser la vidéo
  de la nuit (`fait` de `v2/nuit/<nuit>.json`, dépôt public bada-bing-nba, branche data ; nuit = date de New York d'hier) ; elle s'allume
  dès que c'est fait (relu à chaque retour au menu, une fois par minute au plus), et dit « Reprendre le résumé NBA » pendant une séance.
- **`NbaNuit.java`** : la page `https://pathetico.pages.dev/nba/?nuit=…` (`riviere/nba/index.html`) en plein écran, puis SmartTube sur la
  vidéo (`VIEW https://www.youtube.com/watch?v=…&t=…s`, reprise où on l'avait laissée), réduite en petite fenêtre **360,0 → 1560,675**
  (1200 × 675, `Pip.reduire/placer(paquet, NbaNuit.FENETRE)`), replacée à chaque retour devant. La vidéo n'est lancée qu'une fois la page
  de Pathetico chargée (jamais pendant la connexion d'Access, qu'elle cacherait).
- **La position de la vidéo** : la session multimédia de SmartTube (`MediaSessionManager`), permise par l'écouteur de notifications vide
  `Ecoute.java`, que le lanceur s'autorise lui-même (`su cmd notification allow_listener com.boqun.aircast/fr.kiki.pathetico.lanceur.Ecoute`) ;
  repli : `dumpsys media_session` (position + (maintenant − updated) × speed). Envoyée deux fois par seconde à la page (`NB.temps(s, joue)`).
  La page commande la vidéo par `Android.aller(s)` (seekTo), `Android.lecture(bool)` (play/pause ; repli : touches 126 et 127), `Android.fini()`.
- **L'effort (9/12)** : plus de route ni de vitesses. Tranquille / Normal / Costaud en haut de la tuile du bas à gauche (85, 115, 150 W,
  gardé sur l'écran du vélo) ; la page règle la résistance toute seule (comme `/serie/`) d'après le genre de chapitre, jamais le score :
  match 100 %, ses 30 dernières secondes 115 %, joueur de la nuit 110 %, top 5 du top 10 = sprints de 8 s à 130 % (92 % entre), le reste
  80 % ; 2 min d'échauffement pédalées ; demandé 1,5 s d'avance, 3 crans au plus par ordre. Les boutons + et − du guidon sont libres.
- **Fin** : « ■ Fin » de la page (deux touchers) enregistre la sortie (`/api/seance`, `jeu.mode: "nba"`, effort choisi, durée = temps pédalé), ferme la petite
  fenêtre (`am stack remove`) et revient au Menu perso. La touche retour ne fait rien. Un seul pilote du câble : le bandeau s'arrête avant.
- **Essai depuis le PC** : `adb reverse tcp:8780 tcp:<port du serveur riviere>`, puis
  `adb shell "am start -a android.intent.action.VIEW -d 'pathetico-velo://nba?nuit=20261206&adresse=http://localhost:8780/nba/'"`.
  Sur le PC seul : `/nba/?nuit=20261206` (le lecteur YouTube dans le trou) ou `&demo=1&t=60&x=4` (sans vidéo, faux vélo).
- Essayé le 8/12 sur le vélo (nuit du 6 au 7) : fenêtre en place, page synchronisée, saut à un chapitre, pause et fin qui marchent. Pas
  encore une vraie séance en pédalant.

## Vélo + série : pédaler devant n'importe quel lecteur (9/12, Kiki)
- **(15/12, prime sur la suite) Plus de question au départ** : toujours Normal (115 W visés), les boutons + et − du guidon changent l'effort de 10 W
  (`durete` de `riviere/serie/index.html`, aussi dans le résumé NBA). Sans pédaler, le bandeau s'efface au bout de 45 s ; revenir au menu
  sans avoir pédalé arrête tout sans rien enregistrer (`Serie.sansPedaler`). La séance dit sur quoi on regardait (`jeu.lecteurs`, en secondes).
- **Avant le 15/12 : tuiles Kodi, YouTube Premium, Stremio, S0undTV, Autres applis** du Menu perso : une petite question « Ta séance » (**Tranquille**,
  **Normal**, **Costaud**, ou « Juste regarder, sans pédaler »), puis le lecteur s'ouvre avec, en haut de l'écran (en bas, il y a les
  sous-titres), un fin bandeau en transparence : la page `https://pathetico.pages.dev/serie/` (`riviere/serie/index.html`) dans une
  fenêtre du lanceur (`Serie.java`, 6 % de la hauteur de l'écran) qui ne prend aucun toucher. Il dit le temps pédalé, la vitesse, la
  cadence, l'effort (5 barres) et les watts ; une flèche ▲ ou ▼ 15 s avant que ça monte ou descende ; il s'éclaire un instant à chaque
  changement, sinon il reste à demi effacé.
- **Pas de vitesses** : la page règle la résistance toute seule par le câble pour tenir des watts (85, 115 ou 150 W au cœur de la séance),
  calculés à ta cadence lissée sur ~8 s et bornée entre 55 et 95 tr/min (si tu ralentis beaucoup, l'effort baisse avec toi ; jamais plus de
  2 crans d'un coup, une seconde au moins entre deux ordres). **Le programme**, en minutes pédalées : 4 min d'échauffement (65 → 100 %),
  puis des vagues de 10 min qui se répètent (4 min à 100 %, 3 min à 115 %, 3 min à 88 %, fondus de 30 s). Le vélo va par crans d'environ
  9 % (un cran ≈ 10 W à 80 tr/min ; le cran 1 fait déjà ~96 W à 80 tr/min, d'où un « Tranquille » au plancher si on pédale vite).
  **Les boutons + et − du guidon sont laissés libres** (pour plus tard).
- **Ton cœur dans le bandeau (16/12, Kiki), comme dans Bulle** : `riviere/coeur.js` (servi à `/coeur.js`, aussi pour le résumé NBA et la Red Zone, dont la
  case Cœur restait vide) réveille la montre à l'ouverture (`POST /api/coeur`, qui répond aussi le `lien` à écouter) et lit les deux relais. 10 min sans
  pédaler, ou retour au menu sans avoir pédalé : la montre s'arrête ; elle repart au premier coup de pédale. Essais : `?coeur=128`, `?lien=…`.
- **Toujours une porte de sortie (15/12, Kiki : après l'arrêt, plus aucun bouton, bloqué dans Stremio)** : le **■** ouvre une question en gros
  boutons (10 s, sinon elle se referme et la séance continue) : « Arrêter, garder la vidéo », « Arrêter et revenir au menu », « Continuer à
  pédaler ». Si la vidéo reste, un petit **« ⌂ Menu »** prend la place du ■ (`RetourMenu.java`) : un toucher met la vidéo en pause et ramène le
  Menu perso. Le même bouton est posé avec « Juste regarder, sans pédaler », et quand la séance s'arrête seule après 10 min sans pédaler. Essayé sur le vélo sans pédaler (Stremio, Kodi) ; la pause pas encore vérifiée sur un vrai film.
- **La télécommande de Twitch (17/12, Kiki ; Twitch seulement, jamais YouTube, Stremio ni Kodi)** : S0undTV est une appli de télé, sans retour ni
  pause au doigt. Un petit bouton « ✚ » discret à gauche du ■ (ou du « ⌂ Menu ») ouvre une télécommande transparente sous le bandeau : flèches
  (tenues, elles défilent), OK, Retour, Pause, Menu perso ; refermée en retouchant le bouton, ou seule après 15 s (`Telecommande.java`). Les
  touches passent par un petit programme administrateur ouvert avec elle (`Touches.java`, `app_process` ; `input keyevent` met 0,8 s par touche).
  **Pause** : vraie pause sur une rediffusion (`VODPlayerActivity` : haut puis OK) ; S0undTV n'a pas de pause en direct (`PlayerActivity` : « haut »
  y ouvre la liste des chaînes), donc le son est coupé puis remis, et rendu tout seul en quittant Twitch. Pendant un direct : OK = la barre du bas
  (qualité, tchat), haut = les autres chaînes, gauche / droite = chaîne d'avant / d'après. Essayé sur le vélo le 17/12, pas encore par Kiki.
- **La fin** : le petit **■** tout à droite du bandeau : la sortie part dans Pathetico (`/api/seance`,
  `machine: velo`, `jeu.mode: "serie"`, durée = le temps pédalé seulement), donc dans Poké Fit comme une séance de vélo ; le bandeau s'en
  va, la vidéo continue. Moins d'une minute : rien. 10 min sans pédaler : la sortie s'enregistre toute seule. Copie gardée toutes les 10 s
  (`serie_encours`), renvoyée au lancement suivant si l'envoi a raté.
- Le Menu perso revenu devant cache le bandeau (la séance continue) ; une tuile vidéo le remontre sans reposer la question (on peut changer
  de lecteur en route). Pendant une séance, Pathetico, la Red Zone, le résumé NBA et « Menu d'origine » refusent. L'ancienne pastille
  « Vélo + vidéo » (`Bandeau.java`, réglage à la main) n'est plus lancée ; ses séances restent dans « Historique ».
- **Essai depuis le PC** : `python riviere/serveur.py 8783`, `adb reverse tcp:8783 tcp:8783`, puis
  `adb shell "am start -a android.intent.action.VIEW -d 'pathetico-velo://serie?effort=normal&app=com.stremio.one&adresse=http://localhost:8783/serie/'"`
  (le câble ne prend les ordres de résistance que de pathetico.pages.dev : depuis le PC, le bandeau lit le vélo sans le régler). Sur le PC
  seul : `/serie/?demo=1&fond=1&vite=30` (faux vélo, boutons de cadence, programme 30 fois plus vite).
- Essayé le 9/12 sur le vélo, sans pédaler : bandeau en haut par-dessus Kodi et Stremio, câble relié, question de l'effort, ■ en deux
  touchers, bandeau caché par le Menu perso. Pas encore une vraie séance en pédalant (résistance qui suit, sortie dans Poké Fit).

## Le ventilateur (19/12, Kiki : le vent le plus réaliste possible dans Bulle)

Ventilateur Xiaomi `zhimi.fan.v3`, commandé en direct par le Wi-Fi (miIO), sans Jeedom ni PC. Bulle (`riviere/jeu/cable.js`, branche
`pathetico-monde`) dit la force, `POST http://127.0.0.1:8781/vent/0` à `100` ; le programme du câble (`jni/vent.h`) allume, règle, éteint, et coupe
tout seul après 6 s de silence. Force (règle de Kiki) : 1 km/h = 1,5 % depuis le 21/12 (`forceVent`) ; `?vent=0` : jamais.
- Adresse et token : `/data/local/tmp/ventilateur` sur le vélo (« adresse token », droits 600), **jamais dans ce dépôt** ; sans ce fichier, rien ne
  se passe. Le remettre : `{ printf 'ADRESSE '; cat ~/.ventilateur-token; } | adb shell 'umask 077; cat > /data/local/tmp/ventilateur'`.
- **Il bipe à chaque réglage** : le programme coupe ce bip (`set_buzzer off`) avant chaque allumage.
- **Il ne démarrait pas toujours (21/12)** : il retient ses dernières réponses (5 à 8) par numéro de message ; un ordre au numéro déjà vu reçoit l'ancienne
  réponse et n'est **pas exécuté**. Le thermostat du PC (depuis le 20/12, toutes les 30 s) et nous tirions nos numéros au même endroit (heure % 9000). Règle :
  chaque programme sa plage ; ici au-dessus du million. Le programme lit maintenant les réponses et vérifie qu'il tourne ; le rapport de séance dit « câble :
  ventilateur en route en … s ».
- **Il soufflait encore au Menu perso (23/12)** : il peut répondre « ok » sans obéir ; l'allumage était vérifié, pas l'arrêt, et on abandonnait après 28 s
  sans réponse. L'arrêt est maintenant vérifié deux fois, redemandé pendant 15 min au besoin. En plus, le Menu perso qui revient devant
  (`POST /vent/arret`) et le programme du câble qui démarre forcent l'arrêt, seulement si le jeu a soufflé depuis le dernier arrêt forcé
  (`/data/local/tmp/ventilateur-souffle`) : un ventilateur allumé à la main n'est pas touché. Rien à changer dans les jeux.
- **Réponses perdues par le Wi-Fi** (panne du 19/12 au matin) : essai sans le vrai ventilateur, `velo-ecran/essais/vent_pertes.c`, à lancer après
  tout changement de `vent.h`.
- Depuis le PC : `python velo-ecran/ventilateur.py etat` (ou `0` à `100`).
- Une nouvelle version du programme du câble ne démarre qu'après un redémarrage de l'écran (l'ancienne garde la porte 8781).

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

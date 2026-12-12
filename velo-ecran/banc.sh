#!/bin/sh
# Le banc d'un tour sur l'écran du vélo, en plein écran (1/12) : sh velo-ecran/banc.sh "niveau=velo-quais&machine=velo" [ips] [chaud]
# Rallume l'écran, attend qu'il soit frais, ouvre la page du serveur d'essai du PC (porte 8780, adb reverse), touche l'écran pour le plein écran,
# attend le verdict, puis donne la température de fin (au-delà de 55 °C l'écran bride sa carte graphique : 800 → 560 MHz).
export MSYS_NO_PATHCONV=1
A=/c/Users/kikit/Android/sdk/platform-tools/adb.exe; V=192.168.0.42:5555
ICI=$(dirname "$0")
temp() { $A -s $V shell cat /sys/class/thermal/thermal_zone0/temp 2>/dev/null | tr -d '\r'; }
frais() { for i in $(seq 1 150); do t=$(temp); case "$t" in ''|*[!0-9]*) ;; *) [ "$t" -lt 42000 ] && return 0;; esac; sleep 10; done   # (2/12) 25 min au plus ; une température vide (adb muet) ne compte pas
  echo "l'écran du vélo n'est pas descendu sous 42 °C en 25 min (dernière lecture : '${t}') : adb répond-il ? (adb connect $V)"; exit 1; }
$A -s $V shell input keyevent KEYCODE_WAKEUP
# (12/12, Bulle lot 4) un onglet de test qui roule encore empêche l'écran de refroidir : on le gare d'abord
[ "$3" = "chaud" ] || { [ "$(temp)" -ge 42000 ] 2>/dev/null && { $A -s $V shell am start -a android.intent.action.VIEW -d "'http://localhost:8780/mesures.js'" com.android.chrome > /dev/null; sleep 3; python "$ICI/cdp.py" fermer dernier > /dev/null; }; }
[ "$3" = "chaud" ] || frais   # frais : sinon le banc ment (« chaud » : pour mesurer exprès sur un écran qui a déjà chauffé)
case "$1" in /*) URL="http://localhost:8780$1&banc=20&ips=${2:-60}";; *) URL="http://localhost:8780/?$1&banc=20&ips=${2:-60}";; esac   # (2/12) « /velo/vestiaire/?propre=1 » : une autre page
$A -s $V shell am start -a android.intent.action.VIEW -d "'$URL'" com.android.chrome > /dev/null; sleep 3
python "$ICI/cdp.py" fermer dernier > /dev/null   # (jamais fermer le dernier onglet de test avant d'en avoir ouvert un autre : voir ouvrir.sh)
sleep 3; $A -s $V shell input tap 1700 900; sleep 2
python "$ICI/cdp.py" eval "JSON.stringify({plein: !!document.fullscreenElement, image: [canvas.width, canvas.height]})"
for i in $(seq 1 60); do
  sleep 10; $A -s $V shell input keyevent KEYCODE_WAKEUP
  r=$(timeout 30 python "$ICI/cdp.py" eval "JSON.stringify(window.__banc || null)")
  case "$r" in ""|'"null"') ;; *) echo "$r"; echo "température de fin : $(temp)"; exit 0;; esac
done
echo "pas de verdict : $r"

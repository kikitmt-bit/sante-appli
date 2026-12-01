#!/bin/sh
# Le banc d'un tour sur l'écran du vélo, en plein écran (1/12) : sh velo-ecran/banc.sh "niveau=velo-quais&machine=velo" [ips]
# Rallume l'écran, ouvre la page du serveur d'essai du PC (porte 8780, adb reverse), touche l'écran pour le plein écran, attend le verdict.
export MSYS_NO_PATHCONV=1
A=/c/Users/kikit/Android/sdk/platform-tools/adb.exe; V=192.168.0.42:5555
ICI=$(dirname "$0")
$A -s $V shell input keyevent KEYCODE_WAKEUP
python "$ICI/cdp.py" ouvrir "http://localhost:8780/?$1&banc=20&ips=${2:-60}" > /dev/null
sleep 6; $A -s $V shell input tap 1700 900; sleep 2
python "$ICI/cdp.py" eval "JSON.stringify({plein: !!document.fullscreenElement, image: [canvas.width, canvas.height]})"
for i in $(seq 1 40); do
  sleep 10; $A -s $V shell input keyevent KEYCODE_WAKEUP
  r=$(python "$ICI/cdp.py" eval "JSON.stringify({pret: window.__pret || null, banc: window.__banc || null})")
  case "$r" in *'"banc\":{'*|*'\"banc\\\":{'*|*'banc\\":{'*) echo "$r"; exit 0;; esac
done
echo "pas de verdict : $r"

#!/bin/sh
# Ouvre une page du jeu sur l'écran du vélo, prête à mesurer (1/12) : sh velo-ecran/ouvrir.sh "jour=1&niveau=jour-velo-2026-12-01&machine=velo&ips=60&s=8&fige=1"
# Rallume l'écran, attend qu'il soit frais (sous 42 °C : au-delà, il bride sa carte graphique et les mesures mentent), ouvre la page du serveur
# d'essai du PC (python riviere/serveur.py, porte 8780, adb reverse), touche l'écran pour le plein écran, attend que le monde soit construit.
# Ensuite : python velo-ecran/cdp.py fichier riviere/outils/mesures.js "…" ; pour le laisser refroidir : sh velo-ecran/ouvrir.sh --garer
# Jamais fermer le dernier onglet de test avant d'en avoir ouvert un autre : Chrome remonterait un onglet du vrai jeu, qui dessine à plein régime et chauffe.
export MSYS_NO_PATHCONV=1
A=/c/Users/kikit/Android/sdk/platform-tools/adb.exe; V=192.168.0.42:5555
ICI=$(dirname "$0")
$A -s $V shell input keyevent KEYCODE_WAKEUP
if [ "$1" = "--garer" ]; then   # une page fixe au premier plan (rien ne dessine : l'écran refroidit), puis les anciens onglets de test se ferment
  $A -s $V shell am start -a android.intent.action.VIEW -d "'http://localhost:8780/mesures.js'" com.android.chrome > /dev/null; sleep 3
  python "$ICI/cdp.py" fermer dernier; exit 0; fi
temp() { $A -s $V shell cat /sys/class/thermal/thermal_zone0/temp 2>/dev/null | tr -d '\r'; }
frais() { for i in $(seq 1 150); do t=$(temp); case "$t" in ''|*[!0-9]*) ;; *) [ "$t" -lt 42000 ] && return 0;; esac; sleep 10; done   # (2/12) 25 min au plus ; une température vide (adb muet) ne compte pas
  echo "l'écran du vélo n'est pas descendu sous 42 °C en 25 min (dernière lecture : '${t}') : adb répond-il ? (adb connect $V)"; exit 1; }
# (12/12, Bulle lot 4) un onglet de test qui roule encore empêche l'écran de refroidir : on le gare d'abord (page fixe, anciens onglets fermés)
[ "$(temp)" -ge 42000 ] 2>/dev/null && { $A -s $V shell am start -a android.intent.action.VIEW -d "'http://localhost:8780/mesures.js'" com.android.chrome > /dev/null; sleep 3; python "$ICI/cdp.py" fermer dernier > /dev/null; }
frais
case "$1" in /*) URL="http://localhost:8780$1";; *) URL="http://localhost:8780/?$1";; esac   # (2/12) une adresse qui commence par / : une autre page (le vestiaire : /velo/vestiaire/?…)
$A -s $V shell am start -a android.intent.action.VIEW -d "'$URL'" com.android.chrome > /dev/null; sleep 3
python "$ICI/cdp.py" fermer dernier > /dev/null
sleep 3; $A -s $V shell input tap 1700 900
for i in $(seq 1 60); do r=$(timeout 20 python "$ICI/cdp.py" eval "String(window.__pret || '')"); [ -n "$r" ] && [ "$r" != '""' ] && break; sleep 5; done
echo "pret $r"

#!/bin/sh
# La validation d'avant / après sur l'écran du vélo (12/12, Bulle lot 4) : le banc d'un tour (banc.sh, plafond de 30 images/s), et pendant
# le tour ce que l'écran a vraiment montré (ecran.py), la fréquence de la carte graphique et des cœurs, la température.
#   MSYS_NO_PATHCONV=1 PORT_PC=8785 sh velo-ecran/valider.sh nom "/dist/monde/?cable=0" [chaud]
# « chaud » : sans attendre que l'écran refroidisse (juste après un autre tour). Résultat : une ligne JSON dans riviere/outils/planches/diag/valider.jsonl
export MSYS_NO_PATHCONV=1
A=/c/Users/kikit/Android/sdk/platform-tools/adb.exe; V=192.168.0.42:5555
ICI=$(dirname "$0"); NOM=$1; URL=$2; MODE=${3:-froid}
SORTIE=$ICI/../riviere/outils/planches/diag; mkdir -p "$SORTIE"
temp() { $A -s $V shell cat /sys/class/thermal/thermal_zone0/temp 2>/dev/null | tr -d '\r'; }
# froid : d'abord garer un onglet de test qui roulerait encore, puis attendre que l'écran descende sous 42 °C (comme banc.sh), et seulement ensuite
# lancer le tour et les sondes (sinon elles mesureraient l'attente)
if [ "$MODE" != "chaud" ]; then
  [ "$(temp)" -ge 42000 ] 2>/dev/null && { $A -s $V shell am start -a android.intent.action.VIEW -d "'http://localhost:8780/mesures.js'" com.android.chrome > /dev/null; sleep 3; python "$ICI/cdp.py" fermer dernier > /dev/null; }
  for i in $(seq 1 150); do t=$(temp); case "$t" in ''|*[!0-9]*) ;; *) [ "$t" -lt 42000 ] && break;; esac; sleep 10; done
fi
T0=$(temp)
# les sondes démarrent quand le tour roule vraiment (la page le dit : BANC.t, secondes du tour), et mesurent 50 s (le tour en dure ~78)
( for i in $(seq 1 30); do sleep 3
    r=$(timeout 20 python "$ICI/cdp.py" eval "typeof BANC !== 'undefined' && !!BANC && BANC.t > 4 && !BANC.fini" 2>/dev/null)
    [ "$r" = "true" ] && break; done
  python "$ICI/ecran.py" 50 > "$SORTIE/.ecran_$NOM" 2>&1 ) &
( for i in $(seq 1 30); do sleep 3
    r=$(timeout 20 python "$ICI/cdp.py" eval "typeof BANC !== 'undefined' && !!BANC && BANC.t > 4 && !BANC.fini" 2>/dev/null)
    [ "$r" = "true" ] && break; done
  $A -s $V shell 'i=0; while [ $i -lt 10 ]; do grep -o "g_cur_opp_freq = [0-9]*" /proc/gpufreq/gpufreq_var_dump; cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq; cat /sys/class/thermal/thermal_zone0/temp; sleep 5; i=$((i+1)); done' > "$SORTIE/.freq_$NOM" 2>&1 ) &
R=$(sh "$ICI/banc.sh" "$URL" 30 chaud)
wait
echo "$R" > "$SORTIE/.banc_$NOM"
python - "$NOM" "$MODE" "$URL" "$T0" "$SORTIE" <<'EOF2'
import json, re, sys
nom, mode, url, t0, d = sys.argv[1:6]
lire = lambda f: open(f"{d}/.{f}_{nom}", encoding="utf-8", errors="replace").read()
banc = None
for l in lire("banc").splitlines():
    try:
        v = json.loads(l)
        v = json.loads(v) if isinstance(v, str) else v
        if isinstance(v, dict) and "ips" in v:
            banc = v
    except Exception:
        pass
fin = re.findall(r"température de fin : (\d+)", lire("banc"))
try:
    ecran = json.loads(lire("ecran").strip().splitlines()[-1])
except Exception:
    ecran = None
n = [int(x) for x in re.findall(r"(\d+)\s*$", lire("freq"), re.M)]
gpu, cpu, tmp = n[0::3], n[1::3], n[2::3]
r = {"nom": nom, "mode": mode, "url": url, "temp_debut": int(t0) if t0.isdigit() else None, "temp_fin": int(fin[0]) if fin else None,
     "banc": banc, "ecran": ecran, "gpu_khz": gpu, "cpu0_khz": cpu, "temps": tmp}
open(f"{d}/valider.jsonl", "a", encoding="utf-8").write(json.dumps(r, ensure_ascii=False) + "\n")
print(json.dumps(r, ensure_ascii=False))
EOF2

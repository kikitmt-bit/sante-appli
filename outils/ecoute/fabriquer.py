"""La page d'écoute : python outils/ecoute/fabriquer.py dossier   (10 s)
Le vrai mélangeur du jeu (son.js, sons_*.js, sonMoteur de gens.js) et les vrais sons, sur un faux vélo qui suit la pente du petit col : pour écouter et juger sans pédaler.
Les deux captures (course.webp, vestiaire.webp) s'y mettent à la main."""
import json, re, shutil, struct, sys
from pathlib import Path

ICI = Path(__file__).resolve().parent; JEU = ICI.parents[1]; D = Path(sys.argv[1])
sys.path.insert(0, str(JEU / "outils"))
from essai import ouvrir

(D / "sons").mkdir(parents=True, exist_ok=True)
o = (JEU / "coureur/sons.bin").read_bytes(); n = struct.unpack("<I", o[:4])[0]; T = json.loads(o[4:4 + n])
T.pop("eau"); shutil.rmtree(D / "sons"); (D / "sons").mkdir()   # aucune eau bruyante sur ce circuit
for k, (a, t, _) in T.items(): (D / "sons" / f"{k}.mp3").write_bytes(o[4 + n + a: 4 + n + a + t])
C = JEU / "code/course"; g = (C / "gens.js").read_text("utf-8"); i = g.index("const MOTEUR = "); moteur = g[i: g.index("\n}\n", i) + 3]
ordre = [x for x in json.loads((JEU / "code/ordre.json").read_text("utf-8")) if re.search(r"/sons?(_\w+)?$", x)]
(D / "jeu.js").write_text(moteur + "\n".join((JEU / "code" / f"{x}.js").read_text("utf-8") for x in ordre), "utf-8")
with ouvrir("leger=1&diag=1", dossier=str(JEU / "dist")) as (p, s): pente = p.evaluate("Array.from({length: Math.ceil(LONG / 5)}, (_, i) => +(PISTE.PENTE[idx(i * 5)] || 0).toFixed(3))"); long = p.evaluate("LONG")
icone = re.search(r'id="bKlaxon".*?<svg[^>]*>(.*?)</svg>', (JEU / "page.html").read_text("utf-8"), re.S).group(1)
h = (ICI / "index.html").read_text("utf-8")
for a, b in {"__PENTE__": json.dumps(pente), "__LONG__": str(long), "__TABLE__": json.dumps(T), "__ICONE__": icone}.items(): h = h.replace(a, b)
(D / "index.html").write_text(h, "utf-8")
for f in (JEU / "menu").glob("*.woff2"): shutil.copy(f, D)
for h_ in ("jour", "brume", "soir", "nuit", "neige"): shutil.copy(JEU / f"menu/velo-col-{h_}.webp", D / f"decor-{h_}.webp")
shutil.copy(JEU / "coureur/v-klaxons.webp", D / "klaxons.webp")
print(f"{D} : {sum(f.stat().st_size for f in D.rglob('*') if f.is_file()) // 1024} Ko, {len(T)} sons, {ordre}")

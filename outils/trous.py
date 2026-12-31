"""Voit-on le ciel à travers les arbres ? (Kiki, 29/12 : du bleu derrière la forêt.) Tous les 15 m, l'image du jeu, puis la même avec toutes les plantes et tous les carreaux, puis le fond seul :
un trou = des points où l'on voit le fond alors qu'une plante ou le sol devrait le cacher, avec du décor tout autour (le bord d'un arbre contre le ciel n'en est pas un). Le sol qui manque, lui, est l'affaire de tests/page.py visibilite.
    python outils/trous.py dist/col-repeint [pas=15] [images=dossier]     après couches.py ; tous les circuits (30/12) ; ~1 min au petit col ; la taille du plus gros trou, sur 1280 x 720"""
import base64
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

ICI = Path(__file__).resolve().parents[1]; sys.path[:0] = [str(ICI / "atelier"), str(ICI / "outils")]
import essai
from inspecter import morceaux

VUES = """s => { const L = BLOCS.liste, prise = () => { BLOCS.vue = BLOCS.vueCartes = null; dessiner(); return renderer.domElement.toDataURL('image/png'); }, R = [];
  DIAG.course.v = 8.3; __b.pose(s, 24); dessiner(); R.push(prise()); const D = BLOCS.liste.map(M => [M.userData.bloc, M.userData.bloc.vue]);
  for (const [b, v] of D) { b.vue = new Uint8Array(v.length).fill(255); b.ici.bout = b.apres.bout = null; } const avant = BLOCS.toutes; BLOCS.toutes = true; R.push(prise());
  const cachees = scene.children.filter(o => o.visible && o.name === "decor"); for (const o of cachees) o.visible = false; R.push(prise()); for (const o of cachees) o.visible = true;
  BLOCS.toutes = avant; for (const [b, v] of D) { b.vue = v; b.ici.bout = b.apres.bout = null; } return R; }"""


def chercher(d, pas, images=None):
    lire = lambda t: cv2.imdecode(np.frombuffer(base64.b64decode(t.split(",")[1]), "u1"), 1).astype(int)
    T_, LONG = morceaux(d)
    def un(q):
        a, b, k = q; R = []; M = [m for m in range(5, int(LONG), pas) if a <= m < b]
        if not M: return R
        with essai.ouvrir(f"leger=1&diag=1&morceaux={k}&s={M[0]}&vent=0&cable=0&veille=0&adversaires=0", dossier=d, taille=(1280, 720)) as (p, _):
            p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k, timeout=90000); essai.pas_a_pas(p); p.set_default_timeout(200000)
            for m in M:
                A, T, F = map(lire, p.evaluate(VUES, m)); fond = np.abs(A - F).max(2) < 6; plein = np.abs(T - F).max(2) > 24; decor = np.abs(A - F).max(2) > 24
                nl, lab, sl, _ = cv2.connectedComponentsWithStats(fond.astype("u1")); e = (fond & plein & (np.cumsum(decor, 0) > 3) & (sl[lab, 4] < 900)).astype("u1"); n, _, st, c = cv2.connectedComponentsWithStats(e); i = 1 + int(st[1:, 4].argmax()) if n > 1 else 0
                R.append((m, int(e.sum()), int(st[i, 4]) if i else 0, *(map(int, c[i]) if i else (0, 0))))
                if images and i and st[i, 4] >= 8: Path(images).mkdir(parents=True, exist_ok=True); x, y = (int(np.clip(v, 80, w - 80)) for v, w in zip(c[i], (1280, 720))); cv2.imwrite(f"{images}/{m:04d}.png", cv2.resize(np.hstack([q[y - 80:y + 80, x - 80:x + 80] for q in (A, T)]).astype("u1"), None, fx=3, fy=3, interpolation=cv2.INTER_NEAREST))
            if essai.perdue(p): raise essai.Perdue(f"morceau {k}, des images vides")   # sinon l'outil dirait 0 partout
            assert not p.evaluate("__erreurs.length")
        return R
    with ThreadPoolExecutor(2) as E: return sorted(sum(E.map(lambda q: essai.reprendre(lambda: un(q)), T_), []))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8", line_buffering=True); d, *q = sys.argv[1:]; o = dict(v.split("=", 1) for v in q); R = chercher(ICI / d, int(o.get("pas", 15)), o.get("images"))
    for m, n, g, x, y in sorted(R, key=lambda r: -r[2])[:10]: print(f"{m:5d} m : {n:4d} points de fond en trop, le plus gros trou {g} (en {x},{y})")
    print(f"en moyenne {np.mean([r[1] for r in R]):.0f} points ; {sum(r[2] >= 12 for r in R)} endroits sur {len(R)} avec un trou de 12 points ou plus")

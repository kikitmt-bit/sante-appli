"""L'île grecque, ce qui clignote :   python outils/grece_scintille.py [0 1 2 3] [--pas=12] [--de=1450 --a=1700] [--soir, --nuit]
Comme outils/japon_scintille.py : la même image, la caméra décalée de 2 mm. Ce qui change d'un coup en paquet, ce sont deux faces au même endroit, ou un dessin plus fin qu'un point. Une ligne par morceau : [force sur 81, points, mètre, x, y] ;
l'image, avec ces points en rose, dans dist/scintille-grece/. Une touffe toute proche ou un feuillage au loin, c'est normal. Trois morceaux à la fois."""
import base64, json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import cv2, numpy as np

ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI / "outils"), str(ICI / "atelier")]
from essai import ouvrir, pas_a_pas

LIRE = """() => { const gl = renderer.getContext(); window.__sc = s => { __b.pose(s, 3); const {W, H} = __b, X = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), lire = () => { dessiner(); const A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); return A; };
  const A = lire(), M = new Uint8Array(W * H); for (const [d, h] of [[.002, 0], [-.002, .001], [.001, -.002]]) { const q = camera.position.clone(); camera.position.addScaledVector(X, d); camera.position.y += h; camera.updateMatrixWorld(true); const B = lire(); camera.position.copy(q); camera.updateMatrixWorld(true);
    for (let i = 0, j = 0; j < M.length; i += 4, j++) if (Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])) > 38) M[j] = 255; }
  if (!M.some(x => x)) return [W, H, "", ""]; const b = a => { let o = ''; for (let i = 0; i < a.length; i += 32768) o += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(o); }; return [W, H, b(M), b(A)]; }; }"""
SOIR = next(("-" + h for h in ("soir", "nuit") if "--" + h in sys.argv), "")
nombre = lambda nom, d: float(next((a[len(nom) + 3:] for a in sys.argv if a.startswith(f"--{nom}=")), d))


def voir(k, u0, u1, D, pas):
    L = []
    with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&morceaux={k}", dossier=str(ICI / f"dist/grece{SOIR}"), taille=(1290, 726)) as (p, _):
        p.evaluate("MORCEAU.suivant"); pas_a_pas(p); p.evaluate(LIRE)
        for s in np.arange(max(u0, 4), u1, pas):
            W, H, m, a = p.evaluate("s => __sc(s)", float(s))
            if not m: continue
            m = np.frombuffer(base64.b64decode(m), "u1").reshape(H, W)[::-1]; n = (m > 0).astype("f4"); n[int(H * .44):int(H * .99), int(W * .39):int(W * .61)] = 0; d = cv2.boxFilter(n, -1, (9, 9), normalize=False); v = float(d.max())   # sans le cycliste
            if v >= 48: y, x = np.unravel_index(d.argmax(), d.shape); L.append((round(v), int((d >= 48).sum()), int(s), int(x), int(y))); I = np.frombuffer(base64.b64decode(a), "u1").reshape(H, W, 4)[::-1, :, 2::-1].copy(); I[m > 0] = (255, 0, 255); cv2.imwrite(str(D / f"{int(s)}.jpg"), I)
    return k, sorted(L, key=lambda e: -e[1])


def main():
    D = ICI / "dist/scintille-grece"; D.mkdir(parents=True, exist_ok=True); C = json.loads((ICI / f"niveau-grece{SOIR}/circuit.json").read_text(encoding="utf-8")); S = C["morceaux"]["suite"]; a, b = nombre("de", 0), nombre("a", C["arrivee"]); seuls = [int(x) for x in sys.argv[1:] if x.isdigit()] or range(4)
    E = [(k, max(s, a), min(S[i + 1][0], b)) for i, (s, k) in enumerate(S[:-1]) if k in seuls and max(s, a) < min(S[i + 1][0], b)]
    with ThreadPoolExecutor(3) as X:
        for k, L in X.map(lambda e: voir(*e, D, nombre("pas", 12)), E): print("morceau", k, ":", len(L), "endroits", L[:12], flush=True)


if __name__ == "__main__": main()

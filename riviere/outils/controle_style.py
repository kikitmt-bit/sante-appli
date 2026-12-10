"""(10/12, Pathetico monde) Le contrôle du style : une image tous les --pas mètres sur tout le tour, et trois mesures du sol (sans le cycliste ni les plantes) :
- les taches isolées : une petite région d'herbe d'une couleur, entourée d'une seule autre couleur (ce que Kiki appelle « une tache bizarre ») ;
- les dégradés : la part du sol où la couleur glisse doucement d'un pixel à l'autre (un monde en aplats n'en a presque pas) ;
- les couleurs hors palette : la part du sol dont la teinte ne ressemble à aucune couleur de la feuille de style (contenu/styles/<style>.json).
Puis une planche : chaque image, ses chiffres, les taches entourées de rouge.

python riviere/outils/controle_style.py --tag allier1 [--style allier] [--pas 20] [--extra "&touffes=0"]
Sort : riviere/outils/planches/controle/<tag>/ (images, mesures.json, planche.jpg), hors dépôt."""
import argparse, base64, colorsys, io, json, subprocess, sys, time, urllib.request
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

RACINE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RACINE / "outils"))
from captures import port_libre  # noqa

SEUILS = {"taches": 0, "degrade": 1.5, "hors": 1.0}   # au-delà : l'image est signalée (taches : un nombre ; les deux autres : % du sol)


def teintes_style(nom):
    """Les teintes (0-1) des couleurs de la feuille, avec héritage ; une couleur presque grise ne compte pas (sa teinte ne veut rien dire)."""
    S = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in (RACINE / "contenu" / "styles").glob("*.json")}

    def lire(n):
        f = S[n]
        if not f.get("herite"):
            return f
        b = lire(f["herite"])

        def fondre(a, c):
            if isinstance(a, dict) and isinstance(c, dict):
                return {**a, **{k: fondre(a.get(k), v) for k, v in c.items()}}
            return a if c is None else c
        return fondre(b, f)
    T = []

    def cherche(o):
        if isinstance(o, list) and len(o) == 3 and all(isinstance(v, (int, float)) for v in o):
            h, l, s = colorsys.rgb_to_hls(*o)
            if s > .12:
                T.append(h)
        elif isinstance(o, list):
            for v in o:
                cherche(v)
        elif isinstance(o, dict):
            for v in o.values():
                cherche(v)
    cherche(lire(nom))
    return np.array(sorted(set(round(t, 3) for t in T)))


def mesurer(img, teintes, ciel_y):
    """img : (h, w, 3) uint8, le monde sans cycliste ni plantes. ciel_y : la ligne sous laquelle on regarde (le sol)."""
    a = img[ciel_y:].astype(np.int16)
    h, w, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    vert = (g > r + 4) & (g > b + 4)
    # 1. les dégradés : des pas de 1 à 6 niveaux, deux fois de suite dans le même sens (une rampe), en largeur ou en hauteur
    dx = a[:, 1:] - a[:, :-1]
    s1 = np.abs(dx).sum(2)
    ramp_x = (s1[:, :-1] >= 1) & (s1[:, :-1] <= 6) & (s1[:, 1:] >= 1) & (s1[:, 1:] <= 6)
    dy = a[1:] - a[:-1]
    s2 = np.abs(dy).sum(2)
    ramp_y = (s2[:-1] >= 1) & (s2[:-1] <= 6) & (s2[1:] >= 1) & (s2[1:] <= 6)
    degr = np.zeros((h, w), bool)
    degr[:, 1:-1] |= ramp_x
    degr[1:-1] |= ramp_y
    degrade = 100 * degr.mean()
    # 2. hors palette : la teinte d'un pixel coloré, loin de toutes les teintes de la feuille (plus de 0,06 : ~22°)
    f = a.astype(np.float32) / 255
    mx, mn = f.max(2), f.min(2)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    d = np.maximum(mx - mn, 1e-4)
    hue = np.where(mx == f[..., 0], ((f[..., 1] - f[..., 2]) / d) % 6, np.where(mx == f[..., 1], (f[..., 2] - f[..., 0]) / d + 2, (f[..., 0] - f[..., 1]) / d + 4)) / 6
    colore = sat > .2
    if len(teintes):
        dist = np.min(np.abs(((hue[..., None] - teintes[None, None, :]) + .5) % 1 - .5), axis=2)
        hors_m = colore & (dist > .06)
    else:
        hors_m = np.zeros_like(colore)
    hors = 100 * hors_m.mean()
    # 3. les taches isolées dans l'herbe : régions d'une même couleur (à 6 niveaux près), de 60 à 25 000 pixels, entourées à 85 % d'une seule autre couleur
    q = (a // 6).astype(np.int32)
    cle = (q[..., 0] * 64 + q[..., 1]) * 64 + q[..., 2]
    taches = []
    for c in np.unique(cle[vert]):
        m = (cle == c) & vert
        if m.sum() < 60:
            continue
        lab, n = ndimage.label(m)
        if n == 0:
            continue
        tailles = ndimage.sum(m, lab, range(1, n + 1))
        for i, t in enumerate(tailles, 1):
            if t < 60 or t > 25000:
                continue
            sl = ndimage.find_objects((lab == i).astype(np.int8))[0]
            y0, y1, x0, x1 = max(sl[0].start - 2, 0), min(sl[0].stop + 2, h), max(sl[1].start - 2, 0), min(sl[1].stop + 2, w)
            if y0 == 0 or x0 == 0 or x1 == w or y1 == h:
                continue   # coupée par le bord de l'image : on ne sait pas
            reg = lab[y0:y1, x0:x1] == i
            anneau = ndimage.binary_dilation(reg, iterations=2) & ~reg
            voisins = cle[y0:y1, x0:x1][anneau]
            if not len(voisins):
                continue
            vals, nb = np.unique(voisins, return_counts=True)
            part = nb.max() / nb.sum()
            # entourée d'une seule couleur, plus compacte qu'une bande (une bande de pré traverse l'image) : une tache
            hauteur, largeur = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
            plein = t / max(1, hauteur * largeur)   # une bande d'herbe au milieu d'un chemin, un champ vu de loin (un trait fin) : pas des taches
            if part > .85 and largeur < w * .35 and hauteur >= 5 and plein > .3 and max(hauteur / largeur, largeur / hauteur) < 5:
                taches.append([int(x0), int(y0 + ciel_y), int(x1), int(y1 + ciel_y), int(t)])
    return {"degrade": round(float(degrade), 2), "hors": round(float(hors), 2), "taches": taches}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tag", required=True)
    ap.add_argument("--style", default="allier")
    ap.add_argument("--pas", type=float, default=20)
    ap.add_argument("--extra", default="&nu=1")
    ap.add_argument("--niveau", default="velo-deux-ponts")
    ap.add_argument("--de", type=float, default=0)
    ap.add_argument("--a", type=float, default=0, help="jusqu'à ce mètre (0 : tout le tour)")
    ap.add_argument("--carrefours", action="store_true", help="une image 12 m avant chaque carrefour (là où se cachent les défauts de raccord), au lieu de tous les « pas » mètres")
    ap.add_argument("--racine", default="", help="un autre dossier riviere (une version d'avant, tirée par git archive) : mesurer l'ancien monde")
    o = ap.parse_args()
    out = RACINE / "outils" / "planches" / "controle" / o.tag
    out.mkdir(parents=True, exist_ok=True)
    teintes = teintes_style(o.style)
    port = port_libre()
    srv = subprocess.Popen([sys.executable, str(Path(o.racine) / "serveur.py" if o.racine else RACINE / "serveur.py"), str(port)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    res = {}
    try:
        url = f"http://localhost:{port}/?jeu=velo&niveau={o.niveau}&machine=velo&s={o.de}&fige=1&veille=9999&monde=bd&style={o.style}{o.extra}"
        for _ in range(80):
            try:
                urllib.request.urlopen(f"http://localhost:{port}/mesures.js", timeout=10).read(10)
                break
            except Exception:
                time.sleep(.3)
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            nav = p.chromium.launch(channel="chrome", headless=True, args=["--ignore-gpu-blocklist", "--enable-gpu"])
            pg = nav.new_page(viewport={"width": 1920, "height": 1080})
            err = []
            pg.on("pageerror", lambda e: err.append(str(e)))
            pg.goto(url, timeout=240000)
            pg.wait_for_function("window.__pret !== undefined", timeout=240000)
            long_ = pg.evaluate("LONG")
            fin = o.a or long_
            if o.carrefours:   # les carrefours que l'on traverse : un point du parcours à moins de 12 m d'un nœud de la zone ; l'image 12 m avant
                points = pg.evaluate("""() => { const Z = PLAN.zone, o = []; for (let i = 0; i < PISTE.N; i++) if (Z.noeuds.some(n => Math.hypot(n.x - PISTE.X[i], n.z - PISTE.Z[i]) < 12)) { const s = Math.max(0, i - 12); if (!o.length || s - o[o.length - 1] > 25) o.push(s); } return o; }""")
            else:
                points = []; q = o.de
                while q < fin: points.append(q); q += o.pas
            for s in points:
                pg.evaluate("s => { __aller(s); }", s)
                pg.evaluate("() => new Promise(r => { let k = 0; const f = () => (++k > 30 ? r() : requestAnimationFrame(f)); f(); })")
                vu = pg.evaluate("() => { dessiner(); return renderer.domElement.toDataURL('image/png'); }")
                nu = pg.evaluate("""() => { const H = herosAPart(), T = []; scene.traverse(o => { if (o.name === "touffes") T.push(o); });   // les plantes : écartées très bas (dessiner() les rallume par la distance)
                    for (const o of H) o.visible = false; for (const o of T) o.position.y -= 1e4; dessiner(); const d = renderer.domElement.toDataURL('image/png'); for (const o of H) o.visible = true; for (const o of T) o.position.y += 1e4; return d; }""")
                img = Image.open(io.BytesIO(base64.b64decode(vu.split(",", 1)[1]))).convert("RGB")
                img.save(out / f"{int(s):05d}.jpg", quality=88)
                a = np.asarray(Image.open(io.BytesIO(base64.b64decode(nu.split(",", 1)[1]))).convert("RGB"))
                # le sol : sous la ligne où le ciel finit (la première ligne qui n'est plus surtout bleue ou crème), au plus haut à 35 %
                bleu = (a[..., 2].astype(int) > a[..., 1].astype(int) + 6)
                ligne = next((y for y in range(int(a.shape[0] * .25), a.shape[0]) if bleu[y].mean() < .5), int(a.shape[0] * .45)) + 6
                m = mesurer(a, teintes, ligne)
                m["sol"] = int(ligne)
                res[int(s)] = m
                drap = " !" if (len(m["taches"]) > SEUILS["taches"] or m["degrade"] > SEUILS["degrade"] or m["hors"] > SEUILS["hors"]) else ""
                print(f"{s:6.0f} m  taches {len(m['taches']):2d}  dégradés {m['degrade']:5.2f} %  hors palette {m['hors']:5.2f} %{drap}", flush=True)
            for e in dict.fromkeys(err):
                print("!", e[:300])
            nav.close()
    finally:
        srv.terminate()
    (out / "mesures.json").write_text(json.dumps(res, indent=1), encoding="utf-8")
    planche(out, res, o)


def planche(out, res, o, cols=6, lw=320):
    lh = lw * 9 // 16
    cles = sorted(res)
    rows = (len(cles) + cols - 1) // cols
    P = Image.new("RGB", (cols * lw, 46 + rows * (lh + 22)), (24, 26, 32))
    D = ImageDraw.Draw(P)
    try:
        F = ImageFont.truetype("arial.ttf", 15)
        G = ImageFont.truetype("arialbd.ttf", 20)
    except Exception:
        F = G = ImageFont.load_default()
    nt = sum(len(res[k]["taches"]) for k in cles)
    dg = np.mean([res[k]["degrade"] for k in cles])
    hp = np.mean([res[k]["hors"] for k in cles])
    D.text((10, 12), f"Contrôle du style « {o.style} » ({o.tag}) : {len(cles)} images {'aux carrefours' if o.carrefours else f'tous les {o.pas:g} m'} · taches isolées {nt} · dégradés {dg:.2f} % · hors palette {hp:.2f} %", fill=(240, 240, 240), font=G)
    for i, k in enumerate(cles):
        x, y = (i % cols) * lw, 46 + (i // cols) * (lh + 22)
        im = Image.open(out / f"{k:05d}.jpg")
        d = ImageDraw.Draw(im)
        for (x0, y0, x1, y1, t) in res[k]["taches"]:
            d.ellipse((x0 - 14, y0 - 14, x1 + 14, y1 + 14), outline=(255, 30, 30), width=6)
        P.paste(im.resize((lw, lh)), (x, y))
        m = res[k]
        mauvais = len(m["taches"]) > SEUILS["taches"] or m["degrade"] > SEUILS["degrade"] or m["hors"] > SEUILS["hors"]
        D.text((x + 4, y + lh + 2), f"{k} m · t {len(m['taches'])} · d {m['degrade']:.1f} % · h {m['hors']:.1f} %", fill=(255, 110, 100) if mauvais else (200, 220, 200), font=F)
    P.save(out / "planche.jpg", quality=85)
    print("planche :", out / "planche.jpg")


if __name__ == "__main__":
    main()

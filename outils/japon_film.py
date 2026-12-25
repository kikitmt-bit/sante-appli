"""Un petit film du parcours japonais, par la caméra du jeu :   python outils/japon_film.py sortie.webm [--de 0 --a 5212] [--taille 1280x720] [--debit 4500] [--vite 2]
En accéléré ; il ralentit aux beaux endroits (LENT). Le cycliste pédale à son allure, seul le chemin défile plus vite. Le train, lui, ne sait pas accélérer : le départ se fait presque à la vraie vitesse.
C'est Chrome qui encode (VP9) ; ici on ne fait que ranger ses images dans un fichier .webm."""
import base64, struct, sys, time
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
import fabriquer, essai


def opt(n, sinon): return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else sinon


VITE = float(opt("--vite", 2))   # mètres par image (30 images par seconde)
LENT = [(0, 330, .36), (560, 640, .7), (1200, 1250, .7), (1470, 1600, .7), (1700, 1760, .8), (1880, 1990, .6), (2230, 2540, .75), (2700, 2790, .8), (3010, 3060, .5), (3330, 3470, .36), (3780, 3850, .7), (4180, 4320, .6), (4400, 4480, .7), (4800, 4880, .6), (5100, 5230, .4)]


def pas_du(s):   # on ralentit et on repart en douceur, sur 60 m
    v = VITE
    for a, b, l in LENT: d = max(a - s, s - b, 0) / 60.; k = min(1., d); k = k * k * (3 - 2 * k); v = min(v, l + (VITE - l) * k)
    return v


def webm(f, images, W, H, codec=b"V_VP9"):
    """images : (heure en ms, image clé ?, octets)"""
    def el(i, corps): n = len(corps); return bytes.fromhex(i) + (n | 1 << 56).to_bytes(8, "big") + corps
    ent = lambda i, n: el(i, n.to_bytes(max(1, (n.bit_length() + 7) // 8), "big"))
    entete = el("1A45DFA3", ent("4286", 1) + ent("42F7", 1) + ent("42F2", 4) + ent("42F3", 8) + el("4282", b"webm") + ent("4287", 4) + ent("4285", 2)); duree = images[-1][0] + 33
    info = el("1549A966", ent("2AD7B1", 1000000) + el("4489", struct.pack(">d", duree)) + el("4D80", b"bulle") + el("5741", b"bulle"))
    piste = el("1654AE6B", el("AE", ent("D7", 1) + ent("73C5", 1) + ent("83", 1) + ent("9C", 0) + ent("23E383", 33333333) + el("86", codec) + el("E0", ent("B0", W) + ent("BA", H)))); G, t0 = [], 0
    for t, cle, o in images:
        if cle: G.append([t, []])
        G[-1][1].append(el("A3", b"\x81" + struct.pack(">h", t - G[-1][0]) + (b"\x80" if cle else b"\0") + o))
    G = [(t, el("1F43B675", ent("E7", t) + b"".join(L))) for t, L in G]
    index = lambda places: el("1C53BB6B", b"".join(el("BB", el("B3", t.to_bytes(4, "big")) + el("B7", el("F7", b"\1") + el("F1", p.to_bytes(6, "big")))) for (t, _), p in zip(G, places)))   # pour avancer dans le film
    p = len(info + piste) + len(index([0] * len(G))); P = []
    for _, c in G: P.append(p); p += len(c)
    f.write_bytes(entete + el("18538067", info + piste + index(P) + b"".join(c for _, c in G)))


def main():
    f = Path(sys.argv[1]); a, b = float(opt("--de", 0)), float(opt("--a", 5212)); W, H = map(int, opt("--taille", "1280x720").split("x")); page = fabriquer.page(ICI / "dist/japon", "niveau-japon").parent; t0 = time.time(); L = []
    with essai.ouvrir(f"diag=1&fige&s={max(a, 5):.0f}&adversaires=0&vent=0&cable=0", dossier=page, taille=(W, H), avant="window.__couleurs = 1; ") as (p, _):
        essai.pas_a_pas(p); p.set_default_timeout(200000); s = a
        p.evaluate("""([s, W, H, debit]) => { document.querySelectorAll('body > *:not(canvas)').forEach(e => { if (!e.querySelector('canvas')) e.style.display = 'none'; }); DIAG.course = null; TRAIN.p = 0; S.mode = 'essai'; const cadrer0 = cadrer; cadrer = (dt, S) => { const v = S.v2; S.v2 = Math.min(v, 7.5); cadrer0(dt, S); S.v2 = v; };   /* la caméra d'une allure de 27 km/h, pas celle du chemin qui défile */ MENU.ouvert = false; S.s = (s + LONG) % LONG;
          const vrai = dessiner, T = document.createElement('canvas'), c = T.getContext('2d', {alpha: false}); T.width = W; T.height = H; c.imageSmoothingQuality = 'high'; let n = 0, pret = [];
          const E = new VideoEncoder({error: e => { throw e; }, output: q => { const o = new Uint8Array(q.byteLength); q.copyTo(o); let t = ''; for (let i = 0; i < o.length; i += 32768) t += String.fromCharCode(...o.subarray(i, i + 32768)); pret.push([Math.round(q.timestamp / 1000), q.type === 'key', btoa(t)]); }});
          E.configure({codec: 'vp09.00.31.08', width: W, height: H, bitrate: debit * 1000, framerate: 30, latencyMode: 'quality'});
          window.__film = async (L, garde) => { for (const [s, v] of L) {
            S.s = (s + LONG) % LONG; if (MORCEAU.voulu(S.s) !== MORCEAU.ici) for (let i = 0; i < 600 && !(MORCEAU.L[MORCEAU.voulu(S.s)] || {}).pret; i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 50)); }
            S.v = S.vd = S.vL = 6.4; S.v2 = v * 30; poserImage(1 / 30); vrai(); if (!garde) continue; c.drawImage(renderer.domElement, 0, 0, W, H); const q = new VideoFrame(T, {timestamp: Math.round(n * 1e6 / 30), duration: 33333}); E.encode(q, {keyFrame: n % 150 === 0}); q.close(); n++; while (E.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 5)); }
            const R = pret; pret = []; return R; };
          window.__fin = async () => { await E.flush(); const R = pret; pret = []; return R; }; }""", [a, W, H, int(opt("--debit", 4500))])
        p.evaluate("L => __film(L, false)", [[a, 0]] * 40); lot, n = [], 0
        while s < b:
            v = pas_du(s) * min(1, .15 + n / 90); s += v; n += 1; lot.append([s, v])
            if len(lot) == 60 or s >= b: L += p.evaluate("L => __film(L, true)", lot); lot = []; n % 600 == 0 and print(f"{n} images, {s:.0f} m, {time.time() - t0:.0f} s", flush=True)
        L += p.evaluate("__fin()"); print(n, "images,", p.evaluate("__erreurs"))
    webm(f, [(t, c, base64.b64decode(o)) for t, c, o in L], W, H); print(len(L), "écrites,", f.stat().st_size // 1024, "Ko,", round(time.time() - t0), "s")


if __name__ == "__main__": main()

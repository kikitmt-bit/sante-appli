"""Le parcours japonais (dist/japon) :   python tests/japon.py [train course doubler passage libre] [--images dossier]
    train    le train du départ, à trois allures : il part avec toi, coupe la route avant toi, la barrière est relevée quand tu arrives
    course   un vrai départ, puis l'arrivée au ponton : le bandeau, le record sous sa propre clé, les trois photos
    passage  là où le décor change de morceau : la même image avec les deux morceaux
    doubler  les adversaires : jamais l'un dans l'autre, on double par la droite, ils attendent à la barrière quand le train passe
    libre    tout le parcours, tous les 6 m : combien de triangles, à 22 et à 43 km/h"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).resolve().parent; sys.path[:0] = [str(ICI.parent), str(ICI.parent / "outils")]
import fabriquer
from essai import ouvrir, pas_a_pas
from japon_vues import ALLURE

sys.stdout.reconfigure(encoding="utf-8"); PAGE = ICI.parent / "dist/japon"; CIRCUIT = json.loads((ICI.parent / "niveau-japon/circuit.json").read_text(encoding="utf-8")); SUITE = CIRCUIT["morceaux"]["suite"][:-1]
def image(p, nom): "--images" in sys.argv and p.screenshot(path=str(Path(sys.argv[sys.argv.index("--images") + 1]) / f"japon-{nom}.png"))


def train():
    """chaque image du début de la sortie, calculée à la suite, sans attendre : l'heure du jeu, pas celle du mur"""
    for v in (3., 8., 13.):   # 11, 29 et 47 km/h
        with ouvrir("diag=1&vent=0&cable=0&adversaires=0&morceaux=0", dossier=PAGE, taille=(960, 540)) as (p, _):
            pas_a_pas(p); r = p.evaluate("""v => { S.mode = S.mode || "essai"; MENU.ouvert = false; S.s = 1; S.v2 = v; const L = [], T = TRAIN, V = T.voie; TRAIN.maj(.033); let croise = null, ferme = null, ouvert = null, saut = 0, p0 = T.p;
              for (let t = 0; S.s < 330; t += .033) { S.s += v * .033; TRAIN.maj(.033); saut = Math.max(saut, T.p - p0); p0 = T.p; if (T.bras < .5 && ferme === null) ferme = S.s; if (croise === null && T.p > V.croix + 27) croise = S.s; if (croise !== null && ouvert === null && T.bras > .97) ouvert = S.s; if (T.p > V.croix - 8 && T.p < V.croix + 27) L.push([+S.s.toFixed(1), +T.bras.toFixed(2)]); }
              return {ferme, croise, ouvert, saut: +(saut / .033).toFixed(1), dessus: L.filter(l => l[1] > .1).length, croix: V.croix, n: L.length, erreurs: __erreurs}; }""", v)
            print("train |", v, json.dumps(r), flush=True); assert r["ferme"] and r["croise"] and r["ouvert"] and r["ferme"] < r["croise"] < r["ouvert"] < 262 and r["dessus"] == 0 and r["saut"] < 23 and not r["erreurs"], "le train passe, la barrière se relève, puis tu arrives"


def course():
    with ouvrir("leger=1&faux_trainer=200", dossier=PAGE, reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/seance": {"ok": True}}) as (p, s):
        assert p.evaluate("CLE_CIRCUIT === 'velo_japon_' + LONG + 'm_' + empreinteTrace() && COL.m === M_ARRIVEE && M_ARRIVEE < LONG"), "circuit.json ne correspond pas à la route"
        p.wait_for_function("BT.appareil", timeout=15000); image(p, "menu"); p.evaluate("() => { commencer('vraie'); window.__d = null; const f = passerLaLigne; passerLaLigne = () => { f(); __d = {t: S.t, t0: S.tourT0, dist: S.dist, lieu: lieuEn(S.s)}; }; }"); d = p.wait_for_function("__d", timeout=60000).json_value(); print("départ |", json.dumps(d, ensure_ascii=False), flush=True)
        assert d["dist"] < 2 and d["t0"] == 0 and d["t"] < 4 and "gare" in d["lieu"]
        p.wait_for_timeout(9000); image(p, "course"); a = p.evaluate("({v: S.vL * 3.6, s: S.s, d: M.d, train: TRAIN.p, bras: TRAIN.bras, reste: $('pReste').textContent, adv: PELOTON.L.length})"); assert a["v"] > 8 and a["d"] < 0 and a["train"] > 184, "on roule à gauche, et le train est parti"
        p.evaluate("()=>{S.s=M_ARRIVEE-60;S.tourT0=S.t-1001.3;M.y=CAM.y=null}"); p.wait_for_function("MORCEAU.ici === MORCEAU.voulu(S.s)", timeout=30000); p.wait_for_function("S.s > M_ARRIVEE - 12", timeout=30000); image(p, "bandeau"); p.wait_for_function("ARRIVER.t >= 0", timeout=30000); p.wait_for_function("S.pause", timeout=15000)
        p.wait_for_selector("#panneau .arrivee", timeout=8000); p.wait_for_function("document.querySelectorAll('.arrivee canvas').length > 0 && document.querySelectorAll('.arrivee canvas:not(.la)').length === 0 && MORCEAU.pour === null", timeout=90000); image(p, "resume")
        b = p.evaluate("({s: S.s - M_ARRIVEE, cases: [...document.querySelectorAll('.a-cases figcaption')].map(e => e.innerText), record, cles: Object.keys(localStorage).filter(k => /_record$/.test(k)), erreurs: __erreurs})"); print("course |", json.dumps([a, b], ensure_ascii=False), flush=True)
        assert 0 < b["s"] < 26 and 1000 < b["record"] < 1030 and len(b["cles"]) == 1 and "japon" in b["cles"][0] and not b["erreurs"]


def doubler():
    sys.path[:0] = [str(ICI)]; import page as PC
    t = PC.CROISEMENTS
    for a, b in (("Math.min(PELOTON.fantome.x, Math.abs(df) < 6 ? m - 1.2 : 9)", "Math.max(PELOTON.fantome.x, Math.abs(df) < 6 ? m + 1.2 : -9)"), ("gauche = Math.min(gauche, C[i].x)", "gauche = Math.max(gauche, C[i].x)")): assert t.count(a) == 1; t = t.replace(a, b)
    with ouvrir("leger=1&diag=1&adversaires=1&hasard=11&vent=0&cable=0&morceaux=0", dossier=PAGE, taille=(1290, 726)) as (p, _):
        pas_a_pas(p); c = p.evaluate(t, 60); print("doubler |", json.dumps(c), flush=True); assert c["croisements"] > 25 and c["pire"] > .8 and c["gauche"] < 2.9, "à droite du goudron"
        r = p.evaluate("""v => { S.mode = S.mode || 'essai'; MENU.ouvert = false; DIAG.course = null; S.s = 1; S.dist = 0; TRAIN.p = 0; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9}); const b = recruter(95), L = [], vrai = dessiner; dessiner = () => {}; let mini = 9, pris = 0, photo = null;
          for (let t = 0; S.s < 330; t += 1 / 30) { S.vd = S.v2 = S.v = v; S.s += v / 30; S.dist += v / 30; poserImage(1 / 30); const o = S.s + b.d; mini = Math.min(mini, b.v); if (TRAIN.p > TRAIN.voie.croix - 8 && TRAIN.p < TRAIN.voie.croix + 27) { if (o > 261 && o < 275) pris++; L.push(+o.toFixed(1)); } } dessiner = vrai; return {mini: +mini.toFixed(2), pris, attend: [L[0], L[L.length - 1]], fin: +(S.s + b.d).toFixed(0), erreurs: __erreurs}; }""", 6.); print("doubler | la barrière", json.dumps(r), flush=True)
        assert r["mini"] < .4 and r["pris"] == 0 and r["fin"] > 300 and not r["erreurs"], "un adversaire attend que le train soit passé"
        p.evaluate("v => { S.s = 1; S.dist = 0; TRAIN.p = 0; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9}); recruter(95); for (let t = 0; !(TRAIN.p > TRAIN.voie.croix + 2 && S.s > 150) && t < 60; t += 1 / 30) { S.vd = S.v2 = S.v = v; S.s += v / 30; S.dist += v / 30; poserImage(1 / 30); } dessiner(); }", 6.); image(p, "barriere")
        r = p.evaluate("""() => { DIAG.course = null; S.s = M_ARRIVEE - 160; S.dist = 5000; S.mode = 'essai'; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9}); const L = [recruter(40), recruter(75)], vrai = dessiner; dessiner = () => {}; let v = 6; const vus = [];
          for (let t = 0; t < 45; t += 1 / 30) { if (S.s > M_ARRIVEE) v = Math.max(0, v - 2.2 / 30); S.vd = S.v2 = S.v = v; S.s += v / 30; S.dist += v / 30; poserImage(1 / 30); vus.push(Math.max(...L.map(b => S.s + b.d))); } dessiner = vrai; dessiner(); return {moi: +(S.s - M_ARRIVEE).toFixed(1), eux: L.map(b => [+(S.s + b.d - M_ARRIVEE).toFixed(1), +b.v.toFixed(2), +b.x.toFixed(2)]), loin: +(Math.max(...vus) - M_ARRIVEE).toFixed(1), erreurs: __erreurs}; }"""); print("doubler | l'arrivée", json.dumps(r), flush=True); assert r["loin"] < 15 and all(e[1] < .3 for e in r["eux"]), "arrivés avant toi, ils s'arrêtent au ponton"
        p.evaluate("() => { S.s = 420; DIAG.course = {s0: 0, l: 1e9, v: 7}; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9}); const b = recruter(5); Object.defineProperty(b, 'vl', {get: () => 4.6, set() {}}); b.v = 4.6; for (let t = 0; t < 1.7; t += 1 / 30) { S.vd = S.v2 = S.v = 7; S.s += 7 / 30; poserImage(1 / 30); } dessiner(); }"); image(p, "doubler")


def passage():
    def deux(k):
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&morceaux={k},{k + 1}", dossier=PAGE, taille=(1290, 726)) as (p, _):
            p.evaluate("(async () => { const L = PARAMS.get('morceaux').split(',').map(Number); for (let i = 0; i < 400 && !L.every(k => MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); pas_a_pas(p); m = SUITE[k + 1][0]
            return p.evaluate("""([m, a, b]) => { const gl = renderer.getContext(), voulu = MORCEAU.voulu, R = [], lire = () => { dessiner(); const P = new Uint8Array(4 * __b.W * __b.H); gl.readPixels(0, 0, __b.W, __b.H, gl.RGBA, gl.UNSIGNED_BYTE, P); return P; };
              for (const e of [-2, 2]) { __b.pose(m + e, 12); const P = [a, b].map(i => { MORCEAU.voulu = () => i; const q = lire(); return q; }); MORCEAU.voulu = voulu; let n = 0; for (let i = 0; i < P[0].length; i += 4) if (Math.abs(P[0][i] - P[1][i]) + Math.abs(P[0][i + 1] - P[1][i + 1]) + Math.abs(P[0][i + 2] - P[1][i + 2]) > 60) n++; R.push([m + e, +(n / (P[0].length / 4) * 100).toFixed(2)]); } return {R, erreurs: __erreurs}; }""", [m, k, k + 1])
    with ThreadPoolExecutor(2) as E:
        L = list(E.map(deux, range(len(SUITE) - 1)))
    for r in L: print("passage |", json.dumps(r), flush=True)
    assert all(not r["erreurs"] and all(n < 6 for _, n in r["R"]) for r in L), "les deux morceaux ne montrent pas la même chose"


def libre():
    def part(k):
        a = SUITE[k][0]; b = SUITE[k + 1][0] if k + 1 < len(SUITE) else CIRCUIT["arrivee"] + 20
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&morceaux={k}", dossier=PAGE, taille=(960, 540), avant="window.__couleurs = 1; ") as (p, _):
            p.evaluate("(async () => { const k = +PARAMS.get('morceaux'); for (let i = 0; i < 400 && !(MORCEAU.L[k] && MORCEAU.L[k].pret); i++) { rangerMorceaux(); await new Promise(r => setTimeout(r, 100)); } })()"); pas_a_pas(p)
            return p.evaluate("""([a, b]) => { const allure = ALLURE, L = [], vrai = renderer.render, rien = () => {}; for (let s = Math.max(1, a); s < b; s += 6) { renderer.render = rien; __b.pose(s, 24); renderer.render = vrai; S.s = s; __b.image(); const t = renderer.info.render.triangles; let v = 0; allure(12, () => { dessiner(); v = renderer.info.render.triangles; }); L.push([s, t, v]); } return {L, erreurs: __erreurs}; }""".replace("ALLURE", ALLURE), [a, b])
    with ThreadPoolExecutor(2) as E: R = list(E.map(part, range(len(SUITE))))
    for k, r in enumerate(R): t = [q[1] for q in r["L"]]; print("libre |", k, "le plus :", max(r["L"], key=lambda q: q[1])[:2], "à 43 km/h :", max(r["L"], key=lambda q: q[2])[::2], "en moyenne :", sum(t) // len(t), "au-dessus de 160 000 :", [(int(s), n // 1000) for s, n, _ in r["L"] if n > 160000], r["erreurs"], flush=True)
    assert not any(r["erreurs"] for r in R) and max(n for r in R for _, n, _ in r["L"]) < 170000 and max(q[2] for r in R for q in r["L"]) < 185000, "deux cyclistes doivent tenir sous 200 000 triangles"


if __name__ == "__main__":
    fabriquer.page(PAGE, "niveau-japon"); T = dict(train=train, course=course, doubler=doubler, passage=passage, libre=libre)
    for n in [n for n in sys.argv[1:] if n in T] or T: T[n]()
    print("tout va bien")

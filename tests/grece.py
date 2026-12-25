"""La page de l'île grecque (dist/grece, faite par python fabriquer.py) :   python tests/grece.py [libre course photos passage oubli menu mer doubler visibilite] [3 : libre, dans ce morceau du décor seulement] [--images dossier]
    Les mêmes essais que la voie verte (tests/voie_verte.py), sur cette page-ci : rien entre la caméra et le cycliste, un vrai départ et une vraie arrivée sous l'arche du monastère, le décor qui change de morceau
    sans que rien ne se voie, l'accueil ; et ce qui n'est qu'à l'île : les barques, leurs reflets et la mer se dessinent sans erreur, jamais rien sous l'eau"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent; sys.path[:0] = [str(ICI), str(ICI.parent / "outils")]
import voie_verte as VV
from essai import ouvrir, pas_a_pas

PAGE = VV.PAGE = ICI.parent / "dist/grece"; C = VV.CIRCUIT = json.loads((ICI.parent / "niveau-grece/circuit.json").read_text(encoding="utf-8")); VV.FIN, VV.FENETRES = C["arrivee"] + 24, C["morceaux"]["fenetres"]
VV.SUITE = [(s, min(e, VV.FIN), k) for (s, k), e in zip(C["morceaux"]["suite"][:-1], [q[0] for q in C["morceaux"]["suite"][1:-1]] + [VV.FIN])]
VV.LIBRE = VV.LIBRE.replace("[MATIERES.troncs, MATIERES.dessins, MATIERES.grilles]", "[MATIERES.troncs, MATIERES.dessins, MATIERES.grilles, MATIERES.blanc]"); assert "MATIERES.blanc" in VV.LIBRE
VV.image = lambda p, nom: "--images" in sys.argv and p.screenshot(path=str(Path(sys.argv[sys.argv.index("--images") + 1]) / f"grece-{nom}.png"))
VV.PAREIL = .25   # sa falaise a des triangles un peu différents d'un morceau à l'autre : des lignes d'un point de large au bord des ombres, jamais une surface
libre, passage, oubli = VV.libre, VV.passage, VV.oubli


def course():
    """un vrai départ avec un faux home trainer : le chrono part au premier coup de pédale, sur le quai ; le bandeau est sous l'arche ; en le passant, la balade finit toute seule"""
    with ouvrir("leger=1&faux_trainer=200", dossier=PAGE, reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/seance": {"ok": True}}) as (p, s):
        assert p.evaluate("CLE_CIRCUIT === 'velo_grece_' + LONG + 'm_' + empreinteTrace() && COL.m === M_ARRIVEE && M_ARRIVEE < LONG"), "circuit.json ne correspond pas à la route"
        p.wait_for_function("BT.appareil", timeout=15000); p.evaluate("() => { commencer('vraie'); window.__d = null; const f = passerLaLigne; passerLaLigne = () => { f(); __d = {t: S.t, t0: S.tourT0, dist: S.dist, lieu: lieuEn(S.s)}; }; }")
        p.wait_for_function("__d", timeout=30000); d = p.evaluate("__d"); print("course, départ |", json.dumps(d, ensure_ascii=False), flush=True); assert d["dist"] < 2 and d["t0"] == 0 and d["t"] < 4 and "port" in d["lieu"], "le chrono part au premier coup de pédale, sur le quai"
        p.wait_for_timeout(7000); VV.image(p, "course"); a = p.evaluate("({v: S.vL * 3.6, bande: ARRIVER.bande.visible, reste: $('pReste').textContent, chrono: $('vTour').textContent})")
        p.evaluate("()=>{S.s=M_ARRIVEE-30;S.tourT0=S.t-901.3;M.y=CAM.y=null}"); p.wait_for_timeout(1800); VV.image(p, "bandeau"); w = p.evaluate("({bande: ARRIVER.bande.visible, vue: ARRIVER.vue.value})")
        p.wait_for_function("ARRIVER.t >= 0", timeout=30000); p.evaluate("()=>{window.__fin=[0,9];setInterval(()=>{if(!S.pause)__fin=[S.s-M_ARRIVEE,S.v2]},50)}"); p.wait_for_timeout(900); VV.image(p, "arrivee"); e = p.evaluate("document.body.innerText.includes('ARRIVÉE')")
        p.wait_for_selector("#panneau .arrivee", timeout=9000); p.wait_for_function("document.querySelectorAll('.arrivee canvas').length > 0 && document.querySelectorAll('.arrivee canvas:not(.la)').length === 0 && MORCEAU.pour === null", timeout=80000); p.wait_for_timeout(600); VV.image(p, "fin")
        b = p.evaluate("({fin: __fin, record, tours: S.tours, cles: Object.keys(localStorage).filter(k => k.includes('velo_grece')), erreurs: __erreurs})"); print("course |", json.dumps([a, w, e, b], ensure_ascii=False)[:900], flush=True)
        assert a["v"] > 8 and not a["bande"] and "avant l'arrivée" in a["reste"] and w["bande"] and w["vue"] > .9 and e, "en route, puis le bandeau"
        assert abs(b["fin"][1]) < .1 and 0 < b["fin"][0] < 26 and 900 < b["record"] < 920 and len(b["tours"]) == 1 and b["cles"] and not b["erreurs"], "l'arche arrête le chrono, puis le vélo ; le record est gardé"


def photos():
    """la fin en trois images, prises dans trois morceaux du décor différents"""
    with ouvrir("leger=1&vent=0&cable=0", dossier=PAGE) as (p, _):
        p.evaluate("() => { commencer('essai'); demarrerChrono(); S.s = 60; M.y = CAM.y = null; }"); p.wait_for_timeout(2000)
        p.evaluate("""() => { mettrePause(); S.t = 900; S.dist = 4000; const c = (s, plan, sorte, dit) => ({s, v: 8, t: s, plan, sorte, dit, detail: "essai", score: 50});
          ouvrirArrivee(bilanDe(), {titre: "Trois images", boutons: '<button id="fReprendre">Reprendre</button>', L: [c(1720, "seul", "puissance", "a"), c(2300, "seul", "vitesse", "b"), c(3900, "seul", "vitesse", "c")]}); }""")
        p.wait_for_function("document.querySelectorAll('.arrivee canvas.la').length === 3 && MORCEAU.pour === null", timeout=90000); VV.image(p, "photos")
        c = p.evaluate("""() => [...document.querySelectorAll('.arrivee canvas')].map(t => { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(t, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data; let n = 0, m = 0; for (let i = 0; i < d.length; i += 4) { const g = (d[i] + d[i + 1] + d[i + 2]) / 3; n += g; m += g * g; } n /= 576; return Math.round(Math.sqrt(m / 576 - n * n)); })"""); e = p.evaluate("__erreurs"); print("photos |", c, e, flush=True); assert min(c) > 18 and not e


def menu():
    with ouvrir("leger=1", dossier=PAGE) as (p, s):
        p.wait_for_timeout(2500); VV.image(p, "menu"); t = p.evaluate("document.querySelector('#menu').innerText"); r = p.evaluate("fetch(imageBulle()).then(r => r.ok)"); print("menu |", " / ".join(t.split("\n"))[:400], flush=True)
        assert "grecque" in t and "seul sens" in t and "OpenStreetMap" in t and r and not p.evaluate("__erreurs.length")


def mer():
    """les barques, leurs reflets, l'eau : tout se dessine ; les barques bougent, et rien ne dépasse sous la mer"""
    with ouvrir("leger=1&diag=1&vent=0&cable=0&morceaux=0", dossier=PAGE, taille=(1290, 726)) as (p, _):
        p.evaluate("MORCEAU.suivant"); pas_a_pas(p); r = p.evaluate("""() => { __b.pose(20, 24); dessiner(); const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, lire = t => { T = t; dessiner(); const P = new Uint8Array(4 * W * H); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, P); return P; };
          const A = lire(1), B = lire(2.6); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) > 30) n++; const M = [...new Set(BLOCS.liste.map(b => Object.keys(MATIERES).find(k => MATIERES[k] === b.material)))]; let bas = 9; scene.traverse(o => { if (o.material === MATIERES.barques) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) bas = Math.min(bas, a.getY(i)); } });
          return {bouge: +(n / A.length * 400).toFixed(2), matieres: M, bas: +bas.toFixed(3), rates: renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).length, erreurs: __erreurs}; }"""); print("mer |", json.dumps(r), flush=True)
        assert r["bouge"] > .3 and "barques" in r["matieres"] and "reflet" in r["matieres"] and not r["rates"] and not r["erreurs"]



def visibilite():
    """ce qu'une maison ou une colline cache n'est pas dessiné, et cela ne se voit pas : dans chaque morceau, la même image à quelques points près (une vigne d'un point, à cinq cents mètres) ; à l'arrêt, au train, à fond"""
    import page as PC
    for a, b, k in VV.SUITE:
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&morceaux={k}", dossier=PAGE, taille=(960, 540)) as (p, _):
            p.evaluate("MORCEAU.suivant"); pas_a_pas(p); o = p.evaluate(PC.VISIBLE, [list(range(max(a + 5, 60), b - 5, 45)), [.5, 6.5, 17]]); f = sorted(o.pop("fautes"), key=lambda q: -q[2]); print("visibilite | morceau", k, json.dumps(o), "les pires :", f[:4], flush=True)
            assert not o["erreurs"] and o["bouts"] == o["endroits"] and o["triangles"][0] < .75 * o["triangles"][1] and not [q for q in f if q[2] > 260], "quelque chose manque à l'image"


def doubler():
    """les autres cyclistes : jamais l'un dans l'autre, toujours sur la route, même dans la ruelle du village ; arrivés avant toi, ils s'arrêtent sur le parvis ; coupés dans les Options, plus personne"""
    import page as PC
    with ouvrir("leger=1&diag=1&adversaires=1&hasard=11&vent=0&cable=0&morceaux=0", dossier=PAGE, taille=(1290, 726)) as (p, _):
        p.evaluate("MORCEAU.suivant"); pas_a_pas(p); c = p.evaluate(PC.CROISEMENTS, 60); print("doubler |", json.dumps(c), flush=True); assert c["croisements"] > 25 and c["pire"] > .8 and c["gauche"] > -2.7, "trois de front, sur la route"
        r = p.evaluate("""() => { DIAG.course = null; S.s = M_ARRIVEE - 160; S.dist = 4000; S.mode = 'essai'; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9}); const L = [recruter(40), recruter(75)], vrai = dessiner; dessiner = () => {}; let v = 5; const vus = [];
          for (let t = 0; t < 60; t += 1 / 30) { if (S.s > M_ARRIVEE) v = Math.max(0, v - 2.2 / 30); S.vd = S.v2 = S.v = v; S.s += v / 30; S.dist += v / 30; poserImage(1 / 30); vus.push(Math.max(...L.map(b => S.s + b.d))); } dessiner = vrai; dessiner();
          return {moi: +(S.s - M_ARRIVEE).toFixed(1), eux: L.map(b => [+(S.s + b.d - M_ARRIVEE).toFixed(1), +b.v.toFixed(2), +b.x.toFixed(2)]), loin: +(Math.max(...vus) - M_ARRIVEE).toFixed(1), erreurs: __erreurs}; }"""); print("doubler | l'arrivée", json.dumps(r), flush=True); assert r["loin"] < 15 and all(e[1] < .3 for e in r["eux"]) and not r["erreurs"], "arrivés avant toi, ils s'arrêtent sur le parvis"
    with ouvrir("leger=1&diag=1&adversaires=1&hasard=5&vent=0&cable=0&morceaux=1", dossier=PAGE, taille=(1290, 726)) as (p, _):
        p.evaluate("MORCEAU.suivant"); pas_a_pas(p); p.wait_for_function("ADV.pret")
        a = p.evaluate("""() => { S.mode = 'essai'; S.s = 2090; DIAG.course = {s0: 0, l: 1e9, v: 6}; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9}); const b = recruter(6), c = recruter(14); for (const [q, v] of [[b, 4.2], [c, 4.9]]) { Object.defineProperty(q, 'vl', {get: () => v, set() {}}); q.v = v; } for (let t = 0; t < 1.9; t += 1 / 30) { S.vd = S.v2 = S.v = 6; S.s += 6 / 30; poserImage(1 / 30); } dessiner(); return {vus: PELOTON.corps.filter(c => c.g.visible).length, triangles: renderer.info.render.triangles, dessins: renderer.info.render.calls}; }"""); VV.image(p, "doubler")
        p.evaluate("() => { PELOTON.voulu = false; poserImage(1 / 30); dessiner(); }"); b = p.evaluate("PELOTON.corps.filter(c => c.g.visible).length"); print("doubler | au balcon", json.dumps([a, b]), flush=True); assert a["vus"] == 2 and b == 0 and a["triangles"] < 200000 and not p.evaluate("__erreurs.length")


if __name__ == "__main__":
    P = {f.__name__: f for f in (libre, course, photos, passage, oubli, menu, mer, doubler, visibilite)}; N = [a for a in sys.argv[1:] if a in P] or list(P); faux = 0
    with ThreadPoolExecutor(3) as E:
        for n, f in [(n, E.submit(P[n])) for n in N]:
            try: f.result(); print(n, ": bon", flush=True)
            except Exception as e: faux = 1; print(n, ": RATÉ", type(e).__name__, str(e)[:700], flush=True)
    sys.exit(faux)

"""La page de l'île grecque (dist/grece, faite par python fabriquer.py) :   python tests/grece.py [libre course photos passage oubli menu mer doubler visibilite traits couchant] [3 : libre, dans ce morceau du décor seulement] [--soir : les mêmes, sur la page du couchant] [--images dossier]
    Les mêmes essais que la voie verte (tests/voie_verte.py), sur cette page-ci : rien entre la caméra et le cycliste, un vrai départ et une vraie arrivée sous l'arche du monastère, le décor qui change de morceau
    sans que rien ne se voie, l'accueil ; et ce qui n'est qu'à l'île : les barques, leurs reflets et la mer se dessinent sans erreur, jamais rien sous l'eau"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent; sys.path[:0] = [str(ICI), str(ICI.parent / "outils")]
import voie_verte as VV
from essai import ouvrir, pas_a_pas

SOIR = next(("-" + h for h in ("soir", "nuit") if "--" + h in sys.argv), ""); PAGE = VV.PAGE = ICI.parent / ("dist/grece" + SOIR); C = VV.CIRCUIT = json.loads((ICI.parent / f"niveau-grece{SOIR}/circuit.json").read_text(encoding="utf-8")); VV.FIN, VV.FENETRES = C["arrivee"] + 24, C["morceaux"]["fenetres"]
VV.SUITE = [(s, min(e, VV.FIN), k) for (s, k), e in zip(C["morceaux"]["suite"][:-1], [q[0] for q in C["morceaux"]["suite"][1:-1]] + [VV.FIN])]
VV.LIBRE = VV.LIBRE.replace("[MATIERES.troncs, MATIERES.dessins, MATIERES.grilles]", "[MATIERES.troncs, MATIERES.dessins, MATIERES.grilles, MATIERES.blanc]"); assert "MATIERES.blanc" in VV.LIBRE
VV.image = lambda p, nom: "--images" in sys.argv and p.screenshot(path=str(Path(sys.argv[sys.argv.index("--images") + 1]) / f"grece-{nom}.png"))
VV.PAREIL = .25   # sa falaise a des triangles un peu différents d'un morceau à l'autre : des lignes d'un point de large au bord des ombres, jamais une surface
libre, passage, oubli = VV.libre, VV.passage, VV.oubli
PIRE_TRAIT, MOYEN_TRAIT = 20000, 950   # essai « traits » ; avant la correction du 25/12 : 72 000 et 5 100 ; les pires qui restent sont de vrais encadrements blancs sur une façade rose, vus de biais


def course():
    """un vrai départ avec un faux home trainer : le chrono part au premier coup de pédale, sur le quai ; le bandeau est sous l'arche ; en le passant, la balade finit toute seule"""
    with ouvrir("leger=1&faux_trainer=200", dossier=PAGE, reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/seance": {"ok": True}}) as (p, s):
        assert p.evaluate("CLE_CIRCUIT === 'velo_grece_' + LONG + 'm_' + empreinteTrace() && COL.m === M_ARRIVEE && M_ARRIVEE < LONG"), "circuit.json ne correspond pas à la route"
        p.wait_for_function("BT.appareil", timeout=15000); p.evaluate("() => { commencer('vraie'); window.__d = null; const f = passerLaLigne; passerLaLigne = () => { f(); __d = {t: S.t, t0: S.tourT0, dist: S.dist, lieu: lieuEn(S.s)}; }; }")
        p.wait_for_function("__d", timeout=30000); d = p.evaluate("__d"); print("course, départ |", json.dumps(d, ensure_ascii=False), flush=True); assert d["dist"] < 2 and d["t0"] == 0 and d["t"] < 4 and "port" in d["lieu"], "le chrono part au premier coup de pédale, sur le quai"
        p.wait_for_function("S.vL * 3.6 > 8", timeout=30000); VV.image(p, "course"); a = p.evaluate("({v: S.vL * 3.6, bande: ARRIVER.bande.visible, reste: $('pReste').textContent, chrono: $('vTour').textContent})")
        p.evaluate("()=>{S.s=M_ARRIVEE-30;S.tourT0=S.t-901.3;M.y=CAM.y=null}"); p.wait_for_timeout(1800); VV.image(p, "bandeau"); w = p.evaluate("({bande: ARRIVER.bande.visible, vue: ARRIVER.vue.value})")
        p.wait_for_function("ARRIVER.t >= 0", timeout=30000); p.evaluate("()=>{window.__fin=[0,9];setInterval(()=>{if(!S.pause)__fin=[S.s-M_ARRIVEE,S.v2]},50)}"); p.wait_for_timeout(900); VV.image(p, "arrivee"); e = p.evaluate("document.body.innerText.includes('ARRIVÉE')")
        p.wait_for_selector("#panneau .arrivee", timeout=9000); p.wait_for_function("document.querySelectorAll('.arrivee canvas').length > 0 && document.querySelectorAll('.arrivee canvas:not(.la)').length === 0 && MORCEAU.pour === null", timeout=80000); p.wait_for_timeout(600); VV.image(p, "fin")
        b = p.evaluate("({fin: __fin, record, tours: S.tours, cles: Object.keys(localStorage).filter(k => k.includes('velo_grece')), erreurs: __erreurs})"); print("course |", json.dumps([a, w, e, b], ensure_ascii=False)[:900], flush=True)
        assert a["v"] > 8 and not a["bande"] and ("avant l'arrivée" in a["reste"] or "Sommet" in a["reste"]) and w["bande"] and w["vue"] > .9 and e, "en route, puis le bandeau"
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


TRAITS = """L => L.map(m => { renderer.render = () => {}; __b.pose(m, 24); renderer.render = __vrai; BLOCS.vue = BLOCS.vueCartes = null; const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height;
  const lire = v => { MATIERES.lisseBlanc.visible = v; dessiner(); const A = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A); return A; }, A = lire(true), B = lire(false); MATIERES.lisseBlanc.visible = true; let n = 0;
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const i = (y * W + x) * 4, d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); if (d < 9) continue; let uni = true;
    for (let c = 0; c < 3 && uni; c++) { let lo = 255, hi = 0; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) { const q = B[i + c + (v * W + u) * 4]; lo = Math.min(lo, q); hi = Math.max(hi, q); } uni = hi - lo < (NUIT ? 7 : 14); }
    if (uni) n += d; }
  return [n, m]; })"""


def traits():
    """le lissage du bord des murs ne pose jamais un trait au milieu d'une surface unie : la même vue avec et sans lui (points touchés là où tout est uni autour, fois leur écart de couleur). La nuit, tout est deux fois moins contrasté : « uni » demande deux fois plus près"""
    def voir(suite):
        s0, s1, k = suite
        with ouvrir(f"leger=0&diag=1&s={s0 + 20}&vent=0&cable=0&adversaires=0&morceaux={k}", dossier=PAGE, taille=(1920, 1080)) as (p, _):
            p.evaluate("MORCEAU.suivant"); pas_a_pas(p); p.evaluate("() => { window.__vrai = renderer.render; }"); L = list(range(s0 + 20, s1, 45)); return [r for i in range(0, len(L), 6) for r in p.evaluate(TRAITS, L[i:i + 6])]
    with ThreadPoolExecutor(3) as E: R = sorted((r for L in E.map(voir, VV.SUITE) for r in L), reverse=True)
    print("traits |", len(R), "vues ; en tout", sum(n for n, _ in R), "; les pires (écart, mètre) :", R[:5], flush=True); assert R[0][0] < PIRE_TRAIT and sum(n for n, _ in R) / len(R) < MOYEN_TRAIT, "des traits fins sur des murs unis"


def mer():
    """les barques, leurs reflets, l'eau : tout se dessine ; les barques bougent, et rien ne dépasse sous la mer"""
    with ouvrir("leger=1&diag=1&vent=0&cable=0&morceaux=0", dossier=PAGE, taille=(1290, 726)) as (p, _):
        p.evaluate("MORCEAU.suivant"); pas_a_pas(p); r = p.evaluate("""() => { __b.pose(20, 24); dessiner(); const gl = renderer.getContext(), W = renderer.domElement.width, H = renderer.domElement.height, lire = t => { T = t; dessiner(); const P = new Uint8Array(4 * W * H); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, P); return P; };
          const A = lire(1), B = lire(2.6); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) > 30) n++; const M = [...new Set(BLOCS.liste.map(b => Object.keys(MATIERES).find(k => MATIERES[k] === b.material)))]; let bas = 9; scene.traverse(o => { if (o.material === MATIERES.barques) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) bas = Math.min(bas, a.getY(i)); } });
          return {bouge: +(n / A.length * 400).toFixed(2), matieres: M, bas: +bas.toFixed(3), rates: renderer.info.programs.filter(q => q.diagnostics && !q.diagnostics.runnable).length, erreurs: __erreurs}; }"""); print("mer |", json.dumps(r), flush=True)
        assert r["bouge"] > .3 and "barques" in r["matieres"] and "reflet" in r["matieres"] and not r["rates"] and not r["erreurs"]



def couchant():
    """au menu, trois images : l'après-midi, le couchant, la nuit ; de l'une à l'autre et retour, avec les réglages de l'adresse et les mêmes records ; de là, le petit col et retour. Le soleil du soir est rond et se voit, la lune aussi, et les étoiles"""
    pret = "typeof MENU !== 'undefined' && MENU.ouvert && CHANTIER.pret && COUREUR.etat === 'pret'"; fini = lambda p, d: (p.wait_for_function(f"location.pathname === '/{d}/' && {pret}"), p.wait_for_timeout(300))
    lu = "() => ({soir: SOIR, nuit: NUIT, id: COL.id, cle: CLE_CIRCUIT, record: +record || 0, q: location.search, choisies: [...document.querySelectorAll('#mbHeures [aria-checked=true]')].map(b => b.innerText.trim()), noms: [...document.querySelectorAll('#mbHeures button')].map(b => b.innerText.trim()), circuit: document.querySelector('#mbCircuits [aria-checked=true]').innerText.trim(), erreurs: __erreurs, hist: history.length})"
    with ouvrir("leger=1&machine=velo", dossier=ICI.parent / "dist", tactile=True) as (p, _):
        p.wait_for_function(pret); p.locator("[data-circuit=grece]").tap(); fini(p, "grece"); a = p.evaluate(lu); p.evaluate("localStorage.setItem(CLE_RECORD, '1234')"); VV.image(p, "menu-jour")
        images = p.evaluate("Promise.all([...document.querySelectorAll('#mbHeures i')].map(i => fetch(getComputedStyle(i).backgroundImage.slice(5, -2)).then(r => r.ok)))")
        p.locator("[data-heure=grece-soir]").tap(); fini(p, "grece-soir"); b = p.evaluate(lu); VV.image(p, "menu-soir"); fond = p.evaluate("fetch(imageBulle()).then(r => r.ok)"); soleil = p.evaluate("CIEL.astre.visible && !CIEL.eclat.visible")
        p.locator("[data-heure=grece-nuit]").tap(); fini(p, "grece-nuit"); e = p.evaluate(lu); VV.image(p, "menu-nuit"); fond &= p.evaluate("fetch(imageBulle()).then(r => r.ok)"); soleil &= p.evaluate("CIEL.astre.visible && CIEL.etoiles.visible && !CIEL.eclat.visible")
        p.locator("[data-heure=grece]").tap(); fini(p, "grece"); c = p.evaluate(lu); p.locator("[data-heure=grece-soir]").tap(); fini(p, "grece-soir"); p.locator("[data-circuit=velo-col]").tap(); p.wait_for_function(f"typeof COL !== 'undefined' && COL.id === 'velo-col' && {pret}"); d = p.evaluate("[location.pathname, location.search, __erreurs.length]")
    print("couchant |", json.dumps([a, b, e, c, d, images, fond, soleil], ensure_ascii=False), flush=True)
    assert a["choisies"] == c["choisies"] == ["Après-midi"] and b["choisies"] == ["Couchant"] and e["choisies"] == ["Nuit étoilée"] and not a["soir"] | a["nuit"] | e["soir"] and b["soir"] and e["nuit"] and len(images) == 3 and all(images) and fond and soleil and d == ["/", "?leger=1&machine=velo", 0]
    assert a["cle"] == b["cle"] == e["cle"] == c["cle"] and b["record"] == e["record"] == c["record"] == 1234 and a["q"] == b["q"] == c["q"] == "?leger=1&machine=velo" and a["hist"] == b["hist"] == c["hist"] and b["circuit"] == "L'île grecque" and not a["erreurs"] + b["erreurs"] + e["erreurs"] + c["erreurs"]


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
    P = {f.__name__: f for f in (libre, course, photos, passage, oubli, menu, mer, doubler, visibilite, traits, couchant)}; N = [a for a in sys.argv[1:] if a in P] or list(P); faux = 0
    with ThreadPoolExecutor(3) as E:
        for n, f in [(n, E.submit(P[n])) for n in N]:
            try: f.result(); print(n, ": bon", flush=True)
            except Exception as e: faux = 1; print(n, ": RATÉ", type(e).__name__, str(e)[:700], flush=True)
    sys.exit(faux)

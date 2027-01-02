"""La page d'essai de la voie verte (dist/voie-verte, faite par python fabriquer.py) :   python tests/voie_verte.py [libre course photos passage oubli menu choix] [3 : libre, dans ce morceau du décor seulement] [--images dossier]
    libre    toute la balade, tous les 3 m : rien (tronc, mur, branche, feuillage) ne passe entre la caméra et le cycliste, ni à moins de 40 cm de la caméra ; la route ne saute nulle part ; pas plus de 200 000 triangles
    course   un vrai départ avec un faux home trainer : le chrono part au premier coup de pédale, devant la grille du club ; le bandeau à damier est au portail, et en le passant la balade finit toute seule : le vélo s'arrête, le record s'écrit sous sa propre clé, jamais sous celle du petit col
    passage  là où le décor change de morceau : la même image avec les deux morceaux
    oubli    on ne garde en mémoire que le morceau où l'on roule et le suivant ; ce qui est oublié revient entier
    menu     l'accueil : son nom, sa longueur, son image, la mention d'OpenStreetMap"""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent; sys.path.insert(0, str(ICI.parent / "outils"))
from essai import ouvrir, pas_a_pas

PAGE = ICI.parent / "dist/voie-verte"
def image(p, nom): "--images" in sys.argv and p.screenshot(path=str(Path(sys.argv[sys.argv.index("--images") + 1]) / f"voie-{nom}.png"))

CIRCUIT = json.loads((ICI.parent / "niveau-voie-verte/circuit.json").read_text(encoding="utf-8")); FIN, FENETRES, SUITE = CIRCUIT["arrivee"] + 24, CIRCUIT["morceaux"]["fenetres"], CIRCUIT["morceaux"]["suite"][:-1]; SUITE = [(s, e, k) for (s, k), e in zip(SUITE, [s for s, _ in SUITE[1:]] + [FIN])]   # de quel mètre à quel mètre, dans quel morceau
LIBRE = """async trajets => {   // les bouts du tour à parcourir, en mètres
  const P = [], pris = new Set(), v = new THREE.Vector3(), lire = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];   // tout ce qui est dur, en points espacés de 20 cm au plus, rangés par cases de 1 m
  const cases = new Map(), poser = (x, y, z) => { const k = Math.floor(x) + "," + Math.floor(z); (cases.get(k) || cases.set(k, []).get(k)).push(x, y, z); };
  const route = new Set(); for (const [de, a] of trajets) for (let s = de; s < a; s++) { const a = at(s); for (let i = -9; i <= 9; i++) for (let j = -9; j <= 9; j++) route.add((Math.floor(a.x) + i) + "," + (Math.floor(a.z) + j)); }
  scene.traverse(o => { if (o.name !== "decor" || ![MATIERES.troncs, MATIERES.dessins, MATIERES.grilles].includes(o.material)) return; const g = o.geometry, a = g.attributes.position, I = g.index.array;
    for (let t = 0; t < I.length; t += 3) { const [A, B, C] = [0, 1, 2].map(k => lire(a, I[t + k])); if (!route.has(Math.floor((A[0] + B[0] + C[0]) / 3) + "," + Math.floor((A[2] + B[2] + C[2]) / 3))) continue;
      const n = Math.min(40, Math.ceil(Math.max(Math.hypot(...A.map((q, k) => q - B[k])), Math.hypot(...A.map((q, k) => q - C[k])), Math.hypot(...B.map((q, k) => q - C[k]))) / .2)); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, w = j / n; poser(...A.map((q, k) => q + (B[k] - q) * u + (C[k] - q) * w)); } } });
  const feuilles = []; for (const {mailles} of Object.values(MORCEAU.L)) for (const M of mailles || []) if (M.material === MATIERES.jfeuilles) { const {position: P, aCoin: C} = M.geometry.attributes;   // un bouquet : son milieu, ses quatre coins (voie_vert.py)
    for (let i = 0; i < P.count; i += 4) if (route.has(Math.floor(P.getX(i)) + "," + Math.floor(P.getZ(i)))) { let lo = 1e9, hi = -1e9, l = 0; for (let k = 0; k < 4; k++) { const x = C.getX(i + k) / 32767 * 12, y = C.getY(i + k) / 32767 * 12; lo = Math.min(lo, y); hi = Math.max(hi, y); l = Math.max(l, Math.abs(x)); } feuilles.push([P.getX(i), P.getZ(i), P.getY(i) + lo, P.getY(i) + hi, l]); } }
  if (!feuilles.length) throw "aucun feuillage près du chemin : l'essai ne regarde rien";
  const vrai = renderer.render, rien = () => {};   // 25 images pour que la caméra se pose, la dernière seule est dessinée
  const durs = [], doux = []; let tri = 0, ou = 0, saut = 0;
  for (const [de, a] of trajets) for (let s = de; s < a; s += 3) { renderer.render = rien; __b.pose(s, 24); renderer.render = vrai; S.s = s; __b.image(); const T = renderer.info.render.triangles; if (T > tri) { tri = T; ou = s; } const c = camera.position, a = COUREUR.g.position, b = [a.x - c.x, a.y + 1.1 - c.y, a.z - c.z]; let d = 9;
    for (let q = 0; q <= 1; q += .04) { const x = c.x + b[0] * q, y = c.y + b[1] * q, z = c.z + b[2] * q; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const L = cases.get((Math.floor(x) + i) + "," + (Math.floor(z) + j)) || []; for (let k = 0; k < L.length; k += 3) { const e = Math.hypot(L[k] - x, L[k + 1] - y, L[k + 2] - z); if (e < d) d = e; } } }
    if (d < .4) durs.push([s, +d.toFixed(2)]);
    for (const [x, z, lo, hi, l] of feuilles) { if (l > .25 && c.y > lo - .1 && c.y < hi && Math.hypot(x - c.x, z - c.z) < l * .75) doux.push([s, +l.toFixed(1), +(c.y - lo).toFixed(2)]); } }
  for (let s = -15; s < M_ARRIVEE + 24; s += .25) { const a = at(s), b = at(s + .25); saut = Math.max(saut, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); }
  return {durs, doux, tri, ou, saut: +saut.toFixed(3), erreurs: __erreurs}; }"""


def libre():
    def part(k):
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&morceaux={k}", dossier=PAGE, taille=(1290, 726)) as (p, _): p.evaluate("MORCEAU.suivant"); pas_a_pas(p); return p.evaluate(LIBRE, [[s, e] for s, e, q in SUITE if q == k])
    quoi = [int(a) for a in sys.argv[1:] if a.isdigit()] or range(len(FENETRES))
    with ThreadPoolExecutor(2) as E:   # un morceau du décor par page, deux pages à la fois : la mémoire de ce PC
        for k, r in zip(quoi, E.map(part, quoi)): controler(k, r)


def controler(k, r):
    print("libre, morceau", k, "|", json.dumps(r)[:900], flush=True)
    assert not r["durs"] and not r["doux"] and r["saut"] < .3 and not r["erreurs"] and r["tri"] < 200000


PAREIL = .15   # la part de l'image, en pour cent, qui peut changer au passage d'un morceau à l'autre
def passage():
    with ouvrir("leger=1&diag=1&vent=0&cable=0&morceaux=1", dossier=PAGE, taille=(1290, 726)) as (p, _):
        p.evaluate("MORCEAU.suivant"); un, deux = p.evaluate("""() => { const L = performance.getEntriesByType("resource"), de = r => L.filter(e => r.test(e.name)); return [de(/\\/(monde\\.gz|chemins\\.webp|feuilles\\.webp)/).map(e => Math.round(e.responseEnd)), de(/\\/(monde|chemins)-1\\./).map(e => Math.round(e.startTime))]; }""")
        print("lecture |", un, deux, flush=True); assert len(un) == 3 and len(deux) == 2 and min(deux) > max(un), "le second morceau ne se lit qu'une fois le premier arrivé en entier"
    def deux_a_deux(k):   # le passage du morceau k au suivant
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&morceaux={k},{k + 1}", dossier=PAGE, taille=(1290, 726)) as (p, _):
            p.evaluate("MORCEAU.suivant"); pas_a_pas(p); return p.evaluate("""paire => { const gl = renderer.getContext(), voulu = MORCEAU.voulu, R = [], lire = () => { dessiner(); const P = new Uint8Array(4 * __b.W * __b.H); gl.readPixels(0, 0, __b.W, __b.H, gl.RGBA, gl.UNSIGNED_BYTE, P); return P; };
              for (const [r, [s, k]] of MORCEAUX.suite.slice(0, -1).entries()) if (r && paire.includes(k) && paire.includes(MORCEAUX.suite[r - 1][1])) for (const e of [-4, 4]) { __b.pose(s + e, 12); const A = [k, MORCEAUX.suite[r - 1][1]].map(i => { MORCEAU.voulu = () => i; const P = lire(); return [P, MORCEAU.ici, BLOCS.bout]; }); let n = 0, m = 0; for (let i = 0; i < A[0][0].length; i++) { const d = Math.abs(A[0][0][i] - A[1][0][i]); if (d > 24) n++; if (d > m) m = d; } R.push([s + e, A[0][1], A[1][1], A[0][2], A[1][2], +(n / A[0][0].length * 100).toFixed(3), m]); }
              MORCEAU.voulu = voulu; return {R, erreurs: __erreurs}; }""", [k, k + 1])
    with ThreadPoolExecutor(2) as E:
        for R in E.map(deux_a_deux, range(len(FENETRES) - 1)): print("passage |", json.dumps(R), flush=True); assert len(R["R"]) == 2 and not R["erreurs"] and all(a != b and x >= 0 and y >= 0 and n < PAREIL for _, a, b, x, y, n, _ in R["R"]), "les deux morceaux ne montrent pas la même chose"


def oubli():
    """en roulant pour de vrai, on ne garde que le morceau d'ici et le suivant ; deux tours de suite ne laissent rien traîner ; le premier morceau, oublié puis relu, montre la même image que son voisin"""
    with ouvrir("leger=1&diag=1&vent=0&cable=0&morceaux=0", dossier=PAGE, taille=(1290, 726)) as (p, _):
        R = p.evaluate("""async () => { await new Promise(quandMonde); await MORCEAU.suivant; MORCEAU.tous = false; MORCEAU.toujours = []; const L = [], dort = ms => new Promise(r => setTimeout(r, ms)), etat = () => Object.keys(MORCEAU.L).filter(k => MORCEAU.L[k].pret).join("+");
          const voir = async s => { S.s = s; MORCEAU.rang = -1; choisirMorceau(); for (let i = 0; i < 800; i++) { await dort(25); S.s = s; choisirMorceau(); if (!MORCEAU.travail && MORCEAU.ici === MORCEAU.voulu(s)) break; } return [Math.round(s), MORCEAU.ici, etat(), scene.children.filter(o => o.name === "decor").length, renderer.info.memory.geometries, renderer.info.memory.textures]; };
          const lieux = [60, ...MORCEAUX.suite.slice(1, -1).map(([s]) => s + 5)]; for (let t = 0; t < 2; t++) for (const s of lieux) L.push([...await voir(s), MORCEAU.voulu(s), MORCEAU.utiles(s).sort().join("+")]); L.push([...await voir(60), 0, MORCEAU.utiles(60).sort().join("+")]); return {L, tour: lieux.length}; }"""); pas_a_pas(p)
        R["ecart"], R["erreurs"] = p.evaluate("""() => { const gl = renderer.getContext(), voulu = MORCEAU.voulu, s = MORCEAUX.suite[1][0], lire = k => { MORCEAU.voulu = () => k; dessiner(); const P = new Uint8Array(4 * __b.W * __b.H); gl.readPixels(0, 0, __b.W, __b.H, gl.RGBA, gl.UNSIGNED_BYTE, P); return P; }; __b.pose(s + 4, 12); const [A, B] = [lire(0), lire(1)]; MORCEAU.voulu = voulu;
          let n = 0; for (let i = 0; i < A.length; i++) if (Math.abs(A[i] - B[i]) > 24) n++; return [+(n / A.length * 100).toFixed(3), __erreurs]; }"""); print("oubli |", json.dumps(R), flush=True)
        assert not R["erreurs"] and all(l[1] == l[6] and l[2] == l[7] for l in R["L"]) and R["L"][-1][3:6] == R["L"][R["tour"]][3:6] and R["ecart"] < .15, "un morceau manque, ou n'a pas été oublié"


def course():
    with ouvrir("leger=1&faux_trainer=200", dossier=PAGE, reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/seance": {"ok": True}}) as (p, s):
        assert p.evaluate("CLE_CIRCUIT === 'velo_voie-verte_' + LONG + 'm_' + empreinteTrace() && COL.m === M_ARRIVEE && M_ARRIVEE < LONG"), "circuit.json ne correspond pas à la route"
        p.wait_for_function("BT.appareil", timeout=15000); p.evaluate("() => { commencer('vraie'); window.__d = null; const f = passerLaLigne; passerLaLigne = () => { f(); __d = {t: S.t, t0: S.tourT0, dist: S.dist, lieu: lieuEn(S.s)}; }; }"); d = p.wait_for_function("__d", timeout=60000).json_value(); image(p, "depart"); print("départ |", json.dumps(d, ensure_ascii=False), flush=True)
        assert d["dist"] < 2 and d["t0"] == 0 and d["t"] < 4 and "club" in d["lieu"], "le chrono part au premier coup de pédale, devant la grille"
        p.evaluate("$('pBilan').click()"); p.wait_for_timeout(9000); image(p, "course"); a = p.evaluate("({v: S.vL * 3.6, s: S.s, tour: S.tour, bande: ARRIVER.bande.visible, reste: $('pReste').textContent, chrono: $('vTour').textContent, adv: PELOTON.L.length})")
        p.evaluate("() => { window.__pr = () => { const q = renderer.properties.get(ARRIVER.bande.material); return q.currentProgram || q.program; }; window.__avant = __pr(); }")
        p.evaluate("()=>{S.s=M_ARRIVEE-30;S.tourT0=S.t-1501.3;M.y=CAM.y=null}"); p.wait_for_timeout(1800); image(p, "bandeau"); w = p.evaluate("({pret: !!__avant && __avant === __pr(), bande: ARRIVER.bande.visible, vue: ARRIVER.vue.value, s: S.s - M_ARRIVEE})")
        p.wait_for_function("ARRIVER.t >= 0", timeout=30000); p.evaluate("()=>{window.__fin=[0,9];setInterval(()=>{if(!S.pause)__fin=[S.s-M_ARRIVEE,S.v2]},50)}"); p.wait_for_timeout(900); image(p, "arrivee"); e = p.evaluate("({t: S.t, annonce: $('annonce').textContent, v: S.v2})"); p.wait_for_function("S.pause", timeout=15000); f = p.evaluate("({t: S.t, v: __fin[1], s: __fin[0]})")
        p.wait_for_selector("#panneau .arrivee", timeout=8000); p.wait_for_function("document.querySelectorAll('.arrivee canvas').length > 0 && document.querySelectorAll('.arrivee canvas:not(.la)').length === 0 && MORCEAU.pour === null", timeout=60000); image(p, "resume"); b = p.evaluate("({cases: [...document.querySelectorAll('.a-cases figcaption')].map(e => e.innerText), record, tours: S.tours, texte: $('panneau').innerText, cles: Object.keys(localStorage).filter(k => /_record$/.test(k)), fantome: JSON.parse(localStorage.getItem(CLE_FANTOME)).pts.slice(-2), erreurs: __erreurs})"); print("course |", json.dumps([a, w, e, f, b], ensure_ascii=False), flush=True)
        assert a["v"] > 8 and a["adv"] == 0 and a["tour"] == 1 and not a["bande"] and "avant l'arrivée" in a["reste"] and "Chrono" in a["chrono"] and w["bande"] and w["pret"] and w["vue"] > .9, "en route ; le bandeau est préparé d'avance"
        assert "ARRIVÉE" in e["annonce"] and e["v"] > 0 and f["t"] == e["t"] and abs(f["v"]) < .1 and 0 < f["s"] < 26, "le portail arrête le chrono, puis le vélo"
        assert 1500 < b["record"] < 1520 and len(b["tours"]) == 1 and len(b["cles"]) == 1 and "voie-verte" in b["cles"][0] and b["fantome"][1] == p.evaluate("M_ARRIVEE") and not b["erreurs"]
        assert p.evaluate("getComputedStyle($('fReprendre')).display") == "none", "après l'arrivée, on ne reprend pas"



def photos():
    """la fin en trois images : chacune se fait avec le décor de l'endroit, même oublié depuis longtemps ; ensuite tout revient comme avant, et l'on peut repartir au milieu d'une photo"""
    with ouvrir("leger=1&vent=0&cable=0", dossier=PAGE) as (p, _):
        p.evaluate("""() => { commencer('essai'); demarrerChrono(); S.s = 1200; M.y = CAM.y = null; }"""); p.wait_for_timeout(2500); p.evaluate("""() => { mettrePause(); S.t = 900; S.dist = 5000;
          const c = (s, plan, sorte, dit) => ({s, v: 8, t: s, plan, sorte, dit, detail: "essai", score: 50}); ouvrirArrivee(bilanDe(), {titre: "Trois images", boutons: '<button id="fReprendre">Reprendre</button>', L: [c(2470, "seul", "puissance", "Le viaduc"), c(5300, "vitesse", "vitesse", "Au bord de l'Allier"), c(M_ARRIVEE + 1, "record", "record", "Le portail")]}); $("fReprendre").onclick = reprendre; }""")
        t = p.evaluate("performance.now()"); p.wait_for_function("document.querySelectorAll('.arrivee canvas.la').length === 3 && MORCEAU.pour === null", timeout=80000); d = p.evaluate("performance.now()") - t; image(p, "photos")
        c = p.evaluate("""() => [...document.querySelectorAll('.arrivee canvas')].map(t => { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(t, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data, n = new Set(); for (let i = 0; i < d.length; i += 4) n.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); return n.size; })""")
        p.wait_for_function("!MORCEAU.travail", timeout=30000); e = p.evaluate("({ici: MORCEAU.ici, voulu: MORCEAU.voulu(S.s), gardes: Object.keys(MORCEAU.L).join('+'), s: S.s, bande: ARRIVER.bande.visible})")
        p.evaluate("() => { const c = {s: 4500, v: 8, t: 1, plan: 'seul', sorte: 'vitesse', dit: 'x', detail: 'x', score: 1}; ouvrirArrivee(bilanDe(), {titre: 'x', boutons: '', L: [c]}); }"); p.wait_for_timeout(250); a = p.evaluate("MORCEAU.pour"); p.evaluate("reprendre()"); p.wait_for_timeout(300); b = p.evaluate("MORCEAU.pour"); p.wait_for_function("!MORCEAU.travail", timeout=60000); p.wait_for_timeout(500); p.wait_for_function("!MORCEAU.travail", timeout=60000)
        f = p.evaluate("({ici: MORCEAU.ici, gardes: Object.keys(MORCEAU.L).join('+'), utiles: [...new Set([0, ...MORCEAU.utiles(S.s)])].sort().join('+'), erreurs: __erreurs})"); print("photos |", json.dumps([round(d), c, e, a, b, f], ensure_ascii=False), flush=True)
        assert min(c) > 25 and e["ici"] == e["voulu"] == 0 and 1190 < e["s"] < 1260 and not e["bande"] and a == 4500 and b is None and f["ici"] == 0 and f["gardes"] == f["utiles"] and not f["erreurs"]


def menu():
    with ouvrir("leger=1", dossier=PAGE) as (p, s):
        p.wait_for_timeout(2500); image(p, "menu"); t = p.evaluate("document.querySelector('#menu').innerText"); r = p.evaluate("fetch(imageBulle()).then(r => r.ok)"); print("menu |", " / ".join(t.split("\n"))[:400], flush=True)
        assert "La voie verte" in t and "seul sens" in t and "tour" not in t.lower().replace("autour", "") and "OpenStreetMap" in t and "col" not in t.lower().replace("le petit col", "", 1) and r and not p.evaluate("__erreurs.length")


def choix():
    """les vignettes du menu : du petit col à la voie verte, au Japon, à l'île grecque et retour, avec les réglages de l'adresse ; chaque sortie a l'image et le nom de son circuit"""
    from datetime import date
    jour = date.today().isoformat(); velo = {"jours": [[jour, 1500, 9600, 80]], "dernieres": [[jour + "T18:00:00", "route", "Pathetico", 1000, 7389, 14, "voie-verte"], [jour + "T17:00:00", "route", "Bulle", 400, 2250, 67, "velo-col"], [jour + "T09:00:00", "route", "Bulle", 700, 5203, 86, "japon"]]}
    lu = "() => ({id: COL.id, q: location.search, chemin: location.pathname, choisi: [...document.querySelectorAll('#mbCircuits [aria-checked=true]')].map(b => b.innerText.trim()), noms: [...document.querySelectorAll('.mb-s span')].map(e => e.textContent), erreurs: __erreurs, hist: history.length})"
    pret = "typeof MENU !== 'undefined' && MENU.ouvert && CHANTIER.pret && COUREUR.etat === 'pret' && document.querySelectorAll('.mb-s').length === 3"
    with ouvrir("leger=1&machine=velo", dossier=ICI.parent / "dist", reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/velo": velo}, tactile=True) as (p, s):
        p.wait_for_function(pret); a = p.evaluate(lu); image(p, "choix-col"); p.locator("[data-circuit=velo-col]").tap(); p.wait_for_timeout(300); assert p.evaluate("COL.id") == "velo-col"
        p.locator("[data-circuit=voie-verte]").tap(); p.wait_for_function("typeof COL !== 'undefined' && COL.id === 'voie-verte'"); p.wait_for_function(pret); b = p.evaluate(lu); image(p, "choix-voie")
        images = p.evaluate("Promise.all([...document.querySelectorAll('#mbCircuits i')].map(i => fetch(getComputedStyle(i).backgroundImage.slice(5, -2)).then(r => r.ok)))")
        p.locator("[data-circuit=japon]").tap(); p.wait_for_function("typeof COL !== 'undefined' && COL.id === 'japon'"); p.wait_for_function(pret); d = p.evaluate(lu); image(p, "choix-japon")
        p.locator("[data-circuit=grece]").tap(); p.wait_for_function("typeof COL !== 'undefined' && COL.id === 'grece'"); p.wait_for_function(pret); e = p.evaluate(lu); image(p, "choix-grece")
        p.locator("[data-circuit=velo-col]").tap(); p.wait_for_function("typeof COL !== 'undefined' && COL.id === 'velo-col'"); p.wait_for_function(pret); c = p.evaluate(lu); print("choix |", json.dumps([a, b, d, e, c, images], ensure_ascii=False), flush=True)
    assert a["choisi"] == c["choisi"] == ["Le petit col"] and b["choisi"] == ["La voie verte"] and d["choisi"] == ["Le Japon"] and e["choisi"] == ["L'île grecque"] and len(images) == 4 and all(images)
    assert b["q"] == c["q"] == d["q"] == e["q"] == "?leger=1&machine=velo" and b["chemin"] == "/voie-verte/" and d["chemin"] == "/japon/" and e["chemin"] == "/grece/" and c["chemin"] == "/" and a["hist"] == b["hist"] == c["hist"] == d["hist"] == e["hist"]
    assert a["noms"] == b["noms"] == d["noms"] == e["noms"] == ["La voie verte", "Le petit col", "Le Japon"] and not a["erreurs"] + b["erreurs"] + c["erreurs"] + d["erreurs"] + e["erreurs"]


if __name__ == "__main__":
    P = {f.__name__: f for f in (libre, course, photos, passage, oubli, menu, choix)}; N = [a for a in sys.argv[1:] if a in P] or list(P); faux = 0
    with ThreadPoolExecutor(3) as E:
        for n, f in [(n, E.submit(P[n])) for n in N]:
            try: f.result(); print(n, ": bon")
            except Exception as e: faux = 1; print(n, ": RATÉ", type(e).__name__, str(e)[:500])
    sys.exit(faux)

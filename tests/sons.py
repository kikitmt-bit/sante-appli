"""Les sons du jeu : python tests/sons.py [boucles melange silences rarete klaxon voie] [--ecoute dossier]   (~40 s ; rien : tout, plusieurs parties à la fois ; --ecoute : les sorties en .wav)

    boucles     chaque son se lit, chaque nom demandé par le code existe, aucune boucle n'a de couture
    melange     des sorties fabriquées par le vrai mélangeur (sonMaj), mesurées comme l'oreille entend : la route ne s'entend presque pas, des planches ou des pavés se remarquent, puis s'effacent
    rarete      deux heures de sortie, à chaque ambiance : combien d'oiseaux, combien de grillons
    silences    menu, pause, « Nature seule », « Coupé » : ce qui doit se taire se tait ; le nombre de boucles à la fois et le temps pris à chaque image
    klaxon      pas de pièce sur le guidon : pas de touche ; la touche, la lettre K, l'ami qui l'entend, un cycliste qui répond
    voie        la voie verte (dist/voie-verte) : ses sols au bon endroit, les planches et le belvédère se remarquent, le reste non"""
import base64, json, subprocess, sys, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / "outils"))
from essai import ouvrir

# le vrai mélangeur, dans un contexte qui fabrique le son d'avance, bien plus vite que le vrai temps ; faire(t) : ce qui se passe à la seconde t
ECOUTER = """window.ecouter = async (sec, faire) => {
  const R = 32000, c = new OfflineAudioContext(2, sec * R, R); if (!SON.table) { SON.lu = false; await sonLire(); } sonReveiller = () => {}; sonMonter(c); SON.actif = true; for (const n in SON.table) sonTampon(n);
  for (let k = 0; k < 400 && Object.keys(SON.table).some(n => !SON.tampons[n]); k++) await new Promise(f => setTimeout(f, 20)); const muets = Object.keys(SON.table).filter(n => !SON.tampons[n]); if (muets.length) throw new Error("illisibles : " + muets);
  Object.assign(SV, {sol: null, frais: 0, vLent: 0, braquet: 0, couine: 5, craque: 5, chaine: 5, grince: 0, roue: 0, danse: false, pedale: false, moi: new Map(), equipage: COUREUR.e}); Object.assign(NATURE, {dans: 2, derniers: [], grillons: null, chantent: 0}); SON.tic = 0; window.__max = 0;
  S.mode = "essai"; S.pause = false; S.t = 1; const pas = .125;
  for (let t = 0; t < sec; t += pas) c.suspend(t).then(() => { S.t += pas; const e = Object.assign({course: true, v: 0, pente: 0, libre: false, pedale: true}, faire(t)); S.s = (S.s + e.v * pas) % LONG; SON.dort = true; sonMaj(pas, e); __max = Math.max(__max, Object.keys(SON.L).length); c.resume(); });
  const b = await c.startRendering(), g = b.getChannelData(0), d = b.getChannelData(1), o = new Int16Array(g.length * 2); for (let i = 0; i < g.length; i++) { o[2 * i] = Math.max(-1, Math.min(1, g[i])) * 32767; o[2 * i + 1] = Math.max(-1, Math.min(1, d[i])) * 32767; }
  let s = ""; const u = new Uint8Array(o.buffer); for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); S.mode = null; return btoa(s); };
window.velo = q => { SV.p = sonDuVelo(Object.assign({}, equipementPuys(false).velo, q)); SV.equipage = COUREUR.e; };"""


def dire(nom, **k):
    print(nom, "|", json.dumps(k, ensure_ascii=False)[:1500], flush=True)


def lire(p, nom, sec, depart, faire):
    x = np.frombuffer(base64.b64decode(p.evaluate(f"async () => {{ BT.cadence = 75; BT.vu = 1e12; VENT.dit = 0; AMBIANCE.cle = 'jour'; PELOTON.L = []; {depart}; return await ecouter({sec}, t => {{ {faire} }}); }}")), "<i2").reshape(-1, 2) / 32768
    if "--ecoute" in sys.argv:
        d = Path(sys.argv[sys.argv.index("--ecoute") + 1]); d.mkdir(parents=True, exist_ok=True)
        with wave.open(str(d / f"sortie-{nom}.wav"), "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(32000); w.writeframes((x * 32767).astype("<i2").tobytes())
    return x


def force(x, a, b, bas=0, haut=16000):
    """la force entendue entre deux secondes (dB), entre deux hauteurs (Hz)"""
    y = x[int(a * 32000): int(b * 32000)].mean(1); X = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / 32000); return round(float(10 * np.log10(X[(f >= bas) & (f < haut)].sum() * 2 / len(y) ** 2 + 1e-12)), 1)


def oreille(x, a, b):
    """pareil, comme l'oreille l'entend (pondération A) : les graves comptent moins"""
    y = x[int(a * 32000): int(b * 32000)].mean(1); X = np.abs(np.fft.rfft(y)) ** 2; f = np.maximum(np.fft.rfftfreq(len(y), 1 / 32000), 1) ** 2
    A = (12194 ** 2 * f ** 2 / ((f + 20.6 ** 2) * np.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2))) ** 2 * 1.585; return round(float(10 * np.log10((X * A).sum() * 2 / len(y) ** 2 + 1e-12)), 1)


def page():
    return ouvrir("leger=1&diag=1&morceaux=0&adversaires=1", dossier=str(ICI.parent / "dist"), avant="")


def boucles():
    with page() as (p, s):
        p.evaluate(ECOUTER)
        manque = p.evaluate("""async () => { await sonLire(); const N = new Set(Object.keys(SON.table)), V = [], voir = n => N.has(n) || V.push(n), P = VeloPop.PIECES;
          Object.keys(SOLS).forEach(voir); Object.keys(FORCE).forEach(n => { if (!["libre", "vitesse", "souffle", "charrette"].includes(n)) voir(n); }); Object.keys(CHANTEURS).forEach(voir); for (const h in CHANTS) Object.keys(CHANTS[h]).forEach(n => { voir(n); if (!CHANTEURS[n]) V.push("force de " + n); }); Object.keys(KLAXONS).forEach(k => voir("k_" + k));
          for (const k in SONS_CIRCUITS) for (const [, n] of SONS_CIRCUITS[k].sols) if (!SOLS[n]) V.push("sol " + n);
          for (const x in P.extras.lieux) if (P.extras.lieux[x] === "guidon" && !(x in KLAXONS)) V.push("pas de bruit pour " + x);
          for (const cadre in P.cadre.choix) for (const finition of ["satine", "rouille"]) for (const roues in P.roues.choix) { const q = sonDuVelo({cadre, finition, roues}); voir(q.libre); voir(q.vitesse); } return V; }""")
        R = p.evaluate("""async () => { const R = {}, T = SON.table; await ecouter(1, () => ({})); for (const n in T) { const d = T[n][2]; if (!d) continue; const c = new OfflineAudioContext(1, 32000 * d * 2.2, 32000), s = c.createBufferSource(); s.buffer = SON.tampons[n]; s.loop = true; s.loopStart = SON_BORD; s.loopEnd = SON_BORD + d; s.connect(c.destination); s.start(0, SON_BORD);
          const x = (await c.startRendering()).getChannelData(0); let q = []; for (let i = 1; i < x.length; i++) q.push(Math.abs(x[i] - x[i - 1])); const j = Math.round(d * 32000), ici = Math.max(...q.slice(j - 60, j + 60)), autres = []; for (let k = 0; k < 400; k++) { const a = Math.floor(j * .1 + k / 400 * j * .8); autres.push(Math.max(...q.slice(a, a + 120))); } autres.sort((a, b) => a - b);
          R[n] = +(ici / autres[395]).toFixed(2); } return R; }""")   # la plus grande marche autour de la couture, face à celles du reste de la boucle
        dire("boucles", manque=manque, coutures=R); assert not manque and max(R.values()) < 1.6 and not p.evaluate("__erreurs.length"), (manque, R)


def melange():
    plat = "BT.braquet = t < 40 ? 6 : 7; const e = {v: Math.min(7, t * 1.5), pedale: true}; return e;"
    with page() as (p, s):
        p.evaluate(ECOUTER); R = {}
        x = lire(p, "plat", 80, "velo({}); S.s = 250", "NATURE.dans = 99; " + plat); R["plat"] = dict(debut=oreille(x, 5, 10), apres=oreille(x, 65, 75), clac=max(oreille(x, 39.9 + k / 40, 39.95 + k / 40) for k in range(16)), pointe=round(float(np.abs(x).max()), 2))
        a = R["plat"]; assert a["debut"] < -48 and -64 < a["apres"] < -52 and 2 < a["clac"] - a["apres"] < 12 and a["clac"] < -45 and a["pointe"] < .06, a   # la route et le clac d'une vitesse : on ne les entend presque pas
        x = lire(p, "vieux-clou", 80, "velo({cadre: 'clou', finition: 'rouille', roues: 'bois', selle: 'cuir'}); S.s = 250", "NATURE.dans = 99; BT.braquet = 6; const roue = t % 20 > 15; return {v: 6, pedale: !roue, libre: roue};"); R["vieux clou"] = dict(fort=max(oreille(x, t, t + 2) for t in range(4, 78, 2)), souvent=float(np.median([oreille(x, t, t + 2) for t in range(4, 78, 2)])), pointe=round(float(np.abs(x).max()), 2))
        a = R["vieux clou"]; assert a["souvent"] < -47 and a["fort"] < -37 and a["pointe"] < .2, a   # une heure de vieux vélo ne casse pas la tête
        marque = p.evaluate("Object.fromEntries(Object.entries(SOLS).map(([k, v]) => [k, !!v.marque]))")
        for sol, m in marque.items():
            x = lire(p, "sol-" + sol, 30, f"velo({{}}); S.s = 250; __sol0 = window.__sol0 || solEn; solEn = s => s < 310 ? 'lisse' : '{sol}'", "NATURE.dans = 99; return {v: 6};"); o = R[sol] = dict(avant=oreille(x, 5, 9.5), dessus=oreille(x, 10.3, 13), apres=oreille(x, 26, 30))
            assert (13 < o["dessus"] - o["avant"] < 26 and -42 < o["dessus"] < -32 and o["dessus"] - o["apres"] > 3) if m else o["dessus"] < -46, (sol, o)   # ce qui se remarque, et ce qui ne se remarque pas
        p.evaluate("solEn = __sol0")
        x = lire(p, "descente", 40, "velo({}); S.s = 1300", "NATURE.dans = 99; return {v: 12, pente: -.05, pedale: false, libre: true};"); R["descente"] = dict(debut=oreille(x, .3, 2), apres=oreille(x, 20, 40)); assert R["descente"]["apres"] < -46 and R["descente"]["debut"] < -36, R["descente"]
        x = lire(p, "tour", 200, "velo({}); S.s = LONG - 40", "BT.braquet = 6; const q = PISTE.PENTE[idx(S.s)], v = q > .03 ? 8 : q < -.03 ? 14 : 9; return {v, pente: q, pedale: q > -.03, libre: q <= -.03};"); T = [oreille(x, t, t + 1) for t in range(200)]; R["un tour"] = dict(souvent=float(np.median(T)), au_dessus_de_45=sum(t > -45 for t in T), fort=max(T), pointe=round(float(np.abs(x).max()), 2), boucles=p.evaluate("__max"))
        a = R["un tour"]; assert a["souvent"] < -48 and a["au_dessus_de_45"] < 25 and a["fort"] < -34 and a["pointe"] < .2 and a["boucles"] <= 7, a
        dire("melange", **R); assert not p.evaluate("__erreurs.length")


def silences():
    with page() as (p, s):
        p.evaluate(ECOUTER); R = {}
        for nom, avant, e in (("nature seule", "sonRegler('nature')", "{v: 6}"), ("discret", "sonRegler('discret')", "{v: 6}"), ("tout", "sonRegler('tout')", "{v: 6}"), ("pause", "", "{v: 0, course: false, pedale: false}")):
            R[nom] = force(lire(p, nom.replace(" ", "-"), 8, avant + "; velo({}); S.s = 250", f"NATURE.dans = 99; return {e};"), 1, 8)
        nuit = lire(p, "nuit", 60, "velo({}); S.s = 250", "AMBIANCE.cle = 'nuit'; return {v: 0, course: false, pedale: false};"); R["nuit, arrêté"] = force(nuit, 5, 60)
        vent = [force(lire(p, f"vent-{v}", 6, f"velo({{}}); S.s = 1300; VENT.dit = {v}", f"VENT.dit = {v}; NATURE.dans = 99; return {{v: 15, pedale: false, libre: true}};"), 2, 6, 60, 500) for v in (0, 60)]
        R["le vent, sans puis avec le ventilateur"] = vent
        assert R["nature seule"] < -70 and R["pause"] < -70 and 4 < R["tout"] - R["discret"] < 10 and R["nuit, arrêté"] < -50 and vent[0] - vent[1] > 4, R
        # le vrai jeu, le vrai contexte
        p.evaluate("()=>{sonRegler('tout');SON.ctx=null;SON.dort=false}");
        p.reload(); p.wait_for_function("CHANTIER.pret && COUREUR.etat === 'pret'"); p.mouse.click(3, 3); p.evaluate("commencer('essai')"); p.wait_for_function("SON.table && SON.ctx.state === 'running' && Object.keys(SON.L).length >= 0 && S.mode", timeout=30000)
        p.evaluate("""()=>{const f=sonMaj;window.__c=[];sonMaj=(dt,e)=>{S.v=6;S.vL=6;const t=performance.now();f(dt,e);__c.push(performance.now()-t)}}"""); p.wait_for_function("Object.values(SON.L).some(l => l.vol > .004) && __c.length > 40", timeout=30000)
        R["ms par image"] = p.evaluate("+(__c.reduce((a, b) => a + b, 0) / __c.length).toFixed(3)"); p.evaluate("()=>{ouvrirMenu()}"); p.wait_for_function("!Object.keys(SON.L).length", timeout=8000)   # le menu s'ouvre : tout s'arrête
        p.wait_for_function("SON.ctx.state === 'suspended' && SON.dort", timeout=14000); assert p.evaluate("sonUn('k_sonnette', .1) || !!SON.attend"); p.wait_for_function("SON.ctx.state === 'running'", timeout=4000)   # il dort, un son le réveille
        p.evaluate("sonRegler('0')"); p.wait_for_function("SON.ctx.state === 'suspended'"); assert p.evaluate("localStorage.getItem('riviere_son')") == "0"
        dire("silences", **R); assert R["ms par image"] < .5 and not p.evaluate("__erreurs.length"), R


def rarete():
    with page() as (p, s):
        R = p.evaluate("""() => { const R = {}, chants = []; let g = 0; SON.table = {}; dessiner = () => {}; sonTampon = n => SON.tampons[n] = {duration: 2}; sonUn = n => chants.push(n); sonBoucle = n => { if (n === "grillons") g += .125; }; S.mode = "essai";
          for (const h of Object.keys(CHANTS)) { AMBIANCE.cle = h; Object.assign(NATURE, {dans: 15, derniers: [], grillons: null, chantent: 0}); chants.length = g = 0; for (let t = 0; t < 7200; t += .125) { S.s = (t * 6) % LONG; sonNature(.125, {v: 6}); } R[h] = {chants_par_heure: chants.length / 2, grillons_s_par_heure: Math.round(g / 2)}; } S.mode = null; return R; }""")
        dire("rarete", **R); assert all(2 < o["chants_par_heure"] < 90 and o["grillons_s_par_heure"] < 240 for o in R.values()) and R["nuit"]["grillons_s_par_heure"] > 20 and not R["jour"]["grillons_s_par_heure"], R


def klaxon():
    with page() as (p, s):
        p.mouse.click(3, 3); p.evaluate("()=>{window.__joues=[];const f=sonUn;sonUn=(n,v,o)=>{__joues.push([n,+v.toFixed(2)]);return f(n,v,o)}}"); p.evaluate("commencer('essai')"); p.wait_for_function("S.mode && SON.table", timeout=30000); p.wait_for_timeout(500)
        assert not p.is_visible("#bKlaxon"); p.keyboard.press("k"); assert not p.evaluate("__joues.some(j => /^k_/.test(j[0]))")   # rien sur le guidon : ni touche, ni bruit
        R = {}
        for k in p.evaluate("Object.keys(KLAXONS)"):
            p.evaluate("k => {__joues.length=0;SV.p.klaxon=k;majKlaxon()}", k); p.wait_for_selector("#bKlaxon", state="visible"); p.click("#bKlaxon"); p.wait_for_timeout(300); p.keyboard.press("k"); p.wait_for_timeout(300); R[k] = p.evaluate("__joues.filter(j => /^k_/.test(j[0])).map(j => j[0])"); assert set(R[k]) == {"k_" + k} and len(R[k]) > 1, R
        coups = p.evaluate("S.dist"); p.click("#bKlaxon"); p.wait_for_timeout(200); assert p.evaluate("S.v") < 2.8 and p.evaluate("S.dist") - coups < 3   # klaxonner n'est pas pédaler
        r = p.evaluate("""async () => { __joues.length = 0; const signes = [], b = {d: 8, x: .2, hors: false, allure: {salue: 1}, corps: {saluer: c => signes.push(c)}}; PELOTON.voulu = true; hud = () => {}; const L = PELOTON.L; PELOTON.L = [b]; pelotonRouler = pelotonPoser = () => {}; KLAXON.t = 0; KLAXON.reponse = -1e9; const h = Math.random; Math.random = () => .1; klaxonner(); Math.random = h; await new Promise(f => setTimeout(f, 700)); PELOTON.L = [];
          const n = AMI.geste.n; AMI.route = true; AMI.L = {etat: "là", autre: {nom: "Tom", roule: true}, etatDe() {}, dire() {}}; KLAXON.t = 0; klaxonner(); const dit = {...AMI.geste}; const m = DUO.decoder(DUO.coder({s: 5, geste: dit}, 1, 1)); __joues.length = 0; AMI.tenue = JSON.stringify({velo: {extras: ["bidon", "canard"]}}); AMI.ecart = 12; AMI.lat = 0; klaxonAmi(); AMI.route = false; return {signes, plus: dit.n - n, recu: m.geste.nom, sien: __joues.map(j => j[0])}; }""")
        dire("klaxon", sons=R, erreurs=p.evaluate("__erreurs"), **r); assert r["signes"] and r["plus"] == 1 and r["recu"] == "klaxon" and r["sien"] == ["k_canard"] and not p.evaluate("__erreurs.length"), r


def voie():
    with ouvrir("leger=1&diag=1", dossier=str(ICI.parent / "dist/voie-verte"), avant="") as (p, s):
        p.evaluate(ECOUTER); R = {"sols": p.evaluate("[20, 1000, 2300, 3000, 3596, 4518, 5775, 6370, 7300].map(solEn).join(' ')")}
        assert R["sols"] == "gravier lisse grain terre bois bois terrasse lisse gravier" and p.evaluate("SONS_ICI.sols.every(([m], i, L) => !i || m > L[i - 1][0]) && SONS_ICI.sols[SONS_ICI.sols.length - 1][0] < M_ARRIVEE"), R
        for nom, s, a, b in (("passerelle", 4510, 0, 2), ("belvédère", 5752, 0, 5), ("allée du parc", 6924, 0, 4)):   # vingt secondes à 7 m/s avant d'y entrer
            x = lire(p, "voie-" + nom, 28, f"velo({{}}); S.s = {s - 140}", "NATURE.dans = 99; return {v: 7};"); o = R[nom] = dict(avant=oreille(x, 14, 19), dessus=max(oreille(x, 20.2 + a + k, 21.2 + a + k) for k in range(b - a))); assert 8 < o["dessus"] - o["avant"] < 26 and o["avant"] < -46 and o["dessus"] < -32, (nom, o)
        dire("voie", **R); assert not p.evaluate("__erreurs.length")


PARTIES = {f.__name__: f for f in (boucles, melange, silences, rarete, klaxon, voie)}
if __name__ == "__main__":
    noms = [a for a in sys.argv[1:] if a in PARTIES]
    if len(noms) == 1:
        PARTIES[noms[0]](); print(noms[0], ": tout va bien")
    else:
        import fabriquer; fabriquer.tout(ICI.parent / "dist"); suite = sys.argv[sys.argv.index("--ecoute"):] if "--ecoute" in sys.argv else []
        with ThreadPoolExecutor(4) as ex: R = list(ex.map(lambda n: (n, subprocess.run([sys.executable, __file__, n, *suite], capture_output=True, text=True, encoding="utf-8")), noms or PARTIES))
        for n, r in R: print(r.stdout.strip() if not r.returncode else f"{n} : RATÉ\n{r.stdout}{r.stderr[-1800:]}")
        sys.exit(any(r.returncode for _, r in R))

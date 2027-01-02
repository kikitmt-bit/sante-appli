"""Le jeu entier dans Chrome, avec de faux appareils (aucun vrai vélo, aucun ventilateur, aucun serveur) :

    python tests/page.py                 toutes les parties, 3 à la fois (~1 min 30)
    python tests/page.py cable duo       seulement celles-là ; --images dossier : garde une capture de chacune
Un essai (?diag) garde tous les morceaux du décor, sept fois trop pour ce PC : &morceaux= dit lesquels.
"""
import json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI.parent / "outils"))
from essai import AVANT, ouvrir, pas_a_pas, trois_local

# le programme du câble de l'écran du vélo : une trame par seconde, il accepte les niveaux et note tout ce qu'on lui demande
FAUX_CABLE = """window.__cable = {ordres: [], vents: [], seances: 0, cad: 0, tours: 0, niveau: 1, coeur: 0, es: null, dire(o) { this.es.onmessage({data: JSON.stringify(o)}); }};
window.EventSource = class { constructor(u) { this.url = u; this.readyState = 1; __cable.es = this; setTimeout(() => { this.onopen(); __cable.dire({k: "pilote", version: 2}); }, 50);
  let f = 0; setInterval(() => { f += __cable.cad / 60; __cable.tours = Math.floor(f); __cable.dire({k: "d1", tours: __cable.tours, cad: __cable.cad, coeur: __cable.coeur}); }, 1000); } close() {} };
{ const vrai = window.fetch; window.fetch = async (u, o) => { const m = String(u).match(/^http:\\/\\/127\\.0\\.0\\.1:8781\\/(niveau|vent|seance)\\/?(\\d*)/); if (!m) return vrai(u, o);
  if (m[1] === "niveau") { __cable.niveau = +m[2]; __cable.ordres.push([Math.round(performance.now()), +m[2]]); setTimeout(() => __cable.dire({k: "d2", niv: +m[2]}), 300); }
  else if (m[1] === "vent") __cable.vents.push(+m[2]); else __cable.seances++; return {ok: true, status: 204}; }; }"""
ETAT = """() => ({v: +(S.v * 3.6).toFixed(1), s: Math.round(S.s), dist: Math.round(S.dist), t: +S.t.toFixed(1), lance: S.lance, braquet: BT.braquet, cadence: BT.cadence, watts: BT.puissance, pente: BT.pente, coeur: MONTRE.h, erreurs: __erreurs})"""


def dire(nom, **k):
    print(nom, "|", json.dumps(k, ensure_ascii=False)[:900], flush=True)


def image(page, nom):
    if "--images" in sys.argv:
        page.screenshot(path=str(Path(sys.argv[sys.argv.index("--images") + 1]) / f"{nom}.png"))


def bluetooth():
    """un vélo FTMS (le faux home trainer) : relié tout seul, la vitesse, les rapports, l'arrêt du pédalage"""
    with ouvrir("leger=1&faux_trainer=200") as (p, s):
        p.wait_for_function("BT.appareil && BT.pilote === 'pente'", timeout=15000)
        p.evaluate("commencer('vraie')")
        p.wait_for_function("CHANTIER.pret && AMBIANCE.vue === AMBIANCE.cle", timeout=40000)   # un ordinateur chargé met plus longtemps à préparer le monde : les 9 s comptent à partir d'ici
        p.wait_for_function("S.t >= 8", timeout=30000)   # huit secondes de sortie, pas de montre : sur une machine chargée, le jeu en vit moins
        a = p.evaluate(ETAT)
        for k in range(3):
            p.keyboard.press("ArrowUp"); p.wait_for_timeout(150)
        b = p.evaluate(ETAT); p.keyboard.press("ArrowDown"); p.wait_for_timeout(3000)
        c = p.evaluate(ETAT); image(p, "bluetooth")
        ordres = p.evaluate("__faux.commandes.filter(x => x.op === 0x11).length")
        p.evaluate("S.s = 420; __faux.stop()"); p.wait_for_timeout(6000); d = p.evaluate(ETAT)   # dans la montée : au départ, ça descend, et sans pédaler on y prend de la vitesse
        dire("bluetooth", apres8s=a, rapports=[a["braquet"], b["braquet"], c["braquet"]], ordres=ordres, arret=d)
        assert a["lance"] and a["v"] > 8 and a["watts"] > 80 and b["braquet"] == a["braquet"] + 3 and c["braquet"] == b["braquet"] - 1
        assert ordres >= 4 and d["cadence"] == 0 and d["v"] < c["v"] and not d["erreurs"]
        p.evaluate("__faux.couper()"); p.wait_for_timeout(1500); assert not p.evaluate("__erreurs.length")


def cable():
    """l'écran du vélo DKN : la résistance, les boutons du guidon, l'arrêt, le ventilateur, le cœur des poignées puis de la montre, le rapport"""
    with ouvrir("leger=1&cable=1", avant=FAUX_CABLE) as (p, s):
        p.evaluate("commencer('vraie')"); p.wait_for_timeout(1500)
        repos = p.evaluate("__cable.vents.slice()")
        p.evaluate("()=>{S.s=300;__cable.cad=70;__cable.coeur=95}"); p.wait_for_timeout(12000); a = p.evaluate(ETAT)
        vu = p.evaluate("({w: +$('pW').textContent, unite: $('pUnite').textContent, kmh: !$('pVit').parentNode.hidden, jauge: $('pJauge').style.transform})")   # (2/01) les watts du câble en grand : ils ne s'affichaient qu'avec un vélo en Bluetooth
        p.evaluate("__cable.dire({k:'e8',b:1})"); p.wait_for_timeout(300); b = p.evaluate("BT.braquet"); p.evaluate("__cable.dire({k:'e8',b:2})"); p.wait_for_timeout(300); c = p.evaluate("BT.braquet")
        p.evaluate("recu({k:'etat',n:0,h:142})"); p.wait_for_timeout(2500); m = p.evaluate(ETAT)
        p.evaluate("planche.details && planche.details(true)") if p.evaluate("typeof planche!=='undefined'") else None
        image(p, "cable"); w = p.evaluate("({ordres:__cable.ordres.map(x=>x[1]),vents:__cable.vents.slice(),seances:__cable.seances,v:S.vL*3.6})")
        p.evaluate("__cable.cad=0"); p.wait_for_timeout(3500); d = p.evaluate(ETAT)
        p.wait_for_timeout(6000); lignes = p.evaluate("JAMBES.lignes.length"); rapport = p.evaluate("rapportVelo()")
        p.evaluate("mettrePause()"); p.wait_for_timeout(1200); fin = p.evaluate("__cable.vents.at(-1)")
        ec = [y - x for x, y in zip(*(lambda t: (t, t[1:]))(p.evaluate("__cable.ordres.map(x=>x[0])")))]
        dire("cable", ecran=vu, monte=a, guidon=[a["braquet"], b, c], coeur=[a["coeur"], m["coeur"]], niveaux=w["ordres"][:14], vents=w["vents"][-6:], v=round(w["v"], 1), arret=[d["cadence"], d["v"]], lignes=lignes, ecart_min=min(ec), vent_pause=fin)
        assert vu["unite"] == "W" and abs(vu["w"] - a["watts"]) <= 40 and vu["w"] > 30 and vu["kmh"] and vu["jauge"] != "scaleX(0)", vu
        assert a["v"] > 5 and max(w["ordres"]) >= 8 and b == a["braquet"] + 1 and c == a["braquet"] and w["seances"] >= 5
        assert [a["coeur"], m["coeur"]] == [95, 142] and repos and set(repos) == {8} and abs(w["vents"][-1] - w["v"] * 1.5) < 4 and fin == 0
        assert d["cadence"] == 0 and min(ec) >= 480 and lignes >= 20 and "résistance 2/01" in rapport and not d["erreurs"]


def tacx():
    """le Tacx de l'ami : relié par le bouton du menu, la pente envoyée, pas de rapports à l'écran"""
    faux = (ICI / "faux_tacx.js").read_text(encoding="utf-8")
    with ouvrir("leger=0", avant="Object.defineProperty(navigator,'bluetooth',{value:{},configurable:true});" + faux + ";__fauxTacx({watts:180});") as (p, s):
        p.wait_for_timeout(500); p.evaluate("document.querySelector('#mbRelier').click()"); p.wait_for_function("BT.fec && BT.appareil", timeout=15000); p.wait_for_timeout(600); image(p, "tacx-menu")
        texte = p.evaluate("document.querySelector('#menu').innerText")
        p.evaluate("commencer('vraie')"); p.wait_for_timeout(700); p.evaluate("S.s=300"); p.wait_for_timeout(9000); a = p.evaluate(ETAT); image(p, "tacx")
        o = p.evaluate("({pentes:__tacx.ordres.map(x=>x.pente).slice(-4),erreurs:__tacx.erreurs.length,masse:__tacx.masse})")
        rap = p.evaluate("document.querySelector('#pRap').textContent") == ""
        dire("tacx", menu="Tacx" in texte or "relié" in texte.lower(), roule=a, ordres=o, sans_rapports=rap)
        assert a["v"] > 8 and a["watts"] > 100 and o["pentes"][-1] > 5 and not o["erreurs"] and o["masse"] == 85 and rap and not a["erreurs"]


def duo():
    """rouler à deux avec l'ami simulé de la salle locale : salon, départ ensemble, lui à l'écran, puis sa connexion perdue"""
    port = "8797"
    salle = subprocess.Popen(["node", str(ICI.parent / "outils/salle_locale.mjs"), "--ami", port])
    try:
        with ouvrir(f"leger=1&faux_trainer=200&salle={port}", reponses={"/api/moi": {}}) as (p, s):
            p.wait_for_function("AMI.attend && AMI.attend.nom === 'Tom'", timeout=15000); p.wait_for_timeout(500); image(p, "duo-accueil")
            p.evaluate("document.querySelector('#mbDuo').click()"); p.evaluate("()=>{const n=document.querySelector('#mbNom');if(n){n.value='Kiki';n.onchange();n.onblur()}}")
            p.wait_for_function("etatSalon().ok && AMI.e && AMI.photo", timeout=25000); p.wait_for_timeout(800); image(p, "duo-salon")
            p.evaluate("document.querySelector('#mbPartir').onclick()"); p.wait_for_function("S.mode === 'vraie' && !S.pause && AMI.vu", timeout=12000); p.wait_for_timeout(9000); p.wait_for_function("S.t >= 10", timeout=30000); a = p.evaluate(ETAT)   # dix secondes de jeu, pas de montre : une machine chargée en vit moins
            d = p.evaluate("({ecart:+AMI.ecart.toFixed(1),statut:AMI.statut,vu:AMI.vu,visible:AMI.g.visible,texte:(l=>l?l.nom+' '+l.ecart:'')(lignesTableau(0).find(l=>l.cle==='ami')),lat:+AMI.lat.toFixed(2),appels:renderer.info.render.calls,depart:Math.round(AMI.departMs||0),droit:AMI.e.groupe.rotation.y,tableau:!document.getElementById('pCourse').hidden,fantome:lignesTableau(0).some(l=>l.cle==='record')})"); image(p, "duo")
            salle.kill(); p.wait_for_timeout(9000); f = p.evaluate("({statut:AMI.statut,texte:etatAmi(),v:S.v,etat:AMI.L.etat})")
            dire("duo", moi=a, ami=d, sans_reseau=f)
            assert d["droit"] == 0 and d["vu"] and d["visible"] and d["tableau"] and not d["fantome"] and re.fullmatch(r"Tom \d+ s", d["texte"]) and abs(d["ecart"]) < 30 and a["v"] > 8 and f["v"] > 2 and "coup" in f["texte"] and not p.evaluate("__erreurs.length")
    finally:
        salle.kill()


def faux_ami():
    """l'ami d'essai (?faux_ami=1) : un deuxième appareil qui pédale tout seul, et le premier joueur, dans la vraie salle"""
    port = "8798"
    salle = subprocess.Popen(["node", str(ICI.parent / "outils/salle_locale.mjs"), port])
    try:
        with ouvrir(f"leger=1&faux_ami=1&salle={port}") as (p, s):
            q = p.context.browser.new_context(viewport={'width': 1280, 'height': 720}).new_page(); q.set_default_timeout(60000); q.add_init_script(AVANT); trois_local(q); q.goto(p.url.split("?")[0] + f"?leger=1&faux_trainer=170&salle={port}")
            q.wait_for_function("typeof COUREUR !== 'undefined' && CHANTIER.pret && COUREUR.etat === 'pret'")
            for x in (p, q):
                x.evaluate("()=>{MB.ecran='duo';entrerSalon();ouvrirMenu()}"); x.wait_for_function("AMI.L.etat === 'là'", timeout=15000)
            q.evaluate("AMI.L.dire({nom:'Kiki'})"); q.wait_for_function("etatSalon().ok", timeout=20000); q.evaluate("AMI.L.partir()"); q.wait_for_function("S.mode && !S.pause", timeout=12000)
            q.wait_for_timeout(7000); [x.wait_for_function("S.t >= 7", timeout=30000) for x in (q, p)]   # en secondes de jeu, chacun les siennes
            a, b = p.evaluate(ETAT), q.evaluate(ETAT); n = q.evaluate("({nom:nomAmi(),statut:AMI.statut})"); image(q, "faux-ami")
            dire("faux_ami", lui=a, moi=b, vu=n)
            assert n["nom"] == "Ami d'essai" and a["dist"] > 0 and b["dist"] > 0 and not a["erreurs"] and not b["erreurs"]
    finally:
        salle.kill()


def circuits():
    """deux circuits différents : celui qui arrive passe tout seul sur celui de l'autre, revient dans le salon, et les deux partent sur la même route ; l'autre ne bouge pas"""
    import fabriquer
    port, D = "8796", ICI.parent / "dist"; fabriquer.page(D / "voie-verte", "niveau-voie-verte")
    salle = subprocess.Popen(["node", str(ICI.parent / "outils/salle_locale.mjs"), port])
    try:
        with ouvrir(f"leger=1&faux_trainer=200&salle={port}", taille=(960, 540)) as (p, s):   # le premier : le petit col
            entrer = "()=>{MB.ecran='duo';entrerSalon();ouvrirMenu()}"; p.evaluate("ecrireReglage('bulle_nom','Un')"); p.evaluate(entrer); p.wait_for_function("AMI.L.etat === 'là'")
            q = p.context.browser.new_context(viewport={'width': 960, 'height': 540}).new_page(); q.set_default_timeout(90000); q.add_init_script(AVANT); trois_local(q)
            q.goto(p.url.split("?")[0] + f"voie-verte/?leger=1&faux_trainer=170&qui=ami&salle={port}"); pret = "typeof COUREUR !== 'undefined' && CHANTIER.pret && COUREUR.etat === 'pret'"; q.wait_for_function(pret)
            avant = q.evaluate("COL.id"); q.evaluate("ecrireReglage('bulle_nom','Deux')")
            with q.expect_navigation(): q.evaluate(entrer)
            q.wait_for_function(pret); q.wait_for_function("AMI.L && AMI.L.etat === 'là' && MB.ecran === 'duo' && etatSalon().ok"); p.wait_for_function("etatSalon().ok"); image(q, "circuits")
            q.evaluate("AMI.L.partir()"); [x.wait_for_function("S.mode && !S.pause && S.t >= 3 && AMI.vu") for x in (p, q)]
            r = [x.evaluate("({circuit:COL.id,dist:S.dist,ami:nomAmi(),statut:AMI.statut,erreurs:__erreurs})") for x in (p, q)]; dire("circuits", avant=avant, premier=r[0], second=r[1], adresse=q.url.split("/", 3)[3])
            assert avant == "voie-verte" and r[0]["circuit"] == r[1]["circuit"] == "velo-col" and r[0]["ami"] == "Deux" and r[1]["ami"] == "Un" and not r[0]["erreurs"] + r[1]["erreurs"]
    finally:
        salle.kill()


def rapport():
    """le rapport du vélo à la fin d'une sortie : « parti tout seul » seulement si le serveur l'a pris"""
    for ok in (True, False):
        with ouvrir("leger=1&faux_trainer=200", taille=(960, 540), reponses={"/api/moi": {"api": True, "inscrit": False}, **({"/api/fichier": {"ok": True}} if ok else {})}) as (p, s):
            p.evaluate("commencer('vraie')"); p.wait_for_function("S.dist > 40 && JAMBES.lignes.length >= 22", timeout=60000)
            p.evaluate("document.querySelector('#bFin').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); p.wait_for_selector("#fRapportVelo"); p.wait_for_timeout(1500); t = p.evaluate("document.querySelector('#fRapportVelo').textContent")
            n = len([x for x in s.recu if x[1].startswith("/api/fichier")]); dire("rapport", serveur=ok, bouton=t, envois=n); assert n == 1 and ("parti tout seul" in t) == ok and not p.evaluate("__erreurs.length")


def bots_a_deux():
    """à deux, de temps en temps un bot : le même cycliste, au même endroit de la route chez les deux, jamais deux à la fois, jamais sous nos yeux ; et si l'autre se tait, il continue"""
    port = "8799"; salle = subprocess.Popen(["node", str(ICI.parent / "outils/salle_locale.mjs"), port])
    try:
        with ouvrir(f"leger=1&faux_ami=1&salle={port}&adversaires=1", taille=(960, 540)) as (p, s):
            q = p.context.browser.new_context(viewport={'width': 960, 'height': 540}).new_page(); q.set_default_timeout(60000); q.add_init_script(AVANT); trois_local(q); q.goto(p.url.split("?")[0] + f"?leger=1&faux_trainer=200&salle={port}&adversaires=1")
            q.wait_for_function("typeof COUREUR !== 'undefined' && CHANTIER.pret && COUREUR.etat === 'pret'")
            for x in (p, q):
                x.evaluate("()=>{window.__nes=[];const r0=recruter;recruter=(d,R,W)=>{const b=r0(d,R,W);__nes.push([b.nom,Math.round(b.d),seVoit(b.d)]);return b;};MB.ecran='duo';entrerSalon();ouvrirMenu()}"); x.wait_for_function("AMI.L.etat === 'là'", timeout=15000)
            q.evaluate("AMI.L.dire({nom:'Kiki'})"); q.wait_for_function("etatSalon().ok", timeout=20000); q.evaluate("AMI.L.partir()"); [x.wait_for_function("S.mode && !S.pause && AMI.vu", timeout=20000) for x in (q, p)]
            [x.wait_for_function("S.t >= 6", timeout=30000) for x in (q, p)]; mene = [x.evaluate("jeMene()") for x in (p, q)]
            vus = []
            for sens in ("true", "false"):   # un qui arrive de derrière, puis un devant
                [x.evaluate("v=>{PELOTON.L.forEach(rendreCorps);PELOTON.L=[];PELOTON.prochain=0;PELOTON.sens=v}", sens == "true") for x in (p, q)]
                [x.wait_for_function("PELOTON.L.length === 1", timeout=40000) for x in (p, q)]; p.wait_for_timeout(5000)
                LIRE = "()=>{const b=PELOTON.L[0];return b?{n:b.numero,nom:b.nom,modele:b.fiche.modele,ou:+(monTotal()+b.d).toFixed(1),d:+b.d.toFixed(1),v:+b.v.toFixed(2),t:Date.now(),un:PELOTON.L.length}:null}"
                a = p.evaluate(LIRE); b = q.evaluate(LIRE); vus.append([a, b]); dire("bots_a_deux", sens=sens, lui=a, moi=b)
                assert a and b and (a["n"], a["nom"], a["modele"]) == (b["n"], b["nom"], b["modele"]) and abs(a["ou"] + (b["t"] - a["t"]) / 1000 * a["v"] - b["ou"]) < 4 and (sens == "true" or b["d"] > 0), (a, b)
            image(q, "bots-a-deux"); nes = [x.evaluate("__nes") for x in (p, q)]; l = q.evaluate("lignesTableau(0).map(l=>l.sorte+' '+l.nom+' '+l.ecart)")
            salle.kill(); q.wait_for_timeout(9000); f = q.evaluate("({mene:jeMene(),bots:PELOTON.L.length,erreurs:__erreurs})"); dire("bots_a_deux", mene=mene, nes=nes, liste=l, seul=f)
            assert sorted(mene) == [False, True] and not any(n[2] for k in nes for n in k) and f["mene"] and not f["erreurs"] and not p.evaluate("__erreurs.length")
    finally:
        salle.kill()


def loin():
    """à deux, loin l'un de l'autre : « devant » et « derrière » tiennent compte des tours (Kiki, 24/12 : un ami à plus d'un demi-tour devant s'affichait « derrière ») ; et quand je reviens dans la course après une coupure"""
    with ouvrir("leger=1&faux_trainer=200") as (p, s):
        r = p.evaluate("""async () => { const dors = ms => new Promise(f => setTimeout(f, ms)), vus = [], envoyes = [];
          AMI.L = {etat: "là", autre: {nom: "Tom", roule: true}, joueurs: [], fiche: {}, dire() {}, etatDe(m) { envoyes.push(m); return true; }, sortir() {}}; prendreRoute(); let seq = 0, d = 0, ancien = false;
          const moi = () => (S.tour + (AMI.tours || 0)) * LONG + S.s, emettre = () => { const t = moi() + d, m = DUO.coder({s: (t % LONG + LONG) % LONG, tour: Math.floor(t / LONG), v: S.vd, lat: 0}, ++seq, performance.now()); AMI.T.recevoir(ancien ? m.slice(0, 11) : m, performance.now()); }, h = setInterval(emettre, 100);
          const voir = async x => { d = x; await dors(900); const l = lignesTableau(0).find(l => l.cle === 'ami'); vus.push([x, Math.round(AMI.avance), l.cote, l.ecart, Math.round(AMI.ecart)]); };
          S.s = 900; S.tour = 3; await dors(1500); for (const x of [0, 300, -300, 1090, 1200, 1500, 2197, 5000, -1200, -2197, -5000]) await voir(x);
          S.s = LONG - 3; S.tour = 3; await voir(1500);   // je passe la ligne pendant ce temps
          ancien = true; S.s = 900; await voir(300); ancien = false;   // son jeu n'a pas encore la nouvelle version : comme avant
          clearInterval(h); const dernier = envoyes[envoyes.length - 1];
          // la page a été rechargée : je repars de zéro, lui en est à son 5e tour
          S.tour = 0; S.lance = false; S.v = 0; rejoindreAmi(); const lui = 5 * LONG + 700; seq = 0; const h2 = setInterval(() => AMI.T.recevoir(DUO.coder({s: lui % LONG, tour: 5, v: 0, lat: 0}, ++seq, performance.now()), performance.now()), 100); await dors(1500); clearInterval(h2);
          return {vus, dernier, retour: [Math.round(AMI.avance), AMI.tours, Math.round(S.s)], erreurs: __erreurs}; }""")
        dire("loin", **r)
        for x, avance, cote, temps, ecart in r["vus"]:
            assert abs(avance - x) < max(12, abs(x) * .04) and (abs(x) < 10 or cote == (1 if x > 0 else -1)) and re.fullmatch(r"\d+ s|\d+:\d\d", temps) and (temps != "0 s") == (abs(x) > 10), (x, avance, cote, temps)
        assert len(r["dernier"]) == 12 and re.fullmatch(r"\[[-\d,]{10,160}\]", json.dumps(r["dernier"], separators=(",", ":"))), r["dernier"]   # la salle ne laisse passer que ça
        assert r["retour"][1] == 5 and abs(r["retour"][0]) < 100 and not r["erreurs"], r["retour"]


def ligne():
    """le passage de la ligne : le vélo garde son cap (il faisait un tour sur lui-même, drapeau de Kiki du 22/12), et la route ne saute nulle part sur le tour"""
    with ouvrir("leger=1") as (p, s):
        r = p.evaluate("""() => { let cap = 0, pas = 0, ou = 0; for (let m = -30; m < LONG + 30; m += .1) { const a = at(m), b = at(m + .1); let d = b.h - a.h; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI) * (Math.abs(m % LONG) < .11 || Math.abs(m - LONG) < .11 ? 1 : 0));
          if (Math.abs(d) > cap) { cap = Math.abs(d); ou = m; } pas = Math.max(pas, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); } return {cap, ou, pas}; }""")
        dire("ligne", **r)
        assert r["cap"] < .03, f"le cap saute de {r['cap']:.2f} rad au mètre {r['ou']:.0f}"
        assert r["pas"] < .13, r


def messages():
    """ce qui bouge par-dessus la course (le message, une ligne du tableau) avance avec les images du jeu : une animation du navigateur ferait redessiner l'écran du vélo deux fois plus souvent (Kiki, 31/12 : « quand il y a un message, ça fait ramer »)"""
    with ouvrir("leger=1&diag=1&adversaires=1&ambiance=nuit&morceaux=0") as (p, s):
        r = p.evaluate("""async () => { const dors = ms => new Promise(f => setTimeout(f, ms)), a = $("annonce"), vu = () => +getComputedStyle(a).opacity; __diag.course(100, 200, 8); await __diag.adversaires(2); await dors(600);
          const l = TABLEAU.lignes.find(q => q.cle === "moi"), y = l.vu.y, haut = () => new DOMMatrix(getComputedStyle(l.d).transform).f; annoncer("ESSAI"); await dors(500); poserLigne(l, y + 4, true); const h0 = haut(); await dors(200);
          const navigateur = document.getAnimations().length, h1 = haut(), milieu = vu(); await dors(600); const h2 = haut(); poserLigne(l, y); await dors(2200); return {navigateur, milieu, fin: vu(), glisse: [h0, h1, h2].map(v => Math.round(v)), reste: MOUVEMENTS.size, erreurs: __erreurs}; }""")
        dire("messages", **r); g = r["glisse"]; assert r["navigateur"] == 0 and r["milieu"] == 1 and r["fin"] == 0 and g[0] < g[1] < g[2] and not r["reste"] and not r["erreurs"], r


def fantome():
    """ton record, un cycliste tout en blanc sur la route, un tour battu, puis la sortie envoyée avec le nouveau record"""
    cle, metres = re.search(r'CLE_CIRCUIT = "(\w[\w-]*?_(\d+)m_\w+)"', (ICI.parent / "code/course/records.js").read_text(encoding="utf-8")).groups(); cle = "riviere_" + cle
    pts = [x for k in range(0, 2601) for x in (round(k / 10, 1), round(k / 2600 * int(metres), 1))]
    avant = f"if(!localStorage.getItem('{cle}_record')){{localStorage.setItem('{cle}_record','260');localStorage.setItem('{cle}_fantome',{json.dumps(json.dumps({'t': 260, 'pts': pts}))})}}"
    with ouvrir("leger=1&faux_trainer=230", avant=avant, reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/seance": {"ok": True}}) as (p, s):
        assert p.evaluate("CLE_CIRCUIT.endsWith('_' + empreinteTrace()) && COL.m === LONG"), "le tracé a changé : reporter son empreinte et sa longueur dans records.js"
        long = p.evaluate("LONG"); p.wait_for_function("BT.appareil"); p.evaluate("commencer('vraie')"); p.wait_for_function("S.tour === 1", timeout=30000); p.wait_for_timeout(5000)
        a = p.evaluate("({sG:FANTOME.sG,s:S.s,calls:renderer.info.render.calls,record,cle:CLE_RECORD})"); image(p, "fantome")
        p.evaluate("()=>{const t=S.t-S.tourT0;S.s=LONG-6;S.tourT0=S.t-251.3}"); p.wait_for_function("S.tour === 2", timeout=15000); p.wait_for_timeout(1500); image(p, "record")
        b = p.evaluate("({tours:S.tours,record,garde:+localStorage.getItem(CLE_RECORD),annonce:document.querySelector('#annonce').innerText})")
        dire("fantome", long=long, pendant=a, apres=b)
        assert a["sG"] and a["cle"] == cle + "_record" and a["record"] == 260 and 250 < b["record"] < 254 and abs(b["garde"] - b["record"]) < .1
        assert not p.evaluate("__erreurs.length")


# les programmes de la carte graphique qui ne se préparent pas (une faute dans une lumière : rien ne le dit ailleurs), et la couleur moyenne de l'image
VUE = """async () => { const gl = renderer.getContext(), faux = renderer.info.programs.filter(q => !gl.getProgramParameter(q.program, gl.LINK_STATUS)).length, w = 64, h = 36, c = document.createElement("canvas"); c.width = w; c.height = h;
  dessiner(); const x = c.getContext("2d"); x.drawImage(renderer.domElement, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) m[i % 4] += d[i] / w / h;
  return {cle: AMBIANCE.vue, faux, couleur: m.map(Math.round), phare: LAMPE.on, erreurs: __erreurs}; }"""


def ambiances():
    """les quatre moments, la neige et la vraie heure : choisis au menu sans recharger la page, gardés, et rien de l'ancienne lumière qui reste"""
    with ouvrir("leger=1&faux_trainer=200") as (p, s):
        p.wait_for_function("CHANTIER.pret"); vues = {}
        for k in ("nuit", "neige", "brume", "soir", "jour"):   # camera.fov > 53 : au départ la caméra tourne autour de lui, l'image se juge quand elle est derrière
            p.evaluate("k => document.querySelector(`[data-heure=${k}]`).click()", k); p.wait_for_function("k => CHANTIER.pret && AMBIANCE.vue === k", arg=k)
            au_menu = p.evaluate("({image: imageBulle(), garde: localStorage.getItem(CLE_AMBIANCE), choisis: [...document.querySelectorAll('#mbHeures [aria-checked=true]')].map(b => b.dataset.heure)})")
            p.evaluate("()=>{commencer('vraie');S.s=300}"); p.wait_for_timeout(1500); p.wait_for_function("camera.fov > 53", timeout=20000); v = vues[k] = p.evaluate(VUE); image(p, "ambiance-" + k); sig = p.evaluate("rapportVelo.toString().includes('AMBIANCE.cle')")
            p.evaluate("ouvrirMenu()"); bain = p.evaluate("BAIN.value.toArray()"); dire("ambiances", **v, **au_menu, bain=bain)
            assert v["cle"] == k and not v["faux"] and not v["erreurs"] and v["phare"] == (k == "nuit") and k in au_menu["garde"] and au_menu["choisis"] == [k] and k in au_menu["image"] and bain == [1, 1, 1] and sig
        gris = {k: sum(v["couleur"]) for k, v in vues.items()}; assert gris["nuit"] < .6 * gris["jour"] < gris["neige"] and vues["soir"]["couleur"][0] > vues["soir"]["couleur"][2] + 25, vues
        # deux choix coup sur coup : le dernier gagne ; « Rouler » attend
        p.evaluate("()=>{choisirHeure('nuit');choisirHeure('neige');document.querySelector('#mGo').click()}"); p.wait_for_function("S.mode && !MENU.ouvert"); v = p.evaluate(VUE); assert v["cle"] == "neige" and not v["phare"] and not v["faux"], v
        # la vraie heure : midi et minuit, l'hiver et l'été, le petit matin et le couchant (heure de Paris)
        h = p.evaluate("""() => Object.fromEntries(["2026-12-23T12:00+01:00", "2026-12-23T08:45+01:00", "2026-12-23T16:40+01:00", "2026-12-23T19:00+01:00", "2026-06-21T06:45+02:00", "2026-06-21T14:00+02:00", "2026-06-21T21:15+02:00", "2026-06-21T23:30+02:00"].map(t => [t.slice(5, 16), ambianceDehors(new Date(t))]))""")
        dire("ambiances", dehors=h); assert list(h.values()) == ["jour", "brume", "soir", "nuit", "brume", "jour", "soir", "nuit"], h
        p.evaluate("()=>{ouvrirMenu();choisirHeure('dehors')}"); p.wait_for_function("CHANTIER.pret && AMBIANCE.vue === ambianceDehors()"); p.reload(); p.wait_for_function("typeof CHANTIER !== 'undefined' && CHANTIER.pret"); assert p.evaluate("AMBIANCE.choix === 'dehors' && AMBIANCE.vue === ambianceDehors() && !__erreurs.length")


# des croisements tirés au sort, sans dessiner : un à trois adversaires et, une fois sur deux, le fantôme ; le plus petit écart entre deux cyclistes côte à côte
CROISEMENTS = """N => { const vrai = dessiner; dessiner = () => {}; DIAG.course = null; const pires = []; let gauche = 0;
  for (let n = 0; n < N; n++) { const v0 = 3 + hasard() * 7, fant = hasard() < .5, vf = v0 + (hasard() - .5) * 3; S.s = hasard() * LONG; S.dist = 100; pelotonDepart(); Object.assign(PELOTON, {neuf: false, parti: true, prochain: 1e9});
    for (let i = 0, k = 1 + Math.floor(hasard() * 3); i < k; i++) { const b = recruter((hasard() < .5 ? 1 : -1) * (12 * (i + 1) + hasard() * 8)), v = 2 + hasard() * 9; Object.defineProperty(b, "vl", {get: () => v, set() {}}); b.v = v; }
    let df = (hasard() < .5 ? -1 : 1) * (6 + hasard() * 3), pire = 9; FANTOME_C.vu = fant; FANTOME_C.v = vf;
    for (let t = 0; t < 25; t += 1 / 30) { S.vd = S.v2 = S.v = v0; S.s = (S.s + v0 / 30) % LONG; df += (vf - v0) / 30; FANTOME.sG = fant ? ((S.s + df) % LONG + LONG) % LONG : null; pelotonRouler(1 / 30); if (t < 4) continue;
      const m = PELOTON.moi.x, C = [{d: 0, x: m}, ...PELOTON.L.map(b => ({d: b.d, x: b.x}))]; if (fant) C.push({d: df, x: Math.min(PELOTON.fantome.x, Math.abs(df) < 6 ? m - 1.2 : 9)});
      for (let i = 0; i < C.length; i++) { gauche = Math.min(gauche, C[i].x); for (let j = i + 1; j < C.length; j++) if (Math.abs(C[i].d - C[j].d) < 1.7) pire = Math.min(pire, Math.abs(C[i].x - C[j].x)); } }
    if (pire < 9) pires.push(+pire.toFixed(2)); }
  FANTOME_C.vu = false; FANTOME.sG = null; dessiner = vrai; return {croisements: pires.length, pire: Math.min(...pires), gauche: +gauche.toFixed(2)}; }"""
# une sortie de sept minutes à 130 W, sans dessiner : combien on en croise, et personne n'apparaît sous nos yeux
SORTIE = """watts => { const vrai = dessiner, r0 = recruter; dessiner = () => {}; DIAG.course = null; S.s = LONG - ELAN; S.dist = 0; pelotonDepart(); let v = 0, surprises = 0, croises = 0, visibles = 0, faux = [], saut = 0, n = 0, trous = 0, rang0 = 0, venu = null, lui = null, ensemble = 0; const enCourse = () => PELOTON.L.filter(b => !b.hors).length, vus = new Set(), avant = new Map(), vu = new Map(); TABLEAU.ordre = [];
  recruter = (d, R) => { if (S.dist > 5 && seVoit(d)) surprises++; const b = r0(d, R); if (R) venu = {d: Math.round(d), force: +b.force.toFixed(2)}, lui = b; return b; };
  for (let t = 0; t < 420; t += 1 / 30) { v = t < 2 ? 0 : physiqueVelo(v, watts, PISTE.PENTE[idx(S.s)], 1 / 30); S.vd = S.v2 = S.v = v; S.s += v / 30; S.dist += v / 30; if (S.s >= LONG) S.s -= LONG; poserImage(1 / 30);
    for (const b of PELOTON.L) { const a = avant.get(b); if (a * b.d < 0) croises++; avant.set(b, b.d); if (b.corps) { vus.add(b); if (b === lui && b.d > -4) ensemble++; if (b !== lui && b.fiche.rencontre) faux.push('deux rencontres'); } } visibles = Math.max(visibles, PELOTON.L.filter(b => b.corps && b.d > -4).length);
    // le tableau de course : le compte est toujours bon, la place ne bouge que d'un cran, les écarts rangés et sans saut, toujours quelqu'un devant et derrière s'il en reste
    const P = PELOTON, r = rangCourse(); if (P.avant < 0 || P.apres < 0 || P.avant + P.apres + enCourse() + 1 !== PARTANTS || rang0 && Math.abs(r - rang0) > 1 || P.L.length > (venu ? 7 : 5)) faux.push(Math.round(t) + " s : place " + r + " après " + rang0 + ", " + P.avant + "+" + P.L.length + "+" + P.apres); rang0 = r;
    if (++n % 8) continue; const l = lignesTableau(8 / 30), i = l.findIndex(o => o.cle === "moi"), s = l.map(o => Math.abs(o.s)); TABLEAU.ordre = l.map(o => o.cle); if (l.some((o, k) => o.cote !== Math.sign(i - k)) || s.some((x, k) => k && (k <= i ? x > s[k - 1] + .5 : x < s[k - 1] - .5))) faux.push(Math.round(t) + " s : " + l.map(o => o.nom + " " + o.s.toFixed(1)).join(", "));
    if (P.avant > 0 && !P.L.some(b => b.devant && !b.hors) || P.apres > 0 && P.L.every(b => b.devant || b.hors)) trous++; if (l.some(o => o.cle.hors)) faux.push('un engin au tableau'); for (const o of l) if (o.cle.fiche) { if (vu.has(o.cle) && n - vu.get(o.cle)[0] === 8 && t > 15) saut = Math.max(saut, Math.abs(o.s - vu.get(o.cle)[1])); vu.set(o.cle, [n, o.s]); } }
  recruter = r0; dessiner = vrai; return {metres: Math.round(S.dist), vus: vus.size, croises, visibles, surprises, place: {rang: rangCourse(), sur: PARTANTS}, trous: Math.round(100 * trous * 8 / n), saut: +saut.toFixed(1), faux: faux.slice(0, 5), venu, ensemble: Math.round(ensemble / 30), tous: [...vus].map(b => b.allure.nom + " " + b.fiche.modele).join(", ")}; }"""


# un tour, les adversaires posés par le jeu : aucun ne monte ni ne descend plus vite que la route (aux bouts du pont, ils plongeaient de 40 cm : Kiki, 23/12), et mon guidon ne donne pas d'à-coup
SAUTS = """()=>{ const dt=1/30,out=[],av=new Map(); let c0=null,c1=null,cap=0; S.mode='essai'; DIAG.course=null; S.s=5; pelotonDepart();
 for(let t=0;t<330;t+=dt){ S.vd=S.v=S.v2=6.8; S.s=(S.s+6.8*dt)%LONG; S.dist+=6.8*dt; pelotonRouler(dt); const p=pose(S.s-6,0),q=pose(S.s+8,0); camera.position.set(p.x,p.y+2.2,p.z); camera.lookAt(q.x,q.y+1,q.z); camera.updateMatrixWorld(true); pelotonPoser(dt);
  for(const b of PELOTON.L){ if(!b.corps){av.delete(b);continue} const y=b.place.y-pose(S.s+b.d,0).y,a=av.get(b); if(a!==undefined&&Math.abs(y-a)>.03) out.push([Math.round(S.s+b.d),+(y-a).toFixed(2)]); av.set(b,y)}
  const c=Math.atan2(PELOTON.moi.vx,6.8); if(c1!==null) cap=Math.max(cap,Math.abs(c-2*c0+c1)); c1=c0; c0=c }
 return {sauts:out.length,ou:out.slice(0,5),guidon:+(cap*180/Math.PI).toFixed(2)}}"""


def nuit():
    """la nuit : un phare et un feu rouge pour chacun, même pour celui qui arrive derrière moi ; la lampe du puy de Dôme qui clignote ; les signalements : l'image à la vraie finesse, rien ne se perd sans réseau"""
    with ouvrir("leger=1&diag=1&adversaires=1&hasard=5&ambiance=nuit&morceaux=3") as (p, s):
        p.wait_for_function("MORCEAU.L[3] && MORCEAU.L[3].pret"); pas_a_pas(p); p.evaluate("()=>{S.s=1016;DIAG.course={s0:0,l:1e9,v:5};pelotonDepart();Object.assign(PELOTON,{neuf:false,parti:true,prochain:1e9});recruter(9);recruter(-12);__b.pose(1016,4)}")
        a = p.evaluate("()=>{const f=LAMPE.feux.geometry.attributes.position,V=LUEURS.m.geometry.attributes,n=LUEURS.n*LUEURS.rangs.length*LUEURS.cols; let faux=0; for(let i=0;i<n;i++) for(const t of [V.position,V.vise,V.herbe]) if(!isFinite(t.getX(i))||!isFinite(t.getY(i))) faux++; return {phares:LUEURS.n,vus:LUEURS.m.visible,feu:f.getY(2)>-900,faux,adversaires:PELOTON.L.length}}")
        l = p.evaluate("async()=>{const L=[]; for(let i=0;i<24;i++){suivreCiel(); L.push(CIEL.feu.value); await new Promise(r=>setTimeout(r,125));} return [Math.min(...L),Math.max(...L)]}"); image(p, "nuit"); dire("nuit", **a, lampe=l)
        assert a["phares"] == a["adversaires"] >= 2 and a["vus"] and a["feu"] and not a["faux"] and l[0] < .2 and l[1] > .9
        g = p.evaluate("async()=>{const o=await signaler(),im=new Image(); im.src=o.image; await im.decode(); const taille=o.image.length,gardes=(lireReglage(SIGNAL.cle,[])||[]).length,gros='x'.repeat(26e4); let ok=0; for(let k=0;k<25;k++) ok+=garderSignalements(lireReglage(SIGNAL.cle,[]).concat({id:'20261223-0000'+(10+k),image:gros})); const l=lireReglage(SIGNAL.cle,[]); return {large:im.width,ecran:renderer.domElement.width,taille,gardes,ok,restent:l.length,images:l.filter(q=>q.image).length,dernier:!!l.at(-1).image,erreurs:__erreurs}}")
        dire("nuit", **g); assert g["large"] == min(1920, g["ecran"]) and g["taille"] < 4e5 and g["gardes"] == 1 and g["ok"] == 25 and g["restent"] == 20 and g["images"] >= 5 and g["dernier"] and not g["erreurs"]


# (la vraie image du jeu, celle où les plantes trop loin manquent : c'est derrière elles que le sol n'était pas dessiné, et l'on voyait le ciel ; Kiki, 29/12)
# l'image avec la liste de ce qui se voit d'ici (atelier/visibilite.py), puis avec tout ce qui est dans le champ ; les deux listes faites 1,9 m plus tôt : le pire moment, juste avant qu'elles se refassent
VISIBLE = """([M, V]) => { const gl = renderer.getContext(), W = __b.W, H = __b.H, vrai = auxYeux, fautes = []; let bouts = 0, somme = [0, 0]; __b.pose(M[0], 2); dessiner();   /* le jeu passe au morceau de décor d'ici : avant, la liste est celle du premier */
  const vues = BLOCS.liste.map(M => [M.userData.bloc, M.userData.bloc.vue, new Uint8Array(M.userData.bloc.vue.length).fill(255)]), toutVoir = oui => { for (const [b, v, t] of vues) { b.vue = oui ? t : v; b.ici.bout = b.apres.bout = null; } };
  const compte = () => BLOCS.liste.reduce((s, q) => s + q.userData.bloc.vus / 3, 0) + BLOCS.cartes.reduce((s, q) => s + q.geometry.drawRange.count / 1.5, 0);
  M.forEach((m, k) => { DIAG.course.v = V[k % V.length]; __b.pose(m - 1.9, 20); CAM.u = null; __b.pose(m - 1.9, 1); const c = camera.position, bout = auxYeux(c.x, c.y, c.z), avant = camera.clone(); if (bout >= 0) bouts++; __b.pose(m, 1);
    const [a, b] = [0, 1].map(i => { auxYeux = () => bout; toutVoir(i); BLOCS.vue = BLOCS.vueCartes = null; majBlocs(avant); somme[i] += compte(); dessiner(); const t = new Uint32Array(W * H); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(t.buffer)); return t; });
    auxYeux = vrai; toutVoir(0); BLOCS.vue = BLOCS.vueCartes = null; let n = 0, x = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { n++; x = i; } if (n) fautes.push([m, V[k % V.length], n, x % W, H - Math.floor(x / W)]); });
  return {endroits: M.length, bouts, triangles: somme.map(s => Math.round(s / M.length)), fautes, erreurs: __erreurs}; }"""


def visibilite():
    """ce qu'un bois ou une colline cache n'est pas dessiné, et cela ne se voit pas : dans chaque morceau du décor, la même image à quelques points près (une feuille, un brin au loin) ; à l'arrêt, au train, à fond"""
    suite = json.loads((ICI.parent / "niveau-col/morceaux.json").read_text(encoding="utf-8"))["suite"]; pas = int(os.environ.get("PAS", 45))
    def un(i):
        (a, k), z = suite[i], suite[i + 1][0] if i + 1 < len(suite) else 2197
        with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&morceaux={k}", taille=(960, 540)) as (p, s):
            p.set_default_timeout(200000); p.evaluate("MORCEAU.suivant"); p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=k); pas_a_pas(p); return k, p.evaluate(VISIBLE, [list(range(max(a + 5, 10), z, pas)), [.5, 6.5, 17]])
    with ThreadPoolExecutor(2) as ex:
        for k, o in ex.map(un, range(len(suite))):
            f = sorted(o.pop("fautes"), key=lambda q: -q[2]); dire("visibilite", morceau=k, **o, pires=f[:4])
            assert not o["erreurs"] and o["bouts"] == o["endroits"] and o["triangles"][0] < .95 * o["triangles"][1] and not [q for q in f if q[2] > 500], (o, f[:4])


def adversaires():
    """les cyclistes tirés au sort : jamais l'un dans l'autre, toujours sur la route, personne n'apparaît sous nos yeux ; de jour, de nuit, et coupés dans les Options"""
    with ouvrir("leger=1&diag=1&adversaires=1&hasard=11&ambiance=nuit&morceaux=0") as (p, s):
        pas_a_pas(p); c = p.evaluate(CROISEMENTS, 60); dire("adversaires", **c); assert c["croisements"] > 25 and c["pire"] > .8 and c["gauche"] > -2.7, c
        for k in range(2):
            o = p.evaluate(SORTIE, 130); dire("adversaires", **o); assert o["vus"] >= 2 and o["croises"] >= 1 and o["visibles"] <= 3 and not o["surprises"], o; assert not o["faux"] and o["trous"] <= 4 and o["saut"] < 2 and o["place"]["sur"] == 12, o
        p.evaluate("()=>{S.s=300;DIAG.course={s0:0,l:1e9,v:5};pelotonDepart();Object.assign(PELOTON,{neuf:false,parti:true,prochain:1e9});recruter(9);recruter(17);__b.pose(300,4)}")
        v = p.evaluate(VUE); image(p, "adversaires"); a = p.evaluate("PELOTON.corps.filter(c=>c.g.visible).length"); p.evaluate("()=>{PELOTON.voulu=false;__b.image()}"); b = p.evaluate("PELOTON.corps.filter(c=>c.g.visible||c.tache.m&&c.tache.m.visible).length")
        t = p.evaluate("()=>{PELOTON.voulu=true;TABLEAU.voulu=true;const v=lignesTableau(0).map(l=>[l.cle==='moi'?'—':l.sorte,l.nom,l.ecart].join(' '));PELOTON.voulu=false;return v.join(' | ')}")
        dire("adversaires", **v, a_l_ecran=a, coupes=b, tableau=t); assert "—" in t and t.count("robot") == 1 and not re.search(r"\d+e\b|n°|sur \d", t), t   # qui est autour de toi, jamais de classement
        assert a == 2 and b == 0 and not v["faux"] and not v["erreurs"]
        p.evaluate("PELOTON.voulu=true"); j = p.evaluate(SAUTS); dire("adversaires", **j); assert not j["sauts"] and j["guidon"] < .8, j


def rencontres():
    """les habitués de la route (gens.js) : chacun arrive sans qu'on le voie apparaître, tient sa place dans la course, repart ; leur fichier n'est lu que s'ils sont tirés ; une sortie sur trois environ, une sur dix pour un engin, jamais deux fois de suite le même"""
    with ouvrir("leger=1&diag=1&adversaires=1&hasard=7&morceaux=0") as (p, s):
        pas_a_pas(p); p.wait_for_function("ADV.pret"); assert not p.evaluate("RENCONTRE.nom || performance.getEntriesByType('resource').some(r => /gens-/.test(r.name))")
        vus = 0; noms = p.evaluate("[...Object.keys(GENS), ...Object.keys(ENGINS)]")
        for n in noms:
            p.evaluate("n=>{rencontreVoulue=n;JAMBES.pref=200;pelotonDepart()}", n); p.wait_for_function("n=>RENCONTRE.pret&&RENCONTRE.nom===n", arg=n); o = p.evaluate(SORTIE, 200); o.pop("tous"); dire("rencontres " + n, **o); vus += o["ensemble"] > 5
            assert o["visibles"] <= 3 and not o["surprises"] and not o["faux"] and o["trous"] <= 6 and o["place"]["sur"] == 12, o
        t = p.evaluate("""() => { const N = 4000, r = {}; for (const k of ["jour", "brume", "soir", "nuit", "neige"]) { AMBIANCE.cle = k; let g = 0, e = 0, suite = 0, avant = null; const qui = {}; for (let i = 0; i < N; i++) { const n = hasardRencontre(); if (n) { qui[n] = (qui[n] || 0) + 1; if (GENS[n]) g++; else e++; if (n === avant) suite++; } avant = n || avant; } r[k] = {gens: +(g / N).toFixed(2), engins: +(e / N).toFixed(2), suite: +(suite / (g + e || 1)).toFixed(2), qui}; } AMBIANCE.cle = "jour"; return r; }""")
        dire("rencontres", **t); assert vus >= len(noms) - 2 and all(.25 < v["gens"] < .4 for v in t.values()), t; assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs")


# une sortie entière en une seconde, sans image : la vraie physique, le vrai peloton, les vrais tours, une cadence et un cœur inventés ; o : {min, w (watts), qui (une rencontre), apres (à quel mètre), force (la fin plus dure)}
FAUSSE_SORTIE = """window.__sortie = async o => { const attendre = async f => { while (!f()) await new Promise(r => setTimeout(r, 30)); }; await attendre(() => ADV.pret); rencontreVoulue = o.qui || "0"; ecrireReglage("riviere_watts_moy", 170); commencer("vraie");
  if (o.qui) await attendre(() => RENCONTRE.pret && RENCONTRE.nom === o.qui); RENCONTRE.apres = o.apres || 300; Object.assign(S, {lance: true, capteurVu: true, debutMur: Date.now() - o.min * 6e4}); JAMBES.actif = true; let v = 0;
  for (let k = 0; k < o.min * 600; k++) { const p = PISTE.PENTE[idx(S.s)], w = p < -.04 ? 0 : o.w * (1 + .12 * Math.sin(k / 370) + .08 * Math.sin(k / 110)) * (o.force && k > o.min * 300 ? o.force : 1), m = Math.floor(k / 600); S.t = k / 10; v = Math.min(15, physiqueVelo(v, w, p, .1));
    S.v = S.v1 = S.v2 = S.vd = S.vL = v; S.s += v * .1; S.dist += v * .1; while (S.wat.length <= m) S.wat.push(0); S.wat[m] += w * .1; if (S.s >= LONG) { S.s -= LONG; passerLaLigne(); } M.d = trajectoire(S.s); if (k % 5 === 0) { cadrer(.5, S); camera.updateMatrixWorld(); }
    pelotonRouler(.1); BT.cadence = p < -.04 ? 0 : 80 + 9 * Math.sin(k / 230) - 70 * Math.max(0, p); S.pedales = (S.pedales || 0) + BT.cadence / 600; MONTRE.h = Math.round(150 - 40 * Math.exp(-k / 700) + 8 * Math.sin(k / 410)); MONTRE.vu = performance.now(); arriveeNoter(); if (S.tour > 0 && S.t - S.tourT0 - FANTOME.derniere >= .5) { FANTOME.derniere = S.t - S.tourT0; FANTOME.trace.push(FANTOME.derniere, S.s); } }
  JAMBES.actif = false; BT.cadence = null; S.t0 = performance.now() - S.t * 1000; S.pauseTot = 0; }"""


def arrivee():
    """la fin d'une sortie en trois images : des faits vrais, dans l'ordre, jamais deux fois la même sorte, pas les mêmes que la dernière fois ; aucun classement ; de vraies photos ; la course reprend où elle en était ; seule la séance part"""
    with ouvrir("leger=1&adversaires=1&hasard=3", taille=(960, 540), reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/seance": {"ok": True, "ids": []}}) as (p, s):
        p.evaluate("()=>{" + FAUSSE_SORTIE + "}"); p.evaluate("()=>{window.__boucle=boucle;boucle=()=>{}}")
        r = p.evaluate("""async () => { const R = []; let i = 0; for (const min of [1, 5, 5, 6, 5, 3, 5, 8, 5, 2, 5.5, 12, 5, 17, 5]) { i++; const qui = i % 3 ? null : ["nino", "gilbert", "marcel", "mobilette", "titi"][i / 3 - 1]; await __sortie({min, qui, w: 190 + i * 37 % 80, force: i % 4 === 3 ? 1.3 : 1, apres: 150 + i * 97 % 500});
          S.pause = true; const b = bilanDe(), L = arriveeMoments(b); R.push({min, croise: ARRIVEE.L.some(m => m.b && m.b.fiche.rencontre), titre: arriveeTitre(b), L: L.map(m => ({t: m.t, sorte: m.sorte, plan: m.plan, rare: !!m.rare, qui: m.b ? m.b.nom : "", dit: m.dit, detail: m.detail, faits: m.b ? ARRIVEE.L.filter(x => x.b === m.b).length : 0, dernier: m.b ? m.b.devant : null}))}); ARRIVEE.montre = L; arriveeRetenir(); } return R; }""")
        for o in r:
            L = o["L"]; assert len(L) == 3 and o["titre"], o; assert [c["t"] for c in L] == sorted(c["t"] for c in L) and len({c["sorte"] for c in L}) == 3, o; dits = " | ".join([o["titre"]] + [c["dit"] + " : " + c["detail"] for c in L])
            assert not re.search(r"undefined|NaN|null|Infinity|-\d|place|sur 12", dits), dits; assert all(c["dernier"] == (c["plan"] == "passe") and c["faits"] for c in L if c["qui"]), o
            assert ("ancien record" in dits) == (o["titre"] == "Nouveau record !") and ("premier temps" in dits) == (o["titre"] == "Premier record !"), o   # la phrase et la case disent la même chose
        pareil = [len({c["sorte"] for c in a["L"] if not c["rare"]} & {c["sorte"] for c in b["L"] if not c["rare"]}) for a, b in zip(r, r[1:])]; sortes = sorted({c["sorte"] for o in r for c in o["L"]})
        dire("arrivee", sorties=len(r), sortes=sortes, deja_vues_la_fois_d_avant=pareil, exemple=[r[4]["titre"]] + [c["dit"] + " : " + c["detail"] for c in r[4]["L"]])
        assert max(pareil) <= 1 and sum(pareil) <= 3 and len(sortes) >= 9 and sum(o["croise"] for o in r) >= 3 and all(any(c["sorte"] == "rencontre" for c in o["L"]) == o["croise"] for o in r), pareil
        m = p.evaluate("lireLS(CLE_ARRIVEE,null)"); assert len(m["vus"]) == 3 and list(m["mieux"].values())[0]["n"] == 15 and "coeur" not in json.dumps(m["mieux"]), m
        p.evaluate("async()=>{await __sortie({min:8,w:245,qui:'nino',apres:300,force:1.2});boucle=__boucle;requestAnimationFrame(boucle)}"); p.wait_for_timeout(300)
        cles = p.evaluate("Object.keys(localStorage).sort()"); etat = "[S.s,S.dist,S.t,M.d,camera.fov,camera.aspect,PELOTON.L.length,IMAGE.taille.value.x,...renderer.getViewport(new THREE.Vector4()).toArray()].map(x=>Math.round(x*1000)/1000)"
        p.evaluate("()=>{const f=photographier;window.__av=[];photographier=(...x)=>{const a=JSON.stringify(%s);f(...x);__av.push(a===JSON.stringify(%s)&&!ARRIVEE.photo)};document.querySelector('#bFin').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}" % (etat, etat))
        assert p.evaluate("S.pause && document.querySelectorAll('#fGarder,#fReprendre,#fJeter').length") == 3   # les boutons sont là avant les photos
        p.wait_for_function("document.querySelectorAll('.arrivee canvas.la').length === 3", timeout=40000); image(p, "arrivee"); dist = p.evaluate("S.dist")
        c = p.evaluate("""() => [...document.querySelectorAll('.arrivee canvas')].map(t => { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d'); x.drawImage(t, 0, 0, 24, 24); const d = x.getImageData(0, 0, 24, 24).data, n = new Set(); for (let i = 0; i < d.length; i += 4) n.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); return n.size; })""")
        dire("arrivee", couleurs=c, comme_avant=p.evaluate("__av"), titre=p.evaluate("document.querySelector('.arrivee h1').textContent"), cases=p.evaluate("[...document.querySelectorAll('.a-cases figcaption')].map(e=>e.innerText.replace('\\n',' : '))"), chiffres=p.evaluate("[...document.querySelectorAll('.arrivee dl div')].map(e=>e.innerText.replace('\\n',' '))"))
        assert min(c) > 25 and all(p.evaluate("__av")) and p.evaluate("[...document.querySelectorAll('.arrivee dt')].map(e=>e.textContent).join()").startswith("Temps,Distance,Moyenne,Dénivelé,Cadence"); p.click("#fReprendre"); p.wait_for_timeout(700); v = p.evaluate(VUE); assert not v["faux"] and p.evaluate("!S.pause && document.querySelector('#panneau').hidden") and 0 <= p.evaluate("S.dist") - dist < 40, v
        p.evaluate("document.querySelector('#bFin').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"); p.click("#fGarder"); p.wait_for_selector("#gMenu"); p.wait_for_function("/envoyée/.test(document.querySelector('#aNote').textContent)")   # sans attendre les photos
        envoi = [x for x in s.recu if x[0] == "POST" and x[1] == "/api/seance"]; assert len(envoi) == 1 and not re.search("image|canvas|moment|vus", envoi[0][2]), envoi
        neuves = set(p.evaluate("Object.keys(localStorage)")) - set(cles); dire("arrivee", cles_nouvelles=sorted(neuves)); assert neuves <= {"pkm_rameur", "riviere_encours", "riviere_rapport_velo", "bulle_arrivee_v1"}, neuves
        p.click("#gMenu"); p.wait_for_function("MENU.ouvert"); assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs")


def partage():
    """« Partager », une fois la sortie enregistrée : l'image en hauteur, à la première personne, envoyée une seule fois ; le code à scanner ; une panne se dit et se rattrape ; sans serveur, ou s'il ne connaît pas encore le partage, pas de bouton"""
    fin = "document.querySelector('#bFin').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"
    with ouvrir("leger=1&adversaires=1&hasard=3", taille=(1280, 720), reponses={"/api/moi": {"api": True, "inscrit": True}, "/api/seance": {"ok": True, "ids": []}}) as (p, s):
        envois = []; p.on("request", lambda r: envois.append((r.method, r.headers.get("content-type"), r.post_data_buffer)) if r.url.endswith("/api/partage") and r.method == "POST" else None)
        p.evaluate("()=>{" + FAUSSE_SORTIE + "}"); p.evaluate("()=>{window.__boucle=boucle;boucle=()=>{}}"); p.evaluate("async()=>{await __sortie({min:8,w:245,qui:'nino',apres:300,force:1.2});boucle=__boucle;requestAnimationFrame(boucle)}"); p.wait_for_timeout(300)
        # tout ce que l'arrivée sait dire, passé à la première personne
        dits = p.evaluate("""async () => { const R = new Set(), b = bilanDe(), h = hasard; for (let i = 0; i < 60; i++) for (const m of arriveeMoments(b)) R.add(aMoi(m.dit)).add(aMoi(m.detail)); for (const t of [...HAUTEURS, ...ENERGIES]) R.add(aMoi(t[1])); return [...R]; }""")
        assert len(dits) > 20 and not [t for t in dits if re.search(r"(?<!\w)([Tt]u|[Tt]a|[Tt]on|[Tt]es|[Tt]oi|t')(?!\w)", t)], dits
        p.evaluate(fin); assert not p.evaluate("!!document.querySelector('#gPartager')"); p.click("#fGarder"); p.wait_for_selector("#gPartager", state="attached"); p.wait_for_timeout(500); assert not p.is_visible("#gPartager")   # le serveur ne connaît pas encore /api/partage
        s.reponses["/api/partage"] = {"ok": True}; p.evaluate("relierPartager(document.querySelector('#panneau'))"); p.wait_for_selector("#gPartager"); del s.reponses["/api/partage"]   # il le connaît, puis tombe en panne
        p.wait_for_function("document.querySelectorAll('.arrivee canvas.la').length === 3", timeout=40000)
        p.evaluate("()=>{window.__ecrits=[];const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){__ecrits.push([t,Math.round(a[0]+this.measureText(t).width)]);return f.call(this,t,...a)}}")
        p.click("#gPartager"); p.wait_for_selector(".p-code button", timeout=60000); panne = p.evaluate("document.querySelector('.p-dit h1').textContent"); assert "pas partie" in panne and not p.evaluate("!!document.querySelector('.p-code svg')")
        s.reponses["/api/partage"] = {"ok": True}; p.click(".p-code button"); p.wait_for_selector(".p-code svg"); image(p, "partage")
        ecrits = p.evaluate("__ecrits"); mots = [t for t, _ in ecrits]; dire("partage", panne=panne, ecrits=mots, ko=[len(x[2]) // 1024 for x in envois]); assert max(d for _, d in ecrits) <= 1041 and mots[-8::2] == ["Temps", "Distance", "Moyenne", "Dénivelé"] and len(mots) == 14, ecrits   # rien ne déborde ; un titre, un lieu, le grand et son détail, deux petits, quatre chiffres
        assert len(envois) == 2 and all(m == "POST" and t == "image/jpeg" and o[:3] == b"\xff\xd8\xff" and 60e3 < len(o) < 1.5e6 for m, t, o in envois)
        t = p.evaluate("""() => { const t = document.querySelector('.p-image canvas'), g = t.getContext('2d'), n = (x, y, l, h) => { const d = g.getImageData(x, y, l, h).data, s = new Set(); for (let i = 0; i < d.length; i += 64) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); return s.size; }; return [t.width, t.height, n(60, 240, 950, 460), n(60, 925, 440, 200), n(580, 925, 440, 200)]; }""")
        assert t[:2] == [1080, 1440] and min(t[2:]) > 20, t   # trois vraies photos
        p.click(".p-dit > button"); assert p.evaluate("!document.querySelector('.partage') && !document.querySelector('.arrivee').hidden"); p.click("#gPartager"); p.wait_for_selector(".p-code svg"); assert len(envois) == 2; p.click(".p-dit > button")   # déjà partie : pas deux fois
        p.click("#gMenu"); p.wait_for_function("MENU.ouvert"); v = p.evaluate(VUE); assert not v["faux"] and not v["erreurs"] and not p.evaluate("Object.keys(localStorage).some(k => /partage/.test(k))"), v
        p.evaluate("()=>{D.api=false;ARRIVEE.carte={L:[{}]}}"); assert p.evaluate("boutonPartager()") == ""


def options():
    """ton poids et ta taille dans les Options : le poids de Poké Fit d'abord, puis réglés au doigt ou au clavier, gardés au prochain lancement"""
    moi = {"api": True, "inscrit": True, "poids": {"kg": 62.4, "jour": "2026-01-02"}}
    lu = "() => ({kg: $('mKgLu').value, masse: MASSE, auto: $('mPese').classList.contains('on'), main: $('mKgRegle').classList.contains('on'), garde: localStorage.getItem('bulle_poids'), erreurs: __erreurs})"
    with ouvrir("leger=1", reponses={"/api/moi": moi}, tactile=True) as (p, s):
        p.evaluate("ouvrirOptions()"); a = p.evaluate(lu); image(p, "options")
        p.locator("#mKgPlus").tap(); b = p.evaluate(lu)
        p.fill("#mKgLu", "71,5"); p.keyboard.press("Enter"); c = p.evaluate(lu); image(p, "options_main")
        p.fill("#mKgLu", "7"); p.keyboard.press("Enter"); d = p.evaluate(lu)
        cm = "() => [$('mCmLu').value, AIR, $('mCmRegle').classList.contains('on'), localStorage.getItem('bulle_taille')]"; g = p.evaluate(cm)
        p.locator("#mCmPlus").tap(); g += p.evaluate(cm); p.fill("#mCmLu", "1,9"); p.keyboard.press("Enter"); h = p.evaluate(cm); image(p, "options_taille")
        haut = p.evaluate("[...document.querySelectorAll('#mPoids button, #mTaille button')].map(b => Math.round(b.getBoundingClientRect().height))")
        p.reload(); p.wait_for_function("typeof MENU !== 'undefined' && MENU.ouvert && CHANTIER.pret", timeout=30000); p.evaluate("ouvrirOptions()"); e = p.evaluate(lu); k = p.evaluate(cm)
        p.locator("#mPese").tap(); f = p.evaluate(lu)
        dire("options", pokefit=a, plus=b, clavier=c, impossible=d, relance=e, retour=f, hauteurs=haut, taille=[g, h, k])
        assert a["kg"] == "62,4" and a["masse"] == 72.4 and a["auto"] and not a["main"] and a["garde"] is None
        assert b["kg"] == "63" and b["masse"] == 73 and b["main"] and not b["auto"]
        assert c["masse"] == 81.5 and d["masse"] == 81.5 and d["kg"] == "71,5" and e["masse"] == 81.5 and e["main"]
        assert g[0] == "175" and not g[2] and g[3] is None and g[4] == "176" and g[6] and h[0] == "190" and h[1] > g[1] and k == h
        assert f["masse"] == 72.4 and f["auto"] and f["garde"] is None and min(haut) >= 40 and not f["erreurs"]


def pont():
    """le petit pont la nuit, un cycliste devant et un derrière (Kiki, 29/12) : leur halo garde la largeur de la route, posé sur le pont, et la route ne devient jamais blanche"""
    with ouvrir("leger=1&diag=1&adversaires=0&ambiance=nuit&morceaux=0&s=30") as (p, s):
        pas_a_pas(p); r = p.evaluate("""() => { const gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, t = new Uint8Array(W * H * 4), L = [], vrai = dessiner; __b.pose(30, 10);
          for (const s of [36, 44, 50, 56, 63, 69, 78, 90]) { S.s = s; dessiner = () => {}; __b.image(); dessiner = vrai; LUEURS.n = 0; for (const d of [8, -6]) lueurDevant(s + d, trajectoire(s + d) - 1.6); envoyerLueurs(); dessiner(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, t);
            let blanc = 0; for (let i = 0; i < t.length; i += 4) if (t[i] > 249 && t[i + 1] > 244 && t[i + 2] > 224) blanc++; const P = LUEURS.m.geometry.attributes.position, C = LUEURS.cols, large = []; for (let q = 0; q < LUEURS.n * LUEURS.rangs.length; q++) large.push(Math.hypot(P.getX(q * C + 7) - P.getX(q * C + 4), P.getZ(q * C + 7) - P.getZ(q * C + 4)));
            L.push([s, blanc, +Math.min(...large).toFixed(2)]); } return {L, erreurs: __erreurs}; }"""); dire("pont", **r); assert all(b < 200 and l > 3.5 for _, b, l in r["L"]) and not r["erreurs"]


def a_jour():
    """une nouvelle version en ligne : la page revenue devant se recharge, à l'accueil seulement, et une seule fois"""
    dit = {"v": None, "lu": 0}; revenir = "async () => { document.dispatchEvent(new Event('visibilitychange')); await new Promise(r => setTimeout(r, 1200)); }"
    def repondre(r):
        dit["lu"] += 1; r.fulfill(body=dit["v"], content_type="text/plain") if dit["v"] else r.continue_()
    def recharge(p, avant="() => {}"):
        """la page s'est-elle rechargée ?"""
        p.evaluate(avant); p.evaluate("window.__moi = 1")
        try: p.evaluate(revenir)
        except Exception as e: assert "context was destroyed" in str(e) or "navigation" in str(e), e
        p.wait_for_function("typeof CHANTIER !== 'undefined' && CHANTIER.pret && MENU.ouvert | !!S.mode", timeout=60000); return p.evaluate("!window.__moi")
    with ouvrir("leger=1") as (p, s):
        p.route("**/version.txt", repondre); R = {"pareille": recharge(p)}; lu = dit["lu"]
        dit["v"] = "<html>connexion</html>"; R["connexion"] = recharge(p); dit["v"] = "0123456789ab"
        R["options"] = recharge(p, "() => ouvrirOptions()"); p.evaluate("fermerOptions()")
        R["en_sortie"] = recharge(p, "() => { S.mode = 'vraie'; MENU.ouvert = false; }"); R["en_pause"] = recharge(p, "() => { S.pause = true; }"); p.evaluate("ouvrirMenu()")
        R["nouvelle"] = recharge(p); R["encore_la_meme"] = recharge(p); e = p.evaluate("__erreurs"); dire("a_jour", **R, lu=lu, erreurs=e)
        assert lu == 1 and not e and [q for q, v in R.items() if v] == ["nouvelle"]


PARTIES = {f.__name__: f for f in (bluetooth, cable, tacx, duo, faux_ami, circuits, rapport, bots_a_deux, loin, ligne, messages, fantome, ambiances, nuit, visibilite, adversaires, rencontres, arrivee, partage, options, pont, a_jour)}
if __name__ == "__main__":
    noms = [a for a in sys.argv[1:] if a in PARTIES]
    if len(noms) == 1:
        PARTIES[noms[0]]()
        print(noms[0], ": tout va bien")
    else:
        t0, suite = time.time(), sys.argv[sys.argv.index("--images"):] if "--images" in sys.argv else []
        sys.path.insert(0, str(ICI.parent)); import fabriquer; fabriquer.page(ICI.parent / "dist")
        with ThreadPoolExecutor(3) as ex:
            R = list(ex.map(lambda n: (n, subprocess.run([sys.executable, __file__, n, *suite], capture_output=True, text=True, encoding="utf-8")), noms or PARTIES))
        for n, r in R:
            print(r.stdout.strip() if not r.returncode else f"{n} : RATÉ\n{r.stdout}{r.stderr[-1500:]}")
        print(f"{round(time.time() - t0)} s")
        sys.exit(any(r.returncode for _, r in R))

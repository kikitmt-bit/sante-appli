"""Le vestiaire marche-t-il ? python tests/vestiaire.py [images choix1 choix2 choix3 choix4 garder fantome nouveautes doigt ecrans formes couleurs temps] (~2 min ; rien : tout, plusieurs parties à la fois, la vitesse seule à la fin)

    les images    une case par pièce dans chaque coureur/v-….webp (sinon : outils/vignettes.py)
    les choix     chaque étiquette s'ouvre, chaque pièce se met, « Annuler » revient exactement en arrière, « Au hasard », les tenues gardées, « C'est bon ! », « Ne rien garder »
    fantome       il te suit tant qu'on ne lui choisit rien ; après, son personnage et son vélo sont à lui, gardés à part, et les tiens n'ont pas bougé
    nouveautes    ce qui n'a jamais été vu est annoncé au menu, sur les étiquettes, en entrant ; regardé, il ne l'est plus ; une pièce gagnée le devient toute seule
    au doigt      toucher le casque, le maillot, la roue… ouvre la bonne étiquette ; glisser fait tourner, sur sa lancée ; la molette approche ; les quatre portraits du haut
    les écrans    aucun bouton sous 60 points sur l'écran du vélo, rien qui dépasse ni ne se couvre, sur cinq tailles d'écran
    les formes    après 60 choix au hasard, les morceaux gardés en mémoire (essayage.js) sont les mêmes, au dixième de millimètre, que s'ils venaient d'être faits
    les couleurs  sur chaque pièce, chaque couleur proposée se voit
    la vitesse    sur un ordinateur ralenti quatre fois : le travail d'un choix, famille par famille, et la plus longue image figée"""
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ICI = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ICI / "outils"))
from PIL import Image
from essai import ouvrir

ERR = []
def vrai(c, quoi):
    print(("  bon  " if c else "  RATÉ ") + quoi)
    if not c:
        ERR.append(quoi)

# chaque étape de l'arrondi (affiner), sur une tenue neuve
ARRONDIR = """async () => { const L = []; viderEssayage0(); essayer(); while (VEST.travail) avancerEssayage(); VEST.e.fin = 1; for (let k = 0; k < 12; k++) { const e = VEST.e, G = () => Figurine.corpsDe(VEST.e).parent.children.filter(o => o.userData.partie && o.userData.fin > 1).map(o => o.userData.partie), a = G();
  const t = performance.now(); affiner(); const d = performance.now() - t; if (VEST.calme === Infinity) break; L.push([G().find(n => !a.includes(n)) || (VEST.e === e ? "le vélo" : "ses os"), d]); await new Promise(r => setTimeout(r, 30)); } return L; }"""
ATTENDRE = "() => VEST.e && !VEST.travail"
FORMES = r"""async N => {
  const emp = g => { let x = 2166136261; const A = g.attributes; for (const k of Object.keys(A).sort()) { const a = A[k].array, u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); for (let i = 0; i < u.length; i++) x = Math.imul(x ^ u[i], 16777619); } return x >>> 0; };
  const tous = m => { const L = []; m.traverse(o => o.isMesh && L.push(o.name + emp(o.geometry))); return L.sort().join(); }, faux = [];
  /* l'angle où il a tourné change un arrondi, d'un milliardième, et parfois le coin où commence un anneau : on compare alors les coins un à un, où qu'ils soient dans la liste (un dixième de mm, une teinte sur mille) */
  const pareils = (m, w) => { const M = x => { const L = []; x.traverse(o => o.isMesh && L.push(o)); return L; }, A = M(m), B = M(w); return A.length === B.length && A.every((o, q) => { const a = o.geometry.attributes, b = B[q].geometry.attributes, n = a.position.count; if (n !== b.position.count) return false;
    const vu = (u, v) => { const P = u.position.array, Q = v.position.array, C = u.color && u.color.array, D = v.color && v.color.array, c = C && C.length / n; for (let i = 0; i < n; i++) { let ok = false; for (let g = 0; g < n && !ok; g++) { const j = (i + g) % n; ok = Math.abs(P[3 * i] - Q[3 * j]) < 1e-4 && Math.abs(P[3 * i + 1] - Q[3 * j + 1]) < 1e-4 && Math.abs(P[3 * i + 2] - Q[3 * j + 2]) < 1e-4; for (let z = 0; ok && C && z < c; z++) ok = Math.abs(C[c * i + z] - D[c * j + z]) <= (C instanceof Float32Array ? 1e-3 : 1); } if (!ok) return false; } return true; };
    return vu(a, b) && vu(b, a); }); }; let gardees = 0, refaites = 0, ms = 0;
  const fairePartie0 = fairePartie; window.__faites = 0; const autre = await Coureur.equipage({velo: VeloPop.fabriquer(equipementPuys(false).velo)});
  for (let i = 0; i < N; i++) { const R = RAYONS[i % RAYONS.length]; tirerTenue(VEST.fc, VEST.fv, i % 5 ? R : null); essayer(); const T = VEST.travail, avant = Figurine.PARTIES.map(n => partieGardee(n, T.f));
    while (VEST.travail) avancerEssayage(); const montes = VEST.e.coureur; let L = {}; montes.traverse(o => { if (o.userData.partie) L[o.userData.partie] = o; });
    for (const [j, n] of Figurine.PARTIES.entries()) { if (!L[n]) { faux.push([i, n, "absente"]); continue; } avant[j] ? gardees++ : refaites++; if (!avant[j]) continue;
      const neuf = fairePartie(autre, n, T.f, L[n].userData.fin); ESSAYAGE.parties[n].pop(); if (tous(neuf) !== tous(L[n]) && !pareils(neuf, L[n])) faux.push([i, n, "différente"]); jeterFormes(neuf); } }
  return {faux, gardees, refaites}; }"""
TEINTES = r"""async () => {   // pour chaque pièce, chaque couleur proposée change au moins un point de l'image
  const emp = o => { let x = 2166136261; o.traverse(m => { const a = m.isMesh && m.geometry.attributes.color; if (!a) return; const u = new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength); for (let i = 0; i < u.length; i++) x = Math.imul(x ^ u[i], 16777619); }); return x >>> 0; };
  const fait = () => { essayer(); while (VEST.travail) avancerEssayage(); return emp(VEST.e.groupe); }, dep = JSON.stringify([VEST.fc, VEST.fv]), R = []; let n = 0;
  for (const [ri, r] of RAYONS.entries()) for (const [fi, f] of r.familles.entries()) { VEST.rayon = ri; VEST.fam = fi; const P = piecesDe(f); if (P.plusieurs && !unSeul(f)) continue;
    for (const v of Object.keys(P.choix)) for (const coupe of f.k === "motif" ? ["maillot", "long"] : [null]) { [VEST.fc, VEST.fv] = JSON.parse(dep); if (coupe) VEST.fc.haut = coupe; const F = f.velo ? VEST.fv : VEST.fc; poserPiece(f, F, v); VEST.F = ficheDe("moi"); const T = teintesDe(f), a = T.length && fait();
      for (const [k, i, nom] of T) { const O = i === null ? F : F[k], c = i === null ? k : i, vieux = O[c]; O[c] = "#12AB34"; n++; if (fait() === a) R.push(r.nom + " " + v + " : " + nom); O[c] = vieux; } }
    await new Promise(r => setTimeout(r)); }
  [VEST.fc, VEST.fv] = JSON.parse(dep); VEST.rayon = null; fait(); return [n, R]; }"""
TEMPS = r"""async () => {   // le travail seul (sans l'image, que cet ordinateur-ci dessine sans carte graphique) : pour chaque pièce, le total et le plus long morceau d'un seul tenant
  const R = []; const essaie = () => { essayer(); let t = 0, max = 0; while (VEST.travail) { const a = performance.now(); avancerEssayage(); const d = performance.now() - a; t += d; max = Math.max(max, d); } return [t, max]; };
  const depart = JSON.stringify([VEST.fc, VEST.fv]); for (let i = 0; i < 3; i++) { viderEssayage0(); essaie(); }
  for (const [ri, rayon] of RAYONS.entries()) for (const [fi, f] of rayon.familles.entries()) { VEST.rayon = ri; VEST.fam = fi; const p = piecesDe(f), T = [], C = [];
    for (const v of Object.keys(p.choix)) { [VEST.fc, VEST.fv] = JSON.parse(depart); const F = f.velo ? VEST.fv : VEST.fc; VEST.F = ficheDe("moi"); if (porte(f, v)) continue; if (p.plusieurs) F[f.k] = []; poserPiece(f, F, v, true); T.push(essaie()); }
    [VEST.fc, VEST.fv] = JSON.parse(depart); essaie(); for (const [k, i] of teintesDe(f)) { const F = f.velo ? VEST.fv : VEST.fc; if (i === null) F[k] = "#12AB34"; else F[k][i] = "#12AB34"; C.push(essaie()); [VEST.fc, VEST.fv] = JSON.parse(depart); essaie(); }
    await new Promise(r => setTimeout(r, 0)); R.push([rayon.nom + (f.nom ? " / " + f.nom : ""), T, C]); }
  return R; }"""

PARTIES = ["choix1", "choix2", "choix3", "choix4", "couleurs", "doigt", "ecrans", "garder", "fantome", "formes", "nouveautes", "images"]
if len(sys.argv) < 2:   # tout : chaque partie dans sa fenêtre, quatre à la fois (deux sur le PC de Kiki : 7,7 Go) ; la vitesse se mesure seule, à la fin
    with ouvrir("leger=1&diag=1&morceaux=0"):   # fabrique la page une fois
        pass
    seule = lambda n: (lambda t, r: (n, r.returncode, r.stdout + r.stderr[-1500:], time.time() - t))(time.time(), subprocess.run([sys.executable, __file__, n], capture_output=True, text=True))
    with ThreadPoolExecutor(4 if os.environ.get("BULLE_CHROME") else 2) as ex:
        R = list(ex.map(seule, PARTIES))
    R.append(seule("temps"))
    for n, code, texte, t in R:
        print(f"{n} ({t:.0f} s)\n{texte.rstrip()}")
    print("TOUT EST BON" if not any(c for _, c, _, _ in R) else "RATÉ : " + ", ".join(n for n, c, _, _ in R if c)); sys.exit(any(c for _, c, _, _ in R))
veut = lambda *n: any(x in sys.argv[1:] for x in n)

with ouvrir("leger=1&diag=1&morceaux=0", dossier="dist") as (p, s):
    p.wait_for_function("COUREUR.etat === 'pret'"); p.set_default_timeout(20000)
    p.evaluate("window.viderEssayage0 = () => { for (const n in ESSAYAGE.parties) for (const q of ESSAYAGE.parties[n]) if (!q.m.parent) jeterFormes(q.m); ESSAYAGE.parties = {}; }")
    ouvre = lambda: (p.evaluate("ouvrirVestiaire()"), p.wait_for_function(ATTENDRE))
    etat = lambda: p.evaluate("etatVestiaire()")
    if veut("images"):
        N = p.evaluate("Object.fromEntries([['fantome', FANTOMES_V().length], ...RAYONS.flatMap(r => r.familles.map(f => [f.images || f.k, Object.keys(piecesDe(f).choix).length]))])")
        faux = [n for n, k in N.items() if not (f := ICI / "coureur" / f"v-{n}.webp").exists() or Image.open(f).size != (288 * k, 192)]
        vrai(not faux, f"{len(N)} bandes, {sum(N.values())} pièces" + (f" ; à refaire : {faux}" if faux else ""))

    if veut(*(C := {"choix1": range(0, 3), "choix2": range(3, 10), "choix3": range(10, 17), "choix4": range(17, 24)})):
        ouvre(); p.evaluate("VEST.r.render = () => {}"); depart = etat();   # rien n'est peint : ici on compte des choix (une image coûte une demi-seconde sans carte graphique)
        p.wait_for_function(ATTENDRE)
        rate, vus = [], 0; vrai(p.evaluate("RAYONS.length") == 24, "vingt-quatre étiquettes")
        for r in [r for c, L in C.items() if veut(c) for r in L]:
            if not p.query_selector(f"[data-rayon='{r}']"): p.click("[data-qui='moi.velo']")
            if p.evaluate("VEST.rayon") != r: p.click(f"[data-rayon='{r}']")
            for f in range(p.evaluate("RAYONS[VEST.rayon].familles.length")):
                if p.query_selector(f"[data-fam='{f}']"): p.click(f"[data-fam='{f}']")
                n = p.locator(".v-piece").count(); avant = etat()
                for i in (0, n - 1):
                    q = p.locator(".v-piece").nth(i); mis = q.get_attribute("aria-pressed") == "true"; q.click(); vus += 1
                    if mis != (etat() == avant) and not p.evaluate("!!piecesDe(famille()).plusieurs"): rate.append((r, f, i))
                    while p.evaluate("VEST.passe.length"): p.click(".v-annuler")
                    if etat() != avant: rate.append((r, f, i, "annuler"))
                for i in range(p.locator("[data-teinte]").count() or (1 if p.locator("[data-c]").count() else 0)):
                    if p.locator("[data-teinte]").count(): p.locator("[data-teinte]").nth(i).click()
                    p.locator("[data-c][aria-pressed=false]").nth(1).click(); vus += 1
                    if etat() == avant: rate.append((r, f, "teinte", i))
                    p.click(".v-annuler")
        vrai(not rate and etat() == depart, f"{vus} choix posés puis annulés" + (f" ; ratés : {rate}" if rate else ""))
    if veut("garder"):
        ouvre(); depart = etat(); p.wait_for_function(ATTENDRE); p.click(".v-hasard"); h = etat(); p.wait_for_function(ATTENDRE); vrai(h != depart, "« Au hasard » change la tenue")
        p.click("[data-ranger='1']"); p.click(".v-annuler"); vrai(etat() == depart, "« Annuler » la rend"); p.click("[data-mettre='1']"); p.wait_for_function(ATTENDRE)
        vrai(p.evaluate("JSON.stringify([VEST.fc, VEST.fv])") == p.evaluate("h => JSON.stringify(JSON.parse(h).slice(0, 2))", h), "une tenue gardée se remet telle quelle")
        poids = p.evaluate("localStorage.getItem(Object.keys(localStorage).find(k => k.includes('bulle_tenues'))).length"); vrai(2000 < poids < 60000, f"elle pèse {poids / 1000:.0f} ko, avec son image")
        p.click("[data-ranger='1']"); vrai(p.locator("[data-ranger='1']").inner_text() == "Remplacer ?", "une place prise demande avant de remplacer")
        # une pièce dans le dos se porte en plus du haut, et du foulard
        L = ["[data-rayon='%d']" % i for i in p.evaluate("['Cou', 'Dos', 'Haut'].map(n => RAYONS.findIndex(R => R.nom === n))")]; p.click(L[0]); p.click("[data-v=foulard]"); p.click(L[1]); p.click("[data-v=cape]"); p.click(L[2]); p.locator(".v-piece[aria-pressed=false]").nth(3).click()
        a = p.evaluate("[...VEST.fc.extras].sort().join()"); p.click(L[1]); mis = p.locator(".v-piece[aria-pressed=true]").inner_text(); p.click("[data-v='']"); vrai((a, mis, p.evaluate("VEST.fc.extras.join()")) == ("cape,foulard", "Cape", "foulard"), "la cape se porte avec tous les hauts, et s'enlève sans toucher au foulard")
        voulu = p.evaluate("JSON.stringify([VEST.fc, VEST.fv, VEST.G])"); p.click(".v-ok"); p.wait_for_function("!VEST.el", timeout=60000)
        vrai(p.evaluate("JSON.stringify([...(t => [t.corps, t.velo])(tenueBulle(lireTenue(), false, true)), GARDEROBE])") == voulu, "« C'est bon ! » garde tout")
    if veut("fantome"):
        ouvre(); moi = "JSON.stringify([VEST.fc, VEST.fv])"; depart = p.evaluate(moi); p.click("[data-qui='fantome.perso']"); p.wait_for_function(ATTENDRE)
        p.click("[data-fantome=drap]"); p.wait_for_function(ATTENDRE); vrai(p.evaluate("[VEST.G.tenue, VEST.F.corps.tete, VEST.G.corps]") == ["drap", "drap", None], "le fantôme prend une tenue toute faite, et te suit toujours")
        p.click("[data-rayon='0']"); p.click("[data-v=foot]"); p.wait_for_function(ATTENDRE); vrai(p.evaluate("[VEST.G.corps.tete, VEST.G.corps.haut, VEST.G.velo, [...VEST.fiche.extras].join()]") == ["foot", "drap", None, "drap"], "une pièce choisie : son personnage devient le sien, et garde le reste du drap")
        p.click("[data-qui='fantome.velo']"); p.click("[data-v=gravel]"); p.locator("[data-c]").nth(4).click(); p.wait_for_function(ATTENDRE); vrai(p.evaluate("[VEST.G.velo.cadre, VEST.G.velo.couleurs.cadre === Object.keys(TEINTES)[4]]") == ["gravel", True] and p.evaluate(moi) == depart, "son vélo aussi ; tes affaires n'ont pas bougé")
        voulu = p.evaluate("JSON.stringify(VEST.F)"); p.click(".v-ok"); p.wait_for_function("!VEST.el", timeout=60000); p.evaluate("location.reload()"); p.wait_for_timeout(500); p.wait_for_function("typeof COUREUR !== 'undefined' && COUREUR.etat === 'pret'", timeout=60000)
        vrai(p.evaluate("JSON.stringify(tenueFantome())") == voulu, "la page rouverte, il est pareil"); vrai(p.evaluate("localStorage.getItem('bulle_fantome_v1')") == '{"tenue":"drap"}', "l'ancienne clé garde sa forme")
        p.evaluate("window.viderEssayage0 = () => {}"); ouvre(); p.click("[data-qui='fantome.perso']"); p.wait_for_function(ATTENDRE); p.click("[data-comme=corps]"); p.wait_for_function(ATTENDRE); vrai(p.evaluate("JSON.stringify(VEST.F.corps) === JSON.stringify(tenueBulle({corps: VEST.fc, velo: VEST.fv}, false, true).corps)"), "« Habillé comme moi »")
        p.click("[data-fantome=simple]"); p.wait_for_function(ATTENDRE); vrai(p.evaluate("VEST.G") == {"tenue": "simple", "corps": None, "velo": None}, "« Tout en blanc » : de nouveau ton double")
        p.click(".v-hasard"); p.wait_for_function(ATTENDRE); vrai(p.evaluate("!!VEST.G.corps && !!VEST.G.velo") and p.evaluate(moi) == depart, "« Au hasard » n'habille que lui"); p.click(".v-sortir")
    if veut("nouveautes"):
        p.evaluate("for (const R of RAYONS) for (const f of R.familles) marquerVues(f)"); tout, au_menu = lambda: p.evaluate("neuvesToutes().length"), lambda: p.evaluate("majNouveautes(), [mbNeuf.hidden, mbNeuf.textContent]")
        vrai(tout() == 0 and au_menu()[0], "tout a été ouvert : plus rien de nouveau, ni au vestiaire ni au menu")
        p.evaluate("""NOUVEAU.vus.delete("barbe:guidon"); NOUVEAU.vus.delete("velo.guidon:papillon"); NOUVEAU.vus.delete("marques:boucle"); garderVus(); NOUVEAU.vus = null"""); vrai(tout() == 3 and au_menu() == [False, "3 nouveautés"], "trois pièces jamais vues : le menu les annonce, même après une relecture")
        ouvre(); vrai(p.locator("[data-neuf]").count() == 3 and p.locator(".v-col .v-point").count() == 2 and p.locator("[data-qui='moi.velo'] .v-point:not([hidden])").count() == 1, "le vestiaire les montre en entrant, sur leurs étiquettes et du côté du vélo"); av = etat(); q = p.locator("[data-neuf*='boucle']"); q.click(); p.wait_for_function(ATTENDRE)
        vrai("boucle" in p.evaluate("VEST.fc.marques") and p.locator(".v-neuf").count() == 1, "toucher une nouveauté ouvre son étiquette et la met"); p.click(".v-annuler"); vrai(etat() == av, "« Annuler » la retire"); p.click(".v-mes"); vrai(p.locator("[data-neuf]").count() == 2, "une fois regardée, elle n'est plus nouvelle")
        p.evaluate("GAINS['barbe:guidon'] = {dit: 'essai', ok: () => window.__gagne}; NOUVEAU.n = null"); vrai(tout() == 1, "une pièce à gagner n'est pas annoncée"); p.evaluate("window.__gagne = true"); vrai(tout() == 2, "gagnée, elle devient nouvelle toute seule"); p.evaluate("delete GAINS['barbe:guidon']"); p.click(".v-sortir"); p.wait_for_function("!VEST.el")
        ouvre(); avant = p.evaluate("JSON.stringify([lireTenue(), GARDEROBE])"); p.click(".v-hasard"); vrai(p.locator(".v-sortir").inner_text() == "Ne rien garder", "« Fermer » prévient quand on a changé quelque chose"); p.click(".v-sortir")
        vrai(p.evaluate("!VEST.el && !VEST.r") and avant == p.evaluate("JSON.stringify([lireTenue(), GARDEROBE])"), "« Ne rien garder » ne garde rien, et rend la mémoire")

    if veut("doigt"):
        ouvre(); p.wait_for_timeout(1500); faux = []
        for nom, ou, r in [("le casque", "_vv.setFromMatrixPosition(VEST.e.os.head.matrixWorld).add({x:0,y:.14,z:0})", ["Casque"]), ("le torse", "_vv.setFromMatrixPosition(VEST.e.os.spine_03.matrixWorld).add({x:0,y:.05,z:-.05})", ["Haut"]), ("la cuisse", "_vv.setFromMatrixPosition(VEST.e.os.thigh_l.matrixWorld).add({x:0,y:-.1,z:.1})", ["Bas"]),
                           ("la roue avant", "_vv.setFromMatrixPosition(VEST.e.vo.roue_av.matrixWorld).add({x:0,y:-.1,z:.15})", ["Roues"]), ("la roue arrière", "_vv.setFromMatrixPosition(VEST.e.vo.roue_ar.matrixWorld).add({x:0,y:-.1,z:-.15})", ["Roues"]), ("le cadre", "VEST.plateau.localToWorld(_vv.set(0,.56,.02))", ["Cadre"]), ("la main", "_vv.setFromMatrixPosition(VEST.e.vo.cocotte_l.matrixWorld)", ["Gants", "Guidon"])]:
            p.evaluate("VEST.quoi = 'perso'; ouvrirRayon(null); dessinerVestiaire()"); p.wait_for_timeout(900)
            x, y = p.evaluate("() => { VEST.e.groupe.updateMatrixWorld(true); const v = " + ou + ".project(VEST.cam), c = VEST.r.domElement.getBoundingClientRect(); return [c.x + (v.x * .5 + .5) * c.width, c.y + (.5 - v.y * .5) * c.height]; }"); p.mouse.click(x, y)
            a = p.evaluate("VEST.rayon === null ? null : RAYONS[VEST.rayon].nom"); a in r or faux.append((nom, a))
        vrai(not faux, "toucher une pièce ouvre son étiquette" + (f" ; raté : {faux}" if faux else ""))
        p.evaluate("VEST.quoi = 'perso'; ouvrirRayon(null); dessinerVestiaire(); VEST.r.render0 = VEST.r.render; VEST.r.render = () => {}; 0"); p.wait_for_timeout(600); p.mouse.move(800, 400); p.mouse.down()   # sans rien peindre : une image coûte ici plus de temps que le geste
        for k in range(1, 9): p.mouse.move(800 + 25 * k, 400 + k); p.wait_for_timeout(16)
        p.mouse.up(); t = p.evaluate("[VEST.tourne, VEST.lance, VEST.rayon]"); p.wait_for_timeout(3500); u = p.evaluate("[VEST.tourne, VEST.lance]")
        vrai(t[0] < -30 and t[1] < 0 and t[2] is None and u[0] < t[0] and u[1] == 0, f"glisser le fait tourner de {-t[0]:.0f}°, puis de {t[0] - u[0]:.0f}° sur sa lancée, sans rien ouvrir"); p.mouse.wheel(0, -500); p.wait_for_timeout(100); vrai(p.evaluate("VEST.zoom") > 1.5, "la molette l'approche"); p.evaluate("VEST.r.render = VEST.r.render0; 0")
        p.wait_for_function("VEST.calme === Infinity && !VEST.photo && Object.keys(VEST.portraits).length === 2", timeout=60000); vrai(p.evaluate("new Set(['moi', 'fantome'].flatMap(q => [VEST.portraits[q].perso, VEST.portraits[q].velo]).filter(x => x.length > 2000)).size") == 4, "les quatre portraits du haut se font tout seuls")
        o = p.evaluate("localStorage.getItem('bulle_portraits_v1')"); p.click(".v-hasard"); p.wait_for_timeout(200); p.click(".v-sortir"); vrai(p.evaluate("localStorage.getItem('bulle_portraits_v1')") == o, "rien gardé : les portraits d'une tenue essayée ne restent pas")
    if veut("ecrans"):
        ouvre()
        for L, H, mini in [(1920, 1080, 60), (1366, 768, 36), (844, 390, 26), (390, 844, 28), (1080, 1920, 40)]:
            p.set_viewport_size({"width": L, "height": H}); p.wait_for_timeout(150); mal = []
            for q, r, f in p.evaluate("[['moi', null, 0], ['fantome', null, 0], ...RAYONS.flatMap((R, i) => R.familles.map((_, f) => ['moi', i, f]))]"):
                p.evaluate("([q, r, f]) => { VEST.qui = q; ouvrirRayon(r); VEST.fam = f; dessinerVestiaire(); }", [q, r, f])
                mal += p.evaluate("""m => { const L = [], E = VEST.el, V = b => b.getBoundingClientRect(), nom = b => b.innerText || b.ariaLabel; for (const b of E.querySelectorAll("button")) { const r = V(b); if (!r.width) continue; if (Math.min(r.width, r.height) < m) L.push([nom(b), Math.round(r.width), Math.round(r.height)]);
                    if (r.bottom > innerHeight + 1 || r.top < -1) L.push([nom(b), "hors de l'écran"]); if (!b.closest(".v-file,.v-nuancier,.v-rayons" + (innerWidth < 700 ? ",.v-titre" : "")) && (r.left < -1 || r.right > innerWidth + 1)) L.push([nom(b), "dépasse"]);
                    const s = b.querySelector("span"); if (b.scrollWidth > b.clientWidth + 1 || s && s.scrollWidth > s.clientWidth + 1) L.push([nom(b), "trop long"]); }
                  const B = V(E.querySelector(".v-bande")), S = V(E.querySelector(".v-scene")); if (B.bottom > innerHeight + 1 || S.height < innerHeight * .3) L.push(["la bande", Math.round(B.height), Math.round(S.height)]);
                  const se = (a, b) => a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, X = [...E.querySelectorAll(".v-haut button,.v-outils button,.v-bande,.v-col")].map(x => [x.className || nom(x), V(x)]); for (const [i, a] of X.entries()) for (const b of X.slice(i + 1)) if (se(a[1], b[1])) L.push([a[0], b[0], "se couvrent"]); return L; }""", mini)
            u = sorted({str(m) for m in mal}); vrai(not u, f"{L} × {H} : boutons assez grands, rien qui dépasse ni ne se couvre" + (f" ; {u[:8]}" if u else ""))

    if veut("formes"):
        ouvre(); p.evaluate("cancelAnimationFrame(VEST.raf)"); F = p.evaluate(FORMES, 60); vrai(not F["faux"], f"{F['gardees']} morceaux resservis, {F['refaites']} refaits, tous exacts" + (f" ; {F['faux'][:5]}" if F["faux"] else ""))
    if veut("couleurs"):
        ouvre(); p.evaluate("cancelAnimationFrame(VEST.raf)"); n, rien = p.evaluate(TEINTES); vrai(not rien, f"{n} couleurs posées, toutes se voient" + (f" ; sauf : {rien}" if rien else ""))
    if veut("temps"):   # un ordinateur ralenti quatre fois
        fins = "[...Figurine.corpsDe(VEST.e).parent.children.filter(o => o.userData.partie).map(o => o.userData.partie + o.userData.fin), 'velo' + (VEST.e.fin || 1)].sort().join()"
        tout = "bras2,jambes2,tete2,torse2,velo2"; ouvre(); p.wait_for_function(f"{fins} === '{tout}'"); vrai(True, "tout s'arrondit dès qu'on s'arrête, le vélo aussi"); p.click("[data-rayon='1']"); p.wait_for_timeout(200); p.locator(".v-piece[aria-pressed=false]").nth(1).click(); p.wait_for_function(ATTENDRE)
        vrai(p.evaluate(fins) == tout.replace("tete2", "tete1"), "un choix se voit d'abord tout de suite, et ne touche pas au reste"); p.wait_for_function(f"{fins} === '{tout}'"); p.click(".v-annuler"); p.wait_for_function(ATTENDRE); p.wait_for_function(f"{fins} === '{tout}'"); p.evaluate("cancelAnimationFrame(VEST.raf)")
        cdp = p.context.new_cdp_session(p); cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
        A = p.evaluate(ARRONDIR); print("  arrondir, morceau par morceau : " + ", ".join(f"{n} {t:.0f}" for n, t in A) + " ms"); vrai(max(t for _, t in A) < 450, f"aucun ne fige l'image plus de {max(t for _, t in A):.0f} ms")
        R = p.evaluate(TEMPS); cdp.send("Emulation.setCPUThrottlingRate", {"rate": 1})
        tout = [t for _, T, C in R for t in T + C]
        for nom, T, C in R:
            m = lambda L, i: f"{sum(x[i] for x in L) / len(L):4.0f} (au pire {max(x[i] for x in L):4.0f})" if L else "      -        "
            print(f"  {nom:24} une pièce {m(T, 0)} ms, une couleur {m(C, 0)} ms, d'un seul tenant {max(x[1] for x in T + C):4.0f} ms")
        moy = sum(t[0] for t in tout) / len(tout); vrai(moy < 150, f"{moy:.0f} ms par choix en moyenne, {sum(t[0] < 150 for t in tout) * 100 // len(tout)} % sous 150 ms, le pire {max(t[0] for t in tout):.0f}")
    e = p.evaluate("__erreurs"); vrai(not e, "aucune erreur dans la page" + (f" : {e[:3]}" if e else ""))
sys.exit(bool(ERR))

"""Le vestiaire marche-t-il ? python tests/vestiaire.py [images choix1 choix2 choix3 choix4 garder nouveautes doigt formes couleurs temps] (~2 min ; rien : tout, plusieurs parties à la fois, la vitesse seule à la fin)

    les images    une case par pièce dans chaque coureur/v-….webp (sinon : outils/vignettes.py)
    les choix     chaque famille s'ouvre, chaque pièce se met, « Annuler » revient exactement en arrière, « Au hasard », les tenues gardées, le fantôme, « C'est bon ! », « Ne rien garder »
    nouveautes    ce qui n'a jamais été vu est annoncé au menu, sur les rayons, en entrant ; regardé, il ne l'est plus ; une pièce gagnée le devient toute seule
    au doigt      toucher le casque, le maillot, la roue… ouvre le bon rayon ; aucun bouton sous 60 points sur l'écran du vélo, rien qui dépasse, sur quatre tailles d'écran
    les formes    après 60 choix au hasard, les morceaux gardés en mémoire (essayage.js) sont les mêmes, au nombre près, que s'ils venaient d'être faits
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
  const tous = m => { const L = []; m.traverse(o => o.isMesh && L.push(o.name + emp(o.geometry))); return L.sort().join(); }, faux = []; let gardees = 0, refaites = 0, ms = 0;
  const fairePartie0 = fairePartie; window.__faites = 0; const autre = await Coureur.equipage({velo: VeloPop.fabriquer(equipementPuys(false).velo)});
  for (let i = 0; i < N; i++) { const R = RAYONS[i % RAYONS.length]; tirerTenue(VEST.fc, VEST.fv, i % 5 ? R : null); essayer(); const T = VEST.travail, avant = Figurine.PARTIES.map(n => partieGardee(n, T.f));
    while (VEST.travail) avancerEssayage(); const montes = VEST.e.coureur; let L = {}; montes.traverse(o => { if (o.userData.partie) L[o.userData.partie] = o; });
    for (const [j, n] of Figurine.PARTIES.entries()) { if (!L[n]) { faux.push([i, n, "absente"]); continue; } avant[j] ? gardees++ : refaites++; if (!avant[j]) continue;
      const neuf = fairePartie(autre, n, T.f); ESSAYAGE.parties[n].pop(); if (tous(neuf) !== tous(L[n])) faux.push([i, n, "différente"]); jeterFormes(neuf); } }
  return {faux, gardees, refaites}; }"""
TEINTES = r"""async () => {   // pour chaque pièce, chaque couleur proposée change au moins un point de l'image
  const emp = o => { let x = 2166136261; o.traverse(m => { const a = m.isMesh && m.geometry.attributes.color; if (!a) return; const u = new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength); for (let i = 0; i < u.length; i++) x = Math.imul(x ^ u[i], 16777619); }); return x >>> 0; };
  const fait = () => { essayer(); while (VEST.travail) avancerEssayage(); return emp(VEST.e.groupe); }, dep = JSON.stringify([VEST.fc, VEST.fv]), R = []; let n = 0;
  for (const [ri, r] of RAYONS.entries()) for (const [fi, f] of r.familles.entries()) { VEST.rayon = ri; VEST.fam = fi; const P = piecesDe(f); if (P.plusieurs) continue;
    for (const v of Object.keys(P.choix)) for (const coupe of f.k === "motif" ? ["maillot", "long"] : [null]) { [VEST.fc, VEST.fv] = JSON.parse(dep); if (coupe) VEST.fc.haut = coupe; const F = f.velo ? VEST.fv : VEST.fc; F[f.k] = v; const T = teintesDe(f), a = T.length && fait();
      for (const [k, i, nom] of T) { const O = i === null ? F : F[k], c = i === null ? k : i, vieux = O[c]; O[c] = "#12AB34"; n++; if (fait() === a) R.push(f.nom + " " + v + " : " + nom); O[c] = vieux; } }
    await new Promise(r => setTimeout(r)); }
  [VEST.fc, VEST.fv] = JSON.parse(dep); VEST.rayon = null; fait(); return [n, R]; }"""
TEMPS = r"""async () => {   // le travail seul (sans l'image, que cet ordinateur-ci dessine sans carte graphique) : pour chaque pièce, le total et le plus long morceau d'un seul tenant
  const R = []; const essaie = () => { essayer(); let t = 0, max = 0; while (VEST.travail) { const a = performance.now(); avancerEssayage(); const d = performance.now() - a; t += d; max = Math.max(max, d); } return [t, max]; };
  const depart = JSON.stringify([VEST.fc, VEST.fv]); for (let i = 0; i < 3; i++) { viderEssayage0(); essaie(); }
  for (const [ri, rayon] of RAYONS.entries()) for (const [fi, f] of rayon.familles.entries()) { VEST.rayon = ri; VEST.fam = fi; const p = piecesDe(f), T = [], C = [];
    for (const v of Object.keys(p.choix)) { [VEST.fc, VEST.fv] = JSON.parse(depart); const F = f.velo ? VEST.fv : VEST.fc; if ((p.plusieurs ? F[f.k].includes(v) : F[f.k] === v)) continue; F[f.k] = p.plusieurs ? [v] : v; T.push(essaie()); }
    [VEST.fc, VEST.fv] = JSON.parse(depart); essaie(); for (const [k, i] of teintesDe(f)) { const F = f.velo ? VEST.fv : VEST.fc; if (i === null) F[k] = "#12AB34"; else F[k][i] = "#12AB34"; C.push(essaie()); [VEST.fc, VEST.fv] = JSON.parse(depart); essaie(); }
    await new Promise(r => setTimeout(r, 0)); R.push([rayon.nom + " / " + f.nom, T, C]); }
  return R; }"""

PARTIES = ["choix1", "choix2", "choix3", "choix4", "couleurs", "doigt", "garder", "formes", "nouveautes", "images"]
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
        N = p.evaluate("Object.fromEntries([['rayons', RAYONS.length], ['fantome', FANTOMES_V().length], ...RAYONS.flatMap(r => r.familles.map(f => [f.images || f.k, Object.keys(piecesDe(f).choix).length]))])")
        faux = [n for n, k in N.items() if not (f := ICI / "coureur" / f"v-{n}.webp").exists() or Image.open(f).size != (288 * k, 192)]
        vrai(not faux, f"{len(N)} bandes, {sum(N.values())} pièces" + (f" ; à refaire : {faux}" if faux else ""))

    if veut(*(C := {"choix1": [0], "choix2": [1], "choix3": [2, 3, 4], "choix4": [5, 6, 7, 8]})):
        ouvre(); p.evaluate("VEST.r.render = () => {}"); depart = etat();   # rien n'est peint : ici on compte des choix (une image coûte une demi-seconde sans carte graphique)
        p.wait_for_function(ATTENDRE)
        rate, vus = [], 0; vrai(p.evaluate("RAYONS.length") == 9, "neuf rayons")
        for r in [r for c, L in C.items() if veut(c) for r in L]:
            p.click(f"[data-rayon='{r}']")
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
        p.click("[data-qui=fantome]"); p.click("[data-fantome=drap]"); p.wait_for_function(ATTENDRE); vrai(p.evaluate("VEST.G.tenue") == "drap", "le fantôme prend sa tenue")
        p.click("[data-rayon='0']"); vrai(p.evaluate("VEST.qui") == "moi", "ouvrir un rayon revient à moi")
        voulu = p.evaluate("JSON.stringify([VEST.fc, VEST.fv, VEST.G])"); p.click(".v-ok"); p.wait_for_function("!VEST.el", timeout=60000)
        vrai(p.evaluate("JSON.stringify([...(t => [t.corps, t.velo])(tenueBulle(lireTenue(), false, true)), GARDEROBE])") == voulu, "« C'est bon ! » garde tout")
    if veut("nouveautes"):
        p.evaluate("for (const R of RAYONS) for (const f of R.familles) marquerVues(f)"); tout, au_menu = lambda: p.evaluate("neuvesToutes().length"), lambda: p.evaluate("majNouveautes(), [mbNeuf.hidden, mbNeuf.textContent]")
        vrai(tout() == 0 and au_menu()[0], "tout a été ouvert : plus rien de nouveau, ni au vestiaire ni au menu")
        p.evaluate("""NOUVEAU.vus.delete("barbe:guidon"); NOUVEAU.vus.delete("velo.guidon:papillon"); NOUVEAU.vus.delete("marques:boucle"); garderVus(); NOUVEAU.vus = null"""); vrai(tout() == 3 and au_menu() == [False, "3 nouveautés"], "trois pièces jamais vues : le menu les annonce, même après une relecture")
        ouvre(); vrai(p.locator("[data-neuf]").count() == 3 and p.locator(".v-compte:not([hidden])").count() == 2, "le vestiaire les montre en entrant, et sur leurs rayons"); av = etat(); q = p.locator("[data-neuf*='boucle']"); q.click(); p.wait_for_function(ATTENDRE)
        vrai("boucle" in p.evaluate("VEST.fc.marques") and p.locator(".v-neuf").count() == 1, "toucher une nouveauté ouvre son rayon et la met"); p.click(".v-annuler"); vrai(etat() == av, "« Annuler » la retire"); p.click(".v-tout"); vrai(p.locator("[data-neuf]").count() == 2, "une fois regardée, elle n'est plus nouvelle")
        p.evaluate("GAINS['barbe:guidon'] = {dit: 'essai', ok: () => window.__gagne}; NOUVEAU.n = null"); vrai(tout() == 1, "une pièce à gagner n'est pas annoncée"); p.evaluate("window.__gagne = true"); vrai(tout() == 2, "gagnée, elle devient nouvelle toute seule"); p.evaluate("delete GAINS['barbe:guidon']"); p.click(".v-sortir"); p.wait_for_function("!VEST.el")
        ouvre(); avant = p.evaluate("JSON.stringify([lireTenue(), GARDEROBE])"); p.click(".v-hasard"); vrai(p.locator(".v-sortir").inner_text() == "Ne rien garder", "« Fermer » prévient quand on a changé quelque chose"); p.click(".v-sortir")
        vrai(p.evaluate("!VEST.el && !VEST.r") and avant == p.evaluate("JSON.stringify([lireTenue(), GARDEROBE])"), "« Ne rien garder » ne garde rien, et rend la mémoire")

    if veut("doigt"):
        ouvre(); p.evaluate("ouvrirRayon(null); dessinerVestiaire()"); p.wait_for_timeout(900)
        faux = []
        for nom, ou, r in [("le casque", "_vv.setFromMatrixPosition(VEST.e.os.head.matrixWorld).add({x:0,y:.14,z:0})", 0), ("le dos", "_vv.setFromMatrixPosition(VEST.e.os.spine_03.matrixWorld).add({x:0,y:.05,z:-.05})", 2), ("la cuisse", "_vv.setFromMatrixPosition(VEST.e.os.thigh_l.matrixWorld).add({x:0,y:-.1,z:.1})", 3),
                           ("la roue avant", "_vv.setFromMatrixPosition(VEST.e.vo.roue_av.matrixWorld).add({x:0,y:-.1,z:.15})", 5), ("la roue arrière", "_vv.setFromMatrixPosition(VEST.e.vo.roue_ar.matrixWorld).add({x:0,y:-.1,z:-.15})", 5), ("le cadre", "_vv.set(0,.56,.02)", 4), ("la main", "_vv.setFromMatrixPosition(VEST.e.vo.cocotte_l.matrixWorld)", None)]:
            p.evaluate("ouvrirRayon(null); dessinerVestiaire()"); p.wait_for_timeout(700)
            x, y = p.evaluate("() => { VEST.e.groupe.updateMatrixWorld(true); const v = " + ou + ".project(VEST.cam), c = VEST.r.domElement.getBoundingClientRect(); return [c.x + (v.x * .5 + .5) * c.width, c.y + (.5 - v.y * .5) * c.height]; }"); p.mouse.click(x, y)
            a = p.evaluate("VEST.rayon"); (a == r or r is None and a in (2, 6)) or faux.append((nom, a))
        # le cadre : au milieu, là où aucun genou ne passe devant (sinon c'est la jambe qu'on touche)
        vrai(not faux, "toucher une pièce ouvre son rayon" + (f" ; raté : {faux}" if faux else ""))
        for L, H, mini in [(1920, 1080, 60), (1366, 768, 0), (844, 390, 0), (390, 844, 0)]:
            p.set_viewport_size({"width": L, "height": H}); mal = []
            for r in [None, *range(9)]:
                for f in range(p.evaluate("r => r === null ? 1 : RAYONS[r].familles.length", r)):
                    p.evaluate("([r, f]) => { ouvrirRayon(r); VEST.fam = f; dessinerVestiaire(); }", [r, f])
                    mal += p.evaluate("""m => { const L = [], P = VEST.el.querySelector(".v-panneau").getBoundingClientRect(); for (const b of VEST.el.querySelectorAll("button")) { const r = b.getBoundingClientRect(); if (!r.width) continue; if (Math.min(r.width, r.height) < (m || 30)) L.push([b.innerText || b.ariaLabel, Math.round(r.width), Math.round(r.height)]);
                      if (b.closest(".v-panneau") && !b.closest(".v-nuancier") && (r.left < P.left || r.right > P.right + 1)) L.push([b.innerText, "dépasse"]); if (b.scrollWidth > b.clientWidth + 1 && b.closest(".v-onglets,.v-pots,.v-dessus,.v-dessous")) L.push([b.innerText, "trop long"]); }
                      const T = [...VEST.el.querySelectorAll(".v-dessus button")].map(b => b.getBoundingClientRect()); for (let i = 1; i < T.length; i++) if (T[i].left < T[i - 1].right - 6 && T[i].top < T[i - 1].bottom - 6) L.push(["les boutons du haut se couvrent"]); return L; }""", mini)
            u = sorted({str(m) for m in mal}); vrai(not u, f"{L} × {H} : boutons assez grands, rien qui dépasse" + (f" ; {u[:6]}" if u else ""))
        p.set_viewport_size({"width": 1920, "height": 1080})

    if veut("formes"):
        ouvre(); p.evaluate("cancelAnimationFrame(VEST.raf)"); F = p.evaluate(FORMES, 60); vrai(not F["faux"], f"{F['gardees']} morceaux resservis, {F['refaites']} refaits, tous exacts" + (f" ; {F['faux'][:5]}" if F["faux"] else ""))
    if veut("couleurs"):
        ouvre(); p.evaluate("cancelAnimationFrame(VEST.raf)"); n, rien = p.evaluate(TEINTES); vrai(not rien, f"{n} couleurs posées, toutes se voient" + (f" ; sauf : {rien}" if rien else ""))
    if veut("temps"):   # un ordinateur ralenti quatre fois
        fins = "[...Figurine.corpsDe(VEST.e).parent.children.filter(o => o.userData.partie).map(o => o.userData.partie + o.userData.fin), 'velo' + (VEST.e.fin || 1)].sort().join()"
        tout = "bras2,jambes2,tete2,torse2,velo2"; ouvre(); p.wait_for_function(f"{fins} === '{tout}'"); vrai(True, "tout s'arrondit dès qu'on s'arrête, le vélo aussi"); p.click("[data-rayon='1']"); p.wait_for_timeout(200); p.locator(".v-piece[aria-pressed=false]").nth(2).click(); p.wait_for_function(ATTENDRE)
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

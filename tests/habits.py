"""Les habits vont-ils tous ensemble ? Chaque combinaison est habillée, puis photographiée en pose de repos avec une couleur par pièce : une pièce avalée par une autre se voit
au nombre de points qu'il en reste.

    python tests/habits.py [N]       toute coupe avec tout dessin, chaque pièce seule, puis N tenues au hasard (200 par défaut) ; ~40 s
    python tests/habits.py --voir    dit aussi dans quelles tenues

Une pièce est refusée si l'on n'en voit presque rien (moins de 40 % de ce qu'on en verrait si elle était seule), si un de ses points n'existe pas."""
import json
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "outils"))
from essai import ouvrir

PARTS = os.cpu_count() if os.environ.get("BULLE_CHROME") else 2   # deux fenêtres sur le PC de Kiki (7,7 Go)
JS = r"""async ([part, parts, N]) => {
  const B = equipementPuys(false).corps, P = Figurine.PIECES, copie = o => JSON.parse(JSON.stringify(o)), noms = k => Object.keys(P[k].choix), T = [];
  for (const haut of noms("haut")) for (const motif of noms("motif")) T.push({haut, motif});
  for (const k of ["bas", "chaussettes", "chaussures", "gants", "tete", "lunettes", "coiffure", "barbe", "nez", "oreilles"]) for (const v of noms(k)) T.push({[k]: v}, {[k]: v, haut: "pull", motif: "uni"});
  for (const x of noms("marques")) for (const nez of noms("nez")) T.push({nez, marques: [x], lunettes: "aucune"});
  for (const barbe of noms("barbe")) for (const tete of noms("tete")) T.push({barbe, tete});
  for (const x of noms("extras")) for (const haut of noms("haut")) T.push({haut, motif: "uni", extras: [x]});
  for (const tete of noms("tete")) for (const lunettes of noms("lunettes")) T.push({tete, lunettes});
  for (const bas of noms("bas")) for (const haut of noms("haut")) T.push({bas, haut, motif: "uni"});
  let g = 20261224; const r = () => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648, un = L => L[Math.floor(r() * L.length)];
  for (let i = 0; i < N; i++) { const c = {}; for (const k of ["haut", "motif", "bas", "chaussettes", "chaussures", "gants", "tete", "lunettes", "coiffure", "barbe", "nez", "oreilles"]) c[k] = un(noms(k)); c.marques = noms("marques").filter(() => r() < .3); c.extras = noms("extras").filter(() => r() < .35); c.profilBD = un(["fin", "sport", "solide"]); T.push(c); }
  const W = 260, cv = document.createElement("canvas"), rr = new THREE.WebGLRenderer({canvas: cv, antialias: false}); rr.setSize(W, W, false); rr.setClearColor(0, 1);
  const cible = new THREE.WebGLRenderTarget(W, W), px = new Uint8Array(W * W * 4), cam = new THREE.OrthographicCamera(-.5, .5, .5, -.5, .1, 10), sc = new THREE.Scene(), mat = new THREE.MeshBasicMaterial({vertexColors: true});
  const VUES = [[0, .1], [Math.PI, .1], [Math.PI, 1.1], [Math.PI / 2, .1], [-Math.PI / 2, .1], [.8, .3], [-.8, .3], [2.4, .5], [-2.4, .5], [0, -.5], [Math.PI, -.4]];
  const PIEDS = [[1.2, .3], [-1.2, .3], [0, .5], [Math.PI, .3]];   // les chaussures (30/12)
  const e = await Coureur.equipage({velo: VeloPop.fabriquer(equipementPuys(false).velo)}), err = [], cache = new Map(); let vus = 0;
  const compter = (geo, n) => { const L = new Array(n + 1).fill(0), max = new Array(n + 1).fill(0); const m = new THREE.Mesh(geo, mat); sc.add(m); rr.setRenderTarget(cible);
    for (const [y0, h] of [[1.0, .5], [1.66, .3], [-.14, .24]]) { cam.left = cam.bottom = -h; cam.right = cam.top = h; cam.updateProjectionMatrix();
      for (const [a, s] of y0 < 0 ? PIEDS : VUES) { cam.position.set(Math.sin(a) * Math.cos(s) * 4, y0 + (y0 < 1.2 ? .22 : 0) + Math.sin(s) * 4, Math.cos(a) * Math.cos(s) * 4); cam.lookAt(0, y0 + (y0 < 1.2 ? .22 : 0), 0); rr.render(sc, cam); rr.readRenderTargetPixels(cible, 0, 0, W, W, px); const Q = new Array(n + 1).fill(0);
        for (let i = 0; i < px.length; i += 4) Q[px[i] + px[i + 1] * 256]++; Q.forEach((v, k) => { L[k] = Math.max(L[k], v); }); } }
    sc.remove(m); return L; };
  // toutes les pièces dans une seule forme, chacune sa couleur ; seules : la même pièce sans rien devant elle (son nombre de points quand elle est dessinée la dernière)
  const forme = (L, garde) => { const pos = [], col = []; L.forEach(([g], k) => { if (garde != null && k !== garde) return; const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position.array; for (let i = 0; i < a.length; i++) pos.push(a[i]); for (let i = 0; i < a.length / 3; i++) col.push(((k + 1) & 255) / 255, ((k + 1) >> 8) / 255, 0); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); return g; };
  // ce qu'une autre pièce a le droit de couvrir : un sac, la salopette, un foulard par-dessus le haut
  const COUVERT = (m, f) => (f.extras || []).length && /^(dessin|foulard|bande claire|poche du gilet|capuche|pan|torsade|lisere)$/.test(m) && f.extras.some(x => x !== m) || f.bas === "salopette" && /^(dessin|bande claire|poche du gilet)$/.test(m) || f.bas === "short" && m === "dessin" || /^(ouverture|bourrelet|talon|orteil|chaussure)$/.test(m) && (/^(pantalon|salopette)$/.test(f.bas) || m !== "chaussure") || f.barbe !== "aucune" && /^(mentonniere|gland)$/.test(m) || f.coiffure === "crete" && m === "crete" || m === "visiere" && f.tete === "envers"
    || /^(joue|marque)$/.test(m) && (f.barbe !== "aucune" || f.lunettes !== "aucune" || /^(foot|aero)$/.test(f.tete) || f.coiffure === "longue") || m === "joue" && (f.marques || []).length;
  const SEUIL = nom => /^(dossard|rabat|jonc|ganse)$/.test(nom) ? .1 : .4;   // le bord roulé d'un casque passe dessous, un col peut en cacher une bonne part ; le liseré d'une emmanchure passe sous le bras
  const MINI = /^(main|cadre|doublure|corps du sac|epingle|couture|passant|boucle|molette|reflet|narine|pupille|iris|dents|levre|oeil|paupiere|sourcil|bouche|torse|tete|cheveux|ras|patte|moustache|barbe|oreille|serrage|tete nue|chevron|cretes|puy|soleil|tour|antenne|poche|echarpe|chiffre|col|nez|monture|pont|sangle|ourlet|rebord|aeration|fermeture|verre|branche|peau|tirette|bouton|logo|bague|jugulaire|cordon|elastique|bretelle|bande|short|cuir|plaquette|queue|ecran|bord)$/;
  for (let i = part; i < T.length; i += parts) { const f = Object.assign(copie(B), T[i]); let n;
    try { Figurine.habiller(e, f); } catch (x) { err.push([JSON.stringify(T[i]), "ne se fabrique pas : " + x.message, 0]); continue; }
    const L = e.atelier.pieces; n = L.length; vus++;
    L.forEach(([g, , , m]) => { const a = g.attributes.position.array; for (let j = 0; j < a.length; j++) if (!isFinite(a[j])) { err.push([JSON.stringify(T[i]), (m && m.nom || "?") + " : un point n'existe pas", 0]); break; } });
    const ens = forme(L), Q = compter(ens, n); ens.dispose();
    const somme = {};   // les petits dessins, un foulard, un chignon (sa mèche couvre sa boule) : tous les morceaux du même nom ensemble (au repos, les bras le long du corps cachent les flancs)
    for (let k = 0; k < n; k++) { const m = L[k][3]; if (!m || !m.nom || MINI.test(m.nom) || COUVERT(m.nom, f)) continue; const g = forme(L, k), cle = m.nom + g.attributes.position.count + ":" + Array.from(g.attributes.position.array.slice(0, 12), v => v.toFixed(3)).join(); let seul = cache.get(cle); if (seul == null) { seul = compter(g, n)[k + 1]; cache.set(cle, seul); } g.dispose();
      if (/^(dessin|foulard|gland|chignon|ganse)$/.test(m.nom)) { const S = somme[m.nom] = somme[m.nom] || [0, 0]; S[0] += Q[k + 1]; S[1] += seul; continue; }
      if (seul > 25 && Q[k + 1] < seul * SEUIL(m.nom)) err.push([JSON.stringify(T[i]), `${m.nom} : on n'en voit que ${Math.round(100 * Q[k + 1] / seul)} %`, Q[k + 1] / seul]); }
    for (const nom in somme) { const [a, b] = somme[nom]; if (a < b * SEUIL(nom)) err.push([JSON.stringify(T[i]), `${nom} : on n'en voit que ${Math.round(100 * a / b)} %`, a / b]); } }
  rr.dispose(); return {vus, err, erreurs: __erreurs}; }"""


def part(a):
    with ouvrir("leger=1&diag=1&morceaux=0", dossier="dist") as (p, s):
        p.wait_for_function("COUREUR.etat === 'pret'")
        return p.evaluate(JS, list(a))


if __name__ == "__main__":
    t0, N = time.time(), next((int(a) for a in sys.argv[1:] if a.isdigit()), 200)
    with ouvrir("leger=1&diag=1&morceaux=0") as (p, s):   # fabrique la page une fois
        pass
    with ProcessPoolExecutor(PARTS) as ex:
        R = list(ex.map(part, [(k, PARTS, N) for k in range(PARTS)]))
    err, tout = [e for r in R for e in r["err"]], [x for r in R for x in r["erreurs"]]
    print(f"{sum(r['vus'] for r in R)} tenues ({time.time() - t0:.0f} s)")
    par = {}
    for tenue, quoi, part_vue in err:
        par.setdefault(quoi.split(" : ")[0], []).append((part_vue, quoi, tenue))
    for nom, L in sorted(par.items(), key=lambda x: -len(x[1])):
        L.sort()
        print(f"  {len(L):4d} x {L[0][1]:60s} {L[0][2][:230]}")
        if "--voir" in sys.argv:
            print("        ", ", ".join(sorted({" ".join(str(json.loads(t).get(k, "")) for k in ("haut", "motif", "bas", "tete", "extras")) for _, _, t in L}))[:900])
    for x in tout[:5]:
        print("  erreur :", x)
    print("À REVOIR" if err or tout else "BON : toutes les tenues se tiennent")
    sys.exit(bool(err or tout))

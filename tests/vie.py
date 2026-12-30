"""La nature : des sorties entières, sans image (sauf quand une bête arrive : là, on regarde).   python tests/vie.py [petit-col voie-verte grece grece-soir grece-nuit] [jour nuit …] [--page dist]
Jamais sur la route, jamais l'une dans l'autre, jamais une apparition sous nos yeux, jamais un troupeau hors de son pré, jamais une erreur ; ce qu'on a rencontré, ce que ça coûte.
Dans le jeu les bêtes sont rares ; ici, on en fait venir soixante-dix fois plus, et il y a toujours un troupeau. « rare » : la vraie fréquence, sur des heures de route.   python tests/vie.py rare"""
import argparse, json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
ICI = Path(__file__).resolve().parent.parent; sys.path[:0] = [str(ICI), str(ICI / "outils")]
from essai import ouvrir, pas_a_pas

SORTIE = r"""async ([graine, de, a, v]) => {
  const vrai = renderer.render, rien = function (s, c) { if (renderer.getRenderTarget()) vrai.call(renderer, s, c); }, gl = renderer.getContext(), W = __b.W, H = __b.H, R = {vues: {}, route: [], surgit: [], collees: [], temps: 0, images: 0, max: 0, tri: 0, scenes: [], dehors: 0}; let g = 7919 * graine + 13; Math.random = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const lire = () => { dessiner(); const P = new Uint8Array(4 * W * H); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, P); return P; }, maj0 = vieMaj, cacher = (oui, sc) => { for (const [k, t] of VIE.troupes) if (sc.F.especes[k] && !VIE.scenes.some(x => x !== sc && x.F.especes[k])) t.g.visible = !oui && !t.vide; };
  vieMaj = dt => { const t = performance.now(); maj0(dt); const d = performance.now() - t; R.temps += d; R.images++; R.max = Math.max(R.max, d); }; renderer.render = rien; VIE.voulue = true; S.s = de; __b.pose(de, 6); for (const H of Object.values(PAR_HEURE)) for (const q in H) { H[q] = 70 / 3; UN_TROUPEAU[q] = 1; } vieDepart(); if (VIE.troupeau) VIE.troupeau.clos = graine % VIE.L.clos.length; for (const d in VIE.prochain) VIE.prochain[d] = 0; const connues = new Set(); let s = de, k = 0;
  while (s < a) {
    s += v * .034; S.s = s; S.v = v; __b.image(); k++; if (k % 60 === 0) await new Promise(r => setTimeout(r, 0)); if (VIE.scenes.some(x => !x.pret)) await new Promise(r => setTimeout(r, 4));
    for (const sc of VIE.scenes) if (sc.pret && !connues.has(sc)) { connues.add(sc); R.scenes.push([Math.round(s), sc.nom, sc.betes.length, Math.round(Math.hypot(sc.lieu.x - VIE.moi.x, sc.lieu.z - VIE.moi.z))]); __b.image(); if (sc.betes.some(b => b.vue) && !(sc.F.fond && VIE.t - VIE.t0 < 1.2)) { renderer.render = vrai; const A = lire(); cacher(true, sc); const B = lire(); cacher(false, sc); renderer.render = rien; let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++; if (n > 12 * W * H / 230400) R.surgit.push([Math.round(s), sc.nom, n]); } }
    if (k % 5 === 0) for (const sc of VIE.scenes) if (sc.pret) for (const [i, b] of sc.betes.entries()) { if (b.absent) continue; if (b.vue) (R.vues[sc.nom] = R.vues[sc.nom] || {n: 0, pres: 999}).n++, R.vues[sc.nom].pres = Math.min(R.vues[sc.nom].pres, Math.round(b.dMoi)); if (sc.F.clos && !dansClos(sc.lieu.clos, b.x, b.z, .4)) R.dehors++; if (b.pose) { for (let j = Math.floor(s) - 30; j < s + 60; j += 1) { const q = idx(j), e = Math.hypot(PISTE.X[q] - b.x, PISTE.Z[q] - b.z); if (e < 2.7 + .3 * b.taille) { R.route.push([Math.round(s), sc.nom, +e.toFixed(1), b.etat]); break; } } for (const o of sc.betes.slice(i + 1)) if (!o.absent && o.pose && Math.hypot(o.x - b.x, o.z - b.z) < .45 * Math.min(o.E.long * o.taille, b.E.long * b.taille)) R.collees.push([Math.round(s), sc.nom]); }
      if (!isFinite(b.x + b.y + b.z + b.cap + b.tangage + b.roulis)) R.route.push([Math.round(s), sc.nom, "nulle part"]); }
    if (k % 40 === 0 && VIE.vues) { let n = 0; for (const t of VIE.troupes.values()) for (const f of t.formes) if (f.g.instanceCount) n += f.g.instanceCount * f.g.index.count / 3 * (f.nom === "loin" ? 2 : 3); R.tri = Math.max(R.tri, Math.round(n)); } }
  vieMaj = maj0; renderer.render = vrai; return {...R, temps: +(R.temps / R.images).toFixed(3), max: +R.max.toFixed(1), route: R.route.slice(0, 6), nRoute: R.route.length, collees: R.collees.length, troupes: VIE.troupes.size, fantomes: scene.children.filter(o => o.userData.bete && ![...VIE.troupes.values()].some(t => t.g === o)).map(o => o.userData.bete), erreurs: __erreurs}; }"""


RARE = r"""async ([heures, v]) => {   // des heures de route, sans image : combien de rencontres, et lesquelles
  const N = [], Q = {}, D = {courant: 0, peu: 0, rare: 0}, seul = typeof M_ARRIVEE !== "undefined", long = seul ? M_ARRIVEE : LONG; let troupeaux = 0; VIE.voulue = true; const vraie = nouvelleScene, tr = troupeauMaj, lo = loinMaj, plu = pluieDepart; troupeauMaj = loinMaj = () => {}; pluieDepart = async () => {}; let n = 0;
  nouvelleScene = (_, la, d) => { const nom = tirerScene(d); if (!nom || !lieuPour(SCENES[nom])) return false; n++; Q[nom] = (Q[nom] || 0) + 1; D[degre(nom)]++; VIE.vus = [nom, ...VIE.vus.filter(k => k !== nom)].slice(0, 6); return true; };
  for (let h = 0; h < heures; h++) { n = 0; vieDepart(); if (VIE.troupeau) troupeaux++; for (let t = 0; t < 3600; t++) { S.s = seul ? (t * v) % (long - 60) : t * v; vieMaj(1); } N.push(n); await new Promise(r => setTimeout(r, 0)); }
  nouvelleScene = vraie; troupeauMaj = tr; loinMaj = lo; pluieDepart = plu; return {aucune: N.filter(n => !n).length / heures, moyenne: N.reduce((a, b) => a + b) / heures, plus: Math.max(...N), troupeaux: troupeaux / heures, Q, D}; }"""


CIRCUITS = ("petit-col", "voie-verte", "grece", "grece-soir", "grece-nuit")   # l'île a ses trois heures à elle : pas d'autre ambiance


def rare(circuit, page):
    R = []
    with ouvrir("leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1" + "&morceaux=0", dossier=Path(page) / (circuit if circuit != "petit-col" else ""), taille=(320, 180)) as (p, _):
        p.set_default_timeout(280000); p.wait_for_function("VIE.L"); pas_a_pas(p); p.evaluate("S.mode = 'essai'; MENU.ouvert = false")
        for h in ("jour", "brume", "soir", "nuit", "neige", "pluie") if not circuit.startswith("grece") else ("jour",): r = p.evaluate("([k, h, v, f]) => { const c = AMBIANCE.cle; AMBIANCE.cle = k; return eval(f)([h, v]).finally(() => AMBIANCE.cle = c); }", [h, 60, 7, RARE]); R.append((circuit, h, r))
    return R


def sortie(circuit, ambiance, page, graine, morceau):
    vv = circuit != "petit-col"
    with ouvrir(f"leger=1&diag=1&vent=0&cable=0&adversaires=0&vie=1&ambiance={ambiance}" + f"&morceaux={morceau}", dossier=Path(page) / (circuit if vv else ""), taille=(640, 360)) as (p, _):
        dits = []; p.on("console", lambda m: dits.append(m.text[:300]) if "nature" in m.text else None); p.set_default_timeout(280000)
        p.wait_for_function("k => MORCEAU.L[k] && MORCEAU.L[k].pret", arg=morceau); p.wait_for_function("VIE.L"); pas_a_pas(p); de, a = p.evaluate("k => { const L = MORCEAUX.suite, i = L.findIndex(x => x[1] === k), fin = typeof M_ARRIVEE === 'undefined' ? LONG : M_ARRIVEE - 40; return [L[i][0] + 2, Math.min(L[i + 1] ? L[i + 1][0] - 2 : fin, fin)]; }", morceau)
        r = p.evaluate(SORTIE, [graine, de, a, 7]); r["dits"] = dits; return circuit, ambiance, morceau, r


if __name__ == "__main__":
    A = argparse.ArgumentParser(); A.add_argument("quoi", nargs="*"); A.add_argument("--page", default=str(ICI / "dist")); A.add_argument("--graine", type=int, default=1); A.add_argument("--morceaux", default="0,1,2,3,4,5,6"); a = A.parse_args()
    if a.quoi == ["rare"]:
        with ThreadPoolExecutor(2) as T:
            for R in T.map(lambda c: rare(c, a.page), CIRCUITS):
                for c, h, r in R: print(f"{c} {h:6} une heure : {r['moyenne']:.1f} rencontre, aucune {r['aucune']:.0%} des fois, au plus {r['plus']} ; un troupeau {r['troupeaux']:.0%} des sorties | par heure : " + ", ".join(f"{k} {n / 60:.2f}" for k, n in r["D"].items()) + " |", " ".join(f"{k} {n}" for k, n in sorted(r["Q"].items(), key=lambda q: -q[1])), flush=True)
        sys.exit()
    circuits = [q for q in a.quoi if q in CIRCUITS] or ["petit-col", "voie-verte"]; heures = [q for q in a.quoi if q not in CIRCUITS] or ["jour", "brume", "soir", "nuit", "neige"]; L = []
    if "petit-col" in circuits: L += [("petit-col", h, a.page, a.graine + 7 * i + k, k) for i, h in enumerate(heures) for k in map(int, a.morceaux.split(",")) if h == "jour" or len(heures) == 1 or k % 4 == i % 4]   # le jour partout ; les autres heures, chacune dans deux morceaux
    if "voie-verte" in circuits: L += [("voie-verte", "jour", a.page, a.graine + k, k) for k in map(int, a.morceaux.split(","))]
    L += [(c, "jour", a.page, a.graine + k, k) for c in circuits if c.startswith("grece") for k in range(4) if str(k) in a.morceaux.split(",")]; mal = 0
    with ThreadPoolExecutor(3) as T:
        for c, h, m, r in T.map(lambda x: sortie(*x), L):
            ok = not (r["nRoute"] or r["surgit"] or r["erreurs"] or r["dits"] or r["collees"] or r["fantomes"] or r["dehors"]); mal += not ok
            print("bon  " if ok else "FAUX ", c, h, "" if m is None else m, "|", " ".join(f"{s}:{n}×{k}@{d}" for s, n, k, d in r["scenes"]), "| vues", json.dumps({k: v["pres"] for k, v in r["vues"].items()}), "|", r["temps"], "ms, au pire", r["max"], "|", r["tri"], "triangles |", "" if ok else json.dumps({k: r[k] for k in ("route", "nRoute", "surgit", "dehors", "collees", "fantomes", "erreurs", "dits")}, ensure_ascii=False)[:900], flush=True)
    sys.exit(bool(mal))

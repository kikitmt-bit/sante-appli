"""Le poids de chaque pièce du vestiaire : ce qu'elle ajoute, en triangles, à la tenue de base. Une pièce trop lourde est refusée.

    python tests/poids.py            toutes les pièces, une par une, puis la tenue la plus lourde possible (~35 s)

Tout compte : la pièce, son trait d'encre (dessiné deux fois) et ses coutures. Pour ajouter une pièce : la fabriquer, lancer ce contrôle, la regarder de dos à la
distance du jeu et de près, puis la montrer à Kiki. Repère : le cycliste de base pèse 39 000 triangles, sur 145 000 dessinés en moyenne à chaque image.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "outils"))
from essai import ouvrir

PIECE, TENUE = 2500, 47000   # au plus : ce qu'une pièce ajoute au choix le plus léger de son emplacement ; un cycliste entier et son vélo
PESER = """async () => {
  const B = equipementPuys(false), copie = o => JSON.parse(JSON.stringify(o));
  const peser = async (corps, velo) => { const e = await Coureur.equipage({velo: VeloPop.fabriquer(velo)}); Figurine.habiller(e, corps); eclairerCoureur(e); let n = 0;
    e.groupe.traverse(o => { if (o.isMesh && o.visible && o !== e.figurineLoin && !(o.parent === e.figurineLoin)) { const g = o.geometry; n += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.name === "trait" ? 2 : 1); } }); jeterCoureur(e); return n; };
  // une seule pièce par emplacement, la dernière gagne : rangées par poids, c'est toujours la plus lourde de chaque emplacement
  const R = [], lourd = {corps: copie(B.corps), velo: copie(B.velo)};
  for (const [sorte, P] of [["corps", Figurine.PIECES], ["velo", VeloPop.PIECES]]) for (const k in P) { if (!P[k].choix) continue; const L = [];
    for (const c in P[k].choix) { const t = {corps: copie(B.corps), velo: copie(B.velo)}; t[sorte][k] = P[k].plusieurs ? [c] : c; L.push([c, await peser(t.corps, t.velo)]); }
    if (P[k].plusieurs) { const t = {corps: copie(B.corps), velo: copie(B.velo)}; t[sorte][k] = []; L.push(["rien", await peser(t.corps, t.velo)]); }
    L.sort((a, b) => a[1] - b[1]); R.push([sorte, k, L]); lourd[sorte][k] = P[k].plusieurs ? L.map(x => x[0]).filter(c => c !== "rien") : L[L.length - 1][0]; }
  // un haut peut cacher son dessin (le gilet), une pièce en cacher une autre : la plus lourde se cherche haut par haut
  let pire = 0; for (const haut of Object.keys(HABITS.HAUTS)) { const c = Object.assign(copie(lourd.corps), {haut}), n = await peser(c, lourd.velo); if (n > pire) { pire = n; lourd.corps = c; } }
  // le fantôme : chaque tenue de sa garde-robe, sur ton vélo de base ou sur le plus lourd des tiens
  const F = []; for (const [k, T] of Object.entries(FANTOMES.TENUES)) for (const [nom, velo] of [["ton vélo", B.velo], ["le plus lourd des tiens", lourd.velo]]) F.push([`${T.nom}, ${nom}`, await peser(Object.assign(copie(B.corps), T.corps), Object.assign(copie(velo), T.velo))]);
  return {fantomes: F, base: await peser(B.corps, B.velo), pieces: R, lourd: pire, tenue: lourd, erreurs: __erreurs}; }"""

if __name__ == "__main__":
    with ouvrir("leger=1&diag=1&morceaux=0") as (p, s):
        p.wait_for_function("COUREUR.etat === 'pret'")
        r = p.evaluate(PESER)
    trop = []
    for sorte, k, L in r["pieces"]:
        print(f"{sorte:5s} {k:13s}", "  ".join(f"{c} +{n - L[0][1]:.0f}" for c, n in L))
        trop += [f"{k} « {c} » : {n - L[0][1]:.0f} triangles, {PIECE} au plus" for c, n in L if n - L[0][1] > PIECE]
    print(f"la tenue de base : {r['base']:.0f} ; la plus lourde possible : {r['lourd']:.0f} ({r['tenue']['corps']['haut']})")
    if r["lourd"] > TENUE:
        trop.append(f"la tenue la plus lourde : {r['lourd']:.0f} triangles, {TENUE} au plus")
    for nom, n in r["fantomes"]:
        print(f"le fantôme, {nom} : {n:.0f}")
        trop += [f"le fantôme, {nom} : {n:.0f} triangles, {TENUE} au plus"] if n > TENUE else []
    trop += r["erreurs"]
    print("\n".join(["TROP LOURD :"] + trop) if trop else "BON : aucune pièce trop lourde")
    sys.exit(bool(trop))

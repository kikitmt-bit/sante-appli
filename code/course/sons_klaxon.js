/* ============ le klaxon : celui qu'on a mis sur son guidon ============
   Chaque pièce qui va sur le guidon (ACCESSOIRES_VELO, lieu « guidon ») a son bruit. Une touche à l'écran, ou K au clavier. Pas de pièce sur le guidon : pas de touche.
   Ceux qu'on croise répondent parfois, d'un signe de la main ou d'un coup de sonnette ; à deux, ton ami entend le tien, avec le son de ta pièce à toi.
   Un klaxon de plus : sa pièce dans coureur/accessoires.js, son bruit « k_nom » dans atelier/sons.py, une ligne ici, et outils/vignettes.py klaxons plus. À gagner un jour : GAINS (rayons.js), "extras:trompe". */
const KLAXONS = {sonnette: .17, klaxon: .48, grelots: .43, clarine: .5, canard: .26, trompe: .4};   // sa force : tous pareils à l'oreille, sans faire sursauter
const klaxonDe = f => (f && f.extras || []).find(x => x in KLAXONS) || null, KLAXON = {t: 0, n: 0, reponse: 0};
function sonKlaxon(k, o = {}) { return k in KLAXONS && sonUn("k_" + k, KLAXONS[k] * (o.vol || 1), Object.assign({bus: "sortie", vit: .985 + .03 * Math.random()}, o)); }
function klaxonner() {
  const now = performance.now(), k = profilSon().klaxon; if (!k || !S.mode || S.pause || now - KLAXON.t < 260) return false; KLAXON.t = now; KLAXON.n++; sonKlaxon(k);
  if (AMI.route) { AMI.geste = {n: AMI.geste.n + 1, nom: "klaxon"}; return true; }
  if (now - KLAXON.reponse < 6000 || !PELOTON.voulu) return true;   // on ne répond pas à chaque coup
  const b = PELOTON.L.filter(b => b.d > -12 && b.d < 32 && !b.hors).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0]; if (!b || Math.random() > .25 + .75 * b.allure.salue) return true; KLAXON.reponse = now;
  if (b.corps && b.d > -2) setTimeout(() => { if (b.corps && S.mode) b.corps.saluer(b.x > PELOTON.moi.x ? "l" : "r"); }, 450);
  if (Math.random() < .5) sonKlaxon("sonnette", {vol: .5 / (1 + Math.abs(b.d) / 12), dans: .9 + .5 * Math.random(), cote: clamp((b.x - PELOTON.moi.x) * .5, -.5, .5), vit: 1.1 + .15 * Math.random()}); return true;
}
function klaxonAmi() {   // il vient de klaxonner : le bruit de SA pièce, de là où il est
  let f = null; try { const t = JSON.parse(AMI.tenue || "null"); f = t && t.velo; } catch (e) {}
  sonKlaxon(klaxonDe(f) || "sonnette", {vol: clamp(1.1 / (1 + Math.abs(AMI.ecart) / 30), .12, 1), cote: clamp((AMI.lat - M.d) * .4, -.5, .5)});
}
function majKlaxon() { const b = $("bKlaxon"); if (b) b.hidden = !(SON.actif && profilSon().klaxon && S.mode && !S.pause); }
$("bKlaxon").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); sonDemarrer(); klaxonner(); });
$("bKlaxon").addEventListener("click", e => e.stopPropagation());
addEventListener("keydown", e => { if ((e.key === "k" || e.key === "K") && !e.repeat && !e.target.closest("input")) klaxonner(); });

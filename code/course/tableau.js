/* ============ qui roule autour de toi, en haut à droite : au-dessus du trait jaune, devant toi ; en dessous, derrière ============
   Jamais de classement : chacun part à son heure, on ne fait pas la course (Kiki, 24/12). Ton fantôme et ton ami toujours, puis un seul bot devant et un seul derrière, les plus proches (Kiki, 2/01) ;
   à droite du nom, un petit dessin dit qui c'est. Les écarts sont de vraies secondes (peloton.js, fantome.js). Une flèche quand l'écart bouge : ▲ il avance sur toi, ▼ il recule ; verte, c'est bon pour toi ; rouge, il te rattrape.
   Appelé quatre fois par seconde avec le reste de l'écran (planche.js) ; un texte n'est écrit que s'il change. Une ligne appartient à quelqu'un : quand tu le doubles, SA ligne glisse sous le trait.
   Coupable dans les Options ; l'ami, lui, reste. */
const CLE_TABLEAU = "bulle_tableau", TABLEAU = {voulu: PARAMS.has("tableau") ? PARAMS.get("tableau") !== "0" : lireReglage(CLE_TABLEAU, 1) !== 0, ordre: [], lignes: [], haut: -1, t: 0, fa: {}};
const HAUT_LIGNE = 2.3, HAUT_MOI = .6;   // en vw
const dureeCourte = s => { s = Math.round(s); return s < 60 ? s + " s" : Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
/* l'écart affiché ne saute pas d'une seconde à l'autre, et la tendance se lit sur quelques secondes ; g : devant toi > 0, derrière < 0 (il passe par 0 quand on se double) ; m : la mémoire de cette ligne */
function lisserEcart(m, g, dt) {
  if (m.g === undefined || Math.abs(g - m.g) > 8) Object.assign(m, {g, lent: g, vu: Math.abs(g), sens: 0}); m.g = g; m.lent += (g - m.lent) * (1 - Math.exp(-dt / 4)); if (Math.abs(Math.abs(g) - m.vu) > .6) m.vu = Math.abs(g);
  const r = (g - m.lent) / 4; if (Math.abs(r) > .045) m.sens = Math.sign(r); else if (Math.abs(r) < .02) m.sens = 0; return m;   // plus d'une seconde gagnée ou perdue en vingt secondes
}
/* g : devant > 0 ; sens : 1, il avance sur toi ; −1, il recule */
function ligneDe(cle, nom, sorte, m, cote, dit = "") {
  const vient = cote > 0 ? m.sens < 0 : m.sens > 0, sens = dit ? 0 : m.sens;
  return {cle, cote, s: m.g, nom, sorte, ton: !sens ? "" : vient === cote > 0 ? "bien" : cote > 0 ? "" : "gare", fleche: !sens ? "" : sens > 0 ? "▲" : "▼", ecart: dit || dureeCourte(m.vu)};
}
function ligneRecord(dt) {
  const F = FANTOME, f = F.actuel; if (!f) return null; const g = S.tour > 0 ? S.t - S.tourT0 - tFantome(f, S.s) : 0, m = TABLEAU.fa; if (m.f !== f || m.tour !== S.tour) TABLEAU.fa = {f, tour: S.tour, cote: 1};
  const o = lisserEcart(TABLEAU.fa, g, dt); if (o.cote > 0 ? g < -.4 : g > .4) o.cote = -o.cote;
  return ligneDe("record", f === F.record ? "Ton record" : "Meilleur tour", "fantome", o, o.cote);
}
function ligneAmi(dt) {
  const A = PELOTON.ami, dit = etatAmi(), g = AMI.avance, m = A.ecran = A.ecran || {cote: 1};
  if (!dit) { if (m.cote > 0 ? g < -1 : g > 1) m.cote = -m.cote; lisserEcart(m, secondesAdversaire(A, g) * (g > 0 ? 1 : -1), dt); if (Math.abs(g) < 2.5) m.vu = 0; }   // de front : 0 s
  return ligneDe("ami", nomAmi(), "ami", m, m.cote, dit);
}
function lignesTableau(dt) {
  if (!S.mode) return []; const P = PELOTON, L = []; if (AMI.route) L.push(ligneAmi(dt)); const record = TABLEAU.voulu && ligneRecord(dt); if (record) L.push(record);
  if (TABLEAU.voulu && pelotonActif()) {   // le plus proche de chaque côté
    let av = null, ar = null; for (const o of P.L) { if (o.hors) continue; lisserEcart(o.ecran = o.ecran || {}, secondesAdversaire(o) * (o.devant ? 1 : -1), dt); if (o.devant) { if (!av || o.d < av.d) av = o; } else if (!ar || o.d > ar.d) ar = o; }
    for (const o of [av, ar]) if (o) { if (Math.abs(o.d) < 2.2) o.ecran.vu = 0; L.push(ligneDe(o, o.nom, "robot", o.ecran, o.devant ? 1 : -1)); }
  }
  if (!L.length) return L;
  L.push({cle: "moi", cote: 0, s: 0, nom: "", sorte: "", ton: "", fleche: "", ecart: ""});
  const place = l => TABLEAU.ordre.indexOf(l.cle);   // deux écarts presque égaux gardent leur ordre : rien ne clignote
  return L.sort((a, b) => b.cote - a.cote || (Math.abs(a.s - b.s) < .5 && place(a) >= 0 && place(b) >= 0 ? place(a) - place(b) : b.s - a.s));
}
/* une ligne à sa place ; si elle était déjà là, elle y glisse en 0,45 s, avec les images du jeu (mouvoir, jeu.js) */
function poserLigne(l, y, glisse) {
  const de = l.ici, mettre = x => { l.ici = x; l.d.style.transform = `translateY(${x.toFixed(2)}vw)`; }; MOUVEMENTS.delete(l.d); l.d.classList.toggle("glisse", !!glisse); if (y === null) { l.vu.y = undefined; return; }   // arrêtée en route, elle n'est nulle part : la prochaine la repose
  if (!glisse) mettre(y); else mouvoir(l.d, 450, k => { mettre(de + (y - de) * doux(k)); if (k === 1) l.d.classList.remove("glisse"); });
}
function majTableau() {
  const e = $("pCourse"), B = TABLEAU, L = lignesTableau(S.pause ? 0 : clamp(T - B.t, 0, 1)); B.t = T; if (e.hidden === !!L.length) e.hidden = !L.length;
  if (!B.lignes.length) for (let i = 0; i < 7; i++) { const d = document.createElement("div"); d.innerHTML = "<span></span><svg><use/></svg><b></b><em></em>"; d.hidden = true; e.append(d); const [nom, , ecart, fleche] = d.children; B.lignes.push({d, nom, dessin: d.querySelector("use"), ecart, fleche, cle: null, vu: {}}); }
  for (const l of B.lignes) if (l.cle !== null && !L.some(o => o.cle === l.cle)) { l.cle = null; l.d.hidden = true; poserLigne(l, null); }
  let y = 0;
  for (const o of L) {
    let l = B.lignes.find(q => q.cle === o.cle); const neuve = !l; if (neuve) { l = B.lignes.find(q => q.cle === null); l.cle = o.cle; l.d.hidden = false; }
    const v = l.vu, moi = o.cle === "moi", ecrire = (k, f) => { if (v[k] !== o[k]) { v[k] = o[k]; f(o[k]); } };
    if (v.moi !== moi) { v.moi = moi; l.d.classList.toggle("moi", moi); }
    ecrire("nom", x => l.nom.textContent = x); ecrire("sorte", x => l.dessin.setAttribute("href", "#i-" + x)); ecrire("ton", x => l.ecart.className = l.fleche.className = x); ecrire("ecart", x => l.ecart.textContent = x); ecrire("fleche", x => l.fleche.textContent = x);
    const ici = y + (moi ? .15 : 0); if (v.y !== ici) { v.y = ici; poserLigne(l, ici, !neuve); } y += moi ? HAUT_MOI : HAUT_LIGNE;
  }
  if (B.haut !== y) { B.haut = y; e.style.height = (y + .42).toFixed(2) + "vw"; } B.ordre = L.map(o => o.cle);
}

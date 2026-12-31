/* ============ le tableau de course, à droite : qui est juste devant, toi, qui est juste derrière, et ton record ============
   Jamais de classement : chacun part à son heure, on ne fait pas la course (Kiki, 24/12). Rien ne se simule ici : peloton.js donne les secondes, fantome.js ton record. Appelé quatre fois par seconde avec le reste de l'écran (planche.js), dans un
   moment creux ; un texte n'est écrit que s'il change. Une ligne appartient à quelqu'un : quand tu le doubles, SA ligne glisse sous la tienne. Coupable dans les Options ;
   absent à deux joueurs (l'écart avec l'ami est au-dessus du profil). */
const CLE_TABLEAU = "bulle_tableau", TABLEAU = {voulu: PARAMS.has("tableau") ? PARAMS.get("tableau") !== "0" : lireReglage(CLE_TABLEAU, 1) !== 0, ordre: [], lignes: [], haut: -1, t: 0, fa: {}};
const HAUT_LIGNE = 3.85, HAUT_MOI = 2.95;   // en vw
const dureeCourte = s => { s = Math.round(s); return s < 60 ? s + " s" : Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
/* l'écart affiché ne saute pas d'une seconde à l'autre, et la tendance se lit sur quelques secondes ; g : devant toi > 0, derrière < 0 (il passe par 0 quand on se double) ; m : la mémoire de cette ligne */
function lisserEcart(m, g, dt) {
  if (m.g === undefined || Math.abs(g - m.g) > 8) Object.assign(m, {g, lent: g, vu: Math.abs(g), sens: 0}); m.g = g; m.lent += (g - m.lent) * (1 - Math.exp(-dt / 4)); if (Math.abs(Math.abs(g) - m.vu) > .6) m.vu = Math.abs(g);
  const r = (g - m.lent) / 4; if (Math.abs(r) > .045) m.sens = Math.sign(r); else if (Math.abs(r) < .02) m.sens = 0; return m;   // plus d'une seconde gagnée ou perdue en vingt secondes
}
function ligneAdversaire(b) {
  const avant = b.devant, m = b.ecran, vient = avant ? m.sens < 0 : m.sens > 0; let mot, ton = "";
  if (Math.abs(b.d) < 2.2) { mot = "à ta hauteur"; m.vu = 0; } else if (!PELOTON.parti) mot = avant ? "devant toi" : "derrière toi";
  else if (Math.abs(b.d) < 7) { mot = avant ? "à ta portée" : "dans ta roue"; ton = avant ? "bien" : "gare"; }
  else { mot = !m.sens ? "même allure" : vient ? "se rapproche" : "s'éloigne"; ton = !m.sens ? "" : vient === avant ? "bien" : avant ? "" : "gare"; }
  return {cle: b, cote: avant ? 1 : -1, s: m.g, rond: b.fiche.couleurs.couleurs0, nom: b.nom, mot, ton, ecart: dureeCourte(m.vu)};
}
function ligneRecord(dt) {
  const F = FANTOME, f = F.actuel; if (!f) return null; const g = S.tour > 0 ? S.t - S.tourT0 - tFantome(f, S.s) : 0, m = TABLEAU.fa; if (m.f !== f || m.tour !== S.tour) TABLEAU.fa = {f, tour: S.tour, cote: 1};
  const o = lisserEcart(TABLEAU.fa, g, dt); if (o.cote > 0 ? g < -.4 : g > .4) o.cote = -o.cote;
  return {cle: "record", cote: o.cote, s: g, rond: "#fff", nom: f === F.record ? "Ton record" : "Meilleur tour", mot: o.vu < .5 ? "à ta hauteur" : g > 0 ? "devant toi" : "derrière toi", ton: o.vu < .5 ? "" : g > 0 ? "gare" : "bien", ecart: dureeCourte(o.vu)};
}
function lignesTableau(dt) {
  if (!TABLEAU.voulu || AMI.route || !S.mode) return []; const P = PELOTON, course = pelotonActif(), L = [], record = ligneRecord(dt); if (record) L.push(record);
  if (course) {   // le plus proche de chaque côté, et celui qui vient de te doubler, ou que tu viens de doubler, pendant quelques secondes
    let av = null, ar = null; for (const o of P.L) { if (o.hors) continue; lisserEcart(o.ecran = o.ecran || {}, secondesAdversaire(o) * (o.devant ? 1 : -1), dt); if (o.devant) { if (!av || o.d < av.d) av = o; } else if (!ar || o.d > ar.d) ar = o; }
    for (const o of P.L) if (o === av || o === ar || !o.hors && P.t - o.croise < 6) L.push(ligneAdversaire(o));
  }
  if (!L.length) return L;
  L.push({cle: "moi", cote: 0, s: 0, rond: "", nom: "Toi", mot: "", ton: "", ecart: course ? "" : dureeCourte(S.tour > 0 ? S.t - S.tourT0 : 0)});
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
  if (!B.lignes.length) for (let i = 0; i < 7; i++) { const d = document.createElement("div"); d.innerHTML = "<i></i><span><b></b><small></small></span><strong></strong>"; d.hidden = true; e.append(d); const [rond, , ecart] = d.children; B.lignes.push({d, rond, nom: d.querySelector("b"), mot: d.querySelector("small"), ecart, cle: null, vu: {}}); }
  for (const l of B.lignes) if (l.cle !== null && !L.some(o => o.cle === l.cle)) { l.cle = null; l.d.hidden = true; poserLigne(l, null); }
  let y = 0;
  for (const o of L) {
    let l = B.lignes.find(q => q.cle === o.cle); const neuve = !l; if (neuve) { l = B.lignes.find(q => q.cle === null); l.cle = o.cle; l.d.hidden = false; }
    const v = l.vu, moi = o.cle === "moi", ecrire = (k, f) => { if (v[k] !== o[k]) { v[k] = o[k]; f(o[k]); } };
    if (v.moi !== moi) { v.moi = moi; v.rond = undefined; l.d.classList.toggle("moi", moi); l.rond.style.background = ""; l.rond.textContent = ""; }
    ecrire("rond", x => { if (moi) l.rond.textContent = x; else l.rond.style.background = x; }); ecrire("nom", x => l.nom.textContent = x); ecrire("mot", x => l.mot.textContent = x); ecrire("ton", x => l.mot.className = x); ecrire("ecart", x => l.ecart.textContent = x);
    if (v.y !== y) { v.y = y; poserLigne(l, y, !neuve); } y += moi ? HAUT_MOI : HAUT_LIGNE;
  }
  if (B.haut !== y) { B.haut = y; e.style.height = (y + .46).toFixed(2) + "vw"; } B.ordre = L.map(o => o.cle);
}

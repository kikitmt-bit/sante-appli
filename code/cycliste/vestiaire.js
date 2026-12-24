/* ============ le vestiaire ============
   « Ton coureur », au menu. À gauche les rayons (tête, haut, cadre, roues…), au milieu ton cycliste sur son vélo, à droite les pièces du rayon, chacune en image, et leurs couleurs.
   La vue s'approche toute seule de ce qu'on change ; on tourne autour au doigt ; toucher le casque ou la roue ouvre son rayon. « Annuler » revient en arrière d'un choix à la fois.
   Sans rayon ouvert : tes tenues gardées. « Mon fantôme » : sa tenue à lui, sur ton double.
   Ce qui se range où : rayons.js. Habiller vite : essayage.js. Rien n'est gardé avant « C'est bon ! » (lireTenue, ecrireTenue : figurine.js), sauf les tenues qu'on range exprès.
   L'image a son propre petit moteur 3D, défait en fermant : rien ne reste en mémoire. */
const VEST = {el: null, r: null, scene: null, cam: null, e: null, g: null, raf: 0, t: 0, fc: null, fv: null, G: null, qui: "moi", rayon: null, fam: 0, teinte: 0, passe: [], depart: "", travail: null, vue: null, tourne: 0, monte: 0, elan: 1, halte: null, glisse: null, sur: -1, marge: 0, sans: "null", regardee: null, calme: 0, fiche: null};
const CLE_TENUES = "bulle_tenues_v1", CASIERS = 4;   // les tenues gardées : [{corps, velo, image}, …], quatre places
const copieDe = o => JSON.parse(JSON.stringify(o)), etatVestiaire = () => JSON.stringify([VEST.fc, VEST.fv, VEST.G]);
async function ouvrirVestiaire() {
  if (VEST.el) return;
  Object.assign(VEST, {fc: null, fv: null, G: null, qui: "moi", rayon: null, fam: 0, teinte: 0, passe: [], travail: null, vue: null, tourne: 0, monte: 0, elan: 1, halte: null, glisse: null, sur: -1, sans: "null", regardee: null, fiche: null});
  const el = VEST.el = document.createElement("div"); el.id = "vestiaire"; el.className = "moi";
  el.innerHTML = `<nav class="v-rail" aria-label="Les rayons">${RAYONS.map((R, i) => `<button data-rayon="${i}" aria-pressed="false">${vignetteV("rayons", i, RAYONS.length)}<span>${R.nom}</span><b class="v-compte" hidden></b></button>`).join("")}</nav>
    <section class="v-scene"><canvas aria-label="Ton cycliste : glisse pour tourner autour, touche une pièce pour la changer"></canvas><img class="v-attente" src="${escM(photoBulle())}" alt="">
      <div class="v-dessus"><div class="v-qui"><button data-qui="moi" aria-pressed="true">Moi</button><button data-qui="fantome" aria-pressed="false">Mon fantôme</button></div><span></span><button class="v-sortir">Fermer</button><button class="v-ok" disabled>C'est bon !</button></div>
      <div class="v-dessous"><button class="v-tout" hidden>Voir en entier</button><button class="v-annuler" disabled>↶ Annuler</button><button class="v-hasard" disabled>Au hasard</button></div><p class="v-etat" role="status" hidden></p></section>
    <aside class="v-panneau"></aside>`;
  document.body.appendChild(el); el.onclick = toucherVestiaire;
  // le coureur attend ses fichiers (chargés au démarrage de la page, figurine.js)
  for (let i = 0; i < 300 && COUREUR.etat !== "pret" && COUREUR.etat !== "echec" && VEST.el === el; i++) await new Promise(r => setTimeout(r, 100));
  if (VEST.el !== el) return;
  if (COUREUR.etat !== "pret" || !window.Figurine) return direVestiaire("Le vestiaire n'a pas pu se charger (réseau ?).");
  const t = copieDe(tenueBulle()); VEST.fc = t.corps; VEST.fv = t.velo; VEST.G = copieDe(GARDEROBE); VEST.depart = etatVestiaire();
  el.querySelector(".v-hasard").disabled = el.querySelector(".v-ok").disabled = false; dessinerVestiaire(); essayer();
  try { apercuVestiaire(); } catch (err) { direVestiaire("L'aperçu ne marche pas sur cet appareil, mais tes choix seront gardés."); console.warn("vestiaire", err); }
}
function direVestiaire(t) { const p = VEST.el && VEST.el.querySelector(".v-etat"); if (p) { p.hidden = !t; p.textContent = t || ""; } }
function fermerVestiaire() {
  const el = VEST.el; if (!el) return; if (VEST.regardee) marquerVues(VEST.regardee); majNouveautes(); cancelAnimationFrame(VEST.raf); VEST.raf = 0; VEST.travail = null; viderEssayage();
  if (VEST.r) { VEST.r.dispose(); if (VEST.r.forceContextLoss) VEST.r.forceContextLoss(); }
  Object.assign(VEST, {el: null, r: null, scene: null, cam: null, e: null, g: null}); el.remove();
}
async function validerVestiaire() {
  const el = VEST.el, avant = JSON.parse(VEST.depart), change = JSON.stringify([VEST.fc, VEST.fv]) !== JSON.stringify(avant.slice(0, 2)), fantome = JSON.stringify(VEST.G) !== JSON.stringify(avant[2]);
  if (!change && !fantome) return fermerVestiaire();
  const ancien = lireTenue(); el.inert = true; direVestiaire("Je prépare ton cycliste…"); await new Promise(r => setTimeout(r, 30));
  if (fantome) { Object.assign(GARDEROBE, VEST.G); ecrireReglage(CLE_GARDEROBE, GARDEROBE); }
  if (change) {
    if (!ecrireTenue({corps: VEST.fc, velo: VEST.fv})) { el.inert = false; return direVestiaire("Impossible de garder ta tenue sur cet appareil."); }
    try { await fabriquerCoureur(); } catch (err) { ecrireTenue(ancien); el.inert = false; direVestiaire("Cette tenue ne se charge pas. Essaie une autre pièce."); console.warn(err); return; }
  } else habillerFantome();
  fermerVestiaire(); majPhotoBulle();
}

/* ---- ce qui s'affiche ---- */
const vignetteV = (nom, i, n) => `<i class="v-img" style="background-image:url(${COUREUR_BASE}v-${nom}.webp);background-size:${n * 100}% 100%;background-position:${n > 1 ? i / (n - 1) * 100 : 0}% 0"></i>`;
const sansV = () => { const f = VEST.qui === "moi" && famille(); return f && f.sans ? f.sans(VEST.fc) : null; };
const famille = () => VEST.rayon === null ? null : RAYONS[VEST.rayon].familles[VEST.fam];
const piecesDe = f => { if (f.choix) return {nom: f.nom, choix: f.choix}; const P = (f.velo ? VeloPop : Figurine).PIECES[f.k]; return f.lieux ? Object.assign({}, P, {choix: Object.fromEntries(Object.entries(P.choix).filter(([v]) => f.lieux.includes(P.lieux[v])))}) : P; };
const teintesDe = f => (f.teintes || []).filter(([, , , quand]) => !quand || quand(f.velo ? VEST.fv : VEST.fc));
const lireTeinte = (f, [k, i]) => { const F = f.velo ? VEST.fv : VEST.fc; return i === null ? F[k] : F[k][i]; };
function dessinerVestiaire() {
  const el = VEST.el; if (!el || !VEST.fc) return; const f = famille(), moi = VEST.qui === "moi", P = el.querySelector(".v-panneau"), haut = P.scrollTop, N = P.querySelector(".v-nuancier"), cote = N ? N.scrollLeft : 0;
  const regarde = moi ? f : null; if (VEST.regardee && VEST.regardee !== regarde) marquerVues(VEST.regardee); VEST.regardee = regarde;   // en quittant une famille, ses pièces ne sont plus nouvelles
  const neuves = neuvesToutes(); el.querySelectorAll(".v-compte").forEach((b, i) => { const n = neuves.filter(q => q.r === i).length; b.hidden = !n; b.textContent = n; });
  el.className = moi ? "moi" : "fantome"; el.querySelectorAll("[data-qui]").forEach(b => b.setAttribute("aria-pressed", b.dataset.qui === VEST.qui));
  el.querySelectorAll("[data-rayon]").forEach(b => b.setAttribute("aria-pressed", moi && +b.dataset.rayon === VEST.rayon));
  el.querySelector(".v-tout").hidden = !f || !moi; el.querySelector(".v-annuler").disabled = !VEST.passe.length; el.querySelector(".v-hasard").hidden = !moi;
  el.querySelector(".v-sortir").textContent = etatVestiaire() === VEST.depart ? "Fermer" : "Ne rien garder";
  P.innerHTML = !moi ? panneauFantome() : f ? panneauRayon(f) : panneauTenues(neuves); P.scrollTop = haut; if (cote && P.querySelector(".v-nuancier")) P.querySelector(".v-nuancier").scrollLeft = cote;
  VEST.marge = el.querySelector(".v-dessus").offsetHeight * 2.8 / Math.max(1, el.querySelector(".v-scene").clientHeight);   // la part de l'image que prennent les boutons du haut et du bas
}
function panneauRayon(f) {
  const R = RAYONS[VEST.rayon], p = piecesDe(f), F = f.velo ? VEST.fv : VEST.fc, L = Object.entries(p.choix), T = teintesDe(f), n = Math.min(VEST.teinte, T.length - 1);
  const mis = v => p.plusieurs ? (F[f.k] || []).includes(v) : F[f.k] === v, C = n < 0 ? null : lireTeinte(f, T[n]), sienne = C && Figurine.PIECES[T[n][0]], nuancier = sienne && sienne.couleurs || Object.keys(TEINTES);
  return `<h2>${R.titre}</h2>${R.familles.length > 1 ? `<div class="v-onglets${R.familles.length > 5 ? " deux" : ""}">${R.familles.map((g, i) => `<button data-fam="${i}" aria-pressed="${i === VEST.fam}">${g.nom}${i !== VEST.fam && neuvesDe(g).length ? `<i class="v-point"></i>` : ""}</button>`).join("")}</div>` : ""}${sansV() ? `<p>${sansV()[1]}</p>` : ""}
    <div class="v-grille${L.length > 12 ? " trois quatre" : L.length > 6 ? " trois" : ""}">${L.map(([v, nom], i) => pieceOuverte(f.k, v) ? `<button class="v-piece" data-v="${v}" aria-pressed="${mis(v)}">${vignetteV(f.images || f.k, i, L.length)}<span${estNeuve(f, v) ? NEUF : ""}>${escM(nom)}</span></button>`
      : `<button class="v-piece" disabled>${vignetteV(f.images || f.k, i, L.length)}<span>${escM(GAINS[f.k + ":" + v].dit)}</span></button>`).join("")}</div>
    ${n < 0 ? "" : `<div class="v-teintes"><div class="v-pots">${T.length < 2 ? `<span><i style="background:${C}"></i>${T[0][2]}</span>` : T.map((t, i) => `<button data-teinte="${i}" aria-pressed="${i === n}"><i style="background:${lireTeinte(f, t)}"></i>${t[2]}</button>`).join("")}</div>
      <div class="v-nuancier${sienne && sienne.couleurs ? " large" : ""}">${nuancier.map((c, i) => `<button data-c="${c}" aria-label="${TEINTES[c] || "Teinte " + (i + 1)}" aria-pressed="${c.toLowerCase() === String(C).toLowerCase()}" style="background:${c}"></button>`).join("")}</div></div>`}`;
}
const tenuesGardees = () => { const L = lireReglage(CLE_TENUES, []); return Array.from({length: CASIERS}, (_, i) => Array.isArray(L) && L[i] && L[i].corps && L[i].velo ? L[i] : null); };
const NEUF = ` class="v-neuf" title="Nouveau"`;   // un point rouge devant le nom, comme sur les onglets : il ne cache rien de l'image
const aLaUne = N => N.length ? `<h2>Du nouveau</h2><div class="v-grille trois">${N.slice(0, 6).map(({r, i, f, v}) => { const C = Object.entries(piecesDe(f).choix), k = C.findIndex(([c]) => c === v); return `<button class="v-piece" data-neuf="${r}.${i}.${v}">${vignetteV(f.images || f.k, k, C.length)}<span>${escM(piecesDe(f).plusieurs ? C[k][1] : f.nom + " : " + C[k][1].toLowerCase())}</span></button>`; }).join("")}</div>` : "";
function panneauTenues(neuves) {
  return `${aLaUne(neuves)}<h2>Tes tenues</h2>${neuves.length ? "" : `<p>Choisis un rayon à gauche, ou touche directement ton casque, ton cadre, tes roues… Glisse le doigt pour tourner autour.</p>`}
    <div class="v-casiers${neuves.length ? " bas" : ""}">${tenuesGardees().map((t, i) => `<div><button class="v-tenue" data-mettre="${i}" ${t ? `aria-label="Mettre la tenue ${i + 1}"` : `disabled aria-label="Place ${i + 1}, vide"`}>${t && t.image ? `<img src="${escM(t.image)}" alt="">` : `<b>${i + 1}</b>`}</button>
      <button data-ranger="${i}">${VEST.sur === i ? "Remplacer ?" : "Garder ici"}</button></div>`).join("")}</div>`;
}
const FANTOMES_V = () => [["simple", "Tout en blanc"], ...Object.entries(FANTOMES.TENUES).map(([k, t]) => [k, t.nom])];
function panneauFantome() {
  const L = FANTOMES_V();
  return `<h2>Ton fantôme</h2><p>Il refait ton meilleur tour à côté de toi. C'est ton double : ton corps, ton visage. Sa tenue est à lui.</p>
    <div class="v-grille">${L.map(([k, nom], i) => `<button class="v-piece" data-fantome="${k}" aria-pressed="${VEST.G.tenue === k}">${vignetteV("fantome", i, L.length)}<span>${escM(nom)}</span></button>`).join("")}</div>`;
}

/* ---- les choix ---- */
function toucherVestiaire(ev) {
  const b = ev.target.closest("button"); if (!b || b.disabled || !VEST.el) return; const d = b.dataset, k = b.className, f = famille();
  if (k === "v-sortir") return fermerVestiaire(); if (!VEST.fc) return; if (k === "v-ok") return validerVestiaire();
  if (!("ranger" in d)) VEST.sur = -1;
  if (d.qui) { VEST.qui = d.qui; viserVestiaire(); VEST.sans = JSON.stringify(sansV()); essayer(); }
  else if (d.rayon) { const change = VEST.qui !== "moi"; VEST.qui = "moi"; ouvrirRayon(+d.rayon); if (change) essayer(); }
  else if (k === "v-tout") ouvrirRayon(null);
  else if (d.fam) { VEST.fam = +d.fam; VEST.teinte = 0; viserVestiaire(); if (SON.table && RAYONS[VEST.rayon].familles[VEST.fam].images === "klaxons") for (const k in KLAXONS) sonTampon("k_" + k); }   // dépliés d'avance : ils sonnent au toucher
  else if (d.teinte) VEST.teinte = +d.teinte;
  else if (d.neuf) {   // une nouveauté : son rayon s'ouvre, et on la porte déjà ; « Annuler » la retire
    const [r, i, v] = d.neuf.split("."), g = RAYONS[r].familles[i], F = g.velo ? VEST.fv : VEST.fc, avant = etatVestiaire(); ouvrirRayon(+r); VEST.fam = +i; poserPiece(g, F, v, true); if (v in KLAXONS) sonKlaxon(v); viserVestiaire();
    if (etatVestiaire() !== avant) { VEST.passe.push(avant); essayer(); }
  }
  else if (k === "v-annuler") { [VEST.fc, VEST.fv, VEST.G] = JSON.parse(VEST.passe.pop()); essayer(); }
  else if ("ranger" in d) rangerTenue(+d.ranger);
  else {
    const avant = etatVestiaire(), F = f && (f.velo ? VEST.fv : VEST.fc);
    if (d.v) { poserPiece(f, F, d.v); if (d.v in KLAXONS && F.extras.includes(d.v)) sonKlaxon(d.v); }   // un klaxon s'essaie à l'oreille
    else if (d.c) { const [c, i] = teintesDe(f)[Math.min(VEST.teinte, teintesDe(f).length - 1)]; if (i === null) F[c] = d.c; else F[c][i] = d.c; }
    else if (d.mettre) { const t = tenueBulle(tenuesGardees()[+d.mettre], false, true); VEST.fc = t.corps; VEST.fv = t.velo; }
    else if (d.fantome) VEST.G.tenue = d.fantome;
    else if (k === "v-hasard") tirerTenue(VEST.fc, VEST.fv, f && RAYONS[VEST.rayon]);
    if (etatVestiaire() !== avant) { VEST.passe.push(avant); if (VEST.passe.length > 40) VEST.passe.shift(); essayer(); }
  }
  dessinerVestiaire();
}
function poserPiece(f, F, v, garder) {   // un seul petit plus par endroit : il prend la place de l'autre ; toucher un petit plus qu'on porte l'enlève (sauf garder)
  const P = piecesDe(f); if (!P.plusieurs) return void (F[f.k] = v);
  const L = F[f.k] || [], mis = L.includes(v); if (!mis || !garder) F[f.k] = mis ? L.filter(x => x !== v) : [...L.filter(x => P.lieux[x] !== P.lieux[v]), v];
}
function ouvrirRayon(i) { VEST.rayon = i; VEST.fam = VEST.teinte = 0; VEST.el.querySelector(".v-panneau").scrollTop = 0; viserVestiaire(); const b = i !== null && VEST.el.querySelector(`[data-rayon="${i}"]`); if (b) b.scrollIntoView({block: "nearest", inline: "nearest"}); }
function rangerTenue(i) {   // une place déjà prise demande un deuxième appui
  const L = tenuesGardees(); if (L[i] && VEST.sur !== i) { VEST.sur = i; return; }
  while (VEST.travail) avancerEssayage();   // la photo montre la tenue finie
  L[i] = {corps: VEST.fc, velo: VEST.fv, image: photoVestiaire()}; VEST.sur = -1; direVestiaire(ecrireReglage(CLE_TENUES, L) ? "" : "Impossible de garder cette tenue sur cet appareil.");
}

/* ---- l'essayage : une étape par image, jamais plus, pour que rien ne se fige ; la nouvelle tenue s'affiche d'un coup, quand tout est prêt ---- */
function essayer() {
  const t = VEST.qui === "moi" ? {corps: Object.assign({}, VEST.fc, (sansV() || [])[0]), velo: VEST.fv} : tenueFantome(copieDe({corps: VEST.fc, velo: VEST.fv}), VEST.G);
  VEST.calme = performance.now(); VEST.travail = {f: Figurine.completer(t.corps), velo: copieDe(t.velo), cle: JSON.stringify(t.velo), e: null, piece: null, parties: {}, t0: performance.now(), pas: 0};
}
/* un choix se voit d'abord avec les formes du jeu, tout de suite. Dès qu'on s'arrête une demi-seconde, tout se refait deux fois plus rond (les roues, les épaules, le visage) : un
   morceau à la fois, celui qu'on regarde d'abord, avec un répit entre deux pour qu'un doigt passe toujours avant. En roulant, rien ne change : le jeu garde ses formes légères. */
const REGARDE = ["tete", "tete", "torse", "jambes"];
function affiner() {
  const e = VEST.e, f = VEST.fiche; if (!e || !f) return; VEST.calme = performance.now() - 380;
  const montees = Figurine.corpsDe(e).parent.children.filter(o => o.userData.partie), gros = montees.filter(o => o.userData.fin < 2), veloVu = VEST.but.seul || VEST.rayon > 3;
  const vieille = gros.find(o => o.userData.partie === REGARDE[VEST.rayon]) || gros[0], P = VEST.pieceFine;
  if (e.fin < 2 && (veloVu || !vieille)) {   // le vélo, en deux temps : ses pièces, puis ses os
    if (!P || P.cle !== VEST.cleVelo) return void (VEST.pieceFine = {cle: VEST.cleVelo, piece: VeloPop.fabriquer(JSON.parse(VEST.cleVelo), undefined, 2)});
    VEST.pieceFine = null; const n = faireVelo(P.cle, P.piece); monterEquipage(n); monterParties(e, []); jeterFormes(e.velo); return monterParties(n, montees, f);
  }
  if (!vieille) return void (VEST.calme = Infinity);   // tout est fin, jusqu'au prochain choix
  const nom = vieille.userData.partie, m = fairePartie(e, nom, f, 2); ESSAYAGE.parties[nom] = ESSAYAGE.parties[nom].filter(p => p.m !== vieille);   // la même, moins fine, ne servira plus
  monterParties(e, montees.map(o => o === vieille ? m : o), f); jeterFormes(vieille);
}
/* un autre vélo prend la place, dans la même pose */
function monterEquipage(e) {
  const vieux = VEST.e; if (vieux === e) return;
  if (vieux) { for (const k of ["angle", "t", "dist", "dChaine", "cad", "fatigue", "prochainRegard", "lunettes"]) e[k] = vieux[k]; Object.assign(e.s, vieux.s); VEST.scene.remove(vieux.groupe); }
  VEST.scene.add(e.groupe); VEST.e = e; VEST.g = e.groupe;
}
function avancerEssayage() {
  const T = VEST.travail; if (!T) return; T.pas++; const t0 = performance.now(), encore = () => performance.now() - t0 < 8;   // un appareil rapide fait tout d'un coup
  try {
    if (!T.e && !(T.e = veloGarde(T.cle))) { if (!T.piece) { T.piece = VeloPop.fabriquer(T.velo); if (!encore()) return; } T.e = faireVelo(T.cle, T.piece); if (!encore()) return; }
    for (const n of Figurine.PARTIES) if (!T.parties[n] && !(T.parties[n] = partieGardee(n, T.f))) { T.parties[n] = fairePartie(T.e, n, T.f); if (!encore()) return; }
  } catch (err) { VEST.travail = null; direVestiaire("Cette pièce ne se montre pas. Essaie-en une autre."); console.warn("vestiaire :", err); return; }
  VEST.travail = null; const e = T.e; monterEquipage(e); VEST.cleVelo = T.cle;
  VEST.fiche = T.f; monterParties(e, Figurine.PARTIES.map(n => T.parties[n]), T.f); direVestiaire(""); VEST.ms = performance.now() - T.t0;
  const a = VEST.el.querySelector(".v-attente"); if (a) a.remove();
}

/* ---- l'image ---- */
function viserVestiaire() { const f = VEST.qui === "moi" && famille(); VEST.but = VUES[f ? f.vue : "tout"]; VEST.tourne = VEST.monte = 0; VEST.calme = performance.now(); const s = JSON.stringify(sansV()); if (VEST.fc && s !== VEST.sans) { VEST.sans = s; essayer(); } }
const _vv = new THREE.Vector3();
function milieuVue(V, e, v) { const q = V.c(e); if (typeof q[0] === "number") return v.set(...q); v.setFromMatrixPosition(q[0].matrixWorld); v.x += q[1]; v.y += q[2]; v.z += q[3]; return v; }
/* la caméra suit sa visée en douceur ; net : tout de suite */
function cadrerVestiaire(dt, asp, net) {
  const B = VEST.but, c = milieuVue(B, VEST.e, _vv), h = Math.max(B.r * Math.max(1, .815 / (1 - VEST.marge)), B.l / asp), but = {a: B.a + VEST.tourne, e: clamp(B.e + VEST.monte, -4, 60), h, x: c.x, y: c.y, z: c.z, d: 3.4 + 5 * clamp(h - .3, 0, .75)}, V = VEST.vue || (VEST.vue = Object.assign({}, but, {a: but.a - 50}));
  const k = net ? 1 : 1 - Math.exp(-dt * (VEST.glisse ? 22 : 6.5)); but.a = V.a + ((but.a - V.a) % 360 + 540) % 360 - 180; if (net) Object.assign(V, but); else for (const n in but) V[n] += (but[n] - V[n]) * k;
  const cam = VEST.cam, a = V.a * Math.PI / 180, e = V.e * Math.PI / 180; cam.aspect = asp; cam.fov = 2 * Math.atan(V.h / V.d) * 180 / Math.PI;
  cam.position.set(V.x + Math.sin(a) * Math.cos(e) * V.d, Math.max(.04, V.y + Math.sin(e) * V.d), V.z + Math.cos(a) * Math.cos(e) * V.d); cam.lookAt(V.x, V.y, V.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
/* le fond : le ciel, un trait d'encre, le sol (trois aplats, sans rien dessiner), l'ombre sous les roues, puis le cycliste */
function peindreVestiaire(L, H) {
  const r = VEST.r, cam = VEST.cam, a = VEST.vue.a * Math.PI / 180, y = clamp(Math.round((_vv.set(-Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5).project(cam).y * .5 + .5) * H), 0, H), trait = Math.max(2, Math.round(H / 216)), nuit = VEST.qui === "fantome";
  const aplat = (c, y0, y1) => { if (y1 <= y0) return; r.setScissor(0, y0, L, y1 - y0); r.setClearColor(c, 1); r.clear(); };
  r.setScissorTest(true); aplat(nuit ? 0x2b4468 : 0x9fd0d8, y, H); aplat(0x172a38, y - trait, y); aplat(nuit ? 0x22334a : 0x6f6f86, 0, y - trait); r.setScissorTest(false);
  const t = IMAGE.taille.value, x0 = t.x, y0 = t.y; t.set(L, H); r.render(VEST.scene, cam); t.set(x0, y0);   // le trait d'encre se mesure en points de cette image-ci
}
function tailleVestiaire() {
  const r = VEST.r, cv = r.domElement, k = r.getPixelRatio(), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null;
  if (cv.width !== Math.floor(w * k) || cv.height !== Math.floor(h * k)) r.setSize(w, h, false); return [cv.width, cv.height];
}
function apercuVestiaire() {
  const cv = VEST.el.querySelector("canvas"), r = VEST.r = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: false, stencil: false, powerPreference: "high-performance"});
  r.setPixelRatio(LEGER ? 1 : Math.min(devicePixelRatio || 1, 2)); r.autoClear = false; if (LEGER) r.debug.checkShaderErrors = false;
  const sc = VEST.scene = new THREE.Scene(), ombre = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(.3, 1, .98), new THREE.MeshBasicMaterial({color: 0x172a38, transparent: true, opacity: .3, depthWrite: false})); ombre.position.y = .002; ombre.renderOrder = -9; sc.add(ombre);
  VEST.cam = new THREE.PerspectiveCamera(20, 1, .05, 60); viserVestiaire();
  const doigts = new Set();
  cv.onpointerdown = e => { doigts.add(e.pointerId); VEST.glisse = {x: e.clientX, y: e.clientY, a: VEST.tourne, m: VEST.monte, bouge: 0}; try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
  cv.onpointermove = e => { const G = VEST.glisse; if (!G) return; const x = e.clientX - G.x, y = e.clientY - G.y; G.bouge = Math.max(G.bouge, Math.hypot(x, y)); if (G.bouge > 8) { VEST.tourne = G.a - x * .45; VEST.monte = G.m + y * .2; } };
  cv.onpointerup = e => { const G = VEST.glisse; doigts.delete(e.pointerId); if (!doigts.size) VEST.glisse = null; if (G && G.bouge <= 8) toucherCycliste(e.offsetX / cv.clientWidth, e.offsetY / cv.clientHeight); };
  cv.onpointercancel = e => { doigts.delete(e.pointerId); VEST.glisse = null; };
  let avant = performance.now();
  const boucle = now => {
    if (!VEST.r) return; VEST.raf = requestAnimationFrame(boucle); const dt = Math.min(.05, (now - avant) / 1000); avant = now;
    if (!VEST.travail && now - VEST.calme > 500 && !VEST.glisse) try { affiner(); } catch (err) { VEST.calme = Infinity; console.warn("vestiaire, l'arrondi :", err); }   // au pire, on garde les formes du jeu
    avancerEssayage(); const e = VEST.e, T = e && tailleVestiaire(); if (!T) return;
    poserVestiaire(e, dt); e.coureur.visible = !VEST.but.seul;
    cadrerVestiaire(dt, T[0] / T[1]); peindreVestiaire(...T);
  };
  VEST.raf = requestAnimationFrame(boucle);
}
/* en entier, il pédale ; de près, il finit son tour de pédale et s'arrête en douceur, la jambe de droite tendue : une roue ou un pied qui tourne ne se choisit pas bien */
const JAMBE_TENDUE = 1.9;
function poserVestiaire(e, dt) {
  const T = 2 * Math.PI, a = e.angle, d = e.dist, pres = VEST.but !== VUES.tout; if (!pres) VEST.halte = null; else if (VEST.halte == null) VEST.halte = a + .6 + ((JAMBE_TENDUE - a - .6) % T + T) % T;
  VEST.elan += ((pres ? 0 : 1) - VEST.elan) * (1 - Math.exp(-dt * 4)); e.poser(dt, {cadence: 64, vitesse: 2.2, pente: 0, effort: .3, virage: 0, danse: false, vent: 0});
  if (pres) { e.angle = a + Math.min(Math.max(0, VEST.halte - a) * (1 - Math.exp(-dt * 3.2)), dt * 6.7); e.dist = d + (e.dist - d) * VEST.elan; }
}
/* toucher une pièce sur le cycliste ouvre son rayon : la pièce la plus proche du doigt, chacune avec sa taille (m) */
const TOUCHER = [["head", 0, .08, .17, 0], ["head", 0, 0, .09, 1], ["spine_03", 0, .05, .24, 2], ["spine_01", 0, .02, .16, 2], ["hand_l", 0, 0, .06, 2, 3], ["hand_r", 0, 0, .06, 2, 3], ["thigh_l", 0, -.06, .16, 3], ["thigh_r", 0, -.06, .16, 3], ["calf_l", 0, -.1, .14, 3], ["calf_r", 0, -.1, .14, 3], ["foot_l", 0, 0, .11, 3, 2], ["foot_r", 0, 0, .11, 3, 2]];
const TOUCHER_VELO = [["roue_av", 0, 0, .33, 5], ["roue_ar", 0, 0, .33, 5], ["selle", 0, -.02, .1, 7], ["cocotte_l", 0, 0, .09, 6], ["cocotte_r", 0, 0, .09, 6], ["direction", 0, 0, .1, 6]];
function toucherCycliste(x, y) {
  const e = VEST.e; if (!e || VEST.qui !== "moi") return; const cv = VEST.r.domElement, asp = cv.width / cv.height, cam = VEST.cam; let mieux = null;
  const voir = (p, r, quoi) => { p.project(cam); const d = Math.hypot((p.x * .5 + .5 - x) * asp, .5 - p.y * .5 - y) * 2 * VEST.vue.h / r; if (d < 1.15 && (!mieux || d < mieux.d)) mieux = {d, quoi}; };   // d : 1 au bord de la pièce
  if (e.coureur.visible) for (const [n, dx, dy, r, i, k] of TOUCHER) voir(_vv.setFromMatrixPosition(e.os[n].matrixWorld).add({x: dx, y: dy, z: 0}), r, [i, k || 0]);
  for (const [n, dx, dy, r, i, k] of TOUCHER_VELO) if (e.vo[n]) voir(_vv.setFromMatrixPosition(e.vo[n].matrixWorld).add({x: dx, y: dy, z: 0}), r, [i, k || 0]);
  const p = _vv.set(0, .56, .02); voir(p, .22, [4, 0]); voir(_vv.set(0, .72, .1), .12, [4, 0]);
  if (!mieux) return; if (VEST.rayon !== mieux.quoi[0]) ouvrirRayon(mieux.quoi[0]); VEST.fam = mieux.quoi[1]; VEST.teinte = 0; viserVestiaire(); dessinerVestiaire();
}
/* la petite image d'une tenue gardée : le cycliste entier, dans l'image qu'on voit, avant qu'elle ne s'affiche */
function photoVestiaire() {
  const T = VEST.e && tailleVestiaire(); if (!T) return ""; const [L, H] = T, vue = VEST.vue, but = VEST.but, t = VEST.tourne, m = VEST.monte, cv = document.createElement("canvas"); cv.width = cv.height = 300;
  VEST.but = VUES.tout; VEST.tourne = VEST.monte = 0; VEST.vue = Object.assign({}, vue); cadrerVestiaire(0, L / H, true); peindreVestiaire(L, H);
  const c = Math.min(L, H), x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(VEST.r.domElement, (L - c) / 2, (H - c) / 2, c, c, 0, 0, 300, 300);
  Object.assign(VEST, {vue, but, tourne: t, monte: m}); cadrerVestiaire(0, L / H); peindreVestiaire(L, H); return cv.toDataURL("image/webp", .82);
}
addEventListener("keydown", e => { if (e.key === "Escape" && VEST.el && VEST.fc) { if (VEST.rayon !== null) { ouvrirRayon(null); dessinerVestiaire(); } } });
/* un équipage de passage (la photo du menu, le studio) : ses formes à lui sont rendues */
function libererApercuBulle(e) { jeterCoureur(e); e.groupe.traverse(o => { if (o.name === "couture" && o.userData.trait) o.geometry.dispose(); }); }

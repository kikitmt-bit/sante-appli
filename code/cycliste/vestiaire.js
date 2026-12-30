/* ============ le vestiaire ============
   « Ton coureur », au menu (croquis B, choisi par Kiki le 30/12). En haut, qui on habille : toi, ton vélo, ton fantôme, son vélo. Au milieu le cycliste sur un plateau qui tourne au doigt, devant les puys
   (menu/vestiaire-….webp : le jour pour toi, la nuit pour ton fantôme) ; autour, une étiquette par pièce ; en bas, sur une rangée qui glisse, tout ce qu'on peut y mettre, et ses couleurs.
   La vue s'approche toute seule de ce qu'on change ; deux doigts ou la molette : plus près, plus loin ; toucher le casque ou la roue ouvre son étiquette. « Annuler » revient en arrière d'un choix à la fois.
   Aucune étiquette ouverte : tes tenues gardées et les nouveautés ; pour ton fantôme, ses tenues toutes faites.
   Ce qui se range où : rayons.js. Habiller vite : essayage.js. Rien n'est gardé avant « C'est bon ! » (lireTenue, ecrireTenue : figurine.js ; garderGarderobe : fantome.js), sauf les tenues qu'on range exprès.
   L'image a son propre petit moteur 3D, défait en fermant : rien ne reste en mémoire. */
const VEST_NEUF = () => ({fc: null, fv: null, G: null, F: null, qui: "moi", quoi: "perso", rayon: null, fam: 0, teinte: 0, passe: [], travail: null, photo: null, vue: null, tourne: 0, monte: 0, zoom: 1, lance: 0, elan: 1, halte: null, glisse: null, large: false, sur: -1, sans: "null", regardee: null, fiche: null, calme: 0, portraits: {}, montre: "", libre: null});
const VEST = Object.assign({el: null, r: null, scene: null, plateau: null, cam: null, e: null, raf: 0, depart: ""}, VEST_NEUF());
const CLE_TENUES = "bulle_tenues_v1", CASIERS = 4;   // les tenues gardées : [{corps, velo, image}, …], quatre places
const CLE_PORTRAITS = "bulle_portraits_v1";   // les quatre petites images du haut, telles qu'on les a laissées : {moi: {cle, perso, velo}, fantome: {…}} ; la toute première fois, celles de menu/portrait-….webp (outils/portraits.py)
const copieDe = o => JSON.parse(JSON.stringify(o)), etatVestiaire = () => JSON.stringify([VEST.fc, VEST.fv, VEST.G]);
const QUI = [["moi", "Moi"], ["fantome", "Mon fantôme"]], QUOI = [["perso", "Personnage"], ["velo", "Vélo"]];
async function ouvrirVestiaire() {
  if (VEST.el) return;
  Object.assign(VEST, VEST_NEUF(), {portraits: lireReglage(CLE_PORTRAITS, null) || {}});
  const el = VEST.el = document.createElement("div"), fond = k => `<i class="v-fond ${k}" style="background-image:url(${MB.dossier}vestiaire-${k}.webp)"></i>`; el.id = "vestiaire"; el.className = "moi";
  el.innerHTML = `<header class="v-haut">${QUI.map(([q, nom]) => `<div class="v-qui"><b>${nom}</b>${QUOI.map(([k, n]) => `<button data-qui="${q}.${k}" aria-pressed="false" aria-label="${nom} : ${n.toLowerCase()}"><i></i><span>${n}</span><b class="v-point" title="Du nouveau" hidden></b></button>`).join("")}</div>`).join("")}<button class="v-ok" disabled>C'est bon !</button><button class="v-sortir">Fermer</button></header>
    <section class="v-scene">${fond("jour")}${fond("nuit")}<canvas aria-label="Ton cycliste : glisse pour le faire tourner, touche une pièce pour la changer"></canvas><img class="v-attente" src="${escM(photoBulle())}" alt="">
      <p class="v-etat" role="status" hidden></p><p class="v-geste">Glisse pour le faire tourner</p></section>
    <nav class="v-rayons" aria-label="Les pièces"><div class="v-col"></div><div class="v-col droite"></div></nav>
    <div class="v-outils"><button class="v-annuler" disabled>↶ Annuler</button><button class="v-hasard" disabled>Au hasard</button><button class="v-loupe" hidden>Voir en entier</button><button class="v-mes" aria-pressed="true">Mes tenues</button></div>
    <section class="v-bande"></section>`;
  document.body.appendChild(el); el.onclick = toucherVestiaire;
  el.addEventListener("wheel", e => { const f = e.target.closest(".v-file"); if (f && !e.deltaX) f.scrollLeft += e.deltaY; }, {passive: true});   // la molette fait glisser la rangée
  // le coureur attend ses fichiers (chargés au démarrage de la page, figurine.js)
  for (let i = 0; i < 300 && COUREUR.etat !== "pret" && COUREUR.etat !== "echec" && VEST.el === el; i++) await new Promise(r => setTimeout(r, 100));
  if (VEST.el !== el) return;
  if (COUREUR.etat !== "pret" || !window.Figurine) return direVestiaire("Le vestiaire n'a pas pu se charger (réseau ?).");
  const t = copieDe(tenueBulle()); VEST.fc = t.corps; VEST.fv = t.velo; VEST.G = copieDe(GARDEROBE); VEST.depart = etatVestiaire();
  el.querySelector(".v-hasard").disabled = el.querySelector(".v-ok").disabled = false; dessinerVestiaire(); essayer();
  try { apercuVestiaire(); } catch (err) { direVestiaire("L'aperçu ne marche pas sur cet appareil, mais tes choix seront gardés."); console.warn("vestiaire", err); }
}
function direVestiaire(t) { const p = VEST.el && VEST.el.querySelector(".v-etat"); if (p) { p.hidden = !t; p.textContent = t || ""; } }
function fermerVestiaire(garde) {   // garde : ce qu'on voit est ce qui est gardé ; ses portraits aussi
  const el = VEST.el; if (!el) return; if (VEST.regardee) marquerVues(VEST.regardee); if (garde || VEST.fc && etatVestiaire() === VEST.depart) ecrireReglage(CLE_PORTRAITS, VEST.portraits);
  majNouveautes(); cancelAnimationFrame(VEST.raf); VEST.travail = VEST.photo = null; viderEssayage();
  if (VEST.r) { VEST.r.dispose(); if (VEST.r.forceContextLoss) VEST.r.forceContextLoss(); }
  Object.assign(VEST, {el: null, r: null, scene: null, plateau: null, cam: null, e: null, raf: 0}); el.remove(); majPortraitFantome();
}
async function validerVestiaire() {
  const el = VEST.el, avant = JSON.parse(VEST.depart), change = JSON.stringify([VEST.fc, VEST.fv]) !== JSON.stringify(avant.slice(0, 2)), fantome = JSON.stringify(VEST.G) !== JSON.stringify(avant[2]);
  if (!change && !fantome) return fermerVestiaire();
  const ancien = lireTenue(); el.inert = true; direVestiaire("Je prépare ton cycliste…"); await new Promise(r => setTimeout(r, 30));
  if (fantome && !garderGarderobe(VEST.G)) { el.inert = false; return direVestiaire("Impossible de garder ton fantôme sur cet appareil."); }
  if (change) {
    if (!ecrireTenue({corps: VEST.fc, velo: VEST.fv})) { el.inert = false; return direVestiaire("Impossible de garder ta tenue sur cet appareil."); }
    try { await fabriquerCoureur(); } catch (err) { ecrireTenue(ancien); el.inert = false; direVestiaire("Cette tenue ne se charge pas. Essaie une autre pièce."); console.warn(err); return; }
  } else habillerFantome();
  fermerVestiaire(true); majPhotoBulle();
}

/* ---- qui on habille : toi, ou ton fantôme. Tant que tu ne lui choisis rien, il te suit, tout en blanc ; à la première pièce choisie, son personnage (ou son vélo) devient le sien ---- */
const ficheDe = qui => qui === "moi" ? {corps: VEST.fc, velo: VEST.fv} : tenueFantome(copieDe({corps: VEST.fc, velo: VEST.fv}), VEST.G);
const portee = f => VEST.F[f.velo ? "velo" : "corps"];   // VEST.F : ce que porte celui qu'on habille (dessinerVestiaire, essayer)
function saisir(x) { if (VEST.qui === "moi") return x === "velo" ? VEST.fv : VEST.fc; return VEST.G[x] || (VEST.G[x] = ficheDe("fantome")[x]); }

/* ---- ce qui s'affiche ---- */
const vignetteV = (nom, i, n) => `<i class="v-img" style="background-image:url(${COUREUR_BASE}v-${nom}.webp);background-size:${n * 100}% 100%;background-position:${n > 1 ? i / (n - 1) * 100 : 0}% 0"></i>`;
const famille = () => VEST.rayon === null ? null : RAYONS[VEST.rayon].familles[VEST.fam];
const sansV = () => { const f = famille(); return f && f.sans ? f.sans(VEST.F.corps) : null; };
const ENTIER = /^(tout|profil|velo)$/;   // ces vues montrent déjà tout
const unSeul = f => f.lieux && f.lieux.length === 1;   // sur le dos, autour du cou, sur le guidon : une seule pièce, ou rien
function piecesDe(f) {
  if (f.choix) return {choix: f.choix}; const P = (f.velo ? VeloPop : Figurine).PIECES[f.k]; if (!f.lieux) return P;
  return Object.assign({}, P, {choix: Object.fromEntries([...(unSeul(f) ? [["", "Rien"]] : []), ...Object.entries(P.choix).filter(([v]) => f.lieux.includes(P.lieux[v]))])});
}
const porte = (f, v) => { const P = piecesDe(f), w = portee(f)[f.k]; return !P.plusieurs ? w === v : v ? (w || []).includes(v) : !(w || []).some(x => f.lieux.includes(P.lieux[x])); };
const teintesDe = f => (f.teintes || []).filter(([, , , quand]) => !quand || quand(portee(f)));
const lireTeinte = (f, [k, i]) => { const F = portee(f), c = i === null ? F[k] : F[k][i]; return c || (F.couleurs[2] === F.couleurs[0] ? "#C93B2E" : F.couleurs[2]); };   // sur le dos, au cou : rien de choisi, la couleur du détail du haut
const imageDe = f => { const L = Object.keys(piecesDe(f).choix), i = L.findIndex(v => porte(f, v)); return vignetteV(f.images || f.k, Math.max(0, i), L.length); };   // ce qu'on porte
function dessinerVestiaire() {
  const el = VEST.el; if (!el || !VEST.fc) return; VEST.F = ficheDe(VEST.qui); const f = famille(), moi = VEST.qui === "moi", B = el.querySelector(".v-bande"), cle = [VEST.qui, VEST.rayon, VEST.fam].join(), meme = cle === VEST.montre, cotes = [".v-file", ".v-nuancier"].map(q => (B.querySelector(q) || {}).scrollLeft || 0);
  const regarde = moi ? f : null; if (VEST.regardee && VEST.regardee !== regarde) marquerVues(VEST.regardee); VEST.regardee = regarde;   // en quittant une famille, ses pièces ne sont plus nouvelles
  const neuves = moi ? neuvesToutes() : [], change = etatVestiaire() !== VEST.depart; el.className = VEST.qui;
  el.querySelectorAll("[data-qui]").forEach(b => { const [q, k] = b.dataset.qui.split("."), im = (VEST.portraits[q] || {})[k] || `${MB.dossier}portrait-${q}-${k}.webp`; b.setAttribute("aria-pressed", q === VEST.qui && k === VEST.quoi); b.firstChild.style.backgroundImage = `url(${im})`; b.lastChild.hidden = q !== "moi" || k === VEST.quoi || !neuves.some(n => !RAYONS[n.r].velo === (k === "perso")); });   // le point : du nouveau de l'autre côté
  el.querySelectorAll(".v-col").forEach((c, droite) => { c.innerHTML = RAYONS.map((R, i) => !R.velo === (VEST.quoi === "perso") && !!R.droite === !!droite ? `<button data-rayon="${i}" aria-pressed="${i === VEST.rayon}">${imageDe(R.familles[0])}<span>${R.nom}</span>${neuves.some(q => q.r === i) ? `<b class="v-point" title="Nouveau"></b>` : ""}</button>` : "").join(""); });
  el.querySelector(".v-annuler").disabled = !VEST.passe.length; const mes = el.querySelector(".v-mes"), loupe = el.querySelector(".v-loupe"); mes.textContent = moi ? "Mes tenues" : "Ses tenues"; mes.setAttribute("aria-pressed", !f);
  loupe.hidden = !f || ENTIER.test(f.vue); loupe.textContent = VEST.large ? "Voir de près" : "Voir en entier"; el.querySelector(".v-sortir").textContent = change ? "Ne rien garder" : "Fermer";
  B.innerHTML = f ? bandeRayon(f) : moi ? bandeTenues(neuves) : bandeFantome();
  const F = B.querySelector(".v-file"), mis = F.querySelector("[aria-pressed=true]"); if (meme) { F.scrollLeft = cotes[0]; const N = B.querySelector(".v-nuancier"); if (N) N.scrollLeft = cotes[1]; } else if (mis) F.scrollLeft = mis.offsetLeft - F.offsetLeft - (F.clientWidth - mis.offsetWidth) / 2;   // une rangée neuve s'ouvre sur ce qu'on porte
  if (!meme) for (const b of el.querySelectorAll(".v-rayons [aria-pressed=true],.v-onglets [aria-pressed=true]")) b.scrollIntoView({block: "nearest", inline: "nearest"}); VEST.montre = cle; VEST.libre = null;
}
const NEUF = ` class="v-neuf" title="Nouveau"`;   // un point rouge devant le nom : il ne cache rien de l'image
const carteV = (data, image, nom, plus = "") => `<button class="v-piece" ${data}>${image}<span${plus}>${escM(nom)}</span></button>`;
const bandeV = (titre, onglets, mot, cartes, cote = "") => `<div class="v-titre"><h2>${titre}</h2>${onglets ? `<div class="v-onglets">${onglets}</div>` : ""}${mot ? `<p>${mot}</p>` : ""}</div><div class="v-file">${cartes}</div>${cote ? `<div class="v-teintes">${cote}</div>` : ""}`;
function bandeRayon(f) {
  const R = RAYONS[VEST.rayon], L = Object.entries(piecesDe(f).choix), T = teintesDe(f), n = Math.min(VEST.teinte, T.length - 1), C = n < 0 ? null : lireTeinte(f, T[n]), sienne = C && Figurine.PIECES[T[n][0]], nuancier = sienne && sienne.couleurs || Object.keys(TEINTES), sans = sansV();
  return bandeV(R.nom, R.familles.length > 1 ? R.familles.map((g, i) => `<button data-fam="${i}" aria-pressed="${i === VEST.fam}">${g.nom}${i !== VEST.fam && VEST.qui === "moi" && neuvesDe(g).length ? `<i class="v-point"></i>` : ""}</button>`).join("") : "", sans && sans[1],
    L.map(([v, nom], i) => { const im = vignetteV(f.images || f.k, i, L.length); return v && !pieceOuverte(f.k, v) ? carteV("disabled", im, GAINS[f.k + ":" + v].dit) : carteV(`data-v="${v}" aria-pressed="${porte(f, v)}"`, im, nom, VEST.qui === "moi" && estNeuve(f, v) ? NEUF : ""); }).join(""),
    n < 0 ? "" : `<div class="v-pots">${T.map((t, i) => `<button data-teinte="${i}" aria-pressed="${i === n}"><i style="background:${lireTeinte(f, t)}"></i>${t[2]}</button>`).join("")}</div>
      <div class="v-nuancier${sienne && sienne.couleurs ? " large" : ""}">${nuancier.map((c, i) => `<button data-c="${c}" aria-label="${TEINTES[c] || "Teinte " + (i + 1)}" aria-pressed="${c.toLowerCase() === String(C).toLowerCase()}" style="background:${c}"></button>`).join("")}</div>`);
}
const tenuesGardees = () => { const L = lireReglage(CLE_TENUES, []); return Array.from({length: CASIERS}, (_, i) => Array.isArray(L) && L[i] && L[i].corps && L[i].velo ? L[i] : null); };
function bandeTenues(neuves) {   // les tenues gardées, et à côté ce qui est nouveau
  const N = neuves.slice(0, 8).map(({r, i, f, v}) => { const C = Object.entries(piecesDe(f).choix), k = C.findIndex(([c]) => c === v); return carteV(`data-neuf="${r}.${i}.${v}"`, vignetteV(f.images || f.k, k, C.length), C[k][1], NEUF); }).join("");
  return bandeV("Mes tenues", "", N ? "" : "Choisis une étiquette, ou touche directement ton casque, tes roues… Tes tenues préférées se gardent ici.", tenuesGardees().map((t, i) => `<div class="v-casier"><button class="v-tenue" data-mettre="${i}" ${t ? `aria-label="Mettre la tenue ${i + 1}"` : `disabled aria-label="Place ${i + 1}, vide"`}>${t && t.image ? `<img src="${escM(t.image)}" alt="">` : `<b>${i + 1}</b>`}</button><button data-ranger="${i}">${VEST.sur === i ? "Remplacer ?" : "Garder ici"}</button></div>`).join("")) + (N ? `<div class="v-neufs"><h2>Du nouveau</h2><div class="v-file">${N}</div></div>` : "");
}
const FANTOMES_V = () => [["simple", "Tout en blanc"], ...Object.entries(FANTOMES.TENUES).map(([k, t]) => [k, t.nom])];
function bandeFantome() {
  const L = FANTOMES_V(), G = VEST.G, moi = VEST.portraits.moi || {}, portrait = k => `<i class="v-img v-moi" style="background-image:url(${moi[k] || photoBulle()})"></i>`;
  return bandeV("Ses tenues", "", G.corps || G.velo ? "Il a ses affaires à lui. « Tout en blanc » le fait redevenir ton double." : "C'est ton double, en blanc. Choisis une étiquette pour lui donner ses affaires à lui.",
    L.map(([k, nom], i) => carteV(`data-fantome="${k}" aria-pressed="${!G.corps && G.tenue === k}"`, vignetteV("fantome", i, L.length), nom)).join("") + carteV(`data-comme="corps"`, portrait("perso"), "Habillé comme moi") + carteV(`data-comme="velo"`, portrait("velo"), "Le même vélo que moi"));
}

/* ---- les choix ---- */
function toucherVestiaire(ev) {
  const b = ev.target.closest("button"); if (!b || b.disabled || !VEST.el) return; const d = b.dataset, k = b.className, f = famille();
  if (k === "v-sortir") return fermerVestiaire(); if (!VEST.fc) return; if (k === "v-ok") return validerVestiaire();
  if (!("ranger" in d)) VEST.sur = -1;
  if (d.qui) {   // la même étiquette reste ouverte de toi à ton fantôme ; sur le vélo, on commence par le cadre
    const [q, quoi] = d.qui.split("."), autre = q !== VEST.qui; if (quoi !== VEST.quoi) ouvrirRayon(quoi === "velo" ? RAYONS.findIndex(R => R.velo) : null); Object.assign(VEST, {qui: q, quoi}); if (autre) { VEST.F = ficheDe(q); VEST.sans = JSON.stringify(sansV()); essayer(); }
  }
  else if (d.rayon) ouvrirRayon(+d.rayon === VEST.rayon ? null : +d.rayon);
  else if (k === "v-mes") ouvrirRayon(null);
  else if (k === "v-loupe") { VEST.large = !VEST.large; viserVestiaire(true); }
  else if (d.fam) { VEST.fam = +d.fam; VEST.teinte = 0; viserVestiaire(); }
  else if (d.teinte) VEST.teinte = +d.teinte;
  else if (d.neuf) {   // une nouveauté : son étiquette s'ouvre, et on la porte déjà ; « Annuler » la retire
    const [r, i, v] = d.neuf.split("."), g = RAYONS[r].familles[i], avant = etatVestiaire(); ouvrirRayon(+r); VEST.fam = +i; poserPiece(g, saisir(g.velo ? "velo" : "corps"), v, true); if (v in KLAXONS) sonKlaxon(v); viserVestiaire(); noterChoix(avant);
  }
  else if (k === "v-annuler") { [VEST.fc, VEST.fv, VEST.G] = JSON.parse(VEST.passe.pop()); essayer(); }
  else if ("ranger" in d) rangerTenue(+d.ranger);
  else {
    const avant = etatVestiaire();
    if ("v" in d) { const F = saisir(f.velo ? "velo" : "corps"); poserPiece(f, F, d.v); if (d.v in KLAXONS && F.extras.includes(d.v)) sonKlaxon(d.v); }   // un klaxon s'essaie à l'oreille
    else if (d.c) { const T = teintesDe(f), [c, i] = T[Math.min(VEST.teinte, T.length - 1)], F = saisir(f.velo ? "velo" : "corps"); if (i === null) F[c] = d.c; else F[c][i] = d.c; }
    else if (d.mettre) { const t = tenueBulle(tenuesGardees()[+d.mettre], false, true); VEST.fc = t.corps; VEST.fv = t.velo; }
    else if (d.fantome) VEST.G = {tenue: d.fantome, corps: null, velo: d.fantome === "simple" ? null : VEST.G.velo};   // « Tout en blanc » : de nouveau ton double, vélo compris
    else if (d.comme) VEST.G[d.comme] = copieDe(d.comme === "corps" ? VEST.fc : VEST.fv);
    else if (k === "v-hasard") tirerTenue(...["corps", "velo"].map(x => !f || !!f.velo === (x === "velo") ? saisir(x) : copieDe(VEST.F[x])), f && RAYONS[VEST.rayon]);
    noterChoix(avant);
  }
  dessinerVestiaire();
}
function noterChoix(avant) { if (etatVestiaire() === avant) return; VEST.passe.push(avant); if (VEST.passe.length > 40) VEST.passe.shift(); essayer(); }
function poserPiece(f, F, v, garder) {   // un seul petit plus par endroit : il prend la place de l'autre ; toucher un petit plus qu'on porte l'enlève (sauf garder, et là où il y a une case « Rien »)
  const P = piecesDe(f); if (!P.plusieurs) return void (F[f.k] = v); const L = F[f.k] || [];
  if (unSeul(f)) return void (F[f.k] = [...L.filter(x => P.lieux[x] !== f.lieux[0]), ...(v ? [v] : [])]);
  const mis = L.includes(v); if (!mis || !garder) F[f.k] = mis ? L.filter(x => x !== v) : [...L.filter(x => P.lieux[x] !== P.lieux[v]), v];
}
function ouvrirRayon(i) {
  VEST.rayon = i; VEST.fam = VEST.teinte = 0; if (i !== null) VEST.quoi = RAYONS[i].velo ? "velo" : "perso"; viserVestiaire();
  if (i !== null && SON.table && RAYONS[i].nom === "Klaxon") for (const k in KLAXONS) sonTampon("k_" + k);   // dépliés d'avance : ils sonnent au toucher
}
function rangerTenue(i) {   // une place déjà prise demande un deuxième appui
  const L = tenuesGardees(); if (L[i] && VEST.sur !== i) { VEST.sur = i; return; }
  while (VEST.travail) avancerEssayage();   // la photo montre la tenue finie
  L[i] = {corps: VEST.fc, velo: VEST.fv, image: cliche(VUES.tout, 300, 300)}; if (VEST.vue) { cadrerVestiaire(0, placeLibre()); VEST.e.poser(0, POSE_VEST); peindreVestiaire(...tailleVestiaire()); } VEST.sur = -1; direVestiaire(ecrireReglage(CLE_TENUES, L) ? "" : "Impossible de garder cette tenue sur cet appareil.");
}

/* ---- l'essayage : une étape par image, jamais plus, pour que rien ne se fige ; la nouvelle tenue s'affiche d'un coup, quand tout est prêt ---- */
const travailDe = (corps, velo) => ({f: Figurine.completer(corps), velo: copieDe(velo), cle: JSON.stringify(velo), e: null, piece: null, parties: {}, t0: performance.now(), pas: 0});
function essayer() {
  VEST.F = ficheDe(VEST.qui); VEST.photo = null; VEST.calme = performance.now(); VEST.travail = travailDe(Object.assign({}, VEST.F.corps, (sansV() || [])[0]), VEST.F.velo);
}
/* un choix se voit d'abord avec les formes du jeu, tout de suite. Dès qu'on s'arrête une demi-seconde, tout se refait deux fois plus rond (les roues, les épaules, le visage) : un
   morceau à la fois, celui qu'on regarde d'abord, avec un répit entre deux pour qu'un doigt passe toujours avant. En roulant, rien ne change : le jeu garde ses formes légères. */
function affiner() {
  const e = VEST.e, f = VEST.fiche; if (!e || !f) return; VEST.calme = performance.now() - 380;
  const montees = Figurine.corpsDe(e).parent.children.filter(o => o.userData.partie), gros = montees.filter(o => o.userData.fin < 2), R = VEST.rayon === null ? {} : RAYONS[VEST.rayon], veloVu = VEST.but.seul || R.velo;
  const vieille = gros.find(o => o.userData.partie === R.p) || gros[0], P = VEST.pieceFine;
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
  if (vieux) { for (const k of ["angle", "t", "dist", "dChaine", "cad", "fatigue", "prochainRegard", "lunettes"]) e[k] = vieux[k]; Object.assign(e.s, vieux.s); VEST.plateau.remove(vieux.groupe); }
  VEST.plateau.add(e.groupe); VEST.e = e;
}
function avancerTravail(T) {   // une étape ; vrai : tout est prêt
  T.pas++; const t0 = performance.now(), encore = () => performance.now() - t0 < 8;   // un appareil rapide fait tout d'un coup
  if (!T.e && !(T.e = veloGarde(T.cle))) { if (!T.piece) { T.piece = VeloPop.fabriquer(T.velo); if (!encore()) return false; } T.e = faireVelo(T.cle, T.piece); if (!encore()) return false; }
  for (const n of Figurine.PARTIES) if (!T.parties[n] && !(T.parties[n] = partieGardee(n, T.f))) { T.parties[n] = fairePartie(T.e, n, T.f); if (!encore()) return false; }
  return true;
}
function avancerEssayage() {
  const T = VEST.travail; if (!T) return;
  try { if (!avancerTravail(T)) return; } catch (err) { VEST.travail = null; direVestiaire("Cette pièce ne se montre pas. Essaie-en une autre."); console.warn("vestiaire :", err); return; }
  VEST.travail = null; const e = T.e; monterEquipage(e); VEST.cleVelo = T.cle;
  VEST.fiche = T.f; monterParties(e, Figurine.PARTIES.map(n => T.parties[n]), T.f); direVestiaire(""); VEST.ms = performance.now() - T.t0;
  if (VEST.r) for (const m of VEST.plateau.children) if (m.userData.nuit) m.material.color.set(m.userData.nuit[VEST.qui === "moi" ? 0 : 1]);
  const a = VEST.el.querySelector(".v-attente"); if (a) a.remove();
}
/* les quatre petites images du haut : prises dans l'image elle-même, quand plus rien ne bouge. Celui qu'on n'habille pas est monté, photographié et rendu entre deux images : on ne le voit jamais */
function majPortraits() {
  const cles = QUI.map(([q]) => [q, JSON.stringify(ficheDe(q))]), P = VEST.photo && cles.some(([q, c]) => q === VEST.photo.qui && c === VEST.photo.cleF) ? VEST.photo : null;
  if (!P) { const M = cles.find(([q, c]) => !VEST.portraits[q] || VEST.portraits[q].cle !== c); if (!M) return void (VEST.photo = null); const t = JSON.parse(M[1]); VEST.photo = Object.assign(travailDe(t.corps, t.velo), {qui: M[0], cleF: M[1]}); return; }
  if (!avancerTravail(P)) return; VEST.photo = null; const e = VEST.e, ses = Figurine.corpsDe(e).parent.children.filter(o => o.userData.partie), f = VEST.fiche;
  monterEquipage(P.e); monterParties(P.e, Figurine.PARTIES.map(n => P.parties[n]), P.f);
  VEST.portraits[P.qui] = {cle: P.cleF, perso: cliche(VUES.buste, 132, 132), velo: cliche(VUES.velo, 192, 128)};
  monterParties(P.e, []); monterEquipage(e); monterParties(e, ses, f); if (P.e !== e) P.e.coureur.visible = true; dessinerVestiaire();
}

/* ---- l'image ---- */
const vueDe = f => VUES[!f || VEST.large && !f.velo ? "tout" : VEST.large ? "velo" : f.vue];
function viserVestiaire(tourne) {   // tourne : garder l'angle où on l'a laissé
  const f = famille(); if (!tourne) { VEST.large = false; VEST.tourne = 0; } VEST.but = vueDe(f); VEST.monte = VEST.lance = 0; VEST.zoom = 1; VEST.calme = performance.now(); if (!VEST.F) return; const s = JSON.stringify(sansV()); if (s !== VEST.sans) { VEST.sans = s; essayer(); }
}
const _vv = new THREE.Vector3(), _vu = new THREE.Vector3();
/* ce que vise une vue, dans le repère du plateau */
function milieuVue(V, e, v) { const q = V.c(e); if (typeof q[0] === "number") return v.set(...q); VEST.plateau.worldToLocal(v.setFromMatrixPosition(q[0].matrixWorld)); v.x += q[1]; v.y += q[2]; v.z += q[3]; return v; }
/* la part de l'image où le cycliste se voit bien : entre les deux colonnes d'étiquettes, au-dessus des boutons ; en points de la page */
function placeLibre() {
  if (VEST.libre) return VEST.libre; const c = VEST.r.domElement.getBoundingClientRect(), Q = q => [...VEST.el.querySelectorAll(q)].map(x => x.getBoundingClientRect()).filter(x => x.width && x.bottom > c.top + 4 && x.top < c.bottom - 4), [g, d] = Q(".v-col"), [o] = Q(".v-outils");
  const x0 = g ? g.right : c.left, x1 = d ? d.left : c.right, y0 = c.top + c.height * .012, y1 = o ? o.top : c.bottom; return VEST.libre = {w: x1 - x0, h: y1 - y0, dx: (x0 + x1) / 2 - (c.left + c.right) / 2, dy: (y0 + y1) / 2 - (c.top + c.bottom) / 2, L: c.width, H: c.height};
}
/* c'est le plateau qui tourne, pas l'oeil : la lumière vient toujours du même côté, devant et à droite, comme le soleil du fond. La caméra suit sa visée en douceur ; net : tout de suite */
const OEIL = () => Math.atan2(SOLEIL.x, SOLEIL.z) * 180 / Math.PI - 34;
function cadrerVestiaire(dt, P, net) {
  const B = VEST.but, c = milieuVue(B, VEST.e, _vv), h = Math.max(B.r, B.l * P.h / P.w) / VEST.zoom, but = {a: B.a + VEST.tourne, e: clamp(B.e + VEST.monte, -3, 48), h, x: c.x, y: c.y, z: c.z, d: 3.4 + 5 * clamp(h - .3, 0, .75)}, V = VEST.vue || (VEST.vue = Object.assign({}, but, {a: but.a - 70}));
  const k = net ? 1 : 1 - Math.exp(-dt * (VEST.glisse ? 22 : 6.5)); but.a = V.a + ((but.a - V.a) % 360 + 540) % 360 - 180; if (net) Object.assign(V, but); else for (const n in but) V[n] += (but[n] - V[n]) * k;
  const cam = VEST.cam, a = OEIL() * Math.PI / 180, e = V.e * Math.PI / 180, T = VEST.plateau; T.rotation.y = a - V.a * Math.PI / 180; T.updateMatrix(); T.matrixWorld.copy(T.matrix); const m = T.localToWorld(_vu.set(V.x, V.y, V.z));
  cam.fov = 2 * Math.atan(V.h * P.H / P.h / V.d) * 180 / Math.PI; cam.aspect = P.L / P.H; cam.position.set(m.x + Math.sin(a) * Math.cos(e) * V.d, Math.max(.04, m.y + Math.sin(e) * V.d), m.z + Math.cos(a) * Math.cos(e) * V.d); cam.lookAt(m); cam.setViewOffset(P.L, P.H, -P.dx, -P.dy, P.L, P.H); cam.updateMatrixWorld();
}
/* le cycliste et son plateau, sur du vide : le fond est une image de la page, derrière */
function peindreVestiaire(L, H) {
  const r = VEST.r, t = IMAGE.taille.value, x0 = t.x, y0 = t.y; r.clear(); t.set(L, H); r.render(VEST.scene, VEST.cam); t.set(x0, y0);   // le trait d'encre se mesure en points de cette image-ci
}
function tailleVestiaire() {
  const r = VEST.r, cv = r.domElement, k = r.getPixelRatio(), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null;
  if (cv.width !== Math.floor(w * k) || cv.height !== Math.floor(h * k)) { r.setSize(w, h, false); VEST.libre = null; } return [cv.width, cv.height];
}
function apercuVestiaire() {
  const cv = VEST.el.querySelector("canvas"), r = VEST.r = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true, stencil: false, powerPreference: "high-performance"});
  r.setPixelRatio(LEGER ? 1 : Math.min(devicePixelRatio || 1, 2)); r.setClearColor(0, 0); r.autoClear = false; if (LEGER) r.debug.checkShaderErrors = false;
  const sc = VEST.scene = new THREE.Scene(), P = VEST.plateau = new THREE.Group(); sc.add(P);
  // le plateau rond : crème cerclé de rouge pour toi, bleu de nuit pour ton fantôme, entre deux filets d'encre ; l'ombre sous les roues
  const piece = (g, y, jour, nuit, plus) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial(Object.assign({color: jour}, plus))); m.position.y = y; m.userData.nuit = [jour, nuit || jour]; P.add(m); return m; }, tour = (R, h) => new THREE.CylinderGeometry(R, R, h, 96, 1), dalle = R => new THREE.CircleGeometry(R, 96).rotateX(-Math.PI / 2);
  piece(tour(.942, .013), -.0095, 0x172a38); piece(tour(.93, .062), -.045, 0xc43d28, 0x4f6fa8); piece(tour(.942, .013), -.081, 0x172a38); piece(dalle(.924), -.002, 0xfff0cb, 0x9db7de); piece(dalle(1).scale(.27, 1, .88), .001, 0x172a38, 0x172a38, {transparent: true, opacity: .26, depthWrite: false}).renderOrder = -9;
  VEST.cam = new THREE.PerspectiveCamera(20, 1, .05, 60); viserVestiaire();
  /* un doigt fait tourner, et le plateau continue un peu sur sa lancée ; deux doigts, ou la molette : plus près, plus loin */
  const D = new Map(), ecart = () => { const [a, b] = [...D.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, zoomer = k => { VEST.zoom = clamp(k, ENTIER.test(Object.keys(VUES).find(n => VUES[n] === VEST.but)) ? 1 : .5, 2.2); VEST.calme = performance.now(); };
  const poser = e => { VEST.glisse = {x: e.x, y: e.y, a: VEST.tourne, m: VEST.monte, z: VEST.zoom, d: D.size > 1 ? ecart() : 0, bouge: VEST.glisse ? 99 : 0, v: 0, t: performance.now(), der: VEST.tourne}; VEST.lance = 0; };
  cv.onpointerdown = e => { D.set(e.pointerId, {x: e.clientX, y: e.clientY}); poser({x: e.clientX, y: e.clientY}); try { cv.setPointerCapture(e.pointerId); } catch (x) {} };
  cv.onpointermove = e => { const G = VEST.glisse; if (!G || !D.has(e.pointerId)) return; D.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (G.d) return zoomer(G.z * ecart() / G.d);
    const x = e.clientX - G.x, y = e.clientY - G.y; G.bouge = Math.max(G.bouge, Math.hypot(x, y)); if (G.bouge <= 8) return; VEST.tourne = G.a - x * 260 / Math.max(420, cv.clientWidth * .55); VEST.monte = G.m + y * .16;
    const t = performance.now(), dt = Math.max(8, t - G.t); G.v += ((VEST.tourne - G.der) / dt * 1000 - G.v) * Math.min(1, dt / 60); G.t = t; G.der = VEST.tourne; const g = VEST.el.querySelector(".v-geste"); if (g) g.remove(); };
  const lever = e => { const G = VEST.glisse; D.delete(e.pointerId); if (D.size) { const [q] = D.values(); return poser(q); } VEST.glisse = null; return G; };
  cv.onpointerup = e => { const G = lever(e); if (!G) return; if (G.bouge <= 8) toucherCycliste(e.offsetX, e.offsetY); else if (performance.now() - G.t < 90) VEST.lance = clamp(G.v, -420, 420); };
  cv.onpointercancel = lever; cv.onwheel = e => { e.preventDefault(); zoomer(VEST.zoom * Math.exp(-e.deltaY * .0012)); };
  let avant = performance.now();
  const boucle = now => {
    if (!VEST.r) return; VEST.raf = requestAnimationFrame(boucle); const dt = Math.min(.05, (now - avant) / 1000); avant = now;
    if (VEST.lance) { VEST.tourne += VEST.lance * dt; VEST.lance *= Math.exp(-dt * 2.6); VEST.calme = Math.max(VEST.calme, now - 300); if (Math.abs(VEST.lance) < 4) VEST.lance = 0; }
    if (!VEST.travail && !VEST.glisse && !VEST.lance && VEST.e) try { if (now - VEST.calme > 500) affiner(); else if (VEST.calme === Infinity) majPortraits(); } catch (err) { VEST.calme = NaN; VEST.photo = null; console.warn("vestiaire, l'arrondi :", err); }   // au pire, on garde les formes du jeu
    avancerEssayage(); const e = VEST.e, T = e && tailleVestiaire(); if (!T) return;
    e.coureur.visible = !VEST.but.seul; cadrerVestiaire(dt, placeLibre()); poserVestiaire(e, dt); peindreVestiaire(...T);   // le plateau d'abord : la pose se calcule dessus
  };
  VEST.raf = requestAnimationFrame(boucle);
}
/* en entier, il pédale ; de près, il finit son tour de pédale et s'arrête en douceur, la jambe de droite tendue : une roue ou un pied qui tourne ne se choisit pas bien */
const JAMBE_TENDUE = 1.9, POSE_VEST = {cadence: 64, vitesse: 2.2, pente: 0, effort: .3, virage: 0, danse: false, vent: 0};
function poserVestiaire(e, dt) {
  const T = 2 * Math.PI, a = e.angle, d = e.dist, pres = VEST.but !== VUES.tout; if (!pres) VEST.halte = null; else if (VEST.halte == null) VEST.halte = a + .6 + ((JAMBE_TENDUE - a - .6) % T + T) % T;
  VEST.elan += ((pres ? 0 : 1) - VEST.elan) * (1 - Math.exp(-dt * 4)); e.poser(dt, POSE_VEST);
  if (pres) { e.angle = a + Math.min(Math.max(0, VEST.halte - a) * (1 - Math.exp(-dt * 3.2)), dt * 6.7); e.dist = d + (e.dist - d) * VEST.elan; }
}
/* toucher une pièce sur le cycliste ouvre son étiquette : la pièce la plus proche du doigt, chacune avec sa taille (m) */
const TOUCHER = [["head", 0, .08, .17, "Casque"], ["head", 0, 0, .09, "Visage"], ["spine_03", 0, .05, .24, "Haut"], ["spine_01", 0, .02, .16, "Haut"], ["hand_l", 0, 0, .06, "Gants"], ["hand_r", 0, 0, .06, "Gants"], ["thigh_l", 0, -.06, .16, "Bas"], ["thigh_r", 0, -.06, .16, "Bas"], ["calf_l", 0, -.1, .14, "Chaussettes"], ["calf_r", 0, -.1, .14, "Chaussettes"], ["foot_l", 0, 0, .11, "Chaussures"], ["foot_r", 0, 0, .11, "Chaussures"]];
const TOUCHER_VELO = [["roue_av", 0, 0, .33, "Roues"], ["roue_ar", 0, 0, .33, "Roues"], ["selle", 0, -.02, .1, "Selle"], ["cocotte_l", 0, 0, .09, "Guidon"], ["cocotte_r", 0, 0, .09, "Guidon"], ["direction", 0, 0, .1, "Guidon"]];
function toucherCycliste(x, y) {   // x, y : en points, dans l'image
  const e = VEST.e; if (!e) return; const P = placeLibre(), cam = VEST.cam; let mieux = null;
  const voir = (p, r, quoi) => { p.project(cam); const d = Math.hypot((p.x * .5 + .5) * P.L - x, (.5 - p.y * .5) * P.H - y) * 2 * VEST.vue.h / P.h / r; if (d < 1.15 && (!mieux || d < mieux.d)) mieux = {d, quoi}; };   // d : 1 au bord de la pièce
  if (e.coureur.visible) for (const [n, dx, dy, r, q] of TOUCHER) voir(_vv.setFromMatrixPosition(e.os[n].matrixWorld).add({x: dx, y: dy, z: 0}), r, q);
  for (const [n, dx, dy, r, q] of TOUCHER_VELO) if (e.vo[n]) voir(_vv.setFromMatrixPosition(e.vo[n].matrixWorld).add({x: dx, y: dy, z: 0}), r, q);
  for (const [y, z, r] of [[.56, .02, .22], [.72, .1, .12]]) voir(VEST.plateau.localToWorld(_vv.set(0, y, z)), r, "Cadre");
  if (!mieux) return; const i = RAYONS.findIndex(R => R.nom === mieux.quoi); if (i !== VEST.rayon) ouvrirRayon(i); dessinerVestiaire();
}
/* une petite image de ce qui est monté, sans le fond ni le plateau, prise dans un coin de l'image qu'on voit, qu'il faut donc repeindre ensuite */
function cliche(vue, l, h) {
  const T = VEST.e && VEST.r && tailleVestiaire(); if (!T) return ""; const {vue: V, but, tourne, monte, zoom} = VEST, r = VEST.r, e = VEST.e, k = Math.min(1, T[0] / l, T[1] / h), L = Math.floor(l * k), H = Math.floor(h * k), pr = r.getPixelRatio(), decor = VEST.plateau.children.filter(m => m.userData.nuit), vu = e.coureur.visible, cv = document.createElement("canvas"); cv.width = l; cv.height = h;
  Object.assign(VEST, {vue: null, but: vue, tourne: 0, monte: 0, zoom: 1}); for (const m of decor) m.visible = false; e.coureur.visible = !vue.seul;
  e.poser(0, POSE_VEST); cadrerVestiaire(0, {w: l, h, dx: 0, dy: 0, L: l, H: h}, true); e.poser(0, POSE_VEST); r.setViewport(0, 0, L / pr, H / pr); peindreVestiaire(L, H);
  const x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(r.domElement, 0, T[1] - H, L, H, 0, 0, l, h);
  for (const m of decor) m.visible = true; e.coureur.visible = vu; Object.assign(VEST, {vue: V, but, tourne, monte, zoom}); r.setViewport(0, 0, T[0] / pr, T[1] / pr); return cv.toDataURL("image/webp", .84);
}
addEventListener("keydown", e => { if (e.key === "Escape" && VEST.el && VEST.fc && VEST.rayon !== null) { ouvrirRayon(null); dessinerVestiaire(); } });
/* au menu, le bouton du fantôme montre le tien */
function majPortraitFantome() { const im = $("mbPhotoF"), p = (lireReglage(CLE_PORTRAITS, null) || {}).fantome; if (im && p && p.perso) { im.src = p.perso; im.classList.add("vrai"); } }
/* un équipage de passage (la photo du menu, le studio) : ses formes à lui sont rendues */
function libererApercuBulle(e) { jeterCoureur(e); e.groupe.traverse(o => { if (o.name === "couture" && o.userData.trait) o.geometry.dispose(); }); }

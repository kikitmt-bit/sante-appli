/* ============ le son : de petits bruitages, jamais de musique ============
   Tous les sons sont fabriqués d'avance (atelier/sons.py) et rangés dans un seul fichier, coureur/sons.bin, lu après le premier toucher ; chacun n'est déplié que la première fois qu'on en a besoin.
   Rien ne se calcule en roulant : le jeu ne fait que doser des boucles, huit fois par seconde. Une boucle qu'on n'entend plus s'arrête. Le jeu ne tourne plus (menu, veille) : tout se tait, puis le son dort.
     sonBoucle(nom, volume, …)   un son qui dure : à redire à chaque tour de sonMaj ; ce qui n'est pas redit s'éteint
     sonUn(nom, volume, …)       un son qui passe
   Qui s'en sert : sons_velo.js (le vélo qu'on a, le sol), sons_nature.js (oiseaux, eau, vent), sons_klaxon.js, sons_sols.js (ce qu'il y a le long de chaque circuit). Essai : tests/sons.py.
   Réglage : riviere_son (0 : coupé) et bulle_son_v1 (« tout », « discret », « nature » : le vélo se tait, on n'entend que dehors). */
const SON_CHOIX = {tout: ["Normal", 1, 1], discret: ["Discret", .5, .5], nature: ["Nature seule", 0, 1]};   // nom, volume du vélo, volume de la nature
/* LA RÈGLE (Kiki, 24/12, après écoute : « trop bruyant », « restons sobres ») : un son auquel on ne fait pas attention, même au bout d'une heure. La route ne s'entend presque pas ; c'est le changement
   qu'on remarque (des planches, des pavés, comme les bandes qui vibrent au bord de l'autoroute). Rien ne tourne en boucle à part la route et l'air ; ce qui est rare dehors est rare ici.
   La force de chaque bruit est réglée d'après ce que l'oreille entend (dB pondérés, tests/sons.py force) : la route vers −55, des planches −35, un oiseau −40, un changement de vitesse −50, un klaxon −27. Un bruit de plus se règle pareil. */
const FORCE = {crampons: .1, carbone: .05, charrette: .06, libre: .075, chaine_vieille: .05, couine: .022, craque: .08, vent: .16, vitesse: .025, souffle: .005, frole: .055, electrique: .13, feuilles: .03, grillons: .045, eau: .1};
const SON = {ctx: null, actif: lireReglage("riviere_son", 1) !== 0, choix: lireReglage("bulle_son_v1", "tout"), bruit: null, sortie: null, velo: null, nature: null, table: null, octets: null, lu: false, tampons: {}, L: {}, vu: 0, fin: 0, tic: 0, dort: false};
if (!SON_CHOIX[SON.choix]) SON.choix = "tout";
function sonMonter(ctx) {   // le contexte du son, et ses deux bus : le vélo, la nature
  const tampon = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = tampon.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  SON.bruit = tampon; SON.sortie = ctx.createGain(); SON.sortie.gain.value = 1.25; SON.sortie.connect(ctx.destination);
  for (const b of ["velo", "nature"]) { SON[b] = ctx.createGain(); SON[b].connect(SON.sortie); }
  SON.ctx = ctx; SON.L = {}; SON.tampons = {}; sonDoser();
}
function sonDoser() { const [, v, n] = SON_CHOIX[SON.choix]; SON.velo.gain.value = v; SON.nature.gain.value = n; }
function sonDemarrer() {   // le navigateur n'autorise le son qu'après un toucher
  if (!SON.actif) return;
  if (SON.ctx) { if (SON.ctx.state === "suspended") { SON.dort = false; SON.ctx.resume().catch(() => {}); } sonLire(); return; }
  try { sonMonter(new (window.AudioContext || window.webkitAudioContext)()); sonLire(); } catch (e) { SON.actif = false; }
}
function sonRegler(choix) {   // "tout", "discret", "nature", ou "0" : coupé
  const actif = choix !== "0"; if (actif) { SON.choix = choix; ecrireReglage("bulle_son_v1", choix === "tout" ? null : choix); if (SON.ctx) sonDoser(); }
  if (actif === SON.actif) return; SON.actif = actif; ecrireReglage("riviere_son", actif ? 1 : 0);
  if (actif) sonDemarrer(); else if (SON.ctx) SON.ctx.suspend().catch(() => {});
}

/* le fichier : la longueur de l'en-tête, l'en-tête {nom: [début, taille, boucle (s)]}, les sons. Sans réseau, le jeu roule en silence et réessaie au prochain toucher */
async function sonLire() {
  if (SON.lu) return; SON.lu = true;
  try { sonDeballer(await (await lireFichier("sons.bin", () => {}, DOSSIER_COUREUR)).arrayBuffer()); } catch (e) { SON.lu = false; console.warn("les sons :", e); }
}
function sonDeballer(o) { const n = new DataView(o).getUint32(0, true); SON.table = JSON.parse(new TextDecoder().decode(new Uint8Array(o, 4, n))); SON.octets = o.slice(4 + n); }
function sonTampon(nom) {   // le son déplié, ou null tant qu'il ne l'est pas
  const T = SON.tampons; if (nom in T) return T[nom]; const c = SON.table && SON.table[nom]; if (!c) return null; T[nom] = null;
  SON.ctx.decodeAudioData(SON.octets.slice(c[0], c[0] + c[1]), b => { T[nom] = b; sonAttendu(); }, () => console.warn("ce son ne se lit pas :", nom)); return null;
}
const sonPret = () => SON.actif && SON.ctx && SON.table && (SON.ctx.state === "running" || SON.ctx.state === "suspended" && SON.dort);
function sonReveiller() { if (SON.dort) { SON.dort = false; SON.ctx.resume().catch(() => {}); } }

const SON_BORD = .08;   // une boucle est rangée avec .15 s de plus de chaque côté : on tourne à l'intérieur, sans couture
/* vit : sa vitesse (1 : comme fabriqué) ; cote : −1 à gauche, 1 à droite ; bus : "velo", "nature" ou "sortie" ; doux : en combien de temps le volume change (s) */
function sonBoucle(nom, vol, {vit = 1, cote = 0, bus = "velo", doux = .3} = {}) {
  const c = SON.ctx, t = c.currentTime; let l = SON.L[nom];
  if (!l) {
    if (vol < .001) return; const b = sonTampon(nom); if (!b) return;
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null, d = SON.table[nom][2]; s.buffer = b; s.loop = true; s.loopStart = SON_BORD; s.loopEnd = SON_BORD + d; s.playbackRate.value = vit; g.gain.value = 0;
    s.connect(g); if (p) { p.pan.value = cote; g.connect(p); } (p || g).connect(SON[bus]); s.start(0, SON_BORD + Math.random() * d); l = SON.L[nom] = {s, g, p, vol: 0, vit, cote, fin: 0};
  }
  l.dit = true; l.fin = 0; const change = (a, b, e) => Math.abs(a - b) > e;
  if (change(vol, l.vol, .02 * l.vol + .0005)) { l.g.gain.setTargetAtTime(vol, t, doux); l.vol = vol; }
  if (change(vit, l.vit, .008)) { l.s.playbackRate.setTargetAtTime(vit, t, .12); l.vit = vit; }
  if (l.p && change(cote, l.cote, .02)) { l.p.pan.setTargetAtTime(cote, t, .15); l.cote = cote; }
}
function sonRanger(tout) {   // ce qui n'a pas été redit s'éteint, puis s'arrête
  const t = SON.ctx.currentTime;
  for (const n in SON.L) { const l = SON.L[n]; if (l.dit && !tout) { l.dit = false; if (l.vol > 0) continue; }
    if (!l.fin) { l.g.gain.setTargetAtTime(0, t, .25); l.vol = 0; l.fin = t + 2; } else if (t > l.fin) { l.s.stop(); l.s.disconnect(); delete SON.L[n]; } }
}
function sonUn(nom, vol, {vit = 1, cote = 0, bus = "velo", dans = 0, vers = cote} = {}) {   // vers : là où il finit, quand il passe d'un côté à l'autre
  if (!sonPret() || vol < .002) return false; const b = sonTampon(nom); if (!b) { SON.attend = [nom, vol, {vit, cote, bus, dans, vers}, performance.now()]; return false; }
  sonReveiller(); const c = SON.ctx, t = c.currentTime + dans, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner && (cote || vers) ? c.createStereoPanner() : null; s.buffer = b; s.playbackRate.value = vit; g.gain.value = vol; s.connect(g);
  if (p) { p.pan.setValueAtTime(cote, t); if (vers !== cote) p.pan.linearRampToValueAtTime(vers, t + b.duration / vit); g.connect(p); } (p || g).connect(SON[bus]); s.start(t); s.onended = () => { g.disconnect(); if (p) p.disconnect(); };
  SON.fin = Math.max(SON.fin, performance.now() + (dans + b.duration / vit) * 1000); return true;
}
function sonAttendu() {   // un klaxon touché avant d'être déplié : il part dès qu'il l'est, s'il n'est pas trop tard
  const a = SON.attend; if (!a) return; if (performance.now() - a[3] > 900) SON.attend = null; else if (SON.tampons[a[0]]) { SON.attend = null; sonUn(a[0], a[1], a[2]); }
}

/* à chaque image de la course (vitesseMaj) ; le travail, huit fois par seconde */
const SON_PAS = .125;
function sonMaj(dt, e) {   // e : ce que fait le vélo {course, v, pente, libre, pedale}
  SON.vu = performance.now(); if (!sonPret()) return;
  if (S.mode) sonReveiller(); sonVitesse(e);
  if ((SON.tic += dt) < SON_PAS) return; const pas = Math.min(SON.tic, .5); SON.tic = 0;
  sonVelo(pas, e); sonNature(pas, e); sonRanger();
}
setInterval(() => {   // le jeu ne dessine plus (menu, veille, autre onglet) : le silence, puis le repos
  if (!SON.ctx || !SON.table || SON.ctx.state !== "running" || SON.ctx.startRendering) return; const now = performance.now();
  if (now - SON.vu > 900) { sonRanger(true); if (MOTEUR.n) sonMoteur(null); } if (now - Math.max(SON.vu, SON.fin) > 8000) { SON.dort = true; SON.ctx.suspend().catch(() => {}); }
}, 400);

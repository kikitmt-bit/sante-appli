/* ============ les rencontres : les habitués de la route, et très rarement autre chose qu'un vélo ============
   Environ une sortie sur trois, un des GENS passe par là ; une sur dix, un des ENGINS ; jamais les deux. Chacun a son fichier (coureur/gens-….gz, fait par atelier/adversaires.py),
   lu au départ et seulement s'il est tiré. Un habitué est un adversaire comme les autres (peloton.js) : même physique, même façon de doubler, sa place compte ; sa force est
   fixée quand il arrive et ne dépend jamais de ce que tu fais. Un engin est hors course : ni place, ni tableau.
     quand    sa chance selon l'heure et la saison (AMBIANCE.cle) ; absent : jamais
     vient    "devant" : tu le rattrapes ; "derriere" : il te rattrape            cote   vrai : seulement dans une montée
     force    sa part de ta puissance ; ensuite [secondes après t'avoir passé, nouvelle force] : il a présumé de ses jambes (décidé d'avance)
     debout   sa part du temps en danseuse dans les côtes ; taille ; quitte : il s'efface, hors de vue, dès que ça descend
   ?rencontre=odette (ou trottinette, mobilette) le fait venir tout de suite ; ?rencontre=0 : personne. */
const GENS = {
  odette: {nom: "Odette", quand: {jour: 1, soir: 1, brume: 1, neige: .3}, vient: "derriere", cote: true, force: [1.35, 1.55], monte: .12, cadence: [84, 92], descente: 11, salue: 1, debout: .7},
  gilbert: {nom: "Gilbert", quand: {jour: 1, soir: 1, brume: .4}, vient: "derriere", cote: true, force: [1.9, 2.2], ensuite: [[18, 34], .5], monte: 0, cadence: [96, 104], descente: 14, salue: .2, debout: 0},
  marcel: {nom: "Marcel", quand: {jour: .8, brume: 2, neige: 1, soir: .3}, vient: "devant", force: [.58, .7], monte: .04, cadence: [58, 66], descente: 8, salue: 1, debout: 0},
  sami: {nom: "Sami", quand: {soir: 2, nuit: 3, jour: .4, neige: .8}, vient: "derriere", force: [1.45, 1.75], monte: .05, cadence: [92, 100], descente: 15, salue: 0, debout: .35},
  lucie: {nom: "Lucie", quand: {jour: 1.2, soir: .5, brume: .4}, vient: "devant", force: [.45, .58], monte: .06, cadence: [54, 62], descente: 7, salue: .9, debout: 0},
  titi: {nom: "Titi", quand: {jour: 1, soir: 1, brume: .8, neige: .4}, vient: "derriere", cote: true, force: [1.5, 1.7], monte: .18, cadence: [78, 86], descente: 12, salue: .5, debout: 1, quitte: true},
  augustin: {nom: "Augustin", quand: {brume: 5}, vient: "devant", force: [.8, .92], monte: .03, cadence: [62, 70], descente: 10, salue: .5, debout: .2},
  nino: {nom: "Nino", quand: {jour: 1.2, soir: .6, neige: .6}, vient: "derriere", force: [1.5, 1.7], ensuite: [[9, 15], .42], monte: 0, cadence: [100, 112], descente: 8, salue: 1, debout: 0, taille: .82},
};
const ENGINS = {
  trottinette: {nom: "la trottinette", hors: true, quand: {jour: 1, soir: 1, brume: .5}, vient: "derriere", cote: true, vitesse: 6.9, peine: 1.2, cadence: [38, 42], descente: 6.9, salue: .5, debout: 0, taille: .97},
  mobilette: {nom: "la mobilette", hors: true, quand: {nuit: 1}, vient: "derriere", vitesse: 12.5, peine: 2.2, cadence: [44, 48], descente: 12.5, salue: .6, debout: 0, moteur: 1},
};
const vitesseEngin = (G, pente) => G.vitesse * (1 - clamp(pente, 0, .12) * (G.peine || 0));   // un moteur : la même allure partout, un peu moins dans une côte

const CLE_RENCONTRES = "bulle_rencontres_v1", RENCONTRE = {nom: null, fiche: null, force: 1, corps: null, pret: false, venue: false, apres: 0, gen: 0};   // la clé garde les deux derniers venus : pas deux fois de suite le même
let rencontreVoulue = PARAMS.get("rencontre"); const auSort = L => { let t = Math.random() * L.reduce((s, x) => s + x[1], 0); for (const [k, p] of L) if ((t -= p) <= 0) return k; return null; };
function tirerRencontre() {   // au départ d'une sortie
  if (rencontreVoulue) return GENS[rencontreVoulue] || ENGINS[rencontreVoulue] ? rencontreVoulue : null; return PARAMS.has("diag") ? null : hasardRencontre();
}
function hasardRencontre() {
  let derniers = []; try { derniers = JSON.parse(localStorage.getItem(CLE_RENCONTRES) || "{}").derniers || []; } catch (e) {}
  const x = Math.random(), T = x < .1 ? ENGINS : x < .43 ? GENS : {}, L = Object.entries(T).map(([k, g]) => [k, (g.quand[AMBIANCE.cle] || 0) * (derniers.includes(k) ? .1 : 1)]).filter(l => l[1] > 0); if (!L.length) return null;
  const nom = auSort(L); try { localStorage.setItem(CLE_RENCONTRES, JSON.stringify({derniers: [nom, ...derniers.filter(k => k !== nom)].slice(0, 2)})); } catch (e) {} return nom;
}
function rencontreDepart() {
  const R = RENCONTRE, nom = PELOTON.voulu && !AMI.route ? tirerRencontre() : null; R.venue = false; R.apres = rencontreVoulue ? 25 : 200 + 1100 * Math.random();
  const G = nom && (GENS[nom] || ENGINS[nom]); R.force = G && G.force ? entreDe(...G.force) : 1;
  if (nom === R.nom) return; const gen = ++R.gen; if (R.corps)   // le même que tout à l'heure : il est là, ou il arrive
    R.corps.jeter(); Object.assign(R, {nom, fiche: G, corps: null, pret: false}); if (!nom) return;
  (async () => {
    await preparerAdversaires(); const P = deplierPostures(await deballer(await lireFichier(`gens-${nom}.gz`, () => {}, DOSSIER_COUREUR))); if (gen !== R.gen) return; const c = new Adversaire("-" + nom, P);
    await envoyerFormes(c, {modele: nom, dessin: 0, couleurs: {}}); if (gen !== R.gen) return c.jeter(); R.corps = c; R.pret = true;
  })().catch(e => { console.warn("la rencontre :", e); if (gen === R.gen) R.nom = null; });   // pas de réseau : on réessaiera au prochain départ
}
/* il a sa place réservée parmi les deux qu'on voit : dès que son heure est venue, plus personne d'autre n'arrive par devant ; et tant qu'il est derrière, sur le point de passer, il compte comme vu */
const rencontreAttend = () => RENCONTRE.pret && !RENCONTRE.venue && PELOTON.m >= RENCONTRE.apres, reserve = o => o.fiche.rencontre && !o.croise && !o.devant && o.d > -100, aLEcran = sauf => PELOTON.L.reduce((n, o) => n + (o !== sauf && (o.d > -4 && o.d < PORTEE || reserve(o)) ? 1 : 0), 0);
/* le moment est-il venu ? d : où le faire arriver, sinon 0. Il faut qu'on se rejoigne, et bientôt : sa puissance étant décidée, on choisit l'endroit et la distance */
const puissanceRencontre = () => { const R = RENCONTRE, J = clamp(JAMBES.pref, 70, 300), H = habituelle(); return (R.fiche.vient === "derriere" ? Math.max(H, J) : Math.min(H, J)) * R.force; };   // une part de ta puissance habituelle, ou de celle du jour ; fixée quand il arrive
function placeRencontre() {
  const R = RENCONTRE, G = R.fiche, P = PELOTON; if (!R.pret || R.venue || P.m < R.apres || P.moi.v < 1.5) return 0; let p = 0; for (let k = 0; k < 8; k++) p += (PISTE.PENTE[idx(S.s + k * 10)] || 0) / 8;
  if (G.cote ? p < .03 : p < -.02) return 0; const v = G.hors ? vitesseEngin(G, p) : regime(puissanceRencontre() * (p > .03 ? 1 + G.monte : 1), p, G.descente), dv = v - P.moi.v;
  if (G.vient === "derriere") return dv > .45 && (G.hors || P.apres > 0) && aLEcran() < VUS ? -clamp(dv * entreDe(14, 22), 28, 85) : 0;
  if (dv > -.35 || P.avant < 1) return 0; const d = Math.min(300, clamp(-dv * entreDe(25, 60), 50, 300) * entreDe(1, 1.8)); return !seVoit(d) && aLEcran() < VUS ? d : 0;
}
/* le petit moteur de la mobilette : « peut-peut-peut », grave et doux, fabriqué une fois ; il vient de derrière à gauche, passe et s'éloigne. Coupé avec les bruitages (Options) */
const MOTEUR = {n: null};
function sonMoteur(b) {
  const c = SON.ctx; if (!MOTEUR.n && (!b || !c || !SON.actif || c.state !== "running")) return;
  if (!MOTEUR.n) {
    const f = c.sampleRate, N = 22, T = Math.floor(f / N), t = c.createBuffer(1, T * N, f), d = t.getChannelData(0);   // une seconde : 22 explosions, jamais tout à fait pareilles
    for (let k = 0; k < N; k++) { const fort = .8 + .2 * Math.sin(k * 2.4) * Math.sin(k * .9), h = 78 + 5 * Math.sin(k * 1.7); for (let i = 0; i < T; i++) { const x = i / f; d[k * T + i] = fort * Math.min(1, i / 40) * Math.exp(-x * 62) * (Math.sin(6.28318 * h * x) + .45 * Math.sin(12.56637 * h * x + .6) + .12 * (Math.random() * 2 - 1)); } }
    const s = c.createBufferSource(), bas = c.createBiquadFilter(), g = c.createGain(), ou = c.createStereoPanner(); s.buffer = t; s.loop = true; bas.type = "lowpass"; bas.frequency.value = 420; g.gain.value = 0; s.connect(bas); bas.connect(g); g.connect(ou); ou.connect(SON.sortie); s.start(); MOTEUR.n = {s, bas, g, ou};
  }
  const n = MOTEUR.n, t = n.g.context.currentTime; if (!b) { n.g.gain.setTargetAtTime(0, t, .3); n.s.stop(t + 1.5); MOTEUR.n = null; return; }
  const loin = Math.hypot(b.d, 2), pente = PISTE.PENTE[idx(S.s + b.d)] || 0; n.g.gain.setTargetAtTime(S.pause ? .05 : .22 / (1 + Math.pow(loin / 9, 1.6)), t, .15); n.bas.frequency.setTargetAtTime(b.d > 0 ? 330 : 460, t, .3); n.ou.pan.setTargetAtTime(clamp((b.x - PELOTON.moi.x) / Math.max(2, loin) * .8, -.6, .6), t, .2);
  n.s.playbackRate.setTargetAtTime(b.arret ? .62 : .8 + .022 * b.v - .9 * clamp(pente, -.05, .1) + (b.d > 0 ? -.03 : .03), t, .4);
}

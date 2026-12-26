/* ============ ton effort, tel que ton cycliste le montre (26/12) ============
   Avant, tes watts étaient comparés à ceux de la demi-minute passée (JAMBES.pref, qui règle la résistance) : dans une longue côte, forcer devenait vite « l'habitude »
   et il avait l'air de se promener. Ici ils sont comparés à ta puissance de tous les jours (EFFORT.ref), apprise en pédalant et gardée sur l'appareil.
   Rien d'ici ne touche à la résistance ni à la vitesse : c'est de l'image.
     effort    l'instant : 0,15 en roue libre, 0,45 à ton allure habituelle, 1 quand tu donnes presque le double
     fatigue   ce qui s'accumule : une à deux minutes au-dessus de ton allure pour être marqué, autant pour s'en remettre. Le cœur de ta montre, quand il arrive, compte
               pour les deux tiers ; il n'est ni gardé, ni envoyé à l'autre joueur
     danse     bien au-dessus de ton allure dans une côte : debout 10 à 16 s, assis 35 à 60 s, et ainsi de suite, comme un vrai cycliste ; plus tôt si tu relances fort */
const CLE_EFFORT = "bulle_effort_v1", EFFORT = {ref: 0, min: 0, vu: 0, garde: 0, q: 1, tenu: 1, lent: 1, use: 0, fatigue: 0, danse: false, t: 99, tient: 0, n: 0};
/* watts : ta puissance, ou null si le vélo ne la donne pas (alors seul le cœur compte) ; pedale : faux en roue libre ; coeur : battements par minute, ou null */
function effortMaj(dt, watts, pedale, pente, coeur) {
  const E = EFFORT, ici = performance.now(), vers = (a, b, tau) => a + (b - a) * Math.min(1, dt / tau);
  if (ici - E.vu > 5000) E.use = E.fatigue *= Math.exp((E.vu - ici) / 90000);   // on revient d'une pause ou du menu : le repos a compté
  E.vu = ici;
  if (watts !== null) {
    if (!E.ref) { const g = lireReglage(CLE_EFFORT, null); [E.ref, E.min] = Array.isArray(g) && g[0] > 0 ? g : [habituelle(), 6]; }
    if (pedale && watts > 30) {   // une moyenne de tes 90 dernières minutes de pédalage, d'une sortie à l'autre
      E.min = Math.min(90, E.min + dt / 60); E.ref = clamp(E.ref + (watts - E.ref) * dt / 60 / E.min, 70, 300);
      if (S.mode === "vraie" && !BT.faux && (E.garde += dt) > 60) { E.garde = 0; plusTard(() => ecrireReglage(CLE_EFFORT, [Math.round(E.ref), Math.round(E.min)])); }
    }
    const q = pedale ? watts / E.ref : 0; E.q = vers(E.q, q, .67); E.tenu = vers(E.tenu, q, q > E.tenu ? 1.2 : 2.5); E.lent = vers(E.lent, q, 12);   // tenu : un trou d'une seconde dans les watts ne le fait pas se redresser
    // debout ou assis
    const cote = pente > .04, relance = E.q > E.lent + .6; E.t += dt;
    if (E.danse) { if (!pedale || E.t > 6 && E.tenu < (cote ? 1.15 : 1.5) || E.t > E.tient) Object.assign(E, {danse: false, t: 0, tient: 35 + 25 * (++E.n * .618 % 1)}); }
    else if (pedale && E.q > (cote ? 1.4 : 2) && E.t > (relance ? 15 : E.tient)) Object.assign(E, {danse: true, t: 0, tient: 10 + 6 * (++E.n * .618 % 1)});
  }
  const cible = watts === null ? E.use : clamp(E.lent - .85, 0, 1), h = coeur === null ? null : clamp((coeur - 105) / 60, 0, 1);
  E.use = vers(E.use, cible, cible > E.use ? 45 : 60); E.fatigue = vers(E.fatigue, h === null ? E.use : watts === null ? h : (2 * h + E.use) / 3, 8);
  return {effort: clamp(.45 + .6 * (E.tenu - 1), .15, 1), fatigue: E.fatigue, danse: E.danse, sprint: E.danse && pente < .04};
}

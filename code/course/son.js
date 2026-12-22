/* ============ les bruitages, faits par le code (jamais de musique) : le vent, la roue libre, le souffle (vitesse.js) ============ */
const SON = {ctx: null, actif: lireReglage("riviere_son", 1) !== 0, bruit: null, sortie: null};
function sonDemarrer() {   // le navigateur n'autorise le son qu'après un toucher
  if (!SON.actif) return;
  if (SON.ctx) { if (SON.ctx.state === "suspended") SON.ctx.resume().catch(() => {}); return; }
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), tampon = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = tampon.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    SON.bruit = tampon; SON.sortie = ctx.createGain(); SON.sortie.gain.value = .8; SON.sortie.connect(ctx.destination); SON.ctx = ctx;
  } catch (e) { SON.actif = false; }
}
function sonBasculer() {
  SON.actif = !SON.actif; ecrireReglage("riviere_son", SON.actif ? 1 : 0);
  if (SON.actif) sonDemarrer(); else if (SON.ctx) SON.ctx.suspend().catch(() => {});
  return SON.actif;
}

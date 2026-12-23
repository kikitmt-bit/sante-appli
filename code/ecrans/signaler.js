/* ============ ⚑ signaler un défaut du décor : un toucher, et l'endroit exact est gardé avec l'image ============
   Il attend sur l'appareil (20 au plus) et part tout de suite au serveur, sinon au lancement suivant. Aucune donnée de santé. */
const SIGNAL = {cle: "riviere_signal", max: 20};
function signalerImage() {   // l'image affichée, en petit (640 px de large) : redessinée tout de suite, car l'image d'avant n'est plus lisible
  try { dessiner(); const c = renderer.domElement, l = 640, h = Math.round(640 * c.height / c.width), t = document.createElement("canvas"); t.width = l; t.height = h; t.getContext("2d").drawImage(c, 0, 0, l, h); return t.toDataURL("image/jpeg", .72); } catch (e) { return null; }
}
function signaler() {
  const id = isoLocal(Date.now()).slice(0, 19).replace(/[-:]/g, "").replace("T", "-"), a = at(S.s);
  const o = {id, niveau: COL.id, nom: COL.nom, s: Math.round(S.s * 10) / 10, metre: idx(S.s), piece: lieuEn(S.s), x: +a.x.toFixed(1), z: +a.z.toFixed(1), machine: "velo", jeu: "Bulle B", ambiance: AMBIANCE.cle, ecran: innerWidth + "x" + innerHeight, image: signalerImage()};
  const liste = lireReglage(SIGNAL.cle, []), l = (Array.isArray(liste) ? liste : []).concat(o).slice(-SIGNAL.max);
  JAMBES.drapeau = true;   // le même instant est marqué dans le rapport du vélo
  const ok = ecrireReglage(SIGNAL.cle, l) || ecrireReglage(SIGNAL.cle, l.map(q => Object.assign({}, q, {image: null})));   // plus de place sur l'appareil : l'endroit seul, sans les images
  annoncer(ok ? "⚑ NOTÉ, MERCI !" : "⚑ PAS GARDÉ (PLUS DE PLACE)"); envoyerSignalements();
  return o;
}
$("bSignal").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); if (S.mode) signaler(); });
$("bSignal").addEventListener("click", e => e.stopPropagation());
async function envoyerSignalements() {
  const l = lireReglage(SIGNAL.cle, []);
  if (!D.api || !D.inscrit || !Array.isArray(l) || !l.length) return;
  try {
    const r = await fetch("/api/signalement", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(l), credentials: "same-origin"});
    if (!r.ok) return;
    const ids = (await r.json()).ids || [], reste = (lireReglage(SIGNAL.cle, []) || []).filter(s => !ids.includes(s.id));
    ecrireReglage(SIGNAL.cle, reste.length ? reste : null);
  } catch (e) {}
}
if (D.api && D.inscrit) setTimeout(envoyerSignalements, 4000);

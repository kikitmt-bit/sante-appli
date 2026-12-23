/* ============ ⚑ signaler un défaut du décor : un toucher, et l'endroit exact est gardé avec l'image ============
   Il attend sur l'appareil (20 au plus) et part tout de suite au serveur, sinon au lancement suivant. Aucune donnée de santé. */
const SIGNAL = {cle: "riviere_signal", max: 20, place: 2.5e6};   // place : en caractères ; l'appareil en garde 5 millions, dont les sorties et les records
/* l'image affichée, à sa vraie finesse (Kiki, 23/12 : en 640 points de large, on ne voyait plus rien) : redessinée tout de suite, car l'image d'avant n'est plus
   lisible ; serrée ensuite par le navigateur, à côté du jeu, sans l'arrêter */
async function signalerImage() {
  try {
    dessiner(); const c = renderer.domElement, k = Math.min(1, 1920 / c.width), t = document.createElement("canvas"), g = t.getContext("2d"); t.width = Math.round(c.width * k); t.height = Math.round(c.height * k); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, t.width, t.height);
    const b = await new Promise(r => t.toBlob(r, "image/webp", .86)); return await new Promise((r, non) => { const f = new FileReader(); f.onload = () => r(f.result); f.onerror = non; f.readAsDataURL(b); });
  } catch (e) { return null; }
}
/* garder la liste : s'il n'y a plus assez de place, les plus vieilles perdent leur image, jamais leur endroit */
function garderSignalements(l) {
  l = l.slice(-SIGNAL.max); let poids = l.reduce((a, q) => a + (q.image || "").length, 0);
  for (let i = 0; ; i++) {
    if (poids <= SIGNAL.place && ecrireReglage(SIGNAL.cle, l)) return true; if (i >= l.length) return false;
    poids -= (l[i].image || "").length; l[i] = Object.assign({}, l[i], {image: null});
  }
}
async function signaler() {
  const id = isoLocal(Date.now()).slice(0, 19).replace(/[-:]/g, "").replace("T", "-"), a = at(S.s);
  const o = {id, niveau: COL.id, nom: COL.nom, s: Math.round(S.s * 10) / 10, metre: idx(S.s), piece: lieuEn(S.s), x: +a.x.toFixed(1), z: +a.z.toFixed(1), machine: "velo", jeu: "Bulle B", ambiance: AMBIANCE.cle, ecran: innerWidth + "x" + innerHeight, image: null};
  JAMBES.drapeau = true;   // le même instant est marqué dans le rapport du vélo
  const image = signalerImage(); annoncer("⚑ NOTÉ, MERCI !"); o.image = await image;
  const liste = lireReglage(SIGNAL.cle, []); if (!garderSignalements((Array.isArray(liste) ? liste : []).concat(o))) annoncer("⚑ PAS GARDÉ (PLUS DE PLACE)");
  await envoyerSignalements(); return o;
}
$("bSignal").addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); if (S.mode) signaler(); });
$("bSignal").addEventListener("click", e => e.stopPropagation());
async function envoyerSignalements() {
  const L = lireReglage(SIGNAL.cle, []); if (!D.api || !D.inscrit || !Array.isArray(L) || !L.length) return;
  const l = L.slice(0, 2);   // deux à la fois : le serveur n'a que quelques millisecondes pour chaque envoi
  try {
    const r = await fetch("/api/signalement", {method: "POST", headers: {"content-type": "application/json"}, body: JSON.stringify(l), credentials: "same-origin"});
    if (!r.ok) return;
    const ids = (await r.json()).ids || [], reste = (lireReglage(SIGNAL.cle, []) || []).filter(s => !ids.includes(s.id));
    ecrireReglage(SIGNAL.cle, reste.length ? reste : null); if (reste.length && ids.length) setTimeout(envoyerSignalements, 1500);
  } catch (e) {}
}
if (D.api && D.inscrit) setTimeout(envoyerSignalements, 4000);

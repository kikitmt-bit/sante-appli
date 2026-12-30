/* ============ partager ta sortie ============
   Le vélo n'a ni WhatsApp ni Messenger ; ton téléphone, si. Une fois la sortie enregistrée, « Partager » fabrique une image en hauteur, l'envoie dans ton espace privé
   (/api/partage : serveur/pages_partage.js) et montre un code à scanner : le téléphone ouvre l'image et la donne à l'appli de ton choix. Une seule image gardée, la dernière.
   Kiki, 24/12 : le plus beau moment en grand, les autres dessous ; le cœur peut y être. L'image est lue par tes amis : elle parle à la première personne. */
const CARTE = {w: 1080, h: 1440, bord: 40, trait: 7, encre: "#172a38", papier: "#fff6da", clair: "#fffaf0", gris: "#4c5a60"};
const aMoi = t => t.replace(/Tu as(?!\p{L})/gu, "J'ai").replace(/(?<!\p{L})t'a(?!\p{L})/gu, "m'a").replace(/(?<!\p{L})([Tt])(oi|on|a|es)(?!\p{L})/gu, (_, t, fin) => (t === "T" ? "M" : "m") + fin);

async function fabriquerCarte({L, titre, chiffres}) {
  await Promise.all(["900 80px Londrina", "700 40px Barlow"].map(f => document.fonts.load(f)));
  const C = CARTE, t = document.createElement("canvas"), g = t.getContext("2d"), large = C.w - 2 * C.bord; t.width = C.w; t.height = C.h; g.fillStyle = C.papier; g.fillRect(0, 0, C.w, C.h);
  const ecrire = (texte, x, y, taille, max, gris) => {   // trop long : plus petit, jamais coupé
    const police = n => { g.font = gris ? `700 ${n}px Barlow` : `900 ${n}px Londrina`; }; police(taille); const l = g.measureText(texte).width; if (l > max) police(Math.floor(taille * max / l)); g.fillStyle = gris ? C.gris : C.encre; g.fillText(texte, x, y); return Math.min(l, max); };
  const cadre = async (c, x, y, l, photo, legende) => {
    const e = C.trait, toile = document.createElement("canvas"); photographier(c, toile, l - 2 * e, photo); g.fillStyle = C.encre; g.fillRect(x, y, l, photo + legende + 3 * e); g.imageSmoothingQuality = "high"; g.drawImage(toile, x + e, y + e, l - 2 * e, photo);
    g.fillStyle = C.clair; g.fillRect(x + e, y + photo + 2 * e, l - 2 * e, legende); await new Promise(r => setTimeout(r, 30)); return y + photo + 2 * e;   // une photo à la fois, comme à l'arrivée
  };
  ecrire(aMoi(titre), C.bord, 132, 112, large); ecrire(`${COL.nom}, ${new Date().toLocaleDateString("fr-FR", {day: "numeric", month: "long"})}`, C.bord, 188, 42, large, true);
  const grand = L.reduce((a, c) => c.score > a.score ? c : a), petits = L.filter(c => c !== grand), n = petits.length, creux = 26, photo = n ? 484 : 840;
  let y = await cadre(grand, C.bord, 216, large, photo, 160); ecrire(aMoi(grand.dit), C.bord + 32, y + 84, 88, large - 64); ecrire(aMoi(grand.detail), C.bord + 32, y + 137, 44, large - 64, true);
  for (let k = 0; k < n; k++) { const l = (large - creux * (n - 1)) / n, x = C.bord + k * (l + creux); y = await cadre(petits[k], x, 905, l, 224, 88); ecrire(aMoi(petits[k].dit), x + 25, y + 62, 58, l - 50); }
  const quatre = chiffres.slice(0, 4), place = quatre.map(([, v]) => { g.font = "900 72px Londrina"; return g.measureText(v).width; }), vide = (large - place.reduce((a, b) => a + b, 0)) / Math.max(1, quatre.length - 1);
  let x = C.bord; quatre.forEach(([nom, v], k) => { ecrire(nom, x, 1312, 38, large, true); ecrire(v, x, 1382, 72, large); x += place[k] + vide; });
  return t;
}

/* le code à scanner (QR code) : jusqu'à 84 octets, un quart du dessin peut manquer. Rend les lignes de carrés, vrai = foncé. Comparé à un autre fabricant : tests/partage.mjs */
function codeQR(texte) {
  const o = [...new TextEncoder().encode(texte)], [v, n, blocs, ec] = [[3, 44, 1, 26], [4, 64, 2, 18], [5, 86, 2, 24]].find(x => o.length <= x[1] - 2), T = 17 + 4 * v;
  const demi = [4, o.length >> 4, o.length & 15, ...o.flatMap(b => [b >> 4, b & 15]), 0], D = []; for (let i = 0; i < demi.length; i += 2) D.push(demi[i] << 4 | demi[i + 1]); for (let i = 0; D.length < n; i++) D.push(i % 2 ? 17 : 236);
  const puis = [], rang = []; for (let i = 0, x = 1; i < 255; i++) { puis[i] = x; rang[x] = i; x = x << 1 ^ (x > 127 ? 0x11d : 0); } const fois = (a, b) => a && b ? puis[(rang[a] + rang[b]) % 255] : 0;
  let G = [1]; for (let i = 0; i < ec; i++) G = [...G, 0].map((c, k) => c ^ (k ? fois(G[k - 1], puis[i]) : 0));   // les octets de secours (Reed-Solomon)
  const B = [], S0 = []; for (let b = 0; b < blocs; b++) { const d = D.slice(b * n / blocs, (b + 1) * n / blocs), r = [...d, ...Array(ec).fill(0)]; for (let i = 0; i < d.length; i++) { const f = r[i]; for (let k = 1; k <= ec; k++) r[i + k] ^= fois(G[k], f); } B.push(d); S0.push(r.slice(d.length)); }
  const suite = [B, S0].flatMap(P => P[0].flatMap((_, i) => P.map(b => b[i]))), M = Array.from({length: T}, () => Array(T).fill(null)), pose = (l, c, x) => { if (l >= 0 && c >= 0 && l < T && c < T) M[l][c] = !!x; };
  for (const [l, c] of [[3, 3], [3, T - 4], [T - 4, 3]]) for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d = Math.max(Math.abs(i), Math.abs(j)); pose(l + i, c + j, d !== 2 && d !== 4); }   // les trois coins
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) pose(T - 7 + i, T - 7 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  for (let i = 8; i < T - 8; i++) pose(6, i, i % 2 === 0), pose(i, 6, i % 2 === 0);
  let f = 0; for (let i = 0; i < 10; i++) f = f << 1 ^ (f >> 9) * 0x537; f ^= 0x5412;   // sa fiche : secours moyen, masque 0
  for (let i = 0; i < 15; i++) { const x = f >> i & 1; i < 6 ? pose(i, 8, x) : i < 8 ? pose(i + 1, 8, x) : pose(T - 15 + i, 8, x); i < 8 ? pose(8, T - 1 - i, x) : i < 9 ? pose(8, 7, x) : pose(8, 14 - i, x); } pose(T - 8, 8, 1);
  let k = 0; for (let c = T - 1, haut = true; c > 0; c -= 2, haut = !haut) { if (c === 6) c--; for (let i = 0; i < T; i++) { const l = haut ? T - 1 - i : i; for (const q of [c, c - 1]) if (M[l][q] === null) { M[l][q] = !!((suite[k >> 3] >> 7 - (k & 7) & 1) ^ (l + q) % 2 === 0); k++; } } }
  return M;
}
const dessinQR = M => `<svg viewBox="-4 -4 ${M.length + 8} ${M.length + 8}" shape-rendering="crispEdges" role="img" aria-label="Code à scanner"><path fill="${CARTE.encre}" d="${M.flatMap((l, y) => l.map((x, c) => x ? `M${c} ${y}h1v1h-1z` : "")).join("")}"/></svg>`;

/* ---- l'écran ---- à la place de l'arrivée, qui revient à « Fermer » */
const boutonPartager = () => D.api && ARRIVEE.carte && ARRIVEE.carte.L.length ? `<button id="gPartager" hidden>Partager</button>` : "";
const relierPartager = p => { const b = p.querySelector("#gPartager"); if (!b) return; b.onclick = ouvrirPartage;
  fetch("/api/partage", {credentials: "same-origin"}).then(r => { b.hidden = !r.ok; }).catch(() => {}); };   // tant que le serveur ne connaît pas le partage, le bouton ne se montre pas
async function ouvrirPartage() {
  const c = ARRIVEE.carte, p = $("panneau"), a = p.querySelector(".arrivee"), e = document.createElement("div"); e.className = "partage";
  e.innerHTML = `<div class="p-image"></div><div class="p-dit"><h1></h1><div class="p-code"></div><p></p><button>Fermer</button></div>`; a.hidden = true; p.append(e); e.querySelector("button").onclick = () => { e.remove(); a.hidden = false; };
  const dire = (h, t, code = "") => { e.querySelector("h1").textContent = h; e.querySelector("p").textContent = t; e.querySelector(".p-code").innerHTML = code; };
  try {
    dire("Je prépare ton image…", ""); await new Promise(r => setTimeout(r, 60)); c.toile = c.toile || await laisserLaPlace(() => fabriquerCarte(c)); developperArrivee(); if (!e.isConnected) return; e.querySelector(".p-image").append(c.toile); await envoyer();
  } catch (x) { console.error(x); dire("L'image n'a pas pu se faire", "Ta sortie, elle, est bien enregistrée."); }
  async function envoyer() {
    if (!c.partie) {
      dire("Je l'envoie…", "");
      try { const b = await new Promise(r => c.toile.toBlob(r, "image/jpeg", .9)), r = await fetch("/api/partage", {method: "POST", headers: {"content-type": "image/jpeg"}, body: b, credentials: "same-origin"}); c.partie = r.ok && (await r.json()).ok === true; } catch (x) {}
    }
    if (c.partie) return dire("Vise ce code avec ton téléphone", "L'image s'ouvre, et tu choisis à qui l'envoyer.", dessinQR(codeQR(location.origin + "/api/partage")));
    dire("L'image n'est pas partie", "Le réseau, sans doute. Ta sortie, elle, est bien enregistrée.", `<button>Réessayer</button>`); e.querySelector(".p-code button").onclick = envoyer;
  }
}

/* ============ l'album : les animaux qu'on a photographiés ============
   Un bouton à l'accueil, « Mes animaux » (Kiki, 30/12). Cinq pages de six cases au plus : la photo de chacun, comme un tirage sur papier ; pas encore trouvé, un point d'interrogation et un indice, sans son nom. Ni points, ni niveaux.
   À l'arrivée, les photos de la sortie se développent à côté du titre. Prendre et développer : vie/photo.js.
   Un animal de plus : sa ligne dans PAGES_ALBUM (le nom rendu par especeDe, son titre, l'indice). Gardé sur l'appareil : bulle_album_vu, la dernière photo déjà regardée. */
const PAGES_ALBUM = [
  ["Dans les bois et les prés", [["chevreuil", "Le chevreuil", "À la lisière, surtout dans la brume"], ["renard", "Le renard", "À la lisière, quand la lumière est basse"], ["lievre", "Le lièvre", "En plein pré, loin des arbres"], ["marmotte", "La marmotte", "Tout en haut du petit col"], ["herisson", "Le hérisson", "La nuit, dans l'herbe du bord"], ["ecureuil", "L'écureuil", "Au pied d'un arbre, en journée"]]],
  ["Près des maisons", [["chat", "Le chat", "Perché, pas loin des maisons"], ["vache", "La vache", "Dans un pré clos, certains jours"], ["cheval", "Le cheval", "Dans un pré clos, certains jours"], ["mouton", "Le mouton", "Dans un pré clos, certains jours"], ["moineau", "Le moineau", "Souvent en bande"], ["pie", "La pie", "Dans les prés, en noir et blanc"]]],
  ["Les oiseaux", [["rougegorge", "Le rouge-gorge", "Tout petit, perché près de la route"], ["mesange", "La mésange", "Toute petite, perchée près de la route"], ["pinson", "Le pinson", "Perché, ou dans l'herbe"], ["corneille", "La corneille", "Dans les grands prés, surtout sous la neige"], ["hirondelle", "L'hirondelle", "Elle rase l'herbe, surtout le soir"], ["effraie", "La chouette effraie", "La nuit, perchée, toute pâle"]]],
  ["Au bord de l'eau et dans le ciel", [["heron", "Le héron", "Au bord de l'eau, immobile"], ["aigrette", "La grande aigrette", "Au bord de l'eau, toute blanche"], ["canard", "Le canard", "Sur l'eau, parfois en famille"], ["cygne", "Le cygne", "Là où la rivière est large"], ["milan", "Le milan", "Il tourne haut dans le ciel"], ["grue", "La grue", "Un grand V, très haut"]]],
  ["Les papillons", [["citron", "Le citron", "Au ras de l'herbe, par beau temps"], ["pieride", "La piéride", "Au ras de l'herbe, par beau temps"], ["argus", "L'argus bleu", "Au ras de l'herbe, par beau temps"], ["tortue", "La petite tortue", "Au ras de l'herbe, par beau temps"]]]
];
const CLE_ALBUM_VU = "bulle_album_vu", ANIMAUX = new Map(PAGES_ALBUM.flatMap(p => p[1]).map(a => [a[0], a])), OUVERT = {page: 0, el: null, vu: 0};
const APPAREIL = `<svg viewBox="0 0 32 26" aria-hidden="true"><path d="M2 7h7l3-4h8l3 4h7v17H2z" fill="#fffaf0" stroke="#172a38" stroke-width="3" stroke-linejoin="round"/><circle cx="16" cy="15" r="5" fill="#9fd0d8" stroke="#172a38" stroke-width="3"/></svg>`;
const adressePhoto = f => f.url || (f.url = URL.createObjectURL(f.image)), HEURE_PHOTO = {brume: "dans la brume", jour: "l'après-midi", soir: "au couchant", nuit: "la nuit", neige: "sous la neige", pluie: "un jour d'averses"};
const legendePhoto = f => `${f.nom}, ${HEURE_PHOTO[f.amb] || ""} · ${new Date(f.id).toLocaleDateString("fr-FR", {day: "numeric", month: "long", year: "numeric"})}`;
const trouves = L => new Set(L.map(f => f.e).filter(e => ANIMAUX.has(e))), neuves = L => L.filter(f => f.id > lireReglage(CLE_ALBUM_VU, 0));

/* ---- à l'accueil ---- */
const boutonAlbum = () => `<button class="mb-bt" id="mbAlbum">${APPAREIL}<span>Mes animaux</span><b></b></button>`;
async function majBoutonAlbum() { const L = await lireAlbum(), b = $("mbAlbum"); if (!b) return; const n = trouves(L).size, neuf = neuves(L).length; b.querySelector("b").textContent = n ? `${n}/${ANIMAUX.size}` : ""; b.classList.toggle("neuf", !!neuf); }

/* ---- l'album ---- */
async function ouvrirAlbum(e = null) {   // e : l'animal à montrer d'abord
  const L = await lireAlbum(); if (OUVERT.el) return; const el = OUVERT.el = document.createElement("div"), derniere = neuves(L)[0], page = q => PAGES_ALBUM.findIndex(p => p[1].some(a => a[0] === q)); OUVERT.vu = lireReglage(CLE_ALBUM_VU, 0); el.id = "album"; document.body.append(el);
  OUVERT.page = Math.max(0, page(e || derniere && derniere.e)); if (L.length) ecrireReglage(CLE_ALBUM_VU, L[0].id); let x0 = null;
  el.onpointerdown = q => { x0 = q.clientX; }; el.onpointerup = q => { const d = x0 === null ? 0 : q.clientX - x0; x0 = null; if (Math.abs(d) > innerWidth * .06 && !el.querySelector(".al-grande")) { OUVERT.glisse = performance.now(); tournerAlbum(-Math.sign(d)); } };
  el.onclick = q => { const b = q.target.closest("button"); if (!b || performance.now() - (OUVERT.glisse || -1e9) < 80) return; if (b.dataset.tourne) tournerAlbum(+b.dataset.tourne); else if (b.dataset.photo) voirPhoto(+b.dataset.photo); else if (b.dataset.retour) el.querySelector(".al-grande").remove(); else if (b.dataset.fermer) fermerAlbum(); };
  poserAlbum(L); if (e && L.some(f => f.e === e)) voirPhoto(L.find(f => f.e === e).id);
}
function fermerAlbum() { if (!OUVERT.el) return; OUVERT.el.remove(); OUVERT.el = null; majBoutonAlbum(); }
function tournerAlbum(d) { const n = PAGES_ALBUM.length; OUVERT.page = (OUVERT.page + d + n) % n; poserAlbum(ALBUM.L); }
function poserAlbum(L) {
  const [titre, A] = PAGES_ALBUM[OUVERT.page], attend = [...new Set(pellicule().map(p => `${p.nom}, ${HEURE_PHOTO[p.amb] || ""}`))];
  OUVERT.el.innerHTML = `<header><h1>Mes animaux</h1><b>${trouves(L).size} sur ${ANIMAUX.size}</b><button data-fermer="1">Fermer</button></header>
    <button class="al-tourne" data-tourne="-1" aria-label="Page d'avant">‹</button><div class="al-page">${A.map(([e, nom, indice]) => { const f = L.find(x => x.e === e); return f ? `<button class="al-case" data-photo="${f.id}"><img src="${adressePhoto(f)}" alt=""><b>${nom}</b>${f.id > OUVERT.vu ? "<i>Nouveau</i>" : ""}</button>` : `<div class="al-case vide"><span>?</span><em>${indice}</em></div>`; }).join("")}</div><button class="al-tourne" data-tourne="1" aria-label="Page d'après">›</button>
    <footer><h2>${titre}</h2><p>${attend.length ? `Des photos restent à développer : ${escM(attend.join(" ; "))}. Elles se feront quand tu y reviendras.` : trouves(L).size ? "" : "Sur la route, touche un animal pour le prendre en photo."}</p><span>${PAGES_ALBUM.map((_, i) => `<i class="${i === OUVERT.page ? "on" : ""}"></i>`).join("")}</span></footer>`;
}
function voirPhoto(id) {
  const f = ALBUM.L.find(x => x.id === id), autres = ALBUM.L.filter(x => x.e === f.e), a = OUVERT.el.querySelector(".al-grande"); if (a) a.remove(); const g = document.createElement("div"); g.className = "al-grande";
  g.innerHTML = `<figure><img src="${adressePhoto(f)}" alt=""><figcaption><b>${ANIMAUX.get(f.e)[1]}</b><span>${escM(legendePhoto(f))}</span></figcaption></figure><div>${autres.length > 1 ? autres.map(x => `<button class="al-petite${x === f ? " on" : ""}" data-photo="${x.id}" aria-label="${escM(legendePhoto(x))}"><img src="${adressePhoto(x)}" alt=""></button>`).join("") : ""}<button data-retour="1">Retour à l'album</button></div>`; OUVERT.el.append(g);
}

/* ---- à l'arrivée ---- les photos de cette sortie, à côté du titre : une case vide tant qu'elle se développe */
function photosArrivee() {
  const h = document.querySelector("#panneau .arrivee header"); if (!h) return; let s = h.querySelector(".a-photos"); const L = PHOTO.faite, reste = aDevelopper().length; if (!L.length && !reste) { if (s) s.remove(); return; }
  if (!s) { s = document.createElement("section"); s.className = "a-photos"; h.querySelector("h1").after(s); s.onclick = e => { const b = e.target.closest("button"); if (b) ouvrirAlbum(b.dataset.e); }; }
  s.innerHTML = L.slice(-4).map((f, i) => `<button data-e="${f.e}" aria-label="${ANIMAUX.get(f.e)[1]}"><img src="${adressePhoto(f)}" alt=""></button>`).join("") + (reste ? `<span>${APPAREIL}${reste > 1 ? `${reste} photos se développent…` : "Ta photo se développe…"}</span>` : `<span>${L.length > 1 ? L.length + " animaux photographiés" : escM(ANIMAUX.get(L[0].e)[1])}</span>`);
}
function developperArrivee() { photosArrivee(); if (aDevelopper().length) developper(photosArrivee).then(photosArrivee); }

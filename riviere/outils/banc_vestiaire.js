/* Banc à charger depuis les outils du navigateur ou velo-ecran/cdp.py (voir VESTIAIRE-DKN.md).
   Se lance dans un onglet d'essai neuf, au menu vélo. Mesure la soumission des images à WebGL. */
window.mesurerVestiaire = async function ({circuitPret = false, duree = 2100} = {}) {
  const dormir = ms => new Promise(ok => setTimeout(ok, ms));
  const horloge = () => performance.now();
  const arrondir = n => Math.round(n * 10) / 10;
  async function attendre(test, nom, limite = 15000) {
    const debut = horloge();
    while (!test()) {
      if (horloge() - debut > limite) throw new Error("Délai dépassé pour " + nom);
      await dormir(5);
    }
  }
  function cliquer(selecteur) {
    const bouton = document.querySelector(selecteur);
    if (!bouton) throw new Error("Bouton absent : " + selecteur);
    bouton.click();
  }
  await attendre(() => typeof COUREUR !== "undefined" && COUREUR.etat === "pret" && MENU.ouvert && (!circuitPret || CHANTIER.pret), "le menu vélo", 120000);
  if (VEST.el || VEST.r) throw new Error("Recharger la page et lancer le banc avant la première ouverture.");
  const resultat = {images: {}, choix: [], ressources: [], reouvertures: []};
  const reglages = ["pathetico_coureur", "pathetico_velo"].map(cle => [cle, localStorage.getItem(cle)]);
  const retablir = [];
  let images = [], image = null, instant = 0, constructions = 0, retard = 0, monde = 0;
  function instrumenter(objet, cle, construire) {
    const original = objet[cle];
    objet[cle] = construire(original);
    retablir.push(() => { objet[cle] = original; });
  }
  function noterImage() {
    instant = horloge();
    images.push(instant);
    const e = VEST.e;
    if (e && e.groupe.visible) image = {
      haut: e.fiche.haut, couleur: e.fiche.tete_couleur, cadre: e.velo.userData.fiche.cadre
    };
  }
  async function ouvrir() {
    image = null;
    const depart = horloge();
    cliquer('[data-f="compagnon"]');
    await attendre(() => image, "la première image du coureur");
    return arrondir(instant - depart);
  }
  async function animer(nom, rotation) {
    const cv = VEST.r.domElement;
    const capture = cv.setPointerCapture;
    const pointer = (type, x) => cv.dispatchEvent(new PointerEvent(type, {pointerId: 3, clientX: x}));
    const debut = horloge();
    images = [];
    try {
      if (rotation) { cv.setPointerCapture = () => {}; pointer("pointerdown", 40); }
      while (horloge() - debut < duree) {
        if (rotation) pointer("pointermove", 40 + 80 * Math.sin((horloge() - debut) / 420));
        await dormir(25);
      }
    } finally {
      if (rotation) { pointer("pointerup", 40); cv.setPointerCapture = capture; }
    }
    if (images.length < 2) throw new Error("Trop peu d'images : " + nom);
    const intervalles = images.slice(1).map((t, i) => t - images[i]).sort((a, b) => a - b);
    resultat.images[nom] = {
      fps: arrondir(intervalles.length * 1000 / (images[images.length - 1] - images[0])),
      p95Ms: arrondir(intervalles[Math.ceil(intervalles.length * .95) - 1]),
      pireMs: arrondir(intervalles[intervalles.length - 1]), plusDe50Ms: intervalles.filter(t => t > 50).length
    };
  }
  async function essayer(selecteur, cle, valeur) {
    const depart = horloge();
    cliquer(selecteur);
    await attendre(() => instant >= depart && image[cle] === valeur, cle + " " + valeur);
    resultat.choix.push({cle, valeur, ms: arrondir(instant - depart)});
  }
  const bouton = (cle, valeur) => '[data-k="' + cle + '"][data-v="' + valeur + '"]';
  const onglet = nom => cliquer('[data-o="' + nom + '"]');
  try {
    for (const [cle] of reglages) localStorage.removeItem(cle);
    instrumenter(THREE, "WebGLRenderer", Original => class extends Original {
      constructor(options) {
        super(options);
        instrumenter(this, "render", dessiner => (...args) => { dessiner.apply(this, args); noterImage(); });
      }
    });
    instrumenter(renderer, "render", dessiner => (...args) => {
      if (VEST.el) monde++;
      return dessiner.apply(renderer, args);
    });
    instrumenter(Coureur, "equipage", produire => async (...args) => {
      if (VEST.el) constructions++;
      const e = await produire(...args);
      if (retard) await dormir(retard);
      return e;
    });
    resultat.ouvertureMs = await ouvrir();
    const cv = VEST.r.domElement, gl = VEST.r.getContext();
    resultat.surface = {largeur: cv.width, hauteur: cv.height, echantillons: gl.getParameter(gl.SAMPLES)};
    await animer("automatique", false);
    await animer("auDoigt", true);
    for (let i = 0; i < 3; i++) {
      const b = document.querySelector('[data-k="tete_couleur"]:not(.on)');
      await essayer('[data-k="tete_couleur"][data-c="' + b.dataset.c + '"]', "couleur", b.dataset.c);
      const haut = image.haut === "foot" ? "maillot" : "foot";
      await essayer(bouton("haut", haut), "haut", haut);
    }
    onglet("velo");
    for (const cadre of ["bmx", "ville", "route", "ville", "bmx", "route"]) {
      await essayer(bouton("cadre", cadre), "cadre", cadre);
      resultat.ressources.push({cadre, ...VEST.r.info.memory});
    }
    const initial = constructions;
    retard = 100;
    for (const cadre of ["bmx", "ville", "bmx"]) cliquer(bouton("cadre", cadre));
    await dormir(35);
    onglet("coureur");
    cliquer(bouton("haut", "costume"));
    await dormir(350);
    resultat.rafale = {image, equipages: constructions - initial, correct: image.cadre === "bmx" && image.haut === "costume"};
    onglet("velo");
    cliquer(bouton("cadre", "ville"));
    await dormir(25);
    cliquer(".v-ok");
    retard = 0;
    await dormir(200);
    resultat.ferme = !VEST.el && !VEST.raf;
    for (let i = 0; i < 10; i++) {
      const ms = await ouvrir();
      resultat.reouvertures.push({ms, correct: image.cadre === "ville" && image.haut === "costume"});
      cliquer(".v-ok");
      await dormir(40);
    }
    resultat.rendusMondePendantVestiaire = monde;
    return resultat;
  } finally {
    retard = 0;
    if (VEST.el) fermerVestiaire();
    for (const f of retablir.reverse()) f();
    for (const [cle, valeur] of reglages) {
      if (valeur === null) localStorage.removeItem(cle);
      else localStorage.setItem(cle, valeur);
    }
    await fabriquerCoureur();
    majTuiles();
  }
};

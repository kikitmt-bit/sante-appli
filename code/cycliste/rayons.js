/* ============ les rayons du vestiaire : ce qui se range où, d'où on le regarde, et ce qui va ensemble ============
   Les pièces viennent des catalogues (Figurine.PIECES, VeloPop.PIECES) : une pièce ajoutée là-bas apparaît ici toute seule ; il reste à refaire les images (outils/vignettes.py).
     RAYONS    le menu de gauche. familles : k (la clé du catalogue), velo (elle est sur le vélo), images (leur nom), vue,
               sans(fiche) : ce qu'on ôte le temps de choisir, parce que ça cache la pièce, et la phrase qui le dit ;
               teintes : [clé, numéro ou null, nom, quand] : ce qui se peint avec elle ; quand(fiche) : seulement si la pièce choisie prend cette couleur
               lieux : cette famille ne montre que ce qui va à ces endroits du vélo (les petits plus sont rangés en deux familles)
     VUES      a : l'angle autour du vélo (0 : de face, 180 : de dos, 270 : côté chaîne), e : la hauteur du regard (degrés), r : la moitié de la hauteur qu'on voit (m), l : la moitié de la largeur qu'on veut voir (m), c : ce qu'on vise ; seul : le vélo sans son cycliste, qui cacherait la pièce
     GAINS     un jour, une pièce pourra se gagner : "tete:foot": {dit: "10 tours", ok: () => …}. Aujourd'hui, tout est ouvert. Ce qui vient de s'ouvrir est « nouveau » (nouveautes.js). */
const GAINS = {}, pieceOuverte = (k, v) => { const g = GAINS[k + ":" + v]; return !g || g.ok(); };
const VUES = {
  tout: {a: 235, e: 5, r: 1, l: 1.04, c: () => [0, .80, 0]},
  tete: {a: 306, e: 7, r: .30, l: .28, c: e => [e.os.head, .02, .085, .01]},
  visage: {a: 328, e: 1, r: .23, l: .22, c: e => [e.os.head, .02, .07, .03]},
  nez: {a: 304, e: 1, r: .17, l: .16, c: e => [e.os.head, 0, .05, .085]},
  oreille: {a: 312, e: 2, r: .21, l: .2, c: e => [e.os.head, 0, .07, .02]},
  coiffure: {a: 262, e: 8, r: .28, l: .26, c: e => [e.os.head, 0, .08, 0]},
  haut: {a: 214, e: 14, r: .46, l: .42, c: e => [e.os.spine_03, 0, .04, .06]},
  dos: {a: 200, e: 16, r: .42, l: .36, c: e => [e.os.spine_03, 0, .02, 0]},
  mains: {a: 312, e: 20, r: .25, l: .36, c: e => [e.vo.cocotte_l, -.24, -.02, -.04]},
  bas: {a: 252, e: 4, r: .5, l: .46, c: e => [e.vo.pedalier, -.06, .36, 0]},
  pieds: {a: 256, e: 8, r: .33, l: .32, c: e => [e.vo.pedalier, -.08, .07, .04]},
  velo: {seul: true, a: 270, e: 4, r: .62, l: 1.08, c: () => [0, .58, .04]},
  peinture: {seul: true, a: 262, e: 6, r: .36, l: .42, c: () => [0, .62, .06]},
  avant: {seul: true, a: 292, e: 6, r: .44, l: .42, c: e => [e.vo.roue_av, 0, .16, 0]},
  roues: {seul: true, a: 262, e: 4, r: .42, l: .42, c: e => [e.vo.roue_ar, 0, .03, 0]},
  pneus: {seul: true, a: 226, e: 10, r: .24, l: .28, c: e => [e.vo.roue_ar, -.03, .17, -.16]},
  guidon: {a: 318, e: 26, r: .27, l: .34, c: e => [e.vo.direction, 0, .06, .1]},
  klaxon: {seul: true, a: 318, e: 20, r: .17, l: .21, c: e => [e.vo.direction, -.06, .1, .06]},
  compteur: {a: 330, e: 40, r: .15, l: .2, c: e => [e.vo.direction, 0, .1, .06]},
  selle: {seul: true, a: 236, e: 12, r: .24, l: .27, c: e => [e.vo.selle, 0, -.03, .03]},
  charge: {seul: true, a: 232, e: 12, r: .7, l: .95, c: () => [0, .66, -.05]},
};
const TETE_NUE = f => f.tete !== "aucun" || f.lunettes !== "aucune" ? [{tete: "aucun", lunettes: "aucune"}, "Sans casque ni lunettes, le temps de choisir."] : null;
const OREILLE_NUE = f => { const [q, dit] = TETE_NUE(f) || [{}, ""], c = /^(longue|afro)$/.test(f.coiffure); return c ? [Object.assign({}, q, {coiffure: "courte"}), "Les cheveux courts, le temps de choisir."] : dit ? [q, dit] : null; };
const DOS_LIBRE = f => (f.extras || []).length ? [{extras: []}, "Sans rien sur le dos, le temps de choisir."] : null;
const PIEDS_LIBRES = f => /^(pantalon|salopette)$/.test(f.bas) ? [{bas: "short"}, "En short, le temps de choisir."] : null;
/* la troisième couleur du haut ne sert ni à ces coupes (pas de liseré de manche), ni à ces dessins : ensemble, sa pastille ne changerait rien, on ne la montre pas */
const DETAIL = c => !(["long", "veste", "chemise", "pull", "debardeur"].includes(c.haut) && ["uni", "flancs", "bicolore", "pois", "damier", "squelette"].includes(c.motif));
const RAYONS = [
  {nom: "Tête", titre: "Sur la tête", image: "tete", familles: [
    {k: "tete", nom: "Casques", vue: "tete", teintes: [["tete_couleur", null, "Sa couleur", f => f.tete !== "aucun"]]},
    {k: "lunettes", nom: "Lunettes", vue: "tete"}]},
  {nom: "Visage", titre: "Ton visage", image: "visage", familles: [
    {k: "coiffure", nom: "Cheveux", vue: "coiffure", sans: TETE_NUE, teintes: [["cheveux", null, "Leur couleur"]]},
    {k: "barbe", nom: "Barbe", vue: "visage", sans: TETE_NUE},
    {k: "yeux", nom: "Yeux", vue: "visage", sans: TETE_NUE, teintes: [["iris", null, "Leur couleur"]]},
    {k: "sourcils", nom: "Sourcils", vue: "visage", sans: TETE_NUE},
    {k: "bouche", nom: "Bouche", vue: "visage", sans: TETE_NUE},
    {k: "nez", nom: "Nez", vue: "nez", sans: TETE_NUE},
    {k: "oreilles", nom: "Oreilles", vue: "oreille", sans: OREILLE_NUE},
    {k: "marques", nom: "Détails", vue: "visage", sans: TETE_NUE},
    {k: "profilBD", nom: "Allure", vue: "tout", choix: {fin: "Fine", sport: "Sportive", solide: "Solide"}, teintes: [["peau", null, "Ta peau"]]}]},
  {nom: "Haut", titre: "En haut", image: "haut", familles: [
    {k: "haut", nom: "Hauts", vue: "haut", teintes: [["couleurs", 0, "Tissu"], ["couleurs", 1, "Dessin"], ["couleurs", 2, "Détail", DETAIL]]},
    {k: "motif", nom: "Dessins", vue: "dos", sans: DOS_LIBRE, teintes: [["couleurs", 0, "Tissu"], ["couleurs", 1, "Dessin"], ["couleurs", 2, "Détail", DETAIL]]},
    {k: "extras", nom: "Au dos", images: "dos", vue: "dos"},
    {k: "gants", nom: "Gants", vue: "mains", teintes: [["gants_couleur", null, "Leur couleur", f => f.gants !== "aucun"]]}]},
  {nom: "Jambes", titre: "En bas", image: "bas", familles: [
    {k: "bas", nom: "Bas", vue: "bas", teintes: [["bas_couleurs", 0, "Tissu"], ["bas_couleurs", 1, "Bande", f => f.bas !== "pantalon"]]},
    {k: "chaussettes", nom: "Chaussettes", vue: "pieds", sans: PIEDS_LIBRES, teintes: [["chaussettes_couleur", null, "Leur couleur", f => f.chaussettes !== "aucune"]]},
    {k: "chaussures", nom: "Chaussures", vue: "pieds", teintes: [["chaussures_couleur", null, "Leur couleur"]]}]},
  {nom: "Cadre", titre: "Le cadre", image: "cadre", familles: [
    {k: "cadre", velo: true, nom: "Cadres", vue: "velo", teintes: [["couleurs", "cadre", "Cadre"], ["couleurs", "cadre2", "Filet", f => f.finition !== "mat"]]},
    {k: "finition", velo: true, nom: "Peinture", vue: "peinture", teintes: [["couleurs", "cadre", "Cadre"], ["couleurs", "cadre2", "Filet", f => f.finition !== "mat"]]},
    {k: "avant", velo: true, nom: "Fourche", vue: "avant"}]},
  {nom: "Roues", titre: "Les roues", image: "roues", familles: [
    {k: "roues", velo: true, nom: "Roues", vue: "roues", teintes: [["couleurs", "jante", "Jantes", f => f.roues !== "bois"]]},
    {k: "pneus", velo: true, nom: "Pneus", vue: "pneus", teintes: [["couleurs", "pneu", "Leur couleur", f => /^(couleur|flancs|bande)$/.test(f.pneus)]]},
    {k: "largeur", velo: true, nom: "Largeur", vue: "pneus"},
    {k: "taille", velo: true, nom: "Taille", vue: "velo"}]},
  {nom: "Guidon", titre: "Le guidon", image: "guidon", familles: [
    {k: "guidon", velo: true, nom: "Guidons", vue: "guidon", teintes: [["couleurs", "guidoline", "Poignées"]]},
    {k: "position", velo: true, nom: "Position", vue: "tout"},
    {k: "compteur", velo: true, nom: "Compteur", vue: "compteur"},
    {k: "extras", velo: true, nom: "Klaxon", images: "klaxons", vue: "klaxon", lieux: ["guidon"]}]},
  {nom: "Selle", titre: "La selle", image: "selle", familles: [{k: "selle", velo: true, nom: "Selles", vue: "selle", teintes: [["couleurs", "selle", "Sa couleur"]]}]},
  {nom: "En plus", titre: "Sur le vélo", image: "plus", familles: [{k: "extras", velo: true, nom: "Petits plus", images: "plus", vue: "charge", lieux: ["cadre", "arriere", "roues", "lampe", "mat"]}]},
];
/* les teintes : celles du jeu, et quatre qui manquaient (le crème, le bleu pétrole des Puys, le cuir, le gris). La peau, les yeux et les cheveux ont les leurs */
const TEINTES = {"#E8483C": "rouge", "#F08A2C": "orange", "#F2C230": "jaune", "#7FD34E": "vert clair", "#2B9A5E": "vert", "#2FA8B8": "turquoise", "#3A63C8": "bleu", "#1E2B48": "bleu nuit",
  "#E9579B": "rose", "#8A5CD0": "violet", "#7A4A2A": "cuir", "#F5E9CA": "crème", "#F2F0E8": "blanc", "#8A9099": "gris", "#173E50": "bleu pétrole", "#1C1C22": "noir"};

/* ---- au hasard, mais avec goût : une harmonie (la couleur qui domine, la claire, celle qui réveille, la sombre) et une façon de rouler, dont les pièces vont ensemble ---- */
const HARMONIES = [["#173E50", "#F5E9CA", "#F08A2C", "#1E2B48"], ["#E8483C", "#F5E9CA", "#1E2B48", "#1C1C22"], ["#F2C230", "#F2F0E8", "#1C1C22", "#1C1C22"], ["#2FA8B8", "#F2F0E8", "#F08A2C", "#1E2B48"],
  ["#2B9A5E", "#F5E9CA", "#F2C230", "#1C1C22"], ["#8A5CD0", "#F2F0E8", "#F2C230", "#1E2B48"], ["#E9579B", "#F2F0E8", "#1E2B48", "#1E2B48"], ["#3A63C8", "#F2F0E8", "#E8483C", "#1E2B48"], ["#F2F0E8", "#E8483C", "#1C1C22", "#1C1C22"],
  ["#1E2B48", "#F2F0E8", "#F2C230", "#1C1C22"], ["#F08A2C", "#F5E9CA", "#173E50", "#1E2B48"], ["#7A4A2A", "#F5E9CA", "#2B9A5E", "#1C1C22"], ["#1C1C22", "#F2F0E8", "#E8483C", "#1C1C22"], ["#2FA8B8", "#F5E9CA", "#E9579B", "#173E50"]];
const ALLURES_TENUE = {
  course: {corps: {tete: "route route aero casquette", lunettes: "sport sport soleil", haut: "maillot maillot maillot long gilet debardeur", motif: "bandes flancs bicolore pois echarpe puys damier chevrons rayons eclair", bas: "cuissard", chaussettes: "basses hautes rayees", chaussures: "velo", gants: "mitaines mitaines longs", extras: "- - - dossard boyau"},
    velo: {cadre: "route route aero gravel", finition: "satine mat brillant deux degrade cameleon", roues: "rayons hautes batons3 branches5 turbine pleine", pneus: "noir creme bande couleur", largeur: "route", taille: "grandes", avant: "cadre", selle: "course fendue", guidon: "cintre cintre chrono", position: "course sport", compteur: "gps relief", extras: "bidon bidon,sacoche bidon,pompe -"}},
  balade: {corps: {tete: "beret paille casquette route aucun", lunettes: "aucune rondes soleil", haut: "chemise pull chemise veste", motif: "uni fleurs damier jacquard uni", bas: "short golf pantalon salopette", chaussettes: "hautes basses rayees", chaussures: "souliers baskets sandales", gants: "aucun aucun mitaines", extras: "- - foulard guitare sac"},
    velo: {cadre: "ville ancien pliant bambou clou", finition: "satine brillant deux rouille", roues: "rayons bois marguerite", pneus: "creme ivoire couleur", largeur: "route chemin", taille: "grandes grandes petites", avant: "cadre", selle: "cuir confort", guidon: "retour moustache papillon", position: "droite", compteur: "aucun rond", extras: "sonnette,cageot,garde sonnette,sacoches lampes,garde,valise sonnette,moulin klaxon,cageot clarine,cageot trompe,valise"}},
  montagne: {corps: {tete: "bonnet peruvien route bandeau", lunettes: "ski sport soleil", haut: "veste pull long", motif: "jacquard chevrons bandes puys uni", bas: "cuissard pantalon golf", chaussettes: "hautes rayees", chaussures: "velo baskets", gants: "longs", extras: "- sac echarpe foulard"},
    velo: {cadre: "vtt gravel vtt", finition: "mat satine deux", roues: "rayons etoile branches5", pneus: "crampons", largeur: "vtt chemin vtt", taille: "grandes", avant: "cadre suspendue", selle: "course fendue", guidon: "plat cornes", position: "sport droite", compteur: "gps relief", extras: "bidon bidon,garde bidon,sacoche"}},
  rue: {corps: {tete: "envers boudins casquette foot", lunettes: "soleil aucune autrefois", haut: "debardeur maillot veste", motif: "eclair squelette damier rayons pois", bas: "short pantalon", chaussettes: "depareillees rayees hautes", chaussures: "baskets", gants: "aucun mitaines longs", extras: "- - sac caisse cape"},
    velo: {cadre: "bmx chopper pliant", finition: "brillant cameleon deux", roues: "etoile ajouree marguerite batons3", pneus: "couleur bande flancs", largeur: "chemin ballon", taille: "petites petites derriere", avant: "cadre chopper", selle: "banane course", guidon: "bmx haut plat", position: "droite", compteur: "aucun", extras: "fanion klaxon - sonnette canard grelots"}},
};
/* tirer une tenue. rayon : seulement ce rayon-là (sinon tout, sauf le visage, qui est le tien) ; change le corps et le vélo donnés */
function tirerTenue(corps, velo, rayon) {
  const un = L => L[Math.floor(Math.random() * L.length)], [p, c, a, s] = un(HARMONIES), A = ALLURES_TENUE[un(Object.keys(ALLURES_TENUE))], cles = {corps: null, velo: null};
  if (rayon) for (const x of ["corps", "velo"]) cles[x] = new Set(rayon.familles.filter(f => !!f.velo === (x === "velo")).map(f => f.k));
  const prend = (x, k) => !rayon || cles[x].has(k), F = {corps, velo}, P = {corps: Figurine.PIECES, velo: VeloPop.PIECES};
  for (const x of ["corps", "velo"]) for (const k in A[x]) { if (!prend(x, k)) continue; let v = un(A[x][k].split(" ")), Q = P[x][k];
    const G = rayon && rayon.familles.find(g => g.k === k && g.lieux);   // une famille qui ne range que certains endroits ne change rien aux autres
    if (G) { const C = Object.keys(piecesDe(G).choix); F[x][k] = (F[x][k] || []).filter(q => !C.includes(q)).concat(G.lieux.map(l => un(["", ...C.filter(q => Q.lieux[q] === l && pieceOuverte(k, q))])).filter(Boolean)); continue; }
    if (rayon) { if (Q.plusieurs) v = Object.keys(Q.choix).filter(() => Math.random() < .3).join() || "-"; else v = un(Object.keys(Q.choix)); }   // un seul rayon : tout le rayon
    F[x][k] = Q.plusieurs ? v.split(",").filter(q => q in Q.choix && pieceOuverte(k, q)) : v in Q.choix && pieceOuverte(k, v) ? v : F[x][k]; }
  if (rayon && cles.corps.has("coiffure")) { const V = Figurine.auHasard(1 + Math.floor(Math.random() * 99999)); for (const k of ["peau", "yeux", "sourcils", "iris", "bouche", "nez", "oreilles", "marques", "coiffure", "cheveux", "barbe"]) corps[k] = V[k]; return; }
  // les couleurs : un seul rayon prend celles de ce qu'on porte déjà
  const [m1, m2, m3] = corps.couleurs;
  if (prend("corps", "haut")) corps.couleurs = [p, c, a]; if (prend("corps", "tete")) corps.tete_couleur = rayon ? un([m1, m2, m3]) : un([c, c, p]);
  if (prend("corps", "bas")) { corps.bas_couleurs = [s, rayon ? un([m1, m2, m3]) : un([p, a])]; corps.chaussettes_couleur = rayon ? m2 : un([c, p]); corps.chaussures_couleur = un([c, s]); } if (prend("corps", "gants")) corps.gants_couleur = s;
  const cuir = /^(cuir|confort)$/.test(velo.selle) ? "#7A4A2A" : s, C = velo.couleurs, q = un([p, a]);
  if (prend("velo", "cadre")) { C.cadre = q; C.cadre2 = c; } if (prend("velo", "roues")) { C.jante = un([s, s, c]); C.pneu = rayon ? un([C.cadre, C.cadre2]) : a; }
  if (prend("velo", "selle")) C.selle = cuir; if (prend("velo", "guidon")) C.guidoline = rayon ? C.selle : cuir;
}

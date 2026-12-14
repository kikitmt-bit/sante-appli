// (12/12, Bulle lot 5) Le niveau cuit sur le PC : pour chaque circuit vélo d'une ville libre, ce que l'écran du vélo calculait au chargement
// (les hauteurs des trames de la ville, la grille du terrain, le sol et ses sommets partagés) est calculé ici une fois et livré tout fait
// dans sols/<clé>.bin.gz (moteur_velo/zone_dessin.js, prechargerSolLivre). Le calcul est celui de la page publiée elle-même : ses données
// (circuits, régions, options de l'adresse D.params, feuille de style) et ses modules, lus dans son index.html : même clé, même résultat au bit près.
// Le GPU, les sprites, les données du joueur et le réseau ne servent pas. Appelé par pathetico.py ; à la main : node preparer_sols.cjs <dossier de la page>
const fs = require("node:fs");
const path = require("node:path");
const {gzipSync} = require("node:zlib");
const dest = path.resolve(process.argv[2] || path.join(__dirname, "..", "cloudflare/dist"));
// les modules qu'il faut (dans l'ordre de la page) : le départ, la piste, la ville, le terrain, le sol
const UTILES = ["depart", "outils", "zone", "piste", "plan", "zone_plan", "zone_rame", "champ", "forme", "terrain", "zone_mailles", "decor"];

const tilleuls = process.argv.includes("--tilleuls");
const bulle = process.argv.includes("--monde-bulle");
if (tilleuls || bulle) UTILES.push("sortie18");
function sourceDeLaPage(html) {
  const i = html.indexOf('id="jeuSource">'), j = html.indexOf("</script>", i);
  if (i < 0 || j < 0) throw Error("pas de jeuSource dans la page");
  const s = html.slice(i + 'id="jeuSource">'.length, j), re = /\/\* ----- ([a-z_]+)\/([a-z_0-9]+)\.js ----- \*\//g, reperes = [];
  for (let m; (m = re.exec(s));) reperes.push({debut: m.index, nom: m[2]});
  if (!reperes.length) throw Error("pas de modules dans la page");
  const donnees = s.slice(0, reperes[0].debut);
  const modules = reperes.filter(r => UTILES.includes(r.nom)).map(r => s.slice(r.debut, (reperes[reperes.indexOf(r) + 1] || {debut: s.length}).debut));
  if (modules.length !== UTILES.length) throw Error("modules manquants dans la page");
  // (les tracés du menu) resumeTrace et signature de jeu/menu.js, tels quels
  const menu = reperes.find(r => r.nom === "menu"), texteMenu = menu ? s.slice(menu.debut, (reperes[reperes.indexOf(menu) + 1] || {debut: s.length}).debut) : "";
  const tr = texteMenu.match(/^function resumeTrace\([\s\S]*?\r?\n}\r?\n/m), sg = texteMenu.match(/^const signature = .*$/m);
  return {donnees, modules: modules.join("\n"), traces: tr && sg ? tr[0] + sg[0] + "\n" : null};
}
function navigateur() {   // ce que les modules demandent au navigateur, au plus simple (rien n'est dessiné)
  const stockage = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), clear: () => m.clear()}; };
  const o = {console, performance, crypto: globalThis.crypto, TextEncoder, TextDecoder, URLSearchParams, setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
    location: {search: tilleuls ? "?jeu=velo&niveau=velo-col&monde=bd&puys=1&diag=1&duo=1&cable=0&veille=0&tilleuls=1&leger=1" : "?leger=1", href: "http://localhost/monde/", pathname: "/monde/"}, navigator: {userAgent: "node", hardwareConcurrency: 4, language: "fr"},
    localStorage: stockage(), sessionStorage: stockage(), devicePixelRatio: 1, screen: {width: 1920, height: 1080}, innerWidth: 1920, innerHeight: 1080,
    matchMedia: () => ({matches: false, addEventListener() {}, removeEventListener() {}}), addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: f => setTimeout(f, 16), document: {createElement: () => ({getContext: () => null, style: {}}), getElementById: () => null,
      querySelector: () => null, addEventListener() {}, body: {appendChild() {}, classList: {add() {}, remove() {}}}, documentElement: {style: {}}}};
  o.window = o; o.self = o;
  return o;
}

/* (12/12) les tracés du menu (jeu/menu.js, traceDe) : sur le vélo, chacun prenait ~3 s la première fois (generateur.js, essayerNiveau), d'un bloc,
   avant la construction du monde. Calculés ici pour chaque circuit que la page ouvre (sa piste, comme celle du circuit joué), écrits dans la
   page même (const TRACES_CUITS au début du jeu) ; un circuit changé depuis (sa signature) est recalculé sur l'appareil, comme avant. */
async function tracesDuMenu(html, donnees, modules, traces) {
  const fichier = path.join(dest, "index.html"), debut = (html.match(/<script type="text\/plain" id="jeuSource">\r?\n"use strict";\r?\n/) || [])[0];   // (la page : fins de ligne de Windows)
  if (!traces || !debut) { console.log("tracés du menu : pas pour cette page"); return; }
  const ids = new Function(...Object.keys(navigateur()), donnees + "\nreturn Object.keys(NIVEAUX).filter(k => !NIVEAUX[k].cache);")(...Object.values(navigateur()));
  const T = {};
  for (const id of ids) {
    try {
      const nav = navigateur(), code = donnees.replace(/NIVEAU_SERVI = "[^"]*"/, "NIVEAU_SERVI = " + JSON.stringify(id)) + "\n" + modules + "\n" + traces
        + `\nreturn NIVEAU.id === ${JSON.stringify(id)} ? {sig: signature(NIVEAUX[${JSON.stringify(id)}]), t: resumeTrace(PISTE, TOUR_VRAI, BOUCLE)} : null;`;
      const r = new Function(...Object.keys(nav), code)(...Object.values(nav));
      if (r) T[id] = r;
    } catch (e) { console.log(id + " : pas de tracé (" + (e && e.message || e) + ")"); }
  }
  const avant = html.match(/^const TRACES_CUITS = .*\r?\n/m), ligne = "const TRACES_CUITS = " + JSON.stringify(T) + ";\n";
  html = avant ? html.replace(avant[0], () => ligne) : html.replace(debut, () => debut + ligne);
  fs.writeFileSync(fichier, html);
  console.log("tracés du menu : " + Object.keys(T).length + " circuits (" + Math.round(ligne.length / 1024) + " Ko) : " + Object.keys(T).join(", "));
}

async function fabriquer() {
  const html = fs.readFileSync(path.join(dest, "index.html"), "utf8");
  const {donnees, modules, traces} = sourceDeLaPage(html);
  if (!tilleuls) await tracesDuMenu(html, donnees, modules, traces);
  const sols = (donnees.match(/SOLS_INCLUS = (\[[^\]]*\])/) || [])[1];
  if (!sols) { console.log("aucun circuit à préparer"); return; }
  const dossier = path.join(dest, "sols");
  fs.mkdirSync(dossier, {recursive: true});
  if (!tilleuls && !bulle) for (const n of fs.readdirSync(dossier)) if (n.endsWith(".bin.gz")) fs.rmSync(path.join(dossier, n));   // les anciens (une autre recette)
  for (const id of JSON.parse(sols)) {
    const t0 = performance.now(), nav = navigateur();
    const code = donnees.replace(/NIVEAU_SERVI = "[^"]*"/, "NIVEAU_SERVI = " + JSON.stringify(id)) + "\n" + modules + `
;return async () => {
  if (NIVEAU.id !== ${JSON.stringify(id)} || !LEGER || MACHINE_VOULUE !== "velo" || !ZONE || !ZONE.velo) throw Error("pas le bon circuit ou pas l'écran léger");
  const cle = await cleSolZone();   // comme le vélo : au début de la construction
  const grille = await voterGrille();   // l'étape « terrain »
  remplirZone();
  if (typeof parcellesTilleuls === "function" && tilleuls19() && PARAMS.get("etape") !== "0") parcellesTilleuls(PLAN.zone);   // puis la ville
  const sol = paquetsSolZone(await calculerSolZone(), !!NIVEAU.sorte); let avant = 0, apres = 0;
  for (const lot of sol) for (const m of lot) {   // les sommets partagés d'avance (immobile.js, partagerSommets, ferait la même chose sur le vélo)
    const T = m.attributs.map(a => a[1]), n = m.attributs[0][2].length / T[0], r = sommetsPartages(m.attributs.map(a => a[2]), T, n);
    avant += n; if (r) { m.attributs = m.attributs.map((a, k) => [a[0], a[1], r.attributs[k]]); m.index = r.index; apres += r.attributs[0].length / T[0]; } else apres += n;
  }
  return {cle, avant, apres, paquet: emballer({version: 1, niveau: NIVEAU.id, sol, grille, trames: ZONE.trames()})};
};`;
    try {
      // une fonction par circuit (ses constantes lui restent) ; les noms du navigateur en sont les paramètres (le bac à sable de node, vm, était 5 fois plus lent)
      const noms = Object.keys(nav), cuire = new Function(...noms, code)(...noms.map(k => nav[k]));
      const {cle, avant, apres, paquet} = await cuire();
      const fichier = gzipSync(Buffer.from(paquet.buffer, paquet.byteOffset, paquet.byteLength), {level: 6});
      if (fichier.length >= 25 * 1024 * 1024) { console.log(id + " : calcul sur l'appareil (niveau cuit trop volumineux)"); continue; }
      fs.writeFileSync(path.join(dossier, cle + ".bin.gz"), fichier);
      console.log(`${id} : niveau cuit, ${(fichier.length / 1048576).toFixed(1)} Mo (${(paquet.byteLength / 1048576).toFixed(1)} Mo ouvert), sommets du sol ${avant} → ${apres}, ${((performance.now() - t0) / 1000).toFixed(1)} s, ${cle}`);
    } catch (e) { if (bulle && id==="velo-col") throw e; console.log(id + " : pas préparé (" + (e && e.message || e) + ")"); }
  }
}
fabriquer().catch(e => { console.error(e); process.exitCode = 1; });

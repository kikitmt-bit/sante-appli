// Préparer les surfaces fixes de Pathetico avec les mêmes fonctions que dans le navigateur.
// Le GPU, les sprites, les données du joueur et le réseau ne sont pas nécessaires.
const fs = require("node:fs");
const path = require("node:path");
const {gzipSync} = require("node:zlib");
const racine = path.resolve(__dirname, "..");
const dest = path.resolve(process.argv[2] || path.join(racine, "cloudflare/dist"));
function donnees(dossier) {
  const dir = path.join(racine, "contenu", dossier);
  return Object.fromEntries(fs.readdirSync(dir).filter(n => n.endsWith(".json")).map(n =>
    [path.basename(n, ".json"), JSON.parse(fs.readFileSync(path.join(dir, n), "utf8"))]));
}
function empaqueter(parties) {
  const blocs = [];
  const index = parties.map(lot => lot.map(m => ({...m, attributs: m.attributs.map(([nom, taille, v]) => {
    blocs.push(Buffer.from(v.buffer, v.byteOffset, v.byteLength));
    return [nom, taille, v.length];
  })})));
  const json = Buffer.from(JSON.stringify(index));
  const enTete = Buffer.alloc(Math.ceil((4 + json.length) / 4) * 4);
  enTete.writeUInt32LE(json.length); json.copy(enTete, 4);
  return gzipSync(Buffer.concat([enTete, ...blocs]), {level: 6});
}
async function fabriquer() {
  const html = fs.readFileSync(path.join(dest, "index.html"), "utf8");
  const version = html.match(/VERSION_MAILLES = "([0-9a-f]+)"/)[1];
  // La page du vélo (JEU_VELO) prend ses propres fichiers du moteur là où ils existent.
  const velo = /JEU_VELO = true/.test(html);
  const niveaux = donnees("niveaux"), biomes = donnees("biomes"), lieux = donnees("lieux");
  const noms = ["depart", "outils", "zone", "piste", "plan", "zone_plan", "zone_rame", "champ", "forme", "decor", "zone_mailles"];
  const fichier = n => { const v = path.join(racine, "moteur_velo", n + ".js"); return velo && fs.existsSync(v) ? v : path.join(racine, "moteur", n + ".js"); };
  const modules = noms.map(n => fs.readFileSync(fichier(n), "utf8")).join("\n");
  const calculer = new Function("NIVEAUX", "BIOMES", "LIEUX_TOUS", "NIVEAU_SERVI", "VERSION_MAILLES",
    '"use strict"; const D = {force:true}, location = {search:"?machine=velo&leger=1"};\n' + modules +
    '\nreturn (async () => { remplirZone(); const cle = await cleSolZone(); return {cle, parties: paquetsSolZone(await calculerSolZone(), !!NIVEAU.sorte)}; })();');
  for (const [nom, niveau] of Object.entries(niveaux)) {
    if (!niveau.zone?.velo) continue;
    niveau.id ??= nom;
    const {cle, parties} = await calculer(niveaux, biomes, lieux, nom, version);
    const fichier = empaqueter(parties);
    if (fichier.length >= 25 * 1024 * 1024) { console.log(nom + " : calcul local (sol trop volumineux)"); continue; }
    fs.mkdirSync(path.join(dest, "sols"), {recursive:true});
    fs.writeFileSync(path.join(dest, "sols", cle + ".bin.gz"), fichier);
    console.log(nom + " : sol prêt, " + fichier.length + " octets, " + cle);
  }
}
fabriquer().catch(e => { console.error(e); process.exitCode = 1; });

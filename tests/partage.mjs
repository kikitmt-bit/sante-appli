// node tests/partage.mjs
// Le partage, sans image : le code à scanner (les mêmes carrés que la bibliothèque Python « qrcode », secours moyen, masque 0), la première personne, la boîte du serveur.
import fs from "node:fs"; import assert from "node:assert/strict"; import {createHash} from "node:crypto";
const source = fs.readFileSync(new URL("../code/course/partage.js", import.meta.url), "utf8"), {codeQR, aMoi} = new Function(source + "\nreturn {codeQR, aMoi};")();
const attendus = {
  "https://exemple.pages.dev/api/partage": "041f3a8ae42f365b",
  "https://un-nom-un-peu-plus-long.exemple.dev/api/partage": "3ce46a1bc4bad118",
  "https://un-nom-de-domaine-vraiment-tres-long.exemple.pages.dev/api/partage?a=1": "954e48b38d0209f1"
};
for (const [t, h] of Object.entries(attendus)) assert.equal(createHash("sha256").update(codeQR(t).map(l => l.map(Number).join("")).join("\n")).digest("hex").slice(0, 16), h, t);

for (const [a, b] of [["Tu as repris Nino", "J'ai repris Nino"], ["Nino t'a repris", "Nino m'a repris"], ["1:13 après ton passage", "1:13 après mon passage"], ["À 32 km/h, toi à 25", "À 32 km/h, moi à 25"], ["Ta plus belle montée, 39 s de mieux", "Ma plus belle montée, 39 s de mieux"],
  ["Ton cœur au plus haut", "Mon cœur au plus haut"], ["À 3 s de ton record", "À 3 s de mon record"], ["12 m devant toi à la fin", "12 m devant moi à la fin"], ["De quoi éclairer ta cuisine une heure", "De quoi éclairer ma cuisine une heure"], ["Côte à côte, tête baissée, têtes en l'air", "Côte à côte, tête baissée, têtes en l'air"]]) assert.equal(aMoi(a), b);

const {Partage} = await import("../serveur/partage.js"), range = new Map(), boite = new Partage({storage: {get: async k => range.get(k), put: async (k, v) => { range.set(k, v); }}}), u = "https://boite/", poste = o => boite.fetch(new Request(u, {method: "POST", body: o}));
assert.equal((await boite.fetch(new Request(u))).status, 404); assert.equal((await poste("<script>")).status, 400); const gros = new Uint8Array(1.6e6); gros.set([255, 216, 255]); assert.equal((await poste(gros)).status, 400); assert.equal(range.size, 0);
for (const fin of [1, 2]) { assert.deepEqual(await (await poste(new Uint8Array([255, 216, 255, fin]))).json(), {ok: true}); const r = await boite.fetch(new Request(u)); assert.equal(r.headers.get("content-type"), "image/jpeg"); assert.deepEqual([...new Uint8Array(await r.arrayBuffer())], [255, 216, 255, fin]); }
assert.equal(range.size, 1);   // la suivante remplace
console.log("partage : tout va bien");

/* (2/01/2027) /api/fichier, de bout en bout, sans réseau : un ami n'envoie que le rapport de son vélo, sous un nom choisi par le serveur ; sans connexion vérifiée, rien. */
import assert from "node:assert";
const {onRequest} = await import("../riviere/cloudflare/functions/api/%5B%5Bchemin%5D%5D.js");
const b64 = o => Buffer.from(typeof o === "string" ? o : JSON.stringify(o)).toString("base64url"), ecrits = [];
const algo = {name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256"}, K = await crypto.subtle.generateKey(algo, true, ["sign", "verify"]);
const jwk = {...await crypto.subtle.exportKey("jwk", K.publicKey), kid: "k"};
globalThis.fetch = async (u, o = {}) => {
  u = String(u); if (u.endsWith("/certs")) return Response.json({keys: [jwk]});
  if (o.method === "PUT") { ecrits.push([u, JSON.parse(o.body)]); return new Response("{}", {status: 201}); }
  return new Response("", {status: 404}); };   // pas inscrit à Poké Fit
const corps = b64({alg: "RS256", kid: "k"}) + "." + b64({aud: "59e3ac9e993c51033569d55497d170041e3c627c82598632865413c6528aebdb", exp: Date.now() / 1000 + 600, email: "ami@example.com"});
const jeton = corps + "." + Buffer.from(await crypto.subtle.sign(algo.name, K.privateKey, Buffer.from(corps))).toString("base64url");
const envoyer = async (t, nom = "rapport-velo.txt", j = jeton) => (await onRequest({env: {GITHUB_TOKEN: "x", PROPRIETAIRE_ID: "autre"}, params: {chemin: ["fichier"]},
  request: new Request("https://x/api/fichier?nom=" + encodeURIComponent(nom), {method: "POST", body: t, headers: j ? {"cf-access-jwt-assertion": j} : {}})})).status;
const bon = Buffer.from("rapport é".repeat(8000)).toString("base64");
assert.equal(await envoyer(bon), 200); assert.equal(ecrits.length, 1);
const [u, o] = ecrits[0]; assert.match(u, /\/contents\/envois\/\d{14}-[0-9a-f]{8}-ami-[0-9a-f]{6}-rapport\.txt$/); assert.equal(o.branch, "fichiers"); assert.equal(o.content, bon);
assert.equal(await envoyer(bon, "autre.txt"), 403); assert.equal(await envoyer(""), 403); assert.equal(await envoyer('AAAA","branch":"data'), 403);
assert.ok([403, 413].includes(await envoyer("A".repeat(700004)))); assert.equal(await envoyer(bon, "rapport-velo.txt", ""), 401); assert.equal(await envoyer(bon, "rapport-velo.txt", jeton.slice(0, -8) + "AAAAAAAA"), 401);
assert.equal(ecrits.length, 1); console.log("rapport d'un ami : tout va bien");

/* ============ le chantier : construire le monde pendant que le menu est ouvert, puis partir ============ */
const CHANTIER = {pret: false, part: 0, ensuite: [], suivis: [], depart: null, ms: 0, etapes: [], vise: null};   // depart : le mode demandé avant que le monde soit prêt
window.__chantier = CHANTIER;
function quandMonde(f) { if (CHANTIER.pret) return f(); CHANTIER.ensuite.push(f); }
/* rendre la main au menu entre deux morceaux (et noter le plus long morceau d'un seul tenant) */
const pause0 = () => new Promise(r => { CHANTIER.bloc = Math.max(CHANTIER.bloc || 0, performance.now() - (CHANTIER.repris || performance.now())); let fait = false;
  const ok = () => { if (!fait) { fait = true; CHANTIER.repris = performance.now(); r(); } }; requestAnimationFrame(() => setTimeout(ok, 0)); setTimeout(ok, 80); });
/* la barre avance régulièrement : chaque étape vaut le temps qu'elle a pris la dernière fois sur cet appareil (s, au tout premier lancement) */
const CHANTIER_ATTENDU = {terrain: 12, plan: 26, decor: 8, immobile: 1.5, envoi: 6, fin: .6};
async function batirMonde() {
  prechargerSolLivre();
  const cle = "riviere_chantier_zone" + (LEGER ? "_leger" : ""), noms = Object.keys(CHANTIER_ATTENDU).filter(n => n !== "envoi" || LEGER), lu = lireReglage(cle, null), dur = {}, mes = {};
  for (const n of noms) dur[n] = Math.max(60, lu && typeof lu[n] === "number" ? lu[n] : CHANTIER_ATTENDU[n] * 1000 / (LEGER ? 1 : 3));
  const total = noms.reduce((t, n) => t + dur[n], 0); let fait = 0;
  const signaler = p => { CHANTIER.part = Math.max(CHANTIER.part, Math.min(1, p)); for (const s of CHANTIER.suivis) s(CHANTIER.part); };
  const avance = u => u < .9 ? u : .9 + .1 * (1 - Math.exp((.9 - u) / .3));   // une étape plus longue que prévu : la barre ralentit, sans jamais s'arrêter
  const cede = async () => { const v = CHANTIER.vise; if (v) signaler(v.a + (v.b - v.a) * avance((performance.now() - v.t) / v.ms)); await pause0(); };
  const t0 = performance.now(), etape = async (f, nom) => {
    const a = fait / total, b = (fait + dur[nom]) / total, t = performance.now(); CHANTIER.vise = {a, b, t, ms: dur[nom]}; signaler(a);
    await f(); const ms = Math.round(performance.now() - t); mes[nom] = lu && typeof lu[nom] === "number" ? Math.round((lu[nom] + ms) / 2) : ms; CHANTIER.etapes.push([nom, ms]); fait += dur[nom]; signaler(b); await pause0(); };
  await etape(() => construireTerrain(cede), "terrain");
  await etape(() => construirePlan(cede), "plan");
  await etape(() => construireDecor(), "decor");
  await etape(async () => { await mondeImmobile(cede); souderSol(); }, "immobile");
  if (LEGER) await etape(() => toutEnvoyer(cede), "envoi");
  await etape(() => { const v = verifier(); if (!v.ok) console.warn("Le petit col à revoir :\n" + v.erreurs.join("\n")); }, "fin");
  ecrireReglage(cle, mes); CHANTIER.detail = CHRONO; window.__pret = CHANTIER.ms = Math.round(performance.now() - t0);
  await planterCol20();
  majAuto(); requestAnimationFrame(boucle);
  CHRONO["pret.ms"] = Math.round(performance.now()); CHANTIER.pret = true; CHANTIER.part = 1; for (const s of CHANTIER.suivis) s(1);
  for (const f of CHANTIER.ensuite.splice(0)) { try { await f(); } catch (e) { console.error(e); } }
  if (CHANTIER.depart) { const m = CHANTIER.depart; CHANTIER.depart = null; commencer(m); }
}
(async () => {
  await null;   // toute la page est lue avant de commencer
  if (PARAMS.has("s") || PARAMS.has("fige")) {   // un essai à un endroit précis (?s=300) : sans passer par le menu
    await batirMonde(); $("charge").hidden = true; commencer(PARAMS.get("auto") === "0" ? "vraie" : "essai"); return;
  }
  $("charge").hidden = true; ouvrirMenu();
  await new Promise(r => setTimeout(r, 120)); await batirMonde();
})().catch(e => { $("charge").hidden = false; $("charge").textContent = "Erreur : " + e.message; console.error(e); });

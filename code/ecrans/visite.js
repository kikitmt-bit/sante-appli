/* ============ le mode de test (?test=1) : parcourir un circuit comme une vidéo ============
   Kiki, 24/12 : regarder tout un circuit sur l'écran du vélo sans pédaler. Une barre en bas : reculer, pause, la vitesse, le trajet (on touche un endroit : on y va), le drapeau, « Fini ».
   Toucher l'image : pause, puis reprendre. Rien n'est gardé, rien n'est envoyé au vélo. Chargé par les circuits à l'essai seulement (fabriquer.py), et muet sans ?test=1.
   Le morceau de décor d'avant reste aussi en mémoire, pour reculer sans attendre ; un morceau qui manque (un saut) fige l'image derrière un écran d'attente. */
const VISITE = {oui: PARAMS.get("test") === "1", marche: true, recule: false, v: 0, crans: [10, 20, 30, 40, 50, 60, 80, 100], cran: 2, drapeaux: [], sur: 0};
if (VISITE.oui) {
  const V = VISITE, TOUT = M_ARRIVEE + ELAN + 24, ou = () => (S.s + ELAN) % LONG, lieu = d => (d - ELAN + LONG) % LONG, km = d => (d / 1000).toFixed(1).replace(".", ",");   // ou : les mètres depuis le départ
  const trait = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, PAUSE = '<path d="M8 5v14M16 5v14"/>', LECTURE = '<path d="M7 4.500l12 7.500-12 7.500z" fill="currentColor"/>';
  const style = document.createElement("style"); style.textContent = `
    body.visite :is(#planche .e, #planche .h, #planche #pCourse, #hTour) { display:none!important } body.visite #planche #pGraph { left:1.72vw;right:auto;top:1.67vw;bottom:auto }
    body.visite #annonce { top:4%;font-size:4vw }
    #visite { position:fixed;left:1.7%;right:1.7%;bottom:2.6%;display:flex;align-items:stretch;gap:.8vw;height:6vw;will-change:transform;font:700 1.7vw/1 Arial,sans-serif;font-variant-numeric:tabular-nums;color:var(--encre) }
    #visite button, #vFini { background:var(--papier);border:.23vw solid;border-radius:.75vw;box-shadow:.3vw .3vw var(--encre);padding:0;min-width:6.4vw;display:flex;align-items:center;justify-content:center;gap:.6vw;font:inherit;touch-action:none }
    #visite button:active, #vFini:active, #visite button.on { background:#ffdf72 } #visite svg { width:3vw;height:3vw } #visite #vDrap { background:#ad361b;color:var(--papier);border-color:var(--encre);padding:0 1.6vw }
    #visite .vit { display:flex;border:.23vw solid;border-radius:.75vw;box-shadow:.3vw .3vw var(--encre);background:var(--papier);overflow:hidden } #visite .vit button { border:0;border-radius:0;box-shadow:none;font-size:3.4vw;min-width:5.4vw }
    #visite .vit b { display:grid;place-content:center;text-align:center;width:6.6vw;font-size:2.5vw } #visite .vit small { font-size:1.1vw }
    #vTrajet { position:relative;flex:1;border:.23vw solid;border-radius:.75vw;box-shadow:.3vw .3vw var(--encre);background:var(--papier);touch-action:none;overflow:hidden }
    #vTrajet i { position:absolute;left:1.4vw;right:1.4vw;top:3.7vw;height:.9vw;border-radius:.45vw;background:#d8cba6 } #vTrajet span { position:absolute;top:1vw;font-size:1.45vw } #vOu { left:1.4vw } #vSens { right:1.4vw;color:#54605e }
    #vTrajet u { position:absolute;top:-.35vw;width:.35vw;height:1.6vw;margin-left:-.17vw;background:#ad361b } #vPoint { position:absolute;left:0;top:-.45vw;width:1.8vw;height:1.8vw;margin-left:-.9vw;border-radius:50%;background:#ad361b;border:.2vw solid var(--encre);box-sizing:border-box }
    #vFini { position:fixed;right:1.7%;top:3%;height:4.2vw;padding:0 1.4vw;color:var(--encre);font:700 1.7vw/1 Arial,sans-serif } #vAttend { position:fixed;inset:0;display:grid;place-content:center;background:var(--papier);color:var(--encre);font:var(--titre);font-size:4.4vw }`;
  document.head.appendChild(style); document.body.classList.add("visite");
  const barre = document.createElement("div"); barre.id = "visite"; barre.hidden = true;
  barre.innerHTML = `<button id="vRecule" aria-label="Reculer">${trait('<path d="M11 5l-8 7 8 7zM21 5l-8 7 8 7z" fill="currentColor"/>')}</button><button id="vPause" aria-label="Pause"></button>
    <div class="vit"><button id="vMoins" aria-label="Moins vite">−</button><b><span id="vKmh"></span><small>km/h</small></b><button id="vPlus" aria-label="Plus vite">+</button></div>
    <div id="vTrajet"><span id="vOu"></span><span id="vSens"></span><i><em id="vPoint"></em></i></div><button id="vDrap">${trait('<path d="M6 21V4h12l-3 4.500 3 4.500H6"/>')}<span id="vNb">Signaler</span></button>`;
  const fini = document.createElement("button"); fini.id = "vFini"; fini.textContent = "Fini"; fini.hidden = true; const attend = document.createElement("div"); attend.id = "vAttend"; attend.textContent = "Je prépare ce décor…"; attend.hidden = true;
  document.body.append(attend, barre, fini);

  const montrer = () => { $("vPause").innerHTML = trait(V.marche ? PAUSE : LECTURE); $("vKmh").textContent = V.crans[V.cran]; };
  const basculer = () => { V.marche = !V.marche; montrer(); }, aller = d => { S.s = lieu(clamp(d, 0, TOUT)); V.v = 0; M.y = CAM.y = null; M.d = trajectoire(S.s); };
  const toucher = (id, f) => $(id).addEventListener("pointerdown", e => { e.stopPropagation(); e.preventDefault(); eveiller(); f(e); });
  toucher("vPause", basculer); toucher("vMoins", () => { V.cran = Math.max(0, V.cran - 1); montrer(); }); toucher("vPlus", () => { V.cran = Math.min(V.crans.length - 1, V.cran + 1); montrer(); });
  toucher("vRecule", e => { V.recule = true; V.appui = performance.now(); V.d0 = ou(); $("vRecule").classList.add("on"); try { $("vRecule").setPointerCapture(e.pointerId); } catch (x) {} });
  for (const n of ["pointerup", "pointercancel"]) $("vRecule").addEventListener(n, () => { if (!V.recule) return; V.recule = false; $("vRecule").classList.remove("on"); if (performance.now() - V.appui < 350) aller(V.d0 - 30); });   // un petit coup : 30 m en arrière ; tenir : on recule tant qu'on tient
  toucher("vTrajet", e => { const r = $("vTrajet").querySelector("i").getBoundingClientRect(); aller((e.clientX - r.left) / r.width * TOUT); majVisite(); });
  toucher("vDrap", () => { const d = ou(), u = document.createElement("u"); u.style.left = d / TOUT * 100 + "%"; $("vPoint").before(u); V.drapeaux.push(Math.round(d)); $("vNb").textContent = "Signaler · " + V.drapeaux.length; signaler(); });
  toucher("vFini", () => { if (performance.now() - V.sur > 3000) { V.sur = performance.now(); fini.textContent = "Sûr ?"; setTimeout(() => { fini.textContent = "Fini"; }, 3000); return; }   // deux touchers, pour ne pas partir par erreur
    V.marche = false; attend.textContent = "Merci ! Je referme…"; attend.hidden = false; V.parti = true; envoyerSignalements().finally(() => fetch("/api/fini", {method: "POST"}).catch(() => {})); });
  coup = basculer;   // toucher l'image, ou la barre d'espace

  avancer = (now, dt) => {   // à la place de la vitesse du vélo
    const m = MORCEAU.L[MORCEAU.voulu(S.s)], pret = !!(m && m.pret); MORCEAU.presse = !pret; if (!V.parti && attend.hidden !== pret) attend.hidden = pret;
    const voulue = !pret || V.parti ? 0 : V.recule ? -Math.max(40, V.crans[V.cran]) / 3.6 : V.marche ? V.crans[V.cran] / 3.6 : 0, d = ou(); V.v = voulue ? V.v + (voulue - V.v) * Math.min(1, dt * 5) : 0; let n = d + V.v * dt;
    if (d < M_ARRIVEE + ELAN && n >= M_ARRIVEE + ELAN) annoncer("ARRIVÉE"); if (n >= TOUT) { n = TOUT; V.v = 0; if (V.marche) { V.marche = false; montrer(); } } if (n < 0) n = 0;
    S.s = lieu(n); S.dist = n; if (V.v) S.t += dt; S.v = S.v1 = S.v2 = S.vd = Math.abs(V.v);
  };
  traitsMaj = () => { TRAITS.m.visible = false; };   // ni traits de vitesse ni tremblement : on regarde le décor
  const camera0 = camBD; camBD = (dt, S) => { const r = camera0(dt, S); if (r) r.dy = r.rz = 0; return r; };
  const utiles0 = MORCEAU.utiles; MORCEAU.utiles = s => { const L = MORCEAUX.suite, i = MORCEAU.ou(s); let j = (i + L.length - 1) % L.length; while (L[j][1] === L[i][1] && j !== i) j = (j + L.length - 1) % L.length; return [...new Set([...utiles0(s), L[j][1]])]; };
  const majVisite = () => { const d = ou(), t = km(d) + " km"; if ($("vOu").textContent !== t) $("vOu").textContent = t; const q = km(M_ARRIVEE) + " km"; if ($("vSens").textContent !== q) $("vSens").textContent = q; $("vPoint").style.left = (d / TOUT * 100).toFixed(2) + "%"; };
  const hud0 = hud; hud = () => { hud0(); if (S.mode) majVisite(); };
  MORCEAU.suivant.then(async () => { while (COUREUR.etat !== "pret") await souffler(); commencer("essai"); barre.hidden = fini.hidden = false; montrer(); annoncer("C'EST PARTI !"); });
}

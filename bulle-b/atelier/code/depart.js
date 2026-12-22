/* ============ le départ : le niveau, sa région, et ce que sait faire l'écran ============ */
const lireReglage = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const ecrireReglage = (k, v) => { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
/* l'écran léger : la petite carte graphique de l'écran du vélo (Mali-G52 MC2). 30 images/s qui tiennent. Reconnu tout seul ;
   l'adresse passe devant (?leger=1, ?leger=0), puis le réglage gardé sur la machine (riviere_leger = 1 ou 0). */
const LEGER = (() => {
  const a = PARAMS.get("leger"); if (a === "1" || a === "0") return a === "1";
  const g = String(lireReglage("riviere_leger", "")); if (g === "1" || g === "0") return g === "1";
  try { const gl = document.createElement("canvas").getContext("webgl"), e = gl && gl.getExtension("WEBGL_debug_renderer_info"), r = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : "";
    const x = gl && gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext();
    return /Mali-(G31|G51|G52|G57 MC[12]|G68 MC[12]|T\d)|PowerVR|Adreno ?\(TM\) ?[345]\d\d/i.test(r); } catch (e) { return false; }
})();
const TRANCHE = LEGER ? 150 : 40;   // la construction rend la main au menu toutes les TRANCHE ms ; sur l'écran léger, moins souvent : chaque pause coûte une image du menu

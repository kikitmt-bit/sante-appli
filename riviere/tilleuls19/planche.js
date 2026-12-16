// Petit col uniquement. Les compteurs de séance et la physique restent propriétaires de leurs données.
if (tilleuls19() && MACHINE_NOM === "velo" && BOUCLE && PARAMS.get("planche") !== "0") {
  const ancienProfil = majProfil;
  let actualiser;
  majProfil = function () {
    if (!S.mode) return ancienProfil();
    if (!actualiser) actualiser = creerPlanche();
    actualiser();
  };
}

function creerPlanche() {
  const panneau = document.createElement("div");
  panneau.id = "planche19";
  panneau.innerHTML = `
    <div class="pv"><b id="pVit"></b> km/h</div>
    <div class="pp"><b id="pPente"></b><div id="pSuite"></div><div id="pEffort"></div></div>
    <div class="pc"><strong>♥ <span id="pCoeur"></span> <small>bpm</small></strong>
      <div><b id="pCad"></b> tr/min</div><div id="pRap"></div></div>
    <button class="pt" id="pBilan" type="button" aria-expanded="false" aria-controls="pAutres vTour vTours" aria-label="Détails du tour, puissance et altitude"><span><small>DURÉE</small><b id="pTemps"></b></span>
      <span><small>DISTANCE</small><b id="pKm"></b> km</span><span><small>D+</small><b id="pUp"></b> m</span><b id="pVoir">＋</b></button>
    <div class="po" id="pOutils"></div>
    <div class="pd" id="pDuo" hidden>●　Duo</div>
    <div class="pa" id="pAutres" hidden></div>
    <button id="pGraph" aria-label="Changer la portée du profil" type="button">
      <span id="pAmi" hidden><b id="pAmiNom"></b><b id="pAmiEcart"></b></span>
      <span><b id="pPortee"></b><b id="pReste"></b></span>
      <canvas id="pTrace" width="640" height="114"></canvas>
      <progress id="pAvance" value="0" aria-label="Progression dans le tour"></progress></button>`;
  $("c").after(panneau);
  document.body.classList.add("planche");
  // (16/12, Kiki : « beaucoup plus simple, propre ») une rangée d'icônes sans texte ; le son et le plein écran sont au menu, les rapports au guidon
  const icone = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  for (const [id, nom, d] of [["bAuto"], ["bVideo", "Regarder une vidéo", '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 3l4 5 4-5"/>'],
    ["bSignal", "Signaler un défaut du décor", '<path d="M6 21V4h12l-3 4.500 3 4.500H6"/>'], ["bFin", "Finir la sortie", '<rect x="6" y="6" width="12" height="12" rx="1.500" fill="currentColor"/>']]) {
    const b = $(id); $("pOutils").append(b);
    if (d) { b.innerHTML = icone(d); b.title = nom; b.setAttribute("aria-label", nom); }
  }
  const N = PISTE.N, Y = PISTE.Y, total = TOUR_VRAI / MACHINE.allure;
  const metresDe = s => vrai(s) / MACHINE.allure, piste = x => decorDe(x * MACHINE.allure);
  const gain = new Float64Array(N+1);
  let bas = Infinity, haut = -Infinity;
  for (let i=0; i<N; i++) {
    bas = Math.min(bas,Y[i]); haut = Math.max(haut,Y[i]);
    gain[i+1] = gain[i] + Math.max(0,Y[(i+1)%N]-Y[i]);
  }
  const cumul = s => {
    const i = Math.floor(s);
    return lerp(gain[i],gain[i+1],s-i);
  };
  const decimal = x => x.toFixed(2).replace(".",",");
  const distance = x => x < 1000 ? Math.round(x)+" m" : decimal(x/1000).replace(/,00$/,"")+" km";
  const pente = s => Math.round(100*PISTE.PENTE[idx(s)]);
  const signe = n => (n>0?"+":n<0?"−":"")+Math.abs(n)+" %";
  const c = $("pTrace").getContext("2d"), encre = "#172a38", rouge = "#ad361b";
  const barre = $("pAvance");
  barre.max = total;
  let echelle = 0, session, avant, cle, origine;
  const couleurs = Array.from({length:N},(_,i)=>PISTE.segments.some(g=>dansSegment(g,i)) ? "#e5aa28" :
    PISTE.PONT[i] ? "#c8a179" : PISTE.TUN[i] ? "#9098a8" : null);
  // Un seul ruban en mémoire, remplacé au changement d'échelle.
  const ruban=document.createElement("canvas");
  let largeur=0;
  const py = h => 82-68*(h-bas)/Math.max(1,haut-bas);
  function preparer(w){
    largeur=w;
    ruban.width=Math.ceil(612*(1+total/w))+2;
    ruban.height=86;
    const g=ruban.getContext("2d"), zones=[];
    g.beginPath();
    for(let j=0;j<=ruban.width;j++){
      const s=piste(j*w/612), i=Math.floor(s);
      const y=py(lerp(Y[i],Y[(i+1)%N],s-i));
      if(couleurs[i]) zones.push([j,y,couleurs[i]]);
      if(j)g.lineTo(j,y);else g.moveTo(j,y);
    }
    g.strokeStyle=encre;g.lineWidth=4;g.lineJoin="round";g.stroke();
    g.lineTo(ruban.width,85);g.lineTo(0,85);g.closePath();g.fillStyle="#98bf91";g.fill();
    for(const [u,v,col] of zones){g.fillStyle=col;g.fillRect(u,v+2,1,83-v);}
  }
  function profil(x, vue) {
    const w = [1000,2000,total][vue], a = vue===2 ? 0 : x;
    const px = d => 14+612*d/w;
    if(largeur!==w) preparer(w);
    const points = [];
    function point(s,couleur,r) {
      const d = (metresDe(s)-a+total)%total;
      for(let pos=d; pos<=w; pos+=total) points.push([px(pos),py(Y[idx(s)]),couleur,r]);
    }
    if (RIVAUX.t0!==null) for (const r of RIVAUX.liste) point(r.s,r.couleur,5);
    if (FANTOME.sG!=null) point(FANTOME.sG,"#cfe2ff",6);
    if (AMI.route && AMI.sA!=null && AMI.statut!=="parti") point(AMI.sA,"#286ecd",9);
    const joueur = px(x-a), y = py(Y[idx(S.s)]);
    const k = [vue,Math.round(a*1224/w),Math.round(joueur*2),y,...points].join("/");
    if (k===cle) return;
    cle=k;
    c.clearRect(0,0,640,114);
    c.strokeStyle="#bcae8c"; c.lineWidth=2; c.setLineDash([4,5]);
    c.beginPath();
    for(let i=1;i<4;i++){c.moveTo(px(i*w/4),4); c.lineTo(px(i*w/4),84);}
    c.stroke(); c.setLineDash([]);
    c.drawImage(ruban,Math.round(a*612/w),0,612,86,14,0,612,86);
    for(let d=total-a;d<w;d+=total){c.fillStyle=encre;c.fillRect(px(d)-1,7,2,78);}
    c.fillStyle=rouge; c.fillRect(joueur-2,3,4,82);
    points.push([joueur,y,rouge,10]);
    for(const [u,v,col,r] of points){
      c.beginPath(); c.arc(u,v,r,0,7); c.fillStyle=col; c.fill();
      c.strokeStyle=r===10?"#fff6da":encre; c.lineWidth=3; c.stroke();
    }
    c.fillStyle=encre; c.font="bold 22px Arial";
    for(let j=0;j<=2;j++){
      c.textAlign=["left","center","right"][j];
      c.fillText(vue===2 ? distance(j*w/2) : j ? "+"+distance(j*w/2) : "Ici",px(j*w/2),110);
    }
  }
  function details(voir){
    document.body.classList.toggle("details19",voir);
    $("pBilan").setAttribute("aria-expanded",String(voir));
    texte("pVoir",voir?"−":"＋");
  }
  function afficher() {
    const diag = DIAG && DIAG.course, x = metresDe(S.s);
    const depart = !diag && !S.lance && S.dist===0;
    if(session!==S.tours){
      details(false);
      session=S.tours; echelle=depart?2:0; avant=depart;
      origine=cumul(PARAMS.has("s") ? +PARAMS.get("s") : LONG-ELAN);
    }
    if(avant && !depart) echelle=0;
    avant=depart;
    const elan = !diag && !S.tour, reste = total-x;
    const ici = pente(S.s), t = Math.floor(S.t);
    texte("pVit",$("vVit").textContent.replace(".",","));
    texte("pPente",signe(ici));
    texte("pSuite","À 50 m　"+signe(pente(piste(x+50))));
    texte("pEffort",BT.difficulte<1 && ici>0 ? "Jambes "+signe(Math.round(ici*BT.difficulte)) : "");
    const coeur=$("vCoeur").textContent;
    texte("pCoeur",coeur);
    const ligne=$("pCoeur").parentElement;
    if(ligne.hidden!==(coeur==="--"))ligne.hidden=coeur==="--";
    if (PAYSAGES.simulation) { texte("pCad",S.auto ? PAYSAGES.watts : "—"); $("pCad").nextSibling.nodeValue=" W simulés"; } else // @paysages-pc
    texte("pCad",$("vCad").textContent);
    const zone = ({"#78E890":"ok","#F8A048":"bas"})[$("vCad").dataset.c] || "";
    if ($("pCad").dataset.zone!==zone) $("pCad").dataset.zone=zone;
    texte("pRap",$("hVitesses").hidden ? "" : "Rapport "+BT.braquet+"/"+BOITE.n);
    texte("pTemps",[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,"0")).join(":"));
    texte("pKm",decimal(S.dist/1000));
    texte("pUp",diag ? "—" : Math.max(0,Math.round(S.tour*gain[N]+cumul(S.s)-origine)));
    const infos=[];
    if(!$("hWatts").hidden) infos.push($("vWatts").textContent+" W");
    if(!$("hAlt").hidden) infos.push("Alt. "+$("vAlt").textContent+" m");
    if(document.body.classList.contains("details19"))texte("pAutres",infos.join("　"));
    const duo=!!window.__diag?.duoEtat?.().place;
    if ($("pAutres").hidden===!!infos.length) $("pAutres").hidden=!infos.length;
    if ($("pDuo").hidden===duo) $("pDuo").hidden=!duo;
    texte("pPortee",["PROFIL · 1 KM","PROFIL · 2 KM","TOUR COMPLET"][echelle]);
    texte("pReste",elan ? "Départ dans "+distance(reste) : distance(reste)+" avant la ligne");
    if($("pAmi").hidden===AMI.route) $("pAmi").hidden=!AMI.route;
    if(AMI.route){ texte("pAmiNom",nomAmi()); texte("pAmiEcart",texteEcartAmi()); }
    const v=elan?0:Math.floor(x);
    if(barre.value!==v) barre.value=v;
    profil(x,echelle);
  }
  $("pGraph").addEventListener("click",()=>{echelle=(echelle+1)%3; afficher();});
  $("pBilan").addEventListener("click",()=>{details(!document.body.classList.contains("details19"));afficher();});
  $("pBilan").addEventListener("keydown",e=>{if(e.code==="Space")e.stopPropagation();});
  $("pGraph").addEventListener("keydown",e=>{if(e.code==="Space") e.stopPropagation();});
  return afficher;
}

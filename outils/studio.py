"""Le studio photo : n'importe quelle tenue et n'importe quel vélo, avec les vraies matières du jeu, de près ou de dos à la distance de la course.

    from studio import studio
    with studio() as st:
        st.photo("cadres.webp", velo={"cadre": "vtt"}, corps={}, vue="trois-quarts")      # une photo (vues : VUES, plus bas)
        st.page.evaluate("...")                                                           # le jeu, à la main

`corps` et `velo` : ce qui change par rapport à la tenue de base (velo.couleurs aussi). La vue « dos » est celle de la caméra du jeu (6 m derrière, image de
1920 x 1080, sans adoucir), recadrée sur le cycliste : ce que voit Kiki, au point près. `rot` tourne le cycliste (degrés) sans bouger le soleil. Les autres sont adoucies, comme au vestiaire."""
import base64, contextlib, json, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from essai import ouvrir

# angle autour du vélo (degrés ; 0 : de face, 90 : côté gauche, 180 : de dos, 270 : côté chaîne), hauteur de l'oeil, point visé, distance, champ
VUES = {
    "chaine": dict(a=270, h=.85, c=[0, .8, 0], d=9.4, f=12.5), "gauche": dict(a=90, h=.85, c=[0, .8, 0], d=9.4, f=12.5),
    "trois-quarts": dict(a=235, h=1.3, c=[0, .8, 0], d=7, f=16), "avant": dict(a=315, h=1.2, c=[0, .8, 0], d=7, f=16), "face": dict(a=0, h=1.1, c=[0, .8, 0], d=8, f=15),
    "arriere": dict(a=180, h=1.3, c=[0, .8, 0], d=8, f=15), "poste": dict(a=205, h=1.75, c=[0, .98, .42], d=2.2, f=24), "poste-avant": dict(a=325, h=1.5, c=[0, .92, .45], d=2.4, f=24),
    "velo": dict(a=270, h=.75, c=[0, .52, 0], d=9.4, f=11.2), "velo-34": dict(a=238, h=1.2, c=[0, .52, .02], d=6, f=16), "velo-avant": dict(a=318, h=1.1, c=[0, .54, 0], d=6, f=15.5),
    "selle": dict(a=232, h=1.35, c=[0, .93, -.2], d=2.2, f=20), "roue": dict(a=270, h=.5, c=[0, .34, -.41], d=5, f=10), "tete": dict(a=235, h=1.75, c=[0, 1.45, .32], d=3.4, f=11), "tete-dos": dict(a=180, h=1.75, c=[0, 1.42, .25], d=3.4, f=11),
}
JS = r"""() => {
  const R = {}, copie = o => JSON.parse(JSON.stringify(o));
  const moteur = doux => { if (R[doux]) return R[doux]; const cv = document.createElement("canvas"), r = new THREE.WebGLRenderer({canvas: cv, antialias: doux, preserveDrawingBuffer: true, alpha: true}); r.setPixelRatio(1); r.setClearColor(0, 0); return R[doux] = r; };
  const sol = new THREE.Group(), plat = (l, L, x, y, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, L).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: c})); m.position.set(x, y, 0); sol.add(m); return m; };
  plat(400, 400, 0, -.012, "#7FA457"); plat(6.2, 400, 1.3, -.006, "#5C5A66"); for (let k = -8; k < 14; k++) { const t = plat(.12, 3, 1.5, -.002, "#DCD8CE"); t.position.z = k * 8 + 3; }
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(.5, 40).rotateX(-Math.PI / 2).scale(.55, 1, 1.9), new THREE.MeshBasicMaterial({color: 0x1B2440, transparent: true, opacity: .3, depthWrite: false})); ombre.position.y = .002;
  window.__studio = {
    async equiper(corps, velo, fin) { const B = equipementPuys(false), c = Object.assign(copie(B.corps), corps), v = Object.assign(copie(B.velo), velo, {couleurs: Object.assign({}, B.velo.couleurs, velo.couleurs)});
      const e = await Coureur.equipage({velo: VeloPop.fabriquer(v, undefined, fin)}); Figurine.habiller(e, c, fin); eclairerCoureur(e); e.gestesAuto = false; e.prochainRegard = 1e9; return e; },
    /* o : {corps, velo, fin (2 : tout en plus fin, comme au vestiaire), vue: {a, h, c, d, f} ou "dos", w, h, pose, seul (le vélo sans son cycliste), fond} */
    async photo(o) {
      const e = o.e || await this.equiper(o.corps || {}, o.velo || {}, o.fin), sc = new THREE.Scene(); sc.add(e.groupe); e.groupe.rotation.y = (o.rot || 0) * Math.PI / 180; e.groupe.updateMatrixWorld(true); const dos = o.vue === "dos", r = moteur(!dos), W = dos ? 1920 : o.w * 2, H = dos ? 1080 : o.h * 2;
      const p = Object.assign({cadence: 80, vitesse: 2, pente: 0, effort: .35, virage: 0, danse: false, vent: 0}, o.pose); e.angle = o.tour == null ? 1.9 : o.tour; for (let k = 0; k < (o.images || 45); k++) { const a = e.angle; e.poser(1 / 30, p); if (!o.libre) e.angle = a; } e.poser(0, p);
      if (o.seul) e.coureur.visible = false;
      const cam = new THREE.PerspectiveCamera(20, W / H, .05, 300), t = IMAGE.taille.value.clone(); IMAGE.taille.value.set(W, H);
      if (dos) { const u = o.u == null ? .35 : o.u; cam.fov = 54 + u * 14; cam.position.set(o.lat || 0, 2.75 + u * .35, -(4.4 + u * 3.1)); cam.lookAt(0, -.25, 7); cam.rotateX(.055); }
      else { const v = o.vue, a = v.a * Math.PI / 180; cam.fov = v.f; cam.position.set(v.c[0] + Math.sin(a) * v.d, v.h, v.c[2] + Math.cos(a) * v.d); cam.lookAt(...v.c); }
      cam.updateProjectionMatrix(); cam.updateMatrixWorld(); if (dos || o.sol) sc.add(sol); ombre.rotation.y = e.groupe.rotation.y; if (o.ombre !== false) sc.add(ombre);
      r.setSize(W, H, false); r.setClearColor(dos || o.sol ? "#A9CBD6" : o.fond || "#A9CBD6", o.fond === "" ? 0 : 1); r.render(sc, cam); IMAGE.taille.value.copy(t);
      const cv = document.createElement("canvas"), x = cv.getContext("2d");
      if (dos) { const m = new THREE.Vector3(0, .86, 0).project(cam), cx = (m.x * .5 + .5) * W, cy = (-m.y * .5 + .5) * H, k = o.zoom || 1; cv.width = o.w * k; cv.height = o.h * k; x.imageSmoothingEnabled = false; x.drawImage(r.domElement, Math.round(cx - o.w / 2), Math.round(cy - o.h / 2), o.w, o.h, 0, 0, o.w * k, o.h * k); }
      else { cv.width = o.w; cv.height = o.h; x.imageSmoothingQuality = "high"; x.drawImage(r.domElement, 0, 0, o.w, o.h); }
      e.groupe.parent.remove(e.groupe); if (o.seul) e.coureur.visible = true; if (!o.e) libererApercuBulle(e);
      return cv.toDataURL("image/webp", o.q || .9); }};
}"""


class Studio:
    def __init__(self, page):
        self.page = page
        page.evaluate(JS)

    def photo(self, fichier=None, vue="trois-quarts", w=520, h=520, **o):
        o.update(vue=VUES.get(vue, vue) if isinstance(vue, str) else vue, w=w, h=h)
        d = base64.b64decode(self.page.evaluate("o => __studio.photo(o)", o).split(",")[1])
        if fichier:
            Path(fichier).write_bytes(d)
        return d


@contextlib.contextmanager
def studio(adresse="leger=1&diag=1&morceaux=0", **k):
    with ouvrir(adresse, **k) as (p, s):
        yield Studio(p)
        assert not p.evaluate("__erreurs.length"), p.evaluate("__erreurs")

/* une touffe d'herbe ne surgit pas avec tout son carreau : elle pousse, sur les vingt derniers mètres avant sa portée (Kiki, 28/12 : « la végétation, on la voit apparaître » ; comme GRANDIR au petit col, col.js).
   62 : la portée des touffes, dite par l'atelier (voie_plantes.py, deposer) */
{ const m = MATIERES.touffes, avant = "void main() { vec3 r = normalize("; if (!m.vertexShader.includes(avant)) throw "l'herbe ne pousse plus : son texte a changé (matieres.js)";
  m.vertexShader = "#define OEIL cameraPosition\n" + m.vertexShader.replace(avant, "void main() { float pousse = clamp((62. - distance(position, OEIL)) * .05, 0., 1.); vec3 r = normalize(").replace(/\baS\.([xy])\b/g, "(aS.$1 * pousse)"); }

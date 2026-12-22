/* ============ l'air : la brume du fond de la vallée (fin d'après-midi, beau temps) ============ */
function poserAir() {   // à refaire seulement quand la vue change de portée (VISION.b1)
  const U = COMMUNS, b1 = VISION.b1, b0 = b1 * .3, [r, v, b] = GA.brume;
  U.uTeinte.value.set(1, 1, 1); U.uSombre.value = 1; U.uNuit.value = 0; U.uPluie.value = 0; U.uNeige.value = 0; U.uLK.value = GA.lueur;
  U.uBrume.value.set(r, v, b); U.uB0.value = b0; U.uB1.value = b1; scene.fog.near = b0; scene.fog.far = b1; scene.fog.color.setRGB(r, v, b);
}

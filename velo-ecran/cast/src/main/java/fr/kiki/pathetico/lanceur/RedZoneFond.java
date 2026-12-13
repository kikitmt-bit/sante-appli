package fr.kiki.pathetico.lanceur;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;

/* (13/12, Kiki) Le fond noir de la Red Zone : Kodi ne sait pas se mettre en petite fenêtre, alors le lanceur le met en écran partagé (à gauche)
   avec cette activité vide (à droite), puis redimensionne Kodi au centre en haut (RedZone.ranger). Sans elle, le Menu perso (l'accueil)
   reprendrait tout l'écran et Android replierait Kodi sur le bord. La page Red Zone, posée par-dessus tout l'écran, la cache. */
public class RedZoneFond extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        View v = new View(this); v.setBackgroundColor(0xff05060c); setContentView(v);
    }
    @Override public void onBackPressed() {}   // la touche retour ne fait rien : « ■ Fin » termine
}

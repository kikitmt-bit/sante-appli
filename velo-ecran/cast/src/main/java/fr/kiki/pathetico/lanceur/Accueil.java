package fr.kiki.pathetico.lanceur;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.Toast;

public class Accueil extends Activity {
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout choix = new LinearLayout(this);
        choix.setGravity(Gravity.CENTER);
        choix.setBackgroundColor(Color.rgb(34, 49, 90));
        bouton(choix, "Menu perso", new Intent(this, Lanceur.class));
        bouton(choix, "iConsole+", new Intent(Intent.ACTION_MAIN).setClassName(
                "com.iconsole.tft", "com.iconsole.tft.bike.ui.main.BikeActivity"));
        setContentView(choix);
    }

    private void bouton(LinearLayout choix, String nom, Intent destination) {
        Button bouton = new Button(this);
        bouton.setText(nom);
        bouton.setAllCaps(false);
        bouton.setTextSize(28);
        int unite = Math.round(getResources().getDisplayMetrics().density * 8);
        LinearLayout.LayoutParams taille = new LinearLayout.LayoutParams(28 * unite, 15 * unite);
        taille.setMargins(unite, unite, unite, unite);
        choix.addView(bouton, taille);
        bouton.setOnClickListener(v -> {
            try { startActivity(destination.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
            catch (ActivityNotFoundException e) { Toast.makeText(this, nom + " indisponible", Toast.LENGTH_SHORT).show(); }
        });
    }
}

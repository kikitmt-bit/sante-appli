package fr.kiki.pathetico.lanceur;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.widget.Toast;

/** Touché depuis l'icône télé de la page FTMS : ouvre Pathetico dans Chrome (le seul navigateur qui sait faire du Bluetooth), puis s'efface. */
public class Lanceur extends Activity {
    static final String ADRESSE = "https://pathetico.pages.dev/?machine=velo";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(ADRESSE)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            startActivity(new Intent(i).setPackage("com.android.chrome"));
        } catch (Exception e) {
            try { startActivity(i); } catch (Exception e2) { Toast.makeText(this, "Pas de navigateur pour ouvrir Pathetico.", Toast.LENGTH_LONG).show(); }
        }
        finish();
    }
}

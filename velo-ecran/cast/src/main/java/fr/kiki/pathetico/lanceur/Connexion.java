package fr.kiki.pathetico.lanceur;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/* (15/12) se reconnecter à Pathetico (code par mail, une fois par mois environ) pour revoir ses sorties sur l'accueil : la page d'Access, puis on
   revient tout seul au Menu perso dès que Pathetico répond. */
public class Connexion extends Activity {
    private WebView page;
    @SuppressLint("SetJavaScriptEnabled")
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        page = new WebView(this);
        page.getSettings().setJavaScriptEnabled(true); page.getSettings().setDomStorageEnabled(true);
        page.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                if (!"pathetico.pages.dev".equals(Uri.parse(String.valueOf(url)).getHost())) return;
                android.webkit.CookieManager.getInstance().flush(); Reseau.garderPorte(Connexion.this); finish();
            }
        });
        setContentView(page);
        page.loadUrl(Reseau.SITE + "api/velo");
    }
    @Override protected void onDestroy() { if (page != null) page.destroy(); page = null; super.onDestroy(); }
}

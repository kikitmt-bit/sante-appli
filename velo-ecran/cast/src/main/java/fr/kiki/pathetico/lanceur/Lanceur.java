package fr.kiki.pathetico.lanceur;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;
import androidx.browser.trusted.TrustedWebActivityDisplayMode;
import androidx.browser.trusted.TrustedWebActivityIntentBuilder;

/* Le Menu perso : l'accueil de l'écran du vélo. (15/12, Kiki, refait d'après son croquis) À gauche ses sorties (PanneauSorties), à droite les
   tuiles, rangées par assets/menu.json (Disposition : modifiable à distance). Le reste est derrière le ⚙. En rouge, en bas, seulement les problèmes.
   Le critère : toute la mémoire pour le jeu. Rien que des vues Android ordinaires, jamais de page web ici, et le Menu perso se ferme tout seul
   quand un jeu est à l'écran (seFermer) ; Android le rouvre au retour. */
public class Lanceur extends Activity {
    static final String PATHETICO = "https://pathetico.pages.dev/?machine=velo&cable=1";   // (1/12, étape 2) cable=1 : le jeu écoute le câble (jeu/cable.js)

    private static final String CHROME = "com.android.chrome";
    private CustomTabsServiceConnection chromeConnection;
    TextView message;
    private final Runnable effacer = () -> message.setText("");
    private TextView date;
    private PanneauSorties sorties;
    private LinearLayout colonne;   // les tuiles
    private Disposition disposition;

    /* les rangées de tuiles, d'après la disposition (menu.json) */
    private void ranger() {
        disposition = Disposition.charger(this); nba = null;
        colonne.removeAllViews();
        for (Disposition.Rangee r : disposition.rangees) {
            TextView t = new TextView(this); t.setText(r.titre); t.setTextSize(14); t.setTextColor(PanneauSorties.GRIS); t.setIncludeFontPadding(false);
            t.setPadding(dp(4), colonne.getChildCount() == 0 ? dp(2) : dp(12), 0, dp(5)); colonne.addView(t);
            LinearLayout l = new LinearLayout(this); colonne.addView(l, new LinearLayout.LayoutParams(-1, dp(r.haut)));
            for (Disposition.Tuile x : r.tuiles) {
                Button b = tuile(l, x);
                if ("nba".equals(x.action)) { nba = b; panneauNba(); }
            }
        }
        majNba();
    }
    private Button tuile(LinearLayout ligne, Disposition.Tuile t) {
        Button b = bouton(t.nom, t.texte, t.couleur);
        int id = t.icone.isEmpty() ? 0 : getResources().getIdentifier("ic_" + t.icone, "drawable", getPackageName());
        if (id != 0) {
            android.graphics.drawable.Drawable d = getDrawable(id); int n = Math.round(getResources().getDisplayMetrics().density * (t.texte + 7)); d.setBounds(0, 0, n, n);
            b.setCompoundDrawables(d, null, null, null); b.setCompoundDrawablePadding(dp(9));
        }
        b.setGravity(Gravity.CENTER_VERTICAL | Gravity.LEFT); b.setPadding(dp(13), 0, dp(6), 0);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -1, t.poids); p.leftMargin = ligne.getChildCount() == 0 ? 0 : dp(8); ligne.addView(b, p);
        b.setOnClickListener(v -> lancer(t)); return b;
    }
    private Button bouton(String nom, float taille, int couleur) {
        Button b = new Button(this); b.setText(nom); b.setAllCaps(false); b.setTextSize(taille); b.setTextColor(Color.WHITE);
        b.setMinWidth(0); b.setMinimumWidth(0); b.setMinHeight(0); b.setMinimumHeight(0); b.setStateListAnimator(null);
        android.graphics.drawable.GradientDrawable fond = new android.graphics.drawable.GradientDrawable(); fond.setColor(couleur); fond.setCornerRadius(dp(12));
        b.setBackground(new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(0x55ffffff), fond, null));
        return b;
    }
    private void lancer(Disposition.Tuile t) {
        switch (t.action) {
            case "page": jeu(t.id, t.adresse); break;
            case "pathetico": jeuPleinEcran(); break;
            case "nba":
                if (NbaNuit.actif) { resumeNba(null); break; }
                boolean ouvrir = choixNba.getVisibility() != View.VISIBLE; choixNba.setVisibility(ouvrir ? View.VISIBLE : View.GONE); if (ouvrir) lireNba(); break;
            case "redzone": redZone(null); break;
            case "video": video(t.paquet, t.nom); break;
            case "pc": streamer(); break;
            case "applis": choisirVideo(); break;
            case "anciennes": historique(); break;
            case "origine": menuOrigine(); break;
            default: message.setText("Cette tuile demande une mise à jour du Menu perso.");
        }
    }
    private void reglages() {
        final java.util.List<Disposition.Tuile> l = disposition.reglages;
        String[] noms = new String[l.size() + 1]; for (int i = 0; i < l.size(); i++) noms[i] = l.get(i).nom;
        noms[l.size()] = "Se reconnecter à Pathetico";
        new android.app.AlertDialog.Builder(this).setTitle("Réglages")
            .setItems(noms, (d, n) -> { if (n < l.size()) lancer(l.get(n)); else startActivity(new Intent(this, Connexion.class)); })
            .setNegativeButton("Fermer", null).show();
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b != null) { lecteur = b.getParcelable("lecteur"); exportId = b.getLong("export"); }
        LinearLayout tout = new LinearLayout(this);
        tout.setOrientation(LinearLayout.VERTICAL);
        tout.setBackgroundColor(0xff101a22);
        tout.setPadding(dp(18), dp(8), dp(18), dp(12));
        LinearLayout haut = new LinearLayout(this); haut.setGravity(Gravity.CENTER_VERTICAL); tout.addView(haut, new LinearLayout.LayoutParams(-1, dp(44)));
        android.widget.TextClock heure = new android.widget.TextClock(this); heure.setFormat24Hour("HH:mm"); heure.setFormat12Hour("HH:mm");
        heure.setTextSize(26); heure.setTextColor(Color.WHITE); heure.setTypeface(android.graphics.Typeface.DEFAULT_BOLD); haut.addView(heure);
        date = new TextView(this); date.setTextSize(17); date.setTextColor(PanneauSorties.GRIS); date.setPadding(dp(14), dp(3), 0, 0); haut.addView(date, new LinearLayout.LayoutParams(0, -2, 1));
        android.widget.ImageButton roue = new android.widget.ImageButton(this); roue.setImageResource(R.drawable.ic_reglages); roue.setBackground(null);
        roue.setContentDescription("Réglages"); roue.setImageAlpha(190); roue.setOnClickListener(v -> reglages()); haut.addView(roue, new LinearLayout.LayoutParams(dp(56), dp(44)));
        LinearLayout milieu = new LinearLayout(this); tout.addView(milieu, new LinearLayout.LayoutParams(-1, 0, 1));
        sorties = new PanneauSorties(this); milieu.addView(sorties, new LinearLayout.LayoutParams(0, -1, 1));
        colonne = new LinearLayout(this); colonne.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams pc = new LinearLayout.LayoutParams(0, -1, 1.15f); pc.leftMargin = dp(14); milieu.addView(colonne, pc);
        message = new TextView(this);
        message.setTextSize(17);
        message.setTextColor(Color.rgb(0xF8, 0x9F, 0x90));
        message.setGravity(Gravity.CENTER);
        message.setPadding(0, dp(8), 0, 0); message.setVisibility(View.GONE);
        message.addTextChangedListener(new android.text.TextWatcher() {   // le message n'est là que s'il a quelque chose à dire, 15 s
            public void beforeTextChanged(CharSequence s, int a, int n, int c) {}
            public void onTextChanged(CharSequence s, int a, int n, int c) {}
            public void afterTextChanged(android.text.Editable s) {
                message.setVisibility(s.length() == 0 ? View.GONE : View.VISIBLE);
                message.removeCallbacks(effacer); if (s.length() > 0) message.postDelayed(effacer, 15000);
            }
        });
        tout.addView(message);
        setContentView(tout);
        ranger();
        cable();
        // (17/12, Kiki : « Menu perso » depuis Bulle relançait Twitch) Android ferme le menu pour faire de la place au jeu ; au lien « Menu
        // perso », il le recrée avec l'ordre qui avait ouvert sa tâche (pathetico-velo://serie… de la tuile Twitch), sans rien de sauvé, puis
        // lui donne le vrai ordre 30 ms plus tard (onNewIntent). L'ordre du démarrage attend donc un peu : un ordre plus récent l'annule ;
        // rouvert depuis les applis récentes, jamais rejoué. Vu sur le vélo par le journal (onCreate puis onNewIntent).
        final Intent auDemarrage = getIntent();
        if (b == null && (auDemarrage.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0)
            new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(() -> { if (!ordreRecu && !isFinishing()) retourVideo(auDemarrage); }, 500);
    }

    /* (1/12, étape 2 du plan du vélo) le câble pour le jeu : le programme libcable.so de l'appli d'essai (fr.kiki.pathetico.velo), en
       administrateur ; il lit les tours de pédale qu'iConsole+ reçoit du vélo et les sert au jeu (http://127.0.0.1:8781/flux) : le jeu
       voit l'arrêt du pédalage en ~1 s au lieu de 4. Lancé à chaque ouverture ; s'il tourne déjà, il ne fait rien. */
    void cable() {
        new Thread(new Runnable() { public void run() {
            String r = "";
            try {
                Process q = Runtime.getRuntime().exec(new String[]{"su", "0", "sh", "-c",
                    "for f in /data/app/fr.kiki.pathetico.velo*/lib/arm/libcable.so /data/app/*/fr.kiki.pathetico.velo*/lib/arm/libcable.so; do "
                    + "[ -f \"$f\" ] && { chmod 755 \"$f\"; \"$f\"; exit; }; done; echo introuvable"});
                java.io.BufferedReader b = new java.io.BufferedReader(new java.io.InputStreamReader(q.getInputStream()));
                String x; while ((x = b.readLine()) != null) r += x;
                b.close(); q.waitFor();
            } catch (Exception e) { r = "impossible"; }
            if (r.contains("lancé") || r.contains("déjà")) return;   // (15/12, Kiki) rien à dire quand tout va bien
            final String m = "Câble du vélo : " + r + ". Éteins puis rallume l'écran du vélo, ou dis-le à Claude.";
            runOnUiThread(new Runnable() { public void run() { message.setText(m); } });
        } }, "cable").start();
    }

    private Intent lecteur;
    private long exportId;

    private void choisirVideo() {
        new android.app.AlertDialog.Builder(this).setTitle("Vélo + vidéo")
            .setItems(new String[]{"Kodi", "Autre application installée"}, (dlg, i) -> {
                if (i == 0) {
                    Intent kodi = getPackageManager().getLaunchIntentForPackage("org.xbmc.kodi");
                    if (kodi == null) { message.setText("Installe Kodi sur la console pour le lancer."); return; }
                    ouvrirVideo(kodi, "Kodi");
                } else {
                    java.util.TreeMap<String, Intent> choix = new java.util.TreeMap<>(String.CASE_INSENSITIVE_ORDER);
                    for (String cat : new String[]{Intent.CATEGORY_LAUNCHER, Intent.CATEGORY_LEANBACK_LAUNCHER}) {
                        Intent recherche = new Intent(Intent.ACTION_MAIN).addCategory(cat);
                        for (android.content.pm.ResolveInfo app : getPackageManager().queryIntentActivities(recherche, 0)) {
                            String pkg = app.activityInfo.packageName;
                            if (!pkg.equals(getPackageName())) choix.put(app.loadLabel(getPackageManager()) + " · " + pkg,
                                new Intent(recherche).setClassName(pkg, app.activityInfo.name));
                        }
                    }
                    String[] noms = choix.keySet().toArray(new String[0]);
                    new android.app.AlertDialog.Builder(this).setTitle("Choisir un lecteur").setItems(noms,
                        (d, n) -> ouvrirVideo(choix.get(noms[n]), noms[n].split(" · ")[0])).show();
                }
            }).show();
    }

    private String lecteurNom = "";
    private void ouvrirVideo(Intent i, String nom) {
        lecteurNom = nom;
        if (RedZone.actif) { message.setText("Termine d'abord la Red Zone : tuile Red Zone, puis « ■ Fin »."); return; }
        if (NbaNuit.actif) { message.setText("Termine d'abord le résumé NBA : tuile Résumé NBA, puis « ■ Fin »."); return; }
        if (android.os.Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            lecteur = i;
            try { startActivityForResult(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + getPackageName())), 81); }
            catch (ActivityNotFoundException e) { message.setText("Autorise Menu perso à apparaître par-dessus les autres applications dans les réglages Android."); }
            return;
        }
        // (15/12, Kiki) plus de question au départ : toujours en Normal, + et − du guidon rendent plus dur ou plus doux. Sans pédaler, le bandeau
        // s'efface et rien n'est enregistré. Une séance en cours : on change seulement de lecteur.
        serieDemandee = android.os.SystemClock.elapsedRealtime();
        lancerSerie(Serie.actif ? null : "normal", null, nom);
        lancerLecteur(i);
    }
    /* (9/12, Kiki) vélo + série : le bandeau du haut (Serie.java) ; l'effort est choisi une fois au lancement, la résistance suit toute seule.
       L'ancienne pastille (Bandeau.java, réglage à la main) n'est plus lancée ; ses séances restent dans l'historique. */
    private long serieDemandee;   // le menu repasse un instant devant après un lien : il ne recache pas ce qu'on vient de montrer
    private void lancerSerie(String effort, String essai, String nom) {
        stopService(new Intent(this, Bandeau.class));   // un seul pilote du câble à la fois
        stopService(new Intent(this, RetourMenu.class));   // le ■ prend sa place
        Intent s = new Intent(this, Serie.class).putExtra(Serie.ACTION, Serie.MONTRER);
        if (effort != null) s.putExtra(Serie.EFFORT, effort);
        if (nom != null) s.putExtra(Serie.LECTEUR, nom);
        if (essai != null) s.putExtra("adresse", essai);
        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(s); else startService(s);
    }
    private void lancerLecteur(Intent i) {
        try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (ActivityNotFoundException e) { message.setText("Ce lecteur est indisponible."); }
    }

    private void historique() {
        try (Seances db = new Seances(this);
             android.database.Cursor c = db.getReadableDatabase().rawQuery("SELECT id,debut,duree,metres,fin,ticket,envoyee FROM sorties ORDER BY id DESC", null)) {
            java.util.ArrayList<String> noms = new java.util.ArrayList<>();
            java.util.ArrayList<Long> ids = new java.util.ArrayList<>();
            while (c.moveToNext()) {
                ids.add(c.getLong(0));
                noms.add(android.text.format.DateFormat.format("dd/MM HH:mm", c.getLong(1)) + "   " +
                    Seances.duree(c.getLong(2)) + String.format(java.util.Locale.FRANCE, "   %.2f km", c.getDouble(3)/1000) +
                    (c.isNull(4) ? " · en cours" : c.isNull(5) || c.getDouble(3)<=0 ? " · locale" : c.getInt(6)==1 ? " · envoyée" : " · à envoyer"));
            }
            android.app.AlertDialog.Builder d = new android.app.AlertDialog.Builder(this).setTitle("Séances vélo + vidéo");
            if (ids.isEmpty()) d.setMessage("Tes séances enregistrées apparaîtront ici.");
            else d.setItems(noms.toArray(new String[0]), (dlg, n) -> {
                exportId = ids.get(n);
                Intent fichier = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("text/csv").putExtra(Intent.EXTRA_TITLE, "velo-video-" + exportId + ".csv");
                try { startActivityForResult(fichier, 82); }
                catch (ActivityNotFoundException e) { message.setText("Aucun sélecteur de fichiers disponible sur la console."); }
            });
            if (db.transfert(false)!=null) d.setNeutralButton("Envoyer à Pathetico",(dlg,n)->transmettreVideo(false));
            d.setNegativeButton("Fermer", null).show();
        }
    }

    @Override protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b); b.putParcelable("lecteur", lecteur); b.putLong("export", exportId);
    }

    @Override protected void onActivityResult(int req, int result, Intent data) {
        super.onActivityResult(req, result, data);
        if (req == 81 && lecteur != null) {
            Intent i = lecteur; lecteur = null;
            if (android.provider.Settings.canDrawOverlays(this)) ouvrirVideo(i, lecteurNom);
            else message.setText("Le mode vidéo nécessite l’autorisation du bandeau.");
        }
        if (req == 82 && result == RESULT_OK && data != null && data.getData() != null) {
            try (Seances db = new Seances(this); java.io.OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                db.exporter(exportId, out); message.setText("Séance exportée.");
            } catch (Exception e) { message.setText("Export impossible. La séance reste sur le vélo."); }
        }
    }

    void lancer(String paquet, String nom) {
        Intent i = getPackageManager().getLaunchIntentForPackage(paquet);
        if (i == null) { message.setText("« " + nom + " » n'est pas encore installé sur l'écran du vélo."); return; }
        startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /* (7/12, Kiki) le mode vélo : tant qu'on est dans le Menu perso, les applis du menu d'origine (et Play Store, l'assistant d'installation,
       le vieux navigateur) sont désactivées : ~200 Mo de mémoire rendus au jeu (l'écran n'a que 1,8 Go). « Menu d'origine » les rallume avant
       d'ouvrir iConsole+ ; elles sont recoupées au retour dans le Menu perso. Jamais effacées : « pm enable <paquet> » les remet.
       Spotify, Kodi, SmartTube, Stremio, S0undTV, Moonlight, Chrome et iConsole+ ne sont jamais touchés. */
    static final String[] COUPEES = {"com.android.vending", "com.google.android.setupwizard", "com.google.android.partnersetup", "com.android.browser",
        "com.netflix.mediaclient", "com.twitter.android", "com.kinomap.training.embedded", "com.boqun.appstore",
        "com.google.android.youtube", "com.instagram.android", "com.facebook.katana", "com.amazon.avod.thirdpartyclient",
        // (15/12) clavier Google (le vélo tape avec celui d'Android), voix de synthèse, bien-être numérique, restauration : jamais utilisés ici
        "com.google.android.inputmethod.latin", "com.google.android.tts", "com.google.android.apps.wellbeing", "com.google.android.apps.restore"};
    private static final java.util.concurrent.atomic.AtomicBoolean modeEnCours = new java.util.concurrent.atomic.AtomicBoolean();

    @Override protected void onResume() {
        super.onResume(); fermerCache = false; message.removeCallbacks(fermeture);
        modeVelo(true, null); majNba(); arreterVent();
        date.setText(new java.text.SimpleDateFormat("EEEE d MMMM", java.util.Locale.FRANCE).format(new java.util.Date()));
        sorties.relire();
        new Thread(() -> { if (Disposition.relire(this)) runOnUiThread(this::ranger); }, "disposition").start();
        if (android.os.SystemClock.elapsedRealtime() - serieDemandee > 3000) stopService(new Intent(this, RetourMenu.class));   // revenu au menu : « ⌂ Menu » n'a plus rien à faire là
        if (Serie.actif && android.os.SystemClock.elapsedRealtime() - serieDemandee > 3000) startService(new Intent(this, Serie.class).putExtra(Serie.ACTION, Serie.CACHER));   // la séance continue
        if (RedZone.actif && android.os.SystemClock.elapsedRealtime() - redZoneDemandee > 15000) startService(new Intent(this, RedZone.class).putExtra(RedZone.ACTION, RedZone.CACHER));   // le menu devant : la Red Zone se cache (la séance continue)
    }

    /* (23/12, Kiki : « je suis revenu au menu, le ventilateur souffle encore ») le menu devant : arrêt forcé du ventilateur, vérifié par le programme
       du câble (vent.h). S'il ne tourne pas encore (démarrage de l'écran), il s'en charge lui-même en démarrant. */
    private void arreterVent() {
        new Thread(() -> {
            java.net.HttpURLConnection c = null;
            try {
                c = (java.net.HttpURLConnection) new java.net.URL("http://127.0.0.1:8781/vent/arret").openConnection();
                c.setConnectTimeout(1500); c.setReadTimeout(1500); c.setRequestMethod("POST");
                c.setRequestProperty("Origin", "https://pathetico.pages.dev");
                c.setDoOutput(true); c.setFixedLengthStreamingMode(0); c.getOutputStream().close(); c.getResponseCode();
            } catch (Exception e) { /* pas de câble : rien à arrêter par ici */ }
            finally { if (c != null) c.disconnect(); }
        }, "vent").start();
    }

    /* (15/12, Kiki) la tuile NBA s'ouvre sur quatre choix : le résumé de la nuit et NBA Extra du jour, puis ceux de la veille. Le résumé
       (NbaNuit) est prêt quand Nocturne a fini d'analyser la vidéo (souvent en cours de matinée), NBA Extra dès que Nocturne a trouvé
       l'émission sur YouTube (vers 15 h) ; ce qui n'est pas encore là est grisé. NBA Extra n'a pas d'analyse : il se regarde comme une vidéo
       (SmartTube en grand, le bandeau de vélo en haut), noté « NBA Extra ». Pendant un résumé, la tuile le ramène devant. */
    private static final String VIDEOS_NBA = "https://raw.githubusercontent.com/kikitmt-bit/bada-bing-nba/data/v2/videos.json";
    private static final String[] NBA_NOMS = {"Résumé de la nuit", "NBA Extra", "Nuit d'avant", "NBA Extra d'avant"};
    private Button nba;
    private LinearLayout choixNba;
    private final Button[] nbaChoix = new Button[4];
    private long nbaLu;
    private String nbaCle = "";
    private void majNba() {
        if (nba == null) return;
        nba.setText(NbaNuit.actif ? "Reprendre le résumé" : disposition.tuiles.get("nba") == null ? "NBA" : disposition.tuiles.get("nba").nom);
        if (NbaNuit.actif) choixNba.setVisibility(View.GONE); else if (choixNba.getVisibility() == View.VISIBLE) lireNba();
    }
    private void panneauNba() {
        choixNba = new LinearLayout(this); choixNba.setOrientation(LinearLayout.VERTICAL); choixNba.setVisibility(View.GONE); colonne.addView(choixNba, new LinearLayout.LayoutParams(-1, -2));
        for (int i = 0; i < 4; i += 2) {
            LinearLayout l = new LinearLayout(this); LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(54)); p.topMargin = dp(8); choixNba.addView(l, p);
            for (int k = i; k < i + 2; k++) {
                Button b = nbaChoix[k] = bouton("", 15, 0xff1d3d73); b.setGravity(Gravity.CENTER_VERTICAL | Gravity.LEFT); b.setPadding(dp(13), 0, dp(6), 0);
                LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(0, -1, 1); q.leftMargin = k > i ? dp(8) : 0; l.addView(b, q);
            }
        }
        nbaLu = 0;
    }
    private void choixNba(int k, String sous, Runnable action) {
        String nom = NBA_NOMS[k]; android.text.SpannableString t = new android.text.SpannableString(nom + "\n" + sous);
        t.setSpan(new android.text.style.RelativeSizeSpan(.85f), nom.length(), t.length(), 0); t.setSpan(new android.text.style.ForegroundColorSpan(0xffc9d8f2), nom.length(), t.length(), 0);
        Button b = nbaChoix[k]; b.setText(t); b.setEnabled(action != null); b.setAlpha(action != null ? 1f : .45f);
        b.setOnClickListener(action == null ? null : v -> { choixNba.setVisibility(View.GONE); action.run(); });
    }
    private void lireNba() {
        final java.time.format.DateTimeFormatter f = java.time.format.DateTimeFormatter.BASIC_ISO_DATE;
        final String[] cles = {NbaNuit.cleNuit(), java.time.LocalDate.parse(NbaNuit.cleNuit(), f).minusDays(1).format(f)};
        final long ici = android.os.SystemClock.elapsedRealtime(); final boolean neuf = nbaLu == 0 || !nbaCle.equals(cles[0]);
        if (!neuf && ici - nbaLu < 60000) return;
        if (neuf) for (int k = 0; k < 4; k++) choixNba(k, "je regarde…", null);
        nbaLu = ici; nbaCle = cles[0];
        new Thread(() -> {
            final String[][] nuits = {NbaNuit.lireNuit(cles[0]), NbaNuit.lireNuit(cles[1])}; final String[] extras = new String[2], jours = new String[2];
            org.json.JSONArray l = null;
            try { l = new org.json.JSONObject(Reseau.lirePublic(VIDEOS_NBA)).getJSONArray("videos"); } catch (Exception e) { /* pas de réseau : grisé */ }
            for (int n = 0; n < 2; n++) {
                java.time.LocalDate d = java.time.LocalDate.parse(cles[n], f).plusDays(1);   // l'émission du jour parle de la nuit qui vient de finir
                jours[n] = d.format(java.time.format.DateTimeFormatter.ofPattern("EEEE d MMMM", java.util.Locale.FRANCE));
                String debut = String.format(java.util.Locale.FRANCE, "REPLAY - NBA Extra (%02d/%02d)", d.getDayOfMonth(), d.getMonthValue());
                for (int i = 0; l != null && i < l.length(); i++) {
                    org.json.JSONObject o = l.optJSONObject(i);
                    if (o != null && o.optString("t").startsWith(debut) && o.optString("id").matches("[A-Za-z0-9_-]{11}")) { extras[n] = o.optString("id"); break; }
                }
            }
            runOnUiThread(() -> { for (int n = 0; n < 2; n++) {
                final String cle = cles[n], x = extras[n]; final String[] v = nuits[n]; boolean pret = v != null && "1".equals(v[1]); String attente = " · pas encore là";
                choixNba(2 * n, NbaNuit.titre(cle).replace("nuit du ", "") + (pret ? "" : attente), pret ? () -> resumeNba(null, cle, v[0]) : null);
                choixNba(2 * n + 1, jours[n] + (x != null ? "" : attente), x != null ? () -> ouvrirVideo(
                    new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/watch?v=" + x)).setPackage(NbaNuit.PAQUET), "NBA Extra") : null);
            } });
        }, "nba").start();
    }
    private void resumeNba(String essai) { resumeNba(essai, null, null); }
    private void resumeNba(String essai, String nuit, String video) {
        Intent i = new Intent(this, NbaNuit.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        if (NbaNuit.actif) { startActivity(i); return; }   // la séance en cours repasse devant
        if (!quitterModeVideo()) return;   // aussi : un seul pilote du câble à la fois (le bandeau s'arrête)
        if (nuit != null) i.putExtra("nuit", nuit);
        if (video != null) i.putExtra("video", video);
        if (essai != null) i.putExtra("adresse", essai);
        startActivity(i);
    }

    /* (7/12, Kiki) la Red Zone à vélo : Kodi, et par-dessus la page Red Zone de Pathetico (RedZone.java). Une deuxième fois : elle se remontre. */
    private static long redZoneDemandee;   // (13/12 : gardé même si Android recrée le menu en passant en écran partagé) le menu repasse un instant devant après un lien : il ne recache pas ce qu'on vient de montrer
    private void redZone(String essai) {
        redZoneDemandee = android.os.SystemClock.elapsedRealtime();
        if (Bandeau.enSeance) { message.setText("Termine la séance vidéo depuis la pastille avant la Red Zone."); return; }
        if (Serie.actif) { message.setText(FIN_SERIE); return; }
        if (NbaNuit.actif) { message.setText("Termine d'abord le résumé NBA : tuile Résumé NBA, puis « ■ Fin »."); return; }
        if (android.os.Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            message.setText("Autorise d'abord Menu perso à apparaître par-dessus les autres applications.");
            try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); } catch (ActivityNotFoundException e) {}
            return;
        }
        Intent kodi = getPackageManager().getLaunchIntentForPackage("org.xbmc.kodi");
        if (kodi == null) kodi = getPackageManager().getLeanbackLaunchIntentForPackage("org.xbmc.kodi");
        if (kodi == null) { message.setText("Kodi est introuvable."); return; }
        stopService(new Intent(this, Bandeau.class));   // un seul pilote du câble à la fois
        Intent rz = new Intent(this, RedZone.class).putExtra(RedZone.ACTION, RedZone.MONTRER);
        if (essai != null) rz.putExtra("adresse", essai);
        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(rz); else startService(rz);
        // (13/12) Kodi n'est plus ouvert ici : RedZone le met en écran partagé et au centre (ranger)
    }

    void modeVelo(final boolean couper, final Runnable ensuite) {
        final java.util.ArrayList<String> a = new java.util.ArrayList<>();
        for (String p : COUPEES) {
            try {
                int e = getPackageManager().getApplicationEnabledSetting(p);
                boolean coupee = e == android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED_USER || e == android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED;
                if (coupee != couper) a.add(p);
            } catch (IllegalArgumentException pasInstallee) {}
        }
        if (a.isEmpty()) { if (ensuite != null) ensuite.run(); return; }
        if (!modeEnCours.compareAndSet(false, true)) { if (ensuite != null) message.postDelayed(() -> modeVelo(couper, ensuite), 1500); return; }   // un changement déjà en cours : on attend qu'il finisse
        if (!couper) message.setText("Je rallume les applis du menu d'origine…");
        new Thread(() -> {
            StringBuilder c = new StringBuilder();
            for (String p : a) c.append(couper ? "pm disable-user --user 0 " : "pm enable ").append(p).append(" >/dev/null 2>&1; ");
            String m;
            try { commandesRoot("sh", "-c", c.append("true").toString()); m = ""; }
            catch (Exception e) { m = "Mode vélo indisponible : " + e.getMessage(); }
            modeEnCours.set(false);
            final String fin = m;
            runOnUiThread(() -> { if (fin.length() > 0) message.setText(fin); else if (!couper) message.setText(""); if (ensuite != null) ensuite.run(); });
        }, "mode-velo").start();
    }

    private void menuOrigine() {
        if (!quitterModeVideo()) return;
        modeVelo(false, this::ouvrirMenuOrigine);
    }

    private void ouvrirMenuOrigine() {
        Intent destination = new Intent(Intent.ACTION_MAIN)
                .setClassName("com.iconsole.tft", "com.iconsole.tft.bike.ui.main.BikeActivity");
        try {
            startActivity(destination.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            message.setText("Le menu iConsole+ est indisponible.");
        }
    }

    static final String FIN_SERIE = "Termine d'abord ta séance vélo + vidéo : le petit ■ en haut à droite de la vidéo.";
    private boolean quitterModeVideo() {
        if (Serie.actif) { message.setText(FIN_SERIE); return false; }
        if (Bandeau.enSeance) { message.setText("Termine la séance vidéo depuis la pastille avant de changer de mode."); return false; }
        if (NbaNuit.actif) { message.setText("Termine d'abord le résumé NBA : tuile Résumé NBA, puis « ■ Fin »."); return false; }
        if (RedZone.actif) { message.setText("Termine d'abord la Red Zone : tuile Red Zone, puis « ■ Fin »."); return false; }
        stopService(new Intent(this, Bandeau.class)); return true;
    }

    private boolean transmettreVideo(boolean jouer) {
        try (Seances db = new Seances(this)) {
            Uri url = db.transfert(jouer);
            if (url == null) return false;
            chrome(url.toString()); return true;
        }
    }
    private boolean ordreRecu;   // un ordre est arrivé après le démarrage : celui du démarrage est périmé
    @Override protected void onNewIntent(Intent intent) {
        ordreRecu = true;
        super.onNewIntent(intent); setIntent(intent); retourVideo(intent);
    }
    private void retourVideo(Intent intent) {
        Uri u = intent == null ? null : intent.getData();
        if (u == null || !"pathetico-velo".equals(u.getScheme())) return;
        if ("video".equals(u.getHost())) { setIntent(new Intent()); videoPendantJeu(u.getQueryParameter("app")); return; }
        if ("redzone".equals(u.getHost())) {   // la tuile Red Zone NFL, ou un essai depuis le PC (?adresse=http://localhost:8780/redzone/?demo=1)
            setIntent(new Intent()); String essai = u.getQueryParameter("adresse");
            redZone(essai != null && essai.startsWith("http://localhost:") ? essai : null); return;
        }
        if ("serie".equals(u.getHost())) {   // essai depuis le PC : pathetico-velo://serie?effort=normal&app=org.xbmc.kodi&adresse=http://localhost:8780/serie/
            setIntent(new Intent()); String essai = u.getQueryParameter("adresse"), app = u.getQueryParameter("app");
            serieDemandee = android.os.SystemClock.elapsedRealtime();
            if (!Serie.actif) lancerSerie(u.getQueryParameter("effort") == null ? "normal" : u.getQueryParameter("effort"), essai != null && essai.startsWith("http://localhost:") ? essai : null, u.getQueryParameter("nom"));
            else lancerSerie(null, null, u.getQueryParameter("nom"));
            Intent lecteur = app == null ? null : getPackageManager().getLaunchIntentForPackage(app);
            if (lecteur == null && app != null) lecteur = getPackageManager().getLeanbackLaunchIntentForPackage(app);
            if (lecteur != null) lancerLecteur(lecteur);
            return;
        }
        if ("nba".equals(u.getHost())) {   // essai depuis le PC : pathetico-velo://nba?nuit=20261206&adresse=http://localhost:8780/nba/
            setIntent(new Intent()); String essai = u.getQueryParameter("adresse");
            resumeNba(essai != null && essai.startsWith("http://localhost:") ? essai : null, u.getQueryParameter("nuit"), null); return;
        }
        if ("menu".equals(u.getHost()) && (u.getPath() == null || u.getPath().isEmpty() || "/".equals(u.getPath()))) {
            setIntent(new Intent()); new Thread(Pip::fermerJeux, "fermer-jeu").start(); return;   // « ← Menu perso » du jeu : on le quitte, comme avant
        }
        if (!"menu".equals(u.getHost()) || !"/recu".equals(u.getPath())) return;
        try (Seances db = new Seances(this)) {
            if (!db.acquitter(u.getQueryParameter("lots"))) return;
        }
        setIntent(new Intent()); message.setText("Séances vidéo reçues par Pathetico.");
        if ("jeu".equals(u.getQueryParameter("suite"))) jeuPleinEcran();
    }
    /* (7/12, Kiki) la vidéo en petite fenêtre, demandée par le bouton 📺 du jeu : on ouvre l'appli, un bouton « Retour au jeu »
       flotte par-dessus (RetourJeu) ; il réduit la vidéo en haut et ramène le jeu, qui a attendu derrière. */
    private void videoPendantJeu(String app) {
        String paquet = "stremio".equals(app) ? "com.stremio.one" : "org.smarttube.stable";
        Intent i = getPackageManager().getLaunchIntentForPackage(paquet);
        if (i == null) i = getPackageManager().getLeanbackLaunchIntentForPackage(paquet);
        if (i == null) { message.setText("L'appli vidéo est introuvable sur l'écran du vélo."); return; }
        if (android.os.Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            message.setText("Autorise Menu perso à apparaître par-dessus les autres applications, puis réessaie."); return;
        }
        Intent bouton = new Intent(this, RetourJeu.class).putExtra(RetourJeu.PAQUET, paquet);
        if (android.os.Build.VERSION.SDK_INT >= 26) startForegroundService(bouton); else startService(bouton);
        startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }
    private void jeuPleinEcran() {
        if (!quitterModeVideo()) return;
        if (chromeConnection != null || transmettreVideo(true)) return;
        jeu("pathetico", PATHETICO);
    }
    /* (7/12) un jeu vit dans sa propre tâche de Chrome : la touche accueil le met de côté au lieu de le fermer ; sa tuile le ramène tel quel
       (15/12 : Bulle aussi). Un autre jeu, ou le test du vélo : on ferme d'abord celui resté derrière (un seul à la fois, l'écran n'a que 2 Go). */
    private void jeu(final String id, final String adresse) {
        if (!quitterModeVideo() || chromeConnection != null) return;
        final SharedPreferences notes = getSharedPreferences("jeu", MODE_PRIVATE);
        final boolean revenir = !"test".equals(id) && id.equals(notes.getString("jeu", ""));
        new Thread(() -> {
            if (revenir) { Pip.Tache t = Pip.premiere(Pip.JEU); if (t != null) { fermerCache = true; if (Pip.devant(this, t)) return; } }
            Pip.fermerJeux();
            notes.edit().putString("jeu", id).commit();
            runOnUiThread(() -> ouvrirPleinEcran(adresse + "&menu_perso=1"));
        }, "jeu").start();
    }

    /* (15/12, Kiki : toute la mémoire pour Bulle) un jeu est à l'écran : le Menu perso se ferme pour de bon au bout de 6 s (son processus, ~50 Mo),
       sauf si une séance vidéo tourne ou si on est revenu entre-temps. L'écouteur de notifications du résumé NBA (Ecoute) est d'abord retiré,
       sinon Android relancerait aussitôt l'appli pour lui. La touche accueil ou « ← Menu perso » : Android la rouvre toute neuve. */
    private volatile boolean fermerCache, cache;
    private final Runnable fermeture = () -> new Thread(this::seFermer, "fermeture").start();
    @Override protected void onStart() { super.onStart(); cache = false; }
    @Override protected void onStop() { super.onStop(); cache = true; if (fermerCache) { message.removeCallbacks(fermeture); message.postDelayed(fermeture, 6000); } }
    private boolean occupe() { return !fermerCache || !cache || chromeConnection != null || Serie.actif || RedZone.actif || NbaNuit.actif || Bandeau.enSeance || modeEnCours.get() || connexionPC.get(); }
    private void seFermer() {
        if (occupe()) return;
        try {
            String l = android.provider.Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
            if (l != null && l.contains(getPackageName())) Pip.racine("cmd", "notification", "disallow_listener", getPackageName() + "/" + Ecoute.class.getName());
        } catch (Exception e) { /* tant pis : il reviendra, sans mal */ }
        android.os.SystemClock.sleep(500);
        if (!occupe()) android.os.Process.killProcess(android.os.Process.myPid());
    }
    private void ouvrirPleinEcran(final String adresse) {
        if (chromeConnection != null) return;
        chromeConnection = new CustomTabsServiceConnection() {
            @Override
            public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
                try {
                    client.warmup(0);
                    CustomTabsSession session = client.newSession(null);
                    if (session == null) {
                        chrome(adresse);
                        return;
                    }
                    androidx.browser.trusted.TrustedWebActivityIntent twa = new TrustedWebActivityIntentBuilder(Uri.parse(adresse))
                            .setDisplayMode(new TrustedWebActivityDisplayMode.ImmersiveMode(
                                    true, WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT))
                            .build(session);
                    twa.getIntent().addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    fermerCache = true;
                    twa.launchTrustedWebActivity(Lanceur.this);
                } catch (ActivityNotFoundException e) {
                    chrome(adresse);
                } finally {
                    deconnecterChrome();
                }
            }

            @Override
            public void onServiceDisconnected(ComponentName name) {
                deconnecterChrome();
            }
        };
        if (!CustomTabsClient.bindCustomTabsService(this, CHROME, chromeConnection)) {
            chromeConnection = null;
            chrome(adresse);
        }
    }

    private void deconnecterChrome() {
        if (chromeConnection == null) return;
        unbindService(chromeConnection);
        chromeConnection = null;
    }

    @Override
    protected void onDestroy() {
        deconnecterChrome();
        super.onDestroy();
    }

    void chrome(String adresse) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(adresse)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { startActivity(new Intent(i).setPackage("com.android.chrome")); }
        catch (Exception e) {
            try { startActivity(i); } catch (Exception e2) { message.setText("Pas de navigateur pour ouvrir Pathetico."); }
        }
    }

    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private void video(String paquet,String nom){
        Intent i=getPackageManager().getLaunchIntentForPackage(paquet);
        if(i==null)i=getPackageManager().getLeanbackLaunchIntentForPackage(paquet);
        if(i==null)message.setText(nom+" est introuvable."); else ouvrirVideo(i,nom);
    }
    private static final java.util.concurrent.atomic.AtomicBoolean connexionPC=new java.util.concurrent.atomic.AtomicBoolean();
    private void streamer(){
        Intent moon=getPackageManager().getLaunchIntentForPackage("com.limelight");
        if(moon==null){message.setText("Installe Moonlight pour afficher le PC.");return;}
        if(!quitterModeVideo() || !connexionPC.compareAndSet(false,true))return;
        message.setText("Ouverture du mode FTMS…");
        new Thread(()->{
            try {
                commandesRoot("am","start","-n","com.iconsole.tft/com.iconsole.tft.bike.ui.main.BikeActivity");
                org.w3c.dom.Element page=attendre("FTMS","mTvNo");
                if(!page.getAttribute("resource-id").endsWith("/mTvNo")) toucher(page);
                attendre(null,"mTvNo");
                org.w3c.dom.Element media=chercher(lireEcran(),null,"media");
                if(media==null){toucher(attendre(null,"mTvNo")); media=attendre(null,"media");}
                toucher(media);
                boolean arrive=false;
                for(int i=0;i<6 && !arrive;i++){
                    org.w3c.dom.NodeList nodes=lireEcran();
                    for(int j=0;j<nodes.getLength();j++)
                        if(getPackageName().equals(((org.w3c.dom.Element)nodes.item(j)).getAttribute("package"))){arrive=true;break;}
                }
                if(!arrive)throw new Exception("La tuile TV n’a pas ouvert le lanceur.");
                commandesRoot("am","start","-n",moon.getComponent().flattenToString());
            }catch(Exception e){
                runOnUiThread(()->android.widget.Toast.makeText(this,"Streaming : "+e.getMessage(),android.widget.Toast.LENGTH_LONG).show());
            }finally{connexionPC.set(false);}
        },"connexion-ftms").start();
    }
    private String commandesRoot(String... commande) throws Exception{
        java.util.ArrayList<String> args=new java.util.ArrayList<>();
        java.util.Collections.addAll(args,"su","0"); java.util.Collections.addAll(args,commande);
        Process p=new ProcessBuilder(args).redirectErrorStream(true).start();
        try(java.io.BufferedReader in=new java.io.BufferedReader(new java.io.InputStreamReader(p.getInputStream()))){
            StringBuilder out=new StringBuilder(); String ligne;
            while((ligne=in.readLine())!=null)out.append(ligne).append('\n');
            if(p.waitFor()!=0)throw new Exception("Commande console indisponible.");
            return out.toString();
        }finally{p.destroy();}
    }
    private org.w3c.dom.NodeList lireEcran() throws Exception{
        commandesRoot("uiautomator","dump","/data/local/tmp/menu-perso-ftms.xml");
        String dump=commandesRoot("cat","/data/local/tmp/menu-perso-ftms.xml");
        int a=dump.indexOf("<hierarchy"), b=dump.lastIndexOf("</hierarchy>");
        if(a<0 || b<a)return new org.w3c.dom.NodeList(){public int getLength(){return 0;} public org.w3c.dom.Node item(int i){return null;}};
        return javax.xml.parsers.DocumentBuilderFactory.newInstance().newDocumentBuilder().parse(
            new org.xml.sax.InputSource(new java.io.StringReader(dump.substring(a,b+12)))).getElementsByTagName("node");
    }
    private org.w3c.dom.Element chercher(org.w3c.dom.NodeList nodes,String texte,String id){
        for(int i=0;i<nodes.getLength();i++){
            org.w3c.dom.Element e=(org.w3c.dom.Element)nodes.item(i);
            if(!"com.iconsole.tft".equals(e.getAttribute("package")))continue;
            if(("com.iconsole.tft:id/"+id).equals(e.getAttribute("resource-id")) ||
                    (texte!=null && texte.equalsIgnoreCase(e.getAttribute("text"))))return e;
        }
        return null;
    }
    private org.w3c.dom.Element attendre(String texte,String id)throws Exception{
        for(int i=0;i<6;i++){org.w3c.dom.Element e=chercher(lireEcran(),texte,id); if(e!=null)return e;}
        throw new Exception("Commande iConsole+ introuvable : "+(texte==null?id:texte));
    }
    private void toucher(org.w3c.dom.Element e)throws Exception{
        java.util.regex.Matcher m=java.util.regex.Pattern.compile("[0-9]+").matcher(e.getAttribute("bounds"));
        int[] v=new int[4]; for(int i=0;i<4;i++){if(!m.find())throw new Exception("Bouton invisible.");v[i]=Integer.parseInt(m.group());}
        if(v[2]<=v[0] || v[3]<=v[1])throw new Exception("Bouton invisible.");
        commandesRoot("input","tap",String.valueOf((v[0]+v[2])/2),String.valueOf((v[1]+v[3])/2));
    }
}

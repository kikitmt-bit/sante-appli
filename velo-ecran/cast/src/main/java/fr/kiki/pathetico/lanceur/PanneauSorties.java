package fr.kiki.pathetico.lanceur;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.view.Gravity;
import android.view.View;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.time.LocalDate;
import java.util.List;

/* (15/12, Kiki, croquis validé) la moitié gauche de l'accueil : ses sorties à vélo par semaine, mois ou année. Deux familles jamais additionnées :
   « Sur la route » (temps, kilomètres, dénivelé) et « Devant un écran » (le temps) ; un petit graphique de tout le temps de vélo ; les dernières
   sorties, avec ce qu'il regardait. Que des vues Android ordinaires : rien qui coûte de la mémoire. Les chiffres sont gardés pour s'afficher tout
   de suite, puis relus. Toucher les sorties = la liste entière. */
final class PanneauSorties extends LinearLayout {
    static final int[] COULEURS = {0xff2fb58c, 0xff9b86dd, 0xff5b8de0, 0xffe0605c};   // route, vidéo, NBA, Red Zone
    static final int GRIS = 0xffa9b8c2, FOND = 0xff1b2832, TRAIT = 0xff31424e;
    private final Activity act;
    private final SharedPreferences notes;
    private Sorties donnees;
    private int sorte = Sorties.SEMAINE, recul;
    private long lu;
    private final TextView[] choix = new TextView[3], route = new TextView[3];
    private final TextView titre, ecran, detail, lien, sansMontee;
    private final ImageButton avant, apres;
    private final LinearLayout liste;
    private final Barres barres;

    PanneauSorties(Activity a) {
        super(a); act = a; notes = a.getSharedPreferences("sorties", Activity.MODE_PRIVATE);
        setOrientation(VERTICAL); setPadding(dp(16), dp(10), dp(16), dp(10));
        GradientDrawable f = new GradientDrawable(); f.setColor(FOND); f.setCornerRadius(dp(14)); setBackground(f);
        LinearLayout haut = ligne(this);
        String[] noms = {"Semaine", "Mois", "Année"};
        for (int i = 0; i < 3; i++) {
            final int k = i; TextView t = choix[i] = texte(noms[i], 15, GRIS); t.setGravity(Gravity.CENTER); t.setPadding(dp(14), 0, dp(14), 0);
            t.setOnClickListener(v -> { sorte = k; recul = 0; dessiner(); });
            haut.addView(t, new LayoutParams(-2, dp(38)));
        }
        LinearLayout nav = ligne(this); nav.setPadding(0, dp(2), 0, dp(4));
        avant = fleche(R.drawable.ic_gauche, "La période d'avant", 1); apres = fleche(R.drawable.ic_droite, "La période d'après", -1);
        titre = texte("", 18, 0xffffffff); titre.setTypeface(Typeface.DEFAULT_BOLD); titre.setGravity(Gravity.CENTER);
        nav.addView(avant, new LayoutParams(dp(48), dp(40))); nav.addView(titre, new LayoutParams(0, -2, 1)); nav.addView(apres, new LayoutParams(dp(48), dp(40)));

        LinearLayout tr = legende("Sur la route", COULEURS[0]); sansMontee = texte("", 12, GRIS); tr.addView(sansMontee);
        LinearLayout r = ligne(this); r.setPadding(0, dp(1), 0, dp(7)); String[] quoi = {"temps", "distance", "dénivelé +"};
        for (int i = 0; i < 3; i++) {
            LinearLayout c = new LinearLayout(act); c.setOrientation(VERTICAL);
            route[i] = texte("–", 22, 0xffffffff); route[i].setTypeface(Typeface.DEFAULT_BOLD); route[i].setSingleLine(); c.addView(route[i]); c.addView(texte(quoi[i], 13, GRIS));
            r.addView(c, new LayoutParams(0, -2, 1));
        }
        legende("Devant un écran", COULEURS[1]);
        LinearLayout e = ligne(this); e.setPadding(0, dp(1), 0, dp(7));
        ecran = texte("–", 22, 0xffffffff); ecran.setTypeface(Typeface.DEFAULT_BOLD); detail = texte("", 14, GRIS); detail.setPadding(dp(12), 0, 0, 0); detail.setSingleLine();
        e.addView(ecran); e.addView(detail);
        barres = new Barres(); addView(barres, new LayoutParams(-1, 0, 1));
        liste = new LinearLayout(act); liste.setOrientation(VERTICAL); liste.setPadding(0, dp(6), 0, 0); liste.setOnClickListener(v -> tout()); addView(liste, new LayoutParams(-1, -2));
        lien = texte("", 14, 0xffF89F90); lien.setPadding(0, dp(6), 0, dp(2)); lien.setVisibility(GONE); addView(lien);
        lien.setOnClickListener(v -> act.startActivity(new Intent(act, Connexion.class)));
        try { donnees = new Sorties(notes.getString("texte", "")); } catch (Exception x) { donnees = null; }
        dessiner();
    }

    /** Relit les sorties (au plus toutes les 15 s) ; sans réseau, les dernières connues restent. */
    void relire() {
        long ici = android.os.SystemClock.elapsedRealtime();
        if (lu != 0 && ici - lu < 15000) return;
        lu = ici;
        if (!Reseau.porteConnue(act)) Reseau.garderPorte(act);   // la toute première fois : la connexion déjà faite dans une page du lanceur
        new Thread(() -> {
            String t = null, erreur = null;
            try { t = Reseau.lirePathetico(act, "api/velo"); new Sorties(t); } catch (Exception e) { erreur = String.valueOf(e.getMessage()); t = null; }
            final String texte = t, rate = erreur;
            act.runOnUiThread(() -> {
                if (texte != null) { try { donnees = new Sorties(texte); } catch (Exception e) { return; } notes.edit().putString("texte", texte).apply(); }
                boolean porte = Reseau.PORTE_FERMEE.equals(rate);
                lien.setText(porte ? "Touche ici pour te reconnecter à Pathetico et voir tes sorties." : rate != null && donnees == null ? "Tes sorties arriveront avec le réseau." : "");
                lien.setVisibility(lien.length() == 0 ? GONE : VISIBLE); if (porte) lu = 0;
                dessiner();
            });
        }, "sorties").start();
    }

    private void dessiner() {
        for (int i = 0; i < 3; i++) {
            GradientDrawable f = new GradientDrawable(); f.setCornerRadius(dp(9)); f.setColor(i == sorte ? TRAIT : 0); choix[i].setBackground(f); choix[i].setTextColor(i == sorte ? 0xffffffff : GRIS);
        }
        LocalDate auj = LocalDate.now();
        apres.setVisibility(recul > 0 ? VISIBLE : INVISIBLE);
        avant.setVisibility(donnees != null && donnees.avant(sorte, recul, auj) ? VISIBLE : INVISIBLE);
        liste.removeAllViews();
        if (donnees == null) { titre.setText("Tes sorties"); barres.p = null; barres.invalidate(); return; }
        Sorties.Periode p = donnees.periode(sorte, recul, auj);
        titre.setText(p.titre);
        route[0].setText(Sorties.duree(p.s[Sorties.ROUTE])); route[1].setText(Sorties.km(p.metres)); route[2].setText(p.montee == 0 && p.sansMontee > 0 ? "non noté" : Sorties.metres(p.montee));
        sansMontee.setText(p.montee > 0 && p.sansMontee > 0 ? "  ·  dénivelé non noté sur " + p.sansMontee + (p.sansMontee > 1 ? " sorties" : " sortie") : "");
        ecran.setText(Sorties.duree(p.ecran()));
        StringBuilder d = new StringBuilder(); String[] n = {"", "vidéo", "NBA", "Red Zone"};
        for (int k = 1; k < 4; k++) if (p.s[k] > 0) d.append(d.length() > 0 ? ", " : "").append(n[k]).append(' ').append(Sorties.duree(p.s[k]).replace(" min", ""));
        detail.setText(d);
        barres.p = p; barres.invalidate();
        List<Sorties.Sortie> l = donnees.sorties(p);
        for (int i = 0; i < Math.min(3, l.size()); i++) {
            Sorties.Sortie s = l.get(i); LinearLayout g = ligne(liste);
            g.addView(pastille(COULEURS[s.genre]));
            TextView a = texte(s.nom, 15, 0xffffffff), q = texte("  " + Sorties.quand(s.jour, auj), 13, GRIS), c = texte(resume(s), 15, 0xffffffff);
            a.setSingleLine(); g.addView(a); g.addView(q, new LayoutParams(0, -2, 1)); g.addView(c); g.setPadding(0, dp(4), 0, dp(1));
        }
    }
    private static String resume(Sorties.Sortie s) { return Sorties.duree(s.secondes) + (s.metres >= 0 ? " · " + Sorties.km(s.metres) : "") + (s.montee > 0 ? " · +" + Sorties.metres(s.montee) : ""); }

    private void tout() {
        if (donnees == null || donnees.dernieres.isEmpty()) return;
        LocalDate auj = LocalDate.now(); String[] l = new String[donnees.dernieres.size()];
        for (int i = 0; i < l.length; i++) { Sorties.Sortie s = donnees.dernieres.get(i); l[i] = s.nom + "  ·  " + Sorties.quand(s.jour, auj) + "  ·  " + resume(s); }
        new android.app.AlertDialog.Builder(act).setTitle("Tes dernières sorties").setItems(l, null).setNegativeButton("Fermer", null).show();
    }

    /** Le temps de vélo, barre par barre : route, vidéo, NBA et Red Zone empilés ; les minutes au-dessus. */
    private final class Barres extends View {
        Sorties.Periode p; private final Paint q = new Paint(Paint.ANTI_ALIAS_FLAG);
        Barres() { super(act); }
        @Override protected void onDraw(Canvas c) {
            if (p == null) return;
            int n = p.barres.length, w = getWidth(), bas = getHeight() - dp(18), haut = dp(18), max = 3600;
            for (int[] b : p.barres) max = Math.max(max, b[0] + b[1] + b[2] + b[3]);
            float pas = w / (float) n, large = Math.min(dp(44), pas * .62f); q.setTextAlign(Paint.Align.CENTER);
            for (int i = 0; i < n; i++) {
                float x = pas * (i + .5f), y = bas; int t = 0;
                for (int k = 0; k < 4; k++) if (p.barres[i][k] > 0) {
                    float h = Math.max(dp(2), p.barres[i][k] / (float) max * (bas - haut)); q.setColor(COULEURS[k]); c.drawRoundRect(x - large / 2, y - h, x + large / 2, y, dp(2), dp(2), q); y -= h + dp(1); t += p.barres[i][k];
                }
                if (t == 0) { q.setColor(TRAIT); c.drawRect(x - large / 2, bas - dp(2), x + large / 2, bas, q); }
                else { q.setColor(0xffd5dee4); q.setTextSize(sp(12)); int m = Math.round(t / 60f); c.drawText(m < 100 ? "" + m : m / 60 + "h" + String.format(java.util.Locale.FRANCE, "%02d", m % 60), x, y - dp(3), q); }
                q.setColor(i == p.ici ? 0xffffffff : GRIS); q.setTextSize(sp(13)); c.drawText(p.noms[i], x, getHeight() - dp(3), q);
            }
        }
    }

    /* ===== les petites pièces ===== */
    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    private float sp(int v) { return v * getResources().getDisplayMetrics().scaledDensity; }
    private LinearLayout ligne(LinearLayout parent) { LinearLayout l = new LinearLayout(act); l.setGravity(Gravity.CENTER_VERTICAL); parent.addView(l, new LayoutParams(-1, -2)); return l; }
    private TextView texte(String t, int taille, int couleur) { TextView v = new TextView(act); v.setText(t); v.setTextSize(taille); v.setTextColor(couleur); v.setIncludeFontPadding(false); return v; }
    private View pastille(int couleur) {
        View v = new View(act); GradientDrawable f = new GradientDrawable(); f.setColor(couleur); f.setCornerRadius(dp(3)); v.setBackground(f);
        LayoutParams p = new LayoutParams(dp(11), dp(11)); p.rightMargin = dp(8); v.setLayoutParams(p); return v;
    }
    private LinearLayout legende(String t, int couleur) { LinearLayout l = ligne(this); l.addView(pastille(couleur)); l.addView(texte(t, 14, GRIS)); return l; }
    private ImageButton fleche(int image, String dit, int sens) {
        ImageButton b = new ImageButton(act); b.setImageResource(image); b.setBackground(null); b.setContentDescription(dit);
        b.setOnClickListener(v -> { recul = Math.max(0, recul + sens); dessiner(); }); return b;
    }
}

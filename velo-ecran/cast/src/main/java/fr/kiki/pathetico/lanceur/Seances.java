package fr.kiki.pathetico.lanceur;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

final class Seances extends SQLiteOpenHelper {
    Seances(Context context) { super(context, "velo-video.db", null, 2); }
    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE sorties(id INTEGER PRIMARY KEY,debut INTEGER NOT NULL,duree INTEGER DEFAULT 0,metres REAL DEFAULT 0,fin INTEGER, actif INTEGER NOT NULL DEFAULT 0, ticket TEXT, envoyee INTEGER NOT NULL DEFAULT 0)");
        db.execSQL("CREATE TABLE mesures(sortie INTEGER NOT NULL,ms INTEGER NOT NULL,tours INTEGER,cad INTEGER,coeur INTEGER,cran INTEGER,metres REAL)");
        db.execSQL("CREATE INDEX par_sortie ON mesures(sortie,ms)");
    }
    @Override public void onUpgrade(SQLiteDatabase db, int a, int b) { if (a == 1) { db.execSQL("ALTER TABLE sorties ADD COLUMN actif INTEGER NOT NULL DEFAULT 0"); db.execSQL("ALTER TABLE sorties ADD COLUMN ticket TEXT"); db.execSQL("ALTER TABLE sorties ADD COLUMN envoyee INTEGER NOT NULL DEFAULT 0"); } }
    void recuperer() { getWritableDatabase().execSQL("UPDATE sorties SET fin=debut+duree WHERE fin IS NULL"); }
    long commencer() {
        ContentValues v = new ContentValues(); v.put("debut", System.currentTimeMillis());
        v.put("ticket", java.util.UUID.randomUUID().toString());
        return getWritableDatabase().insertOrThrow("sorties", null, v);
    }
    void mesure(long id, long ms, int tours, int cad, int coeur, int cran, double metres, long actifMs) {
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            db.execSQL("INSERT INTO mesures VALUES(?,?,?,?,?,?,?)", new Object[]{id, ms, tours, cad,
                coeur > 0 ? coeur : null, cran > 0 ? cran : null, metres});
            db.execSQL("UPDATE sorties SET duree=?,metres=?,actif=actif+? WHERE id=?", new Object[]{ms,metres,actifMs,id});
            db.setTransactionSuccessful();
        } finally { db.endTransaction(); }
    }
    void supprimer(long id) {
        SQLiteDatabase db=getWritableDatabase();
        db.beginTransaction();
        try {
            String[] args={Long.toString(id)};
            db.delete("mesures","sortie=?",args);
            db.delete("sorties","id=?",args);
            db.setTransactionSuccessful();
        } finally { db.endTransaction(); }
    }
    void terminer(long id, long ms, double metres) {
        getWritableDatabase().execSQL("UPDATE sorties SET fin=?,duree=?,metres=? WHERE id=?",
                new Object[]{System.currentTimeMillis(),ms,metres,id});
    }
    // Les anciennes séances et les essais ne sont jamais envoyés implicitement.
    android.net.Uri transfert(boolean jouer) {
        org.json.JSONArray lot = new org.json.JSONArray();
        try (Cursor c = getReadableDatabase().rawQuery("SELECT ticket,debut,duree,metres,actif,(SELECT round(avg(coeur)) FROM mesures WHERE sortie=sorties.id) FROM sorties WHERE ticket IS NOT NULL AND fin IS NOT NULL AND envoyee=0 AND metres>0 ORDER BY id LIMIT 20",null)) {
            while(c.moveToNext()) {
                org.json.JSONArray ligne = new org.json.JSONArray();
                ligne.put(c.getString(0)).put(c.getLong(1)).put(c.getLong(2)).put(Math.round(c.getDouble(3)*100)/100.0).put(c.getLong(4)).put(c.getInt(5));
                lot.put(ligne);
            }
        } catch(org.json.JSONException e) { throw new IllegalStateException(e); }
        if(lot.length()==0) return null;
        return android.net.Uri.parse("https://pathetico.pages.dev/velo-video.html").buildUpon()
                .appendQueryParameter("suite",jouer?"jeu":"menu").fragment(lot.toString()).build();
    }
    boolean acquitter(String tickets) {
        if(tickets==null || tickets.length()>740) return false;
        SQLiteDatabase db=getWritableDatabase(); boolean reconnu=false;
        db.beginTransaction();
        try {
            for(String ticket:tickets.split(",")) {
                if(!ticket.matches("[0-9a-f-]{36}")) return false;
                ContentValues v=new ContentValues(); v.put("envoyee",1);
                reconnu |= db.update("sorties",v,"ticket=? AND fin IS NOT NULL",new String[]{ticket})>0;
            }
            db.setTransactionSuccessful(); return reconnu;
        } finally { db.endTransaction(); }
    }
    static String duree(long ms) { return String.format(Locale.FRANCE,"%d:%02d",ms/60000,(ms/1000)%60); }
    void exporter(long id, OutputStream out) throws IOException {
        if (out == null) throw new IOException("Document indisponible");
        try (Cursor c = getReadableDatabase().rawQuery("SELECT debut,duree,metres FROM sorties WHERE id=?",new String[]{Long.toString(id)})) {
            if (!c.moveToFirst()) throw new IOException("Séance absente");
            ligne(out,"debut_epoch_ms;duree_ms;distance_estimee_m");
            ligne(out,c.getLong(0)+";"+c.getLong(1)+";"+c.getDouble(2));
        }
        ligne(out,"temps_ms;tours_compteur;cadence_tr_min;coeur_bpm;cran_D2;distance_estimee_m");
        try (Cursor c = getReadableDatabase().rawQuery("SELECT ms,tours,cad,coeur,cran,metres FROM mesures WHERE sortie=? ORDER BY ms",new String[]{Long.toString(id)})) {
            while (c.moveToNext()) {
                StringBuilder s = new StringBuilder();
                for (int i=0;i<c.getColumnCount();i++) { if (i>0) s.append(';'); if (!c.isNull(i)) s.append(c.getString(i)); }
                ligne(out,s.toString());
            }
        }
    }
    private static void ligne(OutputStream out,String s) throws IOException { out.write((s+"\n").getBytes(StandardCharsets.UTF_8)); }
}

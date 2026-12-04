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
    Seances(Context context) { super(context, "velo-video.db", null, 1); }
    @Override public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE sorties(id INTEGER PRIMARY KEY,debut INTEGER NOT NULL,duree INTEGER DEFAULT 0,metres REAL DEFAULT 0,fin INTEGER)");
        db.execSQL("CREATE TABLE mesures(sortie INTEGER NOT NULL,ms INTEGER NOT NULL,tours INTEGER,cad INTEGER,coeur INTEGER,cran INTEGER,metres REAL)");
        db.execSQL("CREATE INDEX par_sortie ON mesures(sortie,ms)");
    }
    @Override public void onUpgrade(SQLiteDatabase db, int a, int b) { throw new IllegalStateException("Version de séance inconnue"); }
    void recuperer() { getWritableDatabase().execSQL("UPDATE sorties SET fin=debut+duree WHERE fin IS NULL"); }
    long commencer() {
        ContentValues v = new ContentValues(); v.put("debut", System.currentTimeMillis());
        return getWritableDatabase().insertOrThrow("sorties", null, v);
    }
    void mesure(long id, long ms, int tours, int cad, int coeur, int cran, double metres) {
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            db.execSQL("INSERT INTO mesures VALUES(?,?,?,?,?,?,?)", new Object[]{id, ms, tours, cad,
                coeur > 0 ? coeur : null, cran > 0 ? cran : null, metres});
            db.execSQL("UPDATE sorties SET duree=?,metres=? WHERE id=?", new Object[]{ms,metres,id});
            db.setTransactionSuccessful();
        } finally { db.endTransaction(); }
    }
    void terminer(long id, long ms, double metres) {
        getWritableDatabase().execSQL("UPDATE sorties SET fin=?,duree=?,metres=? WHERE id=?",
                new Object[]{System.currentTimeMillis(),ms,metres,id});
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

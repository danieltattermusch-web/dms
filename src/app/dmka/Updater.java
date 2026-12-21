package app.dmka;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.os.Handler;
import android.os.Looper;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/** Finds the newest release on GitHub and hands the APK to Android, which checks its signature. */
final class Updater {
    interface Result { void done(int version, String apk, String notes, String error); }
    interface Status { void say(String s); }
    private static final Handler UI = new Handler(Looper.getMainLooper());

    static int current(Context c) {
        try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
    }
    static void daily(Context c, Result r) {
        long now = System.currentTimeMillis();
        if (Ui.prefs(c).getInt("found", 0) > current(c)) { r.done(1, null, null, null); return; }
        if (!Rules.isRepo(Ui.prefs(c).getString("repo", "")) || now - Ui.prefs(c).getLong("checked", 0) < 86400000L) return;
        check(c, r);
    }
    static void check(Context ctx, final Result r) {
        final Context c = ctx.getApplicationContext();
        final String repo = Ui.prefs(c).getString("repo", "");
        if (!Rules.isRepo(repo)) { r.done(0, null, null, "Nejdřív vyplň adresu na GitHubu."); return; }
        new Thread() { @Override public void run() {
            int v = 0; String apk = null, notes = "", err = null;
            try {
                HttpURLConnection h = open("https://api.github.com/repos/" + repo + "/releases/latest");
                if (h.getResponseCode() == 404) throw new IOException("Na GitHubu zatím žádná verze není.");
                if (h.getResponseCode() != 200) throw new IOException("GitHub odpověděl chybou " + h.getResponseCode() + ".");
                ByteArrayOutputStream o = new ByteArrayOutputStream();
                copy(h.getInputStream(), o);
                JSONObject j = new JSONObject(o.toString("UTF-8"));
                JSONArray a = j.getJSONArray("assets");
                for (int i = 0; i < a.length(); i++) {
                    String u = a.getJSONObject(i).getString("browser_download_url");
                    if (u.startsWith("https://github.com/" ) && u.endsWith(".apk")) apk = u;
                }
                notes = j.optString("body", "");
                int found = apk == null ? 0 : Rules.version(j.getString("tag_name"));
                v = found > current(c) ? found : 0;
                Ui.prefs(c).edit().putLong("checked", System.currentTimeMillis()).putInt("found", found).apply();
            } catch (Exception e) { err = e instanceof IOException && e.getMessage() != null && e.getMessage().endsWith(".") ? e.getMessage() : "Kontrola se nepovedla. Jsi online?"; }
            final int fv = v; final String fa = apk, fn = notes, fe = err;
            UI.post(new Runnable() { public void run() { r.done(fv, fa, fn, fe); } });
        } }.start();
    }
    static void installFromWeb(final Context c, final String url, final Status s) {
        s.say("Stahuji…");
        new Thread() { @Override public void run() {
            try { HttpURLConnection h = open(url); if (h.getResponseCode() != 200) throw new IOException(); install(c, h.getInputStream(), s); }
            catch (Exception e) { say(s, "Stažení se nepovedlo."); }
        } }.start();
    }
    interface Ready extends Status { void install(); }
    /** Runs off the main thread. Saves the APK, checks it is DMS, then asks the screen to open Android's installer. */
    static void install(Context ctx, InputStream in, Status s) throws IOException {
        Context c = ctx.getApplicationContext();
        File f = Files.apk(c);
        try (OutputStream o = new FileOutputStream(f)) { copy(in, o); } finally { in.close(); }
        PackageInfo p = c.getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
        if (p == null || !c.getPackageName().equals(p.packageName)) { f.delete(); say(s, "Tohle není instalační soubor DMS."); return; }
        if (p.versionCode < current(c)) { f.delete(); say(s, "Tento soubor je starší než nainstalovaná verze."); return; }
        final Status st = s;
        UI.post(new Runnable() { public void run() { if (st instanceof Ready) ((Ready) st).install(); } });
    }
    static Intent installIntent() {
        return new Intent(Intent.ACTION_INSTALL_PACKAGE).setData(Files.APK)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).putExtra(Intent.EXTRA_RETURN_RESULT, false);
    }
    private static void say(final Status s, final String t) { UI.post(new Runnable() { public void run() { s.say(t); } }); }
    private static HttpURLConnection open(String u) throws IOException {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        h.setConnectTimeout(10000); h.setReadTimeout(20000);
        h.setRequestProperty("User-Agent", "DMS");
        return h;
    }
    private static void copy(InputStream i, OutputStream o) throws IOException {
        byte[] b = new byte[65536];
        for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
    }
}

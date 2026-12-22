package app.dmka;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebStorage;
import android.widget.*;
import java.io.InputStream;

public class SettingsActivity extends Activity {
    private LinearLayout col;
    private TextView status;

    @Override protected void onResume() { super.onResume(); build(); }

    private void build() {
        String said = status == null ? "" : status.getText().toString();
        col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        int p = Ui.dp(this, 20);
        col.setPadding(p, p, p, p);
        TextView h = Ui.text(this, "Nastavení", 24, R.color.fg);
        h.setTypeface(null, 1);
        col.addView(h);

        head("Upozornění – stav");
        final boolean on = Ui.listenerOn(this), may = Ui.canNotify(this), ig = Ui.installed(this, NotifyService.IG);
        if (on && !NotifyService.connected) NotifyService.rebind(this);
        String fix = !ig ? "Nainstaluj oficiální Instagram a přihlas se v něm."
            : !on ? "Klepni na 1. a zapni DMS."
            : !may ? "Klepni na 3. a zapni upozornění DMS."
            : Ui.prefs(this).getLong("igAt", 0) == 0 ? "Z Instagramu zatím nic nepřišlo: zkontroluj 4. a 5."
            : "Vypadá to dobře.";
        TextView f = Ui.text(this, fix, 16, R.color.fg);
        f.setPadding(0, Ui.dp(this, 6), 0, Ui.dp(this, 6));
        col.addView(f);
        row("1. Přístup k upozorněním", on ? (NotifyService.connected ? "Zapnuto, služba běží" : "Zapnuto, připojuji… (když to vydrží, vypni a zapni DMS)") : "VYPNUTO – klepni a zapni DMS", new Runnable() { public void run() {
            go(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS")); } });
        if (!on) row("   Je přepínač šedý?", "Klepni → ⋮ vpravo nahoře → Povolit omezená nastavení → zpět a zapni", new Runnable() { public void run() { info(getPackageName()); } });
        row("2. Oficiální Instagram", ig ? "Nainstalovaný (musí v něm být přihlášený účet)" : "CHYBÍ – bez něj upozornění nepřijdou", new Runnable() { public void run() { info(NotifyService.IG); } });
        row("3. Upozornění DMS", may ? "Zapnuto" : "VYPNUTO – klepni a zapni", new Runnable() { public void run() {
            go(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", getPackageName())); } });
        row("4. Upozornění Instagramu", "Musí být ZAPNUTÁ (jen Tiché), ne vypnutá. Klepni a zkontroluj", new Runnable() { public void run() {
            go(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", NotifyService.IG)); } });
        row("5. Baterie", "Instagram i DMS: Neomezeno. Klepni u Instagramu → Baterie", new Runnable() { public void run() { info(NotifyService.IG); } });
        row("Poslední upozornění z Instagramu", Ui.ago(this, "igAt") + " · zpráva " + Ui.ago(this, "dmAt") + " · ukázáno " + Ui.ago(this, "shownAt"), new Runnable() { public void run() { build(); } });
        String err = Ui.prefs(this).getString("err", "");
        if (!err.isEmpty()) row("Poslední chyba", err + " (" + Ui.ago(this, "errAt") + ")", new Runnable() { public void run() {
            Ui.prefs(SettingsActivity.this).edit().remove("err").apply(); build(); } });
        row("Poslat zkušební upozornění", "Ověří, že DMS umí upozornění ukázat", new Runnable() { public void run() {
            say(NotifyService.test(SettingsActivity.this) ? "Odesláno. Přišlo?" : "Nepovedlo se, viz Poslední chyba."); } });
        row("Ztlumit původní Instagram", "Aby nezvonily obě appky: nastav upozornění na Tiché, nevypínej je", new Runnable() { public void run() {
            go(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE", NotifyService.IG)); } });
        row("Záznam upozornění", "Zkopíruje technické údaje bez jmen a textů zpráv", new Runnable() { public void run() {
            String log = Ui.prefs(SettingsActivity.this).getString("log", "");
            ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("DMS", log.isEmpty() ? "prázdné" : log));
            say(log.isEmpty() ? "Zatím nic nepřišlo." : "Zkopírováno."); } });

        head("Aktualizace");
        row("Zkontrolovat novou verzi", "Máš verzi " + Updater.current(this), new Runnable() { public void run() { check(); } });
        final String repo = Ui.prefs(this).getString("repo", "");
        row("Adresa na GitHubu", repo.isEmpty() ? "Nevyplněno (jméno/repozitář)" : repo, new Runnable() { public void run() { askRepo(repo); } });
        row("Stáhnout v prohlížeči", "Když tlačítko nefunguje: stáhni APK a otevři ho", new Runnable() { public void run() { browser(); } });
        row("Aktualizovat ze souboru", "Vyber stažený APK", new Runnable() { public void run() {
            try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), 1); } catch (Exception e) { say("Nejde otevřít výběr souborů."); } } });

        head("Instagram");
        final boolean desk = Ui.prefs(this).getBoolean("desktop", false);
        row("Počítačová verze webu", desk ? "Zapnuto" : "Vypnuto – zkus, když v chatu chybí GIFy nebo volání", new Runnable() { public void run() {
            Ui.prefs(SettingsActivity.this).edit().putBoolean("desktop", !desk).apply();
            MainActivity.reloadWanted = true; build(); } });
        row("Odhlásit", "Smaže přihlášení z DMS", new Runnable() { public void run() {
            new AlertDialog.Builder(SettingsActivity.this).setMessage("Odhlásit Instagram z DMS?").setNegativeButton("Zrušit", null)
                .setPositiveButton("Odhlásit", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                    WebStorage.getInstance().deleteAllData();
                    CookieManager.getInstance().removeAllCookies(new ValueCallback<Boolean>() { public void onReceiveValue(Boolean b) {
                        MainActivity.reloadWanted = true; finish(); } });
                } }).show(); } });
        status = Ui.text(this, said, 15, R.color.accent);
        status.setPadding(0, p, 0, p);
        col.addView(status);
        ScrollView s = new ScrollView(this);
        s.addView(col);
        setContentView(s);
    }

    private void check() {
        say("Kontroluji…");
        Updater.check(this, new Updater.Result() { public void done(int v, final String apk, String notes, String err) {
            if (isFinishing() || isDestroyed()) return;
            if (err != null) { say(err); return; }
            if (v == 0) { say("Máš nejnovější verzi."); return; }
            say("Je tu verze " + v + ".");
            new AlertDialog.Builder(SettingsActivity.this).setTitle("Verze " + v).setMessage(notes).setNegativeButton("Později", null)
                .setPositiveButton("Aktualizovat", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                    if (mayInstall()) Updater.installFromWeb(SettingsActivity.this, apk, st); } }).show();
        } });
    }
    private final Updater.Ready st = new Updater.Ready() {
        public void say(String s) { SettingsActivity.this.say(s); }
        public void install() {
            try { startActivity(Updater.installIntent()); say("Potvrď instalaci v okně Androidu."); }
            catch (Exception e) { say("Instalátor se neotevřel, stáhni verzi v prohlížeči."); browser(); }
        }
    };
    private void browser() {
        String repo = Ui.prefs(this).getString("repo", "");
        go(new Intent(Intent.ACTION_VIEW, Uri.parse(Rules.isRepo(repo) ? "https://github.com/" + repo + "/releases/latest" : "https://github.com/")));
    }
    private boolean mayInstall() {
        try { if ((Boolean) getPackageManager().getClass().getMethod("canRequestPackageInstalls").invoke(getPackageManager())) return true; }
        catch (Exception e) { return true; }
        say("Povol DMS instalovat aplikace a zkus to znovu.");
        go(new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + getPackageName())));
        return false;
    }
    @Override protected void onActivityResult(int code, int res, final Intent d) {
        if (code != 1 || res != RESULT_OK || d == null || d.getData() == null || !mayInstall()) return;
        new Thread() { @Override public void run() {
            try { InputStream in = getContentResolver().openInputStream(d.getData()); Updater.install(SettingsActivity.this, in, st); }
            catch (Exception e) { runOnUiThread(new Runnable() { public void run() { say("Soubor nejde načíst."); } }); }
        } }.start();
    }
    private void askRepo(String old) {
        final EditText e = new EditText(this);
        e.setText(old); e.setHint("jmeno/dmka"); e.setSingleLine();
        new AlertDialog.Builder(this).setTitle("Adresa na GitHubu").setView(e).setNegativeButton("Zrušit", null)
            .setPositiveButton("Uložit", new DialogInterface.OnClickListener() { public void onClick(DialogInterface d, int w) {
                String r = e.getText().toString().trim().replaceFirst("^https://github\\.com/", "").replaceFirst("(\\.git)?/?$", "");
                if (!r.isEmpty() && !Rules.isRepo(r)) { say("Zadej ve tvaru jméno/repozitář."); return; }
                Ui.prefs(SettingsActivity.this).edit().putString("repo", r).remove("checked").remove("found").apply();
                build(); } }).show();
    }
    private void say(String s) { status.setText(s); if (!s.isEmpty()) Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
    private void info(String pkg) { go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg))); }
    private void go(Intent i) { try { startActivity(i); } catch (Exception e) { say("Tohle nastavení v telefonu nejde otevřít."); } }
    private void head(String s) {
        TextView t = Ui.text(this, s, 14, R.color.accent);
        t.setPadding(0, Ui.dp(this, 24), 0, Ui.dp(this, 4));
        col.addView(t);
    }
    private void row(String a, String b, final Runnable r) {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setPadding(0, Ui.dp(this, 11), 0, Ui.dp(this, 11));
        l.addView(Ui.text(this, a, 17, R.color.fg));
        l.addView(Ui.text(this, b, 14, R.color.dim));
        l.setOnClickListener(new View.OnClickListener() { public void onClick(View v) { r.run(); } });
        col.addView(l);
    }
}

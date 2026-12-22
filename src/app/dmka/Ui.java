package app.dmka;

import android.content.Context;
import android.content.SharedPreferences;
import android.widget.TextView;

final class Ui {
    static int dp(Context c, int v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("dmka", 0); }
    static boolean canNotify(Context c) {
        try {
            Object nm = c.getSystemService(Context.NOTIFICATION_SERVICE);
            return (Boolean) android.app.NotificationManager.class.getMethod("areNotificationsEnabled").invoke(nm);
        } catch (Exception e) { return false; }
    }
    static boolean listenerOn(Context c) {
        String l = android.provider.Settings.Secure.getString(c.getContentResolver(), "enabled_notification_listeners");
        return l != null && l.contains(c.getPackageName() + "/");
    }
    static boolean installed(Context c, String pkg) {
        try { c.getPackageManager().getPackageInfo(pkg, 0); return true; } catch (Exception e) { return false; }
    }
    static String ago(Context c, String key) {
        long t = prefs(c).getLong(key, 0);
        if (t == 0) return "zatím nikdy";
        long m = (System.currentTimeMillis() - t) / 60000;
        return m < 1 ? "právě teď" : m < 60 ? "před " + m + " min" : m < 1440 ? "před " + (m / 60) + " h" : "před " + (m / 1440) + " d";
    }
    static TextView text(Context c, String s, int sp, int color) {
        TextView t = new TextView(c);
        t.setText(s); t.setTextSize(sp); t.setTextColor(c.getColor(color));
        return t;
    }
}

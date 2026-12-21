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
    static TextView text(Context c, String s, int sp, int color) {
        TextView t = new TextView(c);
        t.setText(s); t.setTextSize(sp); t.setTextColor(c.getColor(color));
        return t;
    }
}

package app.dmka;

import android.app.*;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.os.Bundle;
import android.os.Parcelable;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

/** Takes message notifications of the official Instagram app and shows them as our own, opening DMS. */
public class NotifyService extends NotificationListenerService {
    static final String IG = "com.instagram.android", CHANNEL = "messages";
    static final ConcurrentHashMap<String, Notification.Action> REPLIES = new ConcurrentHashMap<String, Notification.Action>();

    @Override public void onListenerConnected() {
        try { for (StatusBarNotification s : getActiveNotifications()) onNotificationPosted(s); } catch (Exception ignored) { }
    }

    @Override public void onNotificationPosted(StatusBarNotification s) {
        if (s == null || !IG.equals(s.getPackageName())) return;
        Notification n = s.getNotification();
        boolean direct = isDirect(n), summary = (n.flags & Notification.FLAG_GROUP_SUMMARY) != 0;
        log(n, direct, summary);
        if (!direct) return; // likes, calls and anything unknown stay exactly as Instagram sent them
        if (summary && hasChild(s)) return;
        if (MainActivity.visible) { cancelNotification(s.getKey()); return; }
        if (show(s.getKey(), n)) cancelNotification(s.getKey());
    }

    static boolean isDirect(Notification n) {
        if (Notification.CATEGORY_CALL.equals(n.category) || (n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return false;
        String ch = channel(n), tpl = String.valueOf(n.extras.getString(Notification.EXTRA_TEMPLATE));
        return Notification.CATEGORY_MESSAGE.equals(n.category) || tpl.contains("MessagingStyle") || ch.toLowerCase(Locale.ROOT).contains("direct");
    }
    static String channel(Notification n) {
        try { return String.valueOf(Notification.class.getMethod("getChannelId").invoke(n)); } catch (Exception e) { return "?"; }
    }
    private boolean hasChild(StatusBarNotification sum) {
        try {
            for (StatusBarNotification s : getActiveNotifications())
                if (IG.equals(s.getPackageName()) && !s.getKey().equals(sum.getKey()) && isDirect(s.getNotification())) return true;
            // Children we already took over are gone from the list; their copies are ours.
            for (StatusBarNotification s : ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).getActiveNotifications())
                if (CHANNEL.equals(channel(s.getNotification()))) { cancelNotification(sum.getKey()); return true; }
        } catch (Exception ignored) { }
        return false;
    }

    private boolean show(String key, Notification n) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (!Ui.canNotify(this)) return false; // never swallow a message we can't show
            NotificationManager.class.getMethod("createNotificationChannel", NotificationChannel.class)
                .invoke(nm, new NotificationChannel(CHANNEL, "Zprávy", 4));
            Bundle x = n.extras;
            CharSequence title = x.getCharSequence(Notification.EXTRA_TITLE), text = x.getCharSequence(Notification.EXTRA_TEXT);
            String body = messages(x.getParcelableArray("android.messages"));
            if (body == null) body = text == null ? "Nová zpráva" : text.toString();
            Intent open = new Intent(this, MainActivity.class).setAction("open:" + key).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (title != null) open.putExtra("chat", title.toString());
            Notification.Builder b = new Notification.Builder(this)
                .setSmallIcon(R.drawable.ic_stat).setColor(getColor(R.color.ic_bg))
                .setContentTitle(title == null ? "Instagram" : title).setContentText(text == null ? body : text)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setCategory(Notification.CATEGORY_MESSAGE).setAutoCancel(true).setShowWhen(true).setWhen(n.when > 0 ? n.when : System.currentTimeMillis())
                .setOnlyAlertOnce((n.flags & Notification.FLAG_ONLY_ALERT_ONCE) != 0)
                .setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
            Notification.Builder.class.getMethod("setChannelId", String.class).invoke(b, CHANNEL);
            Icon large = n.getLargeIcon();
            if (large != null) b.setLargeIcon(large);
            REPLIES.remove(key);
            if (n.actions != null) for (Notification.Action a : n.actions) {
                if (a.getRemoteInputs() == null || a.actionIntent == null) continue;
                REPLIES.put(key, a);
                Intent r = new Intent(this, ReplyReceiver.class).setAction("reply:" + key).putExtra("key", key);
                Notification.Action.Builder ab = new Notification.Action.Builder(Icon.createWithResource(this, R.drawable.ic_stat), "Odpovědět",
                    PendingIntent.getBroadcast(this, 0, r, PendingIntent.FLAG_UPDATE_CURRENT | (1 << 25) /* mutable: carries the typed text */));
                for (RemoteInput ri : a.getRemoteInputs()) ab.addRemoteInput(ri);
                b.addAction(ab.build());
                break;
            }
            nm.notify(key, 1, b.build());
            return true;
        } catch (Exception e) { return false; } // the original notification then stays in place
    }

    private static String messages(Parcelable[] list) {
        if (list == null || list.length == 0) return null;
        StringBuilder sb = new StringBuilder();
        for (int i = Math.max(0, list.length - 6); i < list.length; i++) {
            if (!(list[i] instanceof Bundle)) continue;
            Bundle m = (Bundle) list[i];
            CharSequence t = m.getCharSequence("text"), who = m.getCharSequence("sender");
            if (t == null) continue;
            if (sb.length() > 0) sb.append('\n');
            if (who != null) sb.append(who).append(": ");
            sb.append(t);
        }
        return sb.length() == 0 ? null : sb.toString();
    }

    /** Technical details only (no names, no text), to see how Instagram labels its notifications. */
    private void log(Notification n, boolean direct, boolean summary) {
        String tpl = String.valueOf(n.extras.getString(Notification.EXTRA_TEMPLATE));
        String line = new SimpleDateFormat("d.M. HH:mm", Locale.ROOT).format(new Date()) + " | kanál " + channel(n) + " | typ " + n.category
            + " | styl " + tpl.substring(tpl.lastIndexOf('$') + 1) + (summary ? " | souhrn" : "") + (direct ? " | ZPRÁVA" : " | ponecháno");
        String old = Ui.prefs(this).getString("log", "");
        String[] l = old.split("\n");
        StringBuilder sb = new StringBuilder(line);
        for (int i = 0; i < l.length && i < 19; i++) sb.append('\n').append(l[i]);
        Ui.prefs(this).edit().putString("log", sb.toString()).apply();
    }
}

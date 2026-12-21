package app.dmka;

import android.app.*;
import android.content.*;
import android.os.Bundle;
import android.widget.Toast;

/** Passes a reply typed in our notification to Instagram's own reply action. */
public class ReplyReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        String key = i.getStringExtra("key");
        Notification.Action a = key == null ? null : NotifyService.REPLIES.get(key);
        Bundle typed = RemoteInput.getResultsFromIntent(i);
        try {
            if (a == null || typed == null) throw new IllegalStateException();
            Intent out = new Intent();
            RemoteInput.addResultsToIntent(a.getRemoteInputs(), out, typed);
            a.actionIntent.send(c, 0, out);
            NotifyService.REPLIES.remove(key);
        } catch (Exception e) {
            Toast.makeText(c, "Odpověď se neodeslala. Otevři chat v DMS.", Toast.LENGTH_LONG).show();
        }
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel(key, 1);
    }
}

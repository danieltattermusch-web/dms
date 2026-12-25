package app.dmka;

import android.Manifest;
import android.app.Activity;
import android.app.DownloadManager;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.*;
import android.widget.*;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static volatile boolean visible;
    static boolean reloadWanted;
    private static final int PICK = 1, PERM_MEDIA = 2, PERM_NOTIF = 3;
    private final Handler ui = new Handler();
    private FrameLayout root, holder;
    private boolean upd;
    private String lock, prevAllowed;
    private int barColor;
    private View cover, offline, custom;
    private WebChromeClient.CustomViewCallback customCb;
    private WebView web;
    private String guard, mobileUa, lastThread, openName;
    private boolean failed;
    private ValueCallback<Uri[]> pick;
    private PermissionRequest media;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        guard = asset("guard.js");
        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        if (!night) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10 /* light navigation bar */);

        root = new FrameLayout(this);
        holder = new FrameLayout(this);
        root.addView(holder);
        setContentView(root);
        int saved = Ui.prefs(this).getInt("bg", 0);
        if (saved != 0) bars(saved);

        FrameLayout c = new FrameLayout(this);
        c.setBackgroundColor(barColor != 0 ? barColor : getColor(R.color.bg));
        c.setClickable(true);
        c.addView(new ProgressBar(this), new FrameLayout.LayoutParams(dp(36), dp(36), Gravity.CENTER));
        cover = c;
        LinearLayout o = new LinearLayout(this);
        o.setOrientation(LinearLayout.VERTICAL);
        o.setGravity(Gravity.CENTER);
        o.setBackgroundColor(barColor != 0 ? barColor : getColor(R.color.bg));
        o.setClickable(true);
        o.addView(Ui.text(this, "Instagram se nepodařilo načíst", 16, R.color.fg));
        Button again = new Button(this);
        again.setText("Zkusit znovu");
        again.setOnClickListener(new View.OnClickListener() { public void onClick(View v) {
            offline.setVisibility(View.GONE); cover(true); web.reload(); } });
        o.addView(again, new LinearLayout.LayoutParams(-2, -2));
        offline = o;
        offline.setVisibility(View.GONE);

        makeWeb(night);
        if (b == null) openFrom(getIntent()); // a restored task keeps its old intent; don't reopen that chat
        web.loadUrl(Rules.INBOX);
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, PERM_NOTIF);
    }

    private void makeWeb(boolean night) {
        holder.removeAllViews();
        web = new WebView(this);
        web.setBackgroundColor(barColor != 0 ? barColor : getColor(R.color.bg));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // Without these two tokens Instagram serves its ordinary mobile site instead of the in-app-browser one.
        mobileUa = s.getUserAgentString().replace("; wv", "").replaceAll("Version/[\\d.]+ ", "");
        applyUa();
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        try { // keep the page alive in the background, so coming back is instant
            WebView.class.getMethod("setRendererPriorityPolicy", int.class, boolean.class).invoke(web, 2, false);
        } catch (Exception ignored) { }
        web.addJavascriptInterface(new Bridge(), "DMSApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());
        web.setDownloadListener(new DownloadListener() {
            public void onDownloadStart(String url, String ua, String cd, String mime, long len) { download(url, cd, mime); } });
        holder.addView(web, new FrameLayout.LayoutParams(-1, -1));
        holder.addView(cover, new FrameLayout.LayoutParams(-1, -1));
        holder.addView(offline, new FrameLayout.LayoutParams(-1, -1));
        cover(true);
    }

    private void applyUa() {
        String ua = mobileUa;
        if (Ui.prefs(this).getBoolean("desktop", false))
            ua = ua.replaceAll("\\(Linux; Android[^)]*\\)", "(X11; Linux x86_64)").replace(" Mobile", "");
        web.getSettings().setUserAgentString(ua);
        web.getSettings().setUseWideViewPort(true);
        web.getSettings().setLoadWithOverviewMode(true);
    }

    static boolean loggedIn() {
        String c = CookieManager.getInstance().getCookie("https://www.instagram.com/");
        return c != null && c.matches("(?s).*(^|;\\s*)sessionid=[^;]+.*");
    }

    private final Runnable uncover = new Runnable() { public void run() { cover(false); } };
    private void cover(boolean on) {
        ui.removeCallbacks(uncover);
        cover.setVisibility(on ? View.VISIBLE : View.GONE);
        if (on) ui.postDelayed(uncover, 12000);
    }
    private void route(String url) {
        if (Rules.isThread(url)) lastThread = url;
        else if (Rules.isInbox(url)) lastThread = null;
    }

    private class Client extends WebViewClient {
        // API 24 signature; called on every phone this app installs on.
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            if (!r.isForMainFrame()) return false;
            Uri uri = r.getUrl();
            if ("dms".equals(uri.getScheme())) { command(uri.getHost()); return true; }
            switch (gate(uri.toString())) {
                case Rules.ALLOW: return false;
                case Rules.EXTERNAL: external(uri); return true;
                case Rules.BLOCK: if (!Rules.isInbox(v.getUrl()) && !Rules.isThread(v.getUrl())) home(); return true;
                default: return true;
            }
        }
        @Override public void doUpdateVisitedHistory(WebView v, String url, boolean reload) {
            // Fires for in-page navigation too, which is how Instagram switches screens.
            if (gate(url) == Rules.BLOCK) { home(); return; }
            prevAllowed = url;
            if (url.startsWith("https://www.instagram.com/direct")) lock = null;
            route(url);
        }
        @Override public void onPageStarted(WebView v, String url, Bitmap i) { failed = false; v.evaluateJavascript(guard, null); }
        @Override public void onPageCommitVisible(WebView v, String url) {
            v.evaluateJavascript(guard, null);
            if (!failed && Rules.decide(url, loggedIn(), lock) != Rules.BLOCK) { offline.setVisibility(View.GONE); cover(false); }
        }
        @Override public void onPageFinished(WebView v, String url) {
            v.evaluateJavascript(guard, null);
            CookieManager.getInstance().flush();
            if (upd) v.evaluateJavascript("window.__dmsUpd&&__dmsUpd(1)", null);
            openPending();
        }
        @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
            if (r.isForMainFrame()) { failed = true; cover(false); offline.setVisibility(View.VISIBLE); }
        }
        // API 26 signature: Android may kill the page's process to save memory; start a new one.
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            holder.removeAllViews();
            v.destroy();
            String back = lastThread;
            makeWeb(false);
            web.loadUrl(back != null ? back : Rules.INBOX);
            return true;
        }
    }

    /** A story, post or reel opened from a chat locks the app to that one item until it is closed. */
    private int gate(String url) {
        String k = Rules.mediaKey(url);
        if (k != null && lock == null && prevAllowed != null && prevAllowed.startsWith("https://www.instagram.com/direct")) lock = k;
        int d = Rules.decide(url, loggedIn(), lock);
        if (d == Rules.BLOCK && lock != null && lock.startsWith("s:") && k == null
                && url.matches("https://www\\.instagram\\.com/" + java.util.regex.Pattern.quote(lock.substring(2)) + "/?([?#].*)?"))
            toast("Nemá aktivní příběh");
        return d;
    }

    /** Leaves a blocked page: back to the chat it was opened from, or to the list. */
    private void home() {
        lock = null;
        WebBackForwardList h = web.copyBackForwardList();
        for (int i = h.getCurrentIndex() - 1; i >= 0; i--) {
            String u = h.getItemAtIndex(i).getUrl();
            if (u != null && u.startsWith("https://www.instagram.com/direct")) {
                final int steps = i - h.getCurrentIndex();
                ui.post(new Runnable() { public void run() { web.stopLoading(); web.goBackOrForward(steps); } });
                return;
            }
        }
        cover(true);
        final String to = lastThread != null ? lastThread : Rules.INBOX;
        ui.post(new Runnable() { public void run() { web.stopLoading(); web.loadUrl(to); } });
    }

    private void external(Uri uri) {
        String real = uri.isHierarchical() && uri.getHost() != null && uri.getHost().matches("lm?\\.(instagram|facebook)\\.com") ? uri.getQueryParameter("u") : null;
        if (real != null) {
            uri = Uri.parse(real);
            int d = Rules.decide(real, true);
            if (d != Rules.EXTERNAL) return; // a wrapped link back to Instagram is still a way to the feed
        }
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (Exception e) { toast("Odkaz se nepodařilo otevřít"); }
    }

    private void download(String url, String cd, String mime) {
        if (!url.startsWith("https://")) { toast("Tento soubor nejde uložit"); return; }
        try {
            DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
            r.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            r.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, URLUtil.guessFileName(url, cd, mime));
            ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(r);
            toast("Ukládám do Stažených");
        } catch (Exception e) { toast("Uložení se nepovedlo"); }
    }

    private class Chrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (pick != null) pick.onReceiveValue(null);
            pick = cb;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
            ArrayList<String> types = new ArrayList<String>();
            for (String a : p.getAcceptTypes()) for (String x : a.split(",")) {
                x = x.trim();
                if (x.startsWith(".")) x = MimeTypeMap.getSingleton().getMimeTypeFromExtension(x.substring(1));
                if (x != null && x.contains("/") && !types.contains(x)) types.add(x);
            }
            if (types.size() == 1) i.setType(types.get(0));
            else if (types.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
            try { startActivityForResult(i, PICK); } catch (Exception e) { pick = null; return false; }
            return true;
        }
        @Override public void onPermissionRequest(final PermissionRequest r) {
            String host = r.getOrigin().getHost();
            ArrayList<String> need = new ArrayList<String>();
            for (String x : r.getResources()) {
                if (x.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) need.add(Manifest.permission.RECORD_AUDIO);
                else if (x.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) need.add(Manifest.permission.CAMERA);
            }
            if (!"www.instagram.com".equals(host) || need.isEmpty()) { r.deny(); return; }
            media = r;
            if (granted(need)) grantMedia(); else requestPermissions(need.toArray(new String[0]), PERM_MEDIA);
        }
        @Override public void onShowCustomView(View v, CustomViewCallback cb) {
            if (custom != null) { cb.onCustomViewHidden(); return; }
            custom = v; customCb = cb;
            v.setBackgroundColor(0xFF000000);
            root.addView(v, new FrameLayout.LayoutParams(-1, -1));
        }
        @Override public void onHideCustomView() {
            if (custom == null) return;
            root.removeView(custom); custom = null;
            customCb.onCustomViewHidden();
        }
    }
    private boolean granted(ArrayList<String> l) {
        for (String p : l) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) return false;
        return true;
    }
    private void grantMedia() {
        if (media == null) return;
        ArrayList<String> ok = new ArrayList<String>();
        for (String x : media.getResources()) {
            if (x.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE) && checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) ok.add(x);
            if (x.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE) && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) ok.add(x);
        }
        if (ok.isEmpty()) media.deny(); else media.grant(ok.toArray(new String[0]));
        media = null;
    }
    @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) { if (code == PERM_MEDIA) grantMedia(); }

    @Override protected void onActivityResult(int code, int res, Intent d) {
        if (code != PICK || pick == null) return;
        Uri[] out = null;
        if (res == RESULT_OK && d != null) {
            if (d.getClipData() != null) {
                out = new Uri[d.getClipData().getItemCount()];
                for (int i = 0; i < out.length; i++) out[i] = d.getClipData().getItemAt(i).getUri();
            } else if (d.getData() != null) out = new Uri[]{d.getData()};
        }
        pick.onReceiveValue(out);
        pick = null;
    }

    @Override public void onBackPressed() {
        if (custom != null) { new Chrome().onHideCustomView(); return; }
        String url = web.getUrl();
        if (url != null && Rules.mediaKey(url) != null) { home(); return; }
        if (url == null || Rules.isInbox(url) || !url.startsWith("https://www.instagram.com/direct")) {
            if (url != null && !Rules.isInbox(url) && web.canGoBack()) { web.goBack(); return; }
            moveTaskToBack(true); // stay loaded, so the next open is instant
            return;
        }
        inbox();
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        openFrom(i);
        if (openName == null) return;
        if (Rules.isInbox(web.getUrl())) openPending();
        else { lastThread = null; web.loadUrl(Rules.INBOX); }
    }
    private void openFrom(Intent i) { openName = i == null ? null : i.getStringExtra("chat"); }
    private void openPending() {
        if (openName == null || !Rules.isInbox(web.getUrl())) return;
        web.evaluateJavascript("window.__dmkaOpen&&__dmkaOpen(" + JSONObject.quote(openName) + ")", null);
        openName = null;
    }

    @Override protected void onResume() {
        super.onResume();
        if (Ui.listenerOn(this) && !NotifyService.connected) NotifyService.rebind(this);
        visible = true;
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancelAll();
        if (reloadWanted) {
            reloadWanted = false;
            applyUa();
            cover(true);
            // Instagram's service worker remembers the previous layout; drop it before loading the other one.
            web.evaluateJavascript("navigator.serviceWorker&&navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(x){x.unregister()})})", null);
            ui.postDelayed(new Runnable() { public void run() { web.loadUrl(Rules.INBOX); } }, 400);
        }
        Updater.daily(this, new Updater.Result() { public void done(int version, String apk, String notes, String error) {
            upd = version > 0; web.evaluateJavascript("window.__dmsUpd&&__dmsUpd(" + (upd ? 1 : 0) + ")", null); } });
    }
    @Override protected void onPause() { super.onPause(); visible = false; CookieManager.getInstance().flush(); }
    @Override protected void onDestroy() { ui.removeCallbacksAndMessages(null); web.destroy(); super.onDestroy(); }

    private void settings() {
        try { startActivity(new Intent(this, SettingsActivity.class)); } catch (Exception e) { toast("Nastavení se nepodařilo otevřít"); }
    }
    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
    private int dp(int v) { return Ui.dp(this, v); }
    /** Called by guard.js on Instagram's page. Only reload, settings and a colour: nothing to read. */
    /** reload / settings / inbox, from guard.js (bridge or dms:// link). */
    private void command(String c) {
        if (!ig()) return;
        if ("reload".equals(c)) web.reload();
        else if ("settings".equals(c)) settings();
        else if ("inbox".equals(c)) inbox();
        else if ("back".equals(c)) home();
    }
    private void inbox() {
        lastThread = null; lock = null;
        WebBackForwardList h = web.copyBackForwardList();
        for (int i = h.getCurrentIndex() - 1; i >= 0; i--) {
            if (Rules.isInbox(h.getItemAtIndex(i).getUrl())) { web.goBackOrForward(i - h.getCurrentIndex()); return; }
        }
        web.loadUrl(Rules.INBOX);
    }
    private class Bridge {
        @JavascriptInterface public void toast(final String t) { ui.post(new Runnable() { public void run() { if (ig()) Toast.makeText(MainActivity.this, t, Toast.LENGTH_LONG).show(); } }); }
        @JavascriptInterface public void back() { ui.post(new Runnable() { public void run() { command("back"); } }); }
        @JavascriptInterface public void inbox() { ui.post(new Runnable() { public void run() { command("inbox"); } }); }
        @JavascriptInterface public void reload() { ui.post(new Runnable() { public void run() { command("reload"); } }); }
        @JavascriptInterface public void settings() { ui.post(new Runnable() { public void run() { command("settings"); } }); }
        @JavascriptInterface public void color(final String c) { ui.post(new Runnable() { public void run() {
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)").matcher(c == null ? "" : c);
            if (!ig() || !m.find()) return;
            int col = android.graphics.Color.rgb(Integer.parseInt(m.group(1)), Integer.parseInt(m.group(2)), Integer.parseInt(m.group(3)));
            Ui.prefs(MainActivity.this).edit().putInt("bg", col).apply();
            bars(col); } }); }
    }
    private boolean ig() { String u = web.getUrl(); return u != null && u.startsWith("https://www.instagram.com/"); }
    private void bars(int col) {
        barColor = col | 0xFF000000;
        getWindow().setStatusBarColor(barColor);
        getWindow().setNavigationBarColor(barColor);
        root.setBackgroundColor(barColor);
        if (cover != null) cover.setBackgroundColor(barColor);
        int r = (barColor >> 16) & 255, g = (barColor >> 8) & 255, b = barColor & 255;
        boolean light = (r * 299 + g * 587 + b * 114) / 1000 > 140;
        getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | 0x10 : 0);
    }
    private String asset(String n) {
        try (InputStream in = getAssets().open(n)) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int k; (k = in.read(buf)) > 0; ) o.write(buf, 0, k);
            return o.toString("UTF-8");
        } catch (Exception e) { throw new RuntimeException(e); }
    }
}

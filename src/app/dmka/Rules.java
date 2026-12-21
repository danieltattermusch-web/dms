package app.dmka;

import java.net.URI;

/** What may open inside the app. Pure Java, so it can be tested without a phone. */
final class Rules {
    static final int ALLOW = 0, BLOCK = 1, EXTERNAL = 2, IGNORE = 3;
    static final String INBOX = "https://www.instagram.com/direct/inbox/";

    private static final String[] IG = {"/direct", "/accounts", "/challenge", "/auth_platform", "/two_factor",
        "/consent", "/privacy/checks", "/privacy/consent", "/terms", "/legal", "/call", "/oauth", "/fxcal", "/security"};
    private static final String[] FEED = {"/reels", "/reel", "/explore", "/p", "/tv", "/stories"};
    private static final String[] FB = {"/login", "/login.php", "/dialog", "/oidc", "/checkpoint", "/two_step_verification",
        "/two_factor", "/recover", "/privacy/consent", "/auth_platform", "/cookie"};

    static int decide(String url, boolean loggedIn) { return decide(url, loggedIn, null); }

    /** lock: the one story, post or reel opened from a chat; only that one may be shown. */
    static int decide(String url, boolean loggedIn, String lock) {
        String host, path, scheme;
        try {
            // Only the part before the query matters; queries often hold characters URI refuses.
            URI u = new URI(url.split("[?#]", 2)[0]);
            scheme = u.getScheme(); host = u.getHost(); path = u.getPath();
        } catch (Exception e) { return IGNORE; }
        if (scheme == null) return IGNORE;
        if (scheme.equals("about") || scheme.equals("blob") || scheme.equals("data")) return ALLOW;
        if (scheme.equals("mailto") || scheme.equals("tel")) return EXTERNAL;
        if (!scheme.equals("https") && !scheme.equals("http") || host == null) return IGNORE;
        host = host.toLowerCase();
        if (path == null || path.isEmpty()) path = "/";
        if (host.equals("instagram.com") || host.equals("www.instagram.com")) {
            if (has(IG, path)) return ALLOW;
            String k = mediaKey(url);
            if (k != null && k.equals(lock)) return ALLOW;
            return !loggedIn && !has(FEED, path) ? ALLOW : BLOCK; // signed out, "/" is the sign-in page
        }
        if (host.equals("l.instagram.com") || host.equals("lm.instagram.com") || host.equals("l.facebook.com")) return EXTERNAL;
        if (host.equals("accountscenter.instagram.com")) return ALLOW;
        if (is(host, "instagram.com") || is(host, "threads.net") || is(host, "threads.com")) return BLOCK;
        if (is(host, "facebook.com"))
            return has(FB, path.replaceFirst("^/v[0-9.]+(?=/)", "")) ? ALLOW : BLOCK;
        return EXTERNAL;
    }

    /** Which single item a URL shows: "s:user" for someone's story, "m:code" for a post or reel, else null. */
    static String mediaKey(String url) {
        if (url == null) return null;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile(
            "^https://(?:www\\.)?instagram\\.com(/[^?#]*)").matcher(url);
        if (!m.find()) return null;
        String[] p = m.group(1).replaceAll("/+$", "").split("/");
        // p[0] is "" (leading slash)
        if (p.length >= 3 && p[1].equals("stories")) {
            if (p[2].equals("highlights")) return p.length >= 4 ? "h:" + p[3] : null;
            return p[2].matches("[A-Za-z0-9._]{1,30}") ? "s:" + p[2].toLowerCase() : null;
        }
        if (p.length >= 3 && p[1].matches("p|reel|reels|tv") && p[2].matches("[A-Za-z0-9_-]{5,}")) return "m:" + p[2];
        if (p.length >= 4 && p[2].matches("p|reel|tv") && p[3].matches("[A-Za-z0-9_-]{5,}")) return "m:" + p[3];
        return null;
    }

    static boolean isInbox(String url) { return url != null && url.matches("https://www\\.instagram\\.com/direct/(inbox/?)?([?#].*)?"); }
    static boolean isThread(String url) { return url != null && url.matches("https://www\\.instagram\\.com/direct/t/[^/?#]+/?([?#].*)?"); }
    private static boolean is(String host, String d) { return host.equals(d) || host.endsWith("." + d); }
    private static boolean has(String[] list, String path) {
        for (String p : list) if (path.equals(p) || path.startsWith(p + "/")) return true;
        return false;
    }

    /** "v12" -> 12; anything that is not a version number -> 0. */
    static int version(String tag) {
        return tag != null && tag.matches("v?[0-9]{1,8}") ? Integer.parseInt(tag.replace("v", "")) : 0;
    }
    static boolean isRepo(String s) { return s != null && s.matches("[A-Za-z0-9-]+/[A-Za-z0-9._-]+"); }
}

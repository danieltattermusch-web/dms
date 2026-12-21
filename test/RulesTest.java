package app.dmka;
public class RulesTest {
    static int n;
    static void t(int want, String u, boolean in) { n++; int g = Rules.decide(u, in); if (g != want) throw new AssertionError(u + " in=" + in + " got " + g + " want " + want); }
    static void t(int want, String u, boolean in, String lock) { n++; int g = Rules.decide(u, in, lock); if (g != want) throw new AssertionError(u + " lock=" + lock + " got " + g); }
    static void ok(boolean b) { n++; if (!b) throw new AssertionError("check " + n); }
    public static void main(String[] a) {
        String i = "https://www.instagram.com";
        for (String p : new String[]{"/direct/inbox/", "/direct/t/123/", "/direct/requests/", "/direct/new/", "/accounts/login/?next=%2Fdirect%2F", "/accounts/onetap/?next=%2F", "/challenge/action/x/", "/auth_platform/codeentry/?apc=a|b", "/call/?room=1"}) t(0, i + p, true);
        for (String p : new String[]{"", "/", "/?x=1", "/reels/", "/reel/abc/", "/reels/abc", "/p/abc/", "/explore/", "/explore/tags/x/", "/stories/x/1/", "/nekdo/", "/nekdo/reels/", "/directory/", "/direct_fan/"}) t(1, i + p, true);
        t(0, i + "/", false); t(0, i + "/neznama_overovaci_stranka/", false); t(1, i + "/reels/", false); t(1, i + "/explore/", false); t(1, i + "/reel/x/", false);
        t(1, "https://about.instagram.com/", true); t(1, "https://www.threads.net/@x", true);
        t(0, "https://m.facebook.com/login.php?x=1", false); t(0, "https://www.facebook.com/v19.0/dialog/oauth?x", false); t(1, "https://www.facebook.com/", false); t(1, "https://www.facebook.com/watch/", false);
        t(2, "https://l.instagram.com/?u=https%3A%2F%2Fseznam.cz", true); t(2, "https://seznam.cz/", true); t(2, "https://instagram.com.evil.cz/direct/", true);
        t(3, "intent://x#Intent;end", true); t(3, "instagram://user", true); t(3, "javascript:alert(1)", true); t(3, "file:///sdcard/x", true);
        ok(Rules.isInbox(i + "/direct/inbox/?x")); ok(Rules.isInbox(i + "/direct/")); ok(!Rules.isInbox(i + "/direct/t/1/")); ok(Rules.isThread(i + "/direct/t/1/"));
        ok(Rules.version("v12") == 12); ok(Rules.version("3") == 3); ok(Rules.version("beta") == 0); ok(Rules.version(null) == 0);
        ok(Rules.isRepo("jan/dmka")); ok(!Rules.isRepo("jan")); ok(!Rules.isRepo("a/b/c")); ok(!Rules.isRepo("a/../x"));
        String S = "s:petr", M = "m:ABCdef12";
        t(0, i + "/stories/petr/3456789/", true, S); t(0, i + "/stories/petr/", true, S); t(1, i + "/stories/eva/111/", true, S);
        t(0, i + "/p/ABCdef12/", true, M); t(0, i + "/p/ABCdef12/?img_index=3", true, M); t(0, i + "/p/ABCdef12/comments/", true, M);
        t(0, i + "/reel/ABCdef12/", true, M); t(0, i + "/petr/reel/ABCdef12/", true, M); t(0, i + "/reels/ABCdef12/", true, M);
        t(1, i + "/reel/XYZxyz99/", true, M); t(1, i + "/p/XYZxyz99/", true, M); t(1, i + "/reels/", true, M); t(1, i + "/petr/", true, S);
        t(1, i + "/explore/", true, M); t(1, i + "/", true, M); t(1, i + "/p/ABCdef12/", true, null); t(1, i + "/stories/petr/1/", true, null);
        ok(S.equals(Rules.mediaKey(i + "/stories/Petr/99/"))); ok(M.equals(Rules.mediaKey(i + "/reels/ABCdef12"))); ok(Rules.mediaKey(i + "/reels/") == null);
        ok(Rules.mediaKey(i + "/direct/t/1/") == null); ok(Rules.mediaKey(i + "/petr/") == null); ok(Rules.mediaKey("https://evil.cz/p/ABCdef12/") == null);
        System.out.println("rules: " + n + " ok");
    }
}

package app.dmka;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.File;
import java.io.FileNotFoundException;

/** Hands the downloaded update (and nothing else) to Android's installer. */
public class Files extends ContentProvider {
    static final Uri APK = Uri.parse("content://app.dmka.files/update.apk");
    static File apk(android.content.Context c) { return new File(c.getCacheDir(), "update.apk"); }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return "application/vnd.android.package-archive"; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!APK.equals(u)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(apk(getContext()), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) {
        MatrixCursor m = new MatrixCursor(new String[]{"_display_name", "_size"});
        if (APK.equals(u)) m.addRow(new Object[]{"DMS.apk", apk(getContext()).length()});
        return m;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}

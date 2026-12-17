package de.dartabend.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.util.Locale;

/**
 * Gibt der Kamera-App eine Schreib-Adresse für das Foto.
 * Die Datei liegt im Cache der App; es werden keine Speicherrechte gebraucht.
 */
public class BildProvider extends ContentProvider {

    static File ordner(Context ctx) {
        File d = new File(ctx.getCacheDir(), "kamera");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    private File dateiFuer(Uri uri) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        if (name == null || !name.matches("[A-Za-z0-9._-]+")) {
            throw new FileNotFoundException("Ungültiger Name.");
        }
        File basis = ordner(getContext());
        File datei = new File(basis, name);
        try {
            String prefix = basis.getCanonicalPath() + File.separator;
            if (!datei.getCanonicalPath().startsWith(prefix)) {
                throw new FileNotFoundException("Ungültiger Pfad.");
            }
        } catch (IOException e) {
            throw new FileNotFoundException("Ungültiger Pfad.");
        }
        return datei;
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection,
                        String[] selectionArgs, String sortOrder) {
        File datei;
        try {
            datei = dateiFuer(uri);
        } catch (FileNotFoundException e) {
            return null;
        }
        String[] spalten = projection;
        if (spalten == null) {
            spalten = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        }
        MatrixCursor cursor = new MatrixCursor(spalten, 1);
        Object[] werte = new Object[spalten.length];
        for (int i = 0; i < spalten.length; i++) {
            if (OpenableColumns.DISPLAY_NAME.equals(spalten[i])) {
                werte[i] = datei.getName();
            } else if (OpenableColumns.SIZE.equals(spalten[i])) {
                werte[i] = datei.exists() ? datei.length() : 0L;
            } else {
                werte[i] = null;
            }
        }
        cursor.addRow(werte);
        return cursor;
    }

    @Override
    public String getType(Uri uri) {
        String name = uri == null ? null : uri.getLastPathSegment();
        if (name != null && name.toLowerCase(Locale.ROOT).endsWith(".png")) {
            return "image/png";
        }
        return "image/jpeg";
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        return 0;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        File datei = dateiFuer(uri);
        String m = mode == null ? "r" : mode;
        int flags;
        if (m.equals("r")) {
            flags = ParcelFileDescriptor.MODE_READ_ONLY;
        } else if (m.equals("w") || m.equals("wt")) {
            flags = ParcelFileDescriptor.MODE_WRITE_ONLY
                    | ParcelFileDescriptor.MODE_CREATE
                    | ParcelFileDescriptor.MODE_TRUNCATE;
        } else if (m.equals("rw") || m.equals("rwt")) {
            flags = ParcelFileDescriptor.MODE_READ_WRITE
                    | ParcelFileDescriptor.MODE_CREATE
                    | ParcelFileDescriptor.MODE_TRUNCATE;
        } else if (m.equals("wa")) {
            flags = ParcelFileDescriptor.MODE_WRITE_ONLY
                    | ParcelFileDescriptor.MODE_CREATE
                    | ParcelFileDescriptor.MODE_APPEND;
        } else {
            throw new FileNotFoundException("Modus nicht erlaubt.");
        }
        return ParcelFileDescriptor.open(datei, flags);
    }
}

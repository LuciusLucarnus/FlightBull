package de.dartabend.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

/**
 * FlightBull als eigenständige Android-App.
 * Die Oberfläche und die Kamera-Auswertung stecken in assets/web.
 * Für Fotos öffnet die App die Kamera des Handys und gibt das Bild an die Seite.
 * Für Backups öffnet sie die Dateiauswahl (JSON) und speichert Exporte in den Download-Ordner.
 * Für den Caller sagt die Android-Sprachausgabe Spieler und Stand an.
 */
public class MainActivity extends Activity {
    private static final int ANFORDERUNG_FOTO = 4711;
    private static final int ANFORDERUNG_DATEI = 4712;
    private static final int ANFORDERUNG_MIKRO = 4713;
    private static final String STARTSEITE = "file:///android_asset/web/index.html?apk=1";

    private WebView webView;
    private ValueCallback<Uri[]> dateiCallback;
    private File fotoDatei;
    private Uri fotoUri;
    private TextToSpeech tts;
    private boolean ttsBereit;
    private boolean mikroAnfrageLaeuft;
    /** Letzte echte WindowInsets in physikalischen Pixeln: links, oben, rechts, unten. */
    private int[] letzteSafeArea;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#08090a"));
        webView.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);
        // Online-Modus: Die Seite kommt aus file:// und darf den eingetragenen HTTP-Server erreichen.
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(true);

        // Android 15/16 (targetSdk 35+) zeichnet die App hinter Status- und Navigationsleiste.
        // Ab Android 11 (API 30) lesen wir die echten WindowInsets (Systemleisten, Aussparung,
        // Pflicht-Gestenbereich, Tastatur) und geben sie als CSS-Pixel an die Seite weiter
        // (--safe-top/right/bottom/left). setPadding auf dem WebView wirkt nicht zuverlässig
        // auf Web-Inhalte; die Seite hält Kopf, Inhalt und Tab-Leiste selbst frei.
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            if (Build.VERSION.SDK_INT < 35) {
                getWindow().setStatusBarColor(Color.TRANSPARENT);
                getWindow().setNavigationBarColor(Color.TRANSPARENT);
            }
            webView.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    Insets system = insets.getInsets(WindowInsets.Type.systemBars()
                            | WindowInsets.Type.displayCutout()
                            | WindowInsets.Type.mandatorySystemGestures());
                    Insets ime = insets.getInsets(WindowInsets.Type.ime());
                    int bottom = Math.max(system.bottom, ime.bottom);
                    safeAreaSetzen(system.left, system.top, system.right, bottom);
                    return insets;
                }
            });
        }

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri ziel = request.getUrl();
                return ziel == null || !ziel.toString().startsWith("file:///android_asset/");
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                // Werte nach dem Laden erneut setzen, falls die Seite vorher noch nicht bereit war.
                safeAreaAnwenden();
                super.onPageFinished(view, url);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                if (request == null) return;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Uri herkunft = request.getOrigin();
                            boolean eigeneSeite = herkunft != null
                                    && "file".equals(herkunft.getScheme())
                                    && herkunft.getPath() != null
                                    && herkunft.getPath().startsWith("/android_asset/web/");
                            String[] ressourcen = request.getResources();
                            boolean nurMikrofon = ressourcen != null && ressourcen.length > 0;
                            if (nurMikrofon) {
                                for (String r : ressourcen) {
                                    if (!PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) {
                                        nurMikrofon = false;
                                        break;
                                    }
                                }
                            }
                            boolean erlaubt = eigeneSeite && nurMikrofon
                                    && checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                                    == PackageManager.PERMISSION_GRANTED;
                            if (erlaubt) {
                                request.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                            } else {
                                request.deny();
                            }
                        } catch (Exception e) {
                            try { request.deny(); } catch (Exception ignoriert) {}
                        }
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (dateiCallback != null) {
                    dateiCallback.onReceiveValue(null);
                }
                dateiCallback = callback;
                // Kamera-Aufnahme (capture="image/*") bleibt die Kamera-App.
                // Alles andere (z. B. Backup-JSON) geht an die Dateiauswahl des Systems.
                if (params != null && params.isCaptureEnabled()) {
                    return kameraOeffnen();
                }
                return dateiOeffnen();
            }
        });

        tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status == TextToSpeech.SUCCESS && tts != null) {
                    int sprache = tts.setLanguage(Locale.GERMAN);
                    if (sprache == TextToSpeech.LANG_MISSING_DATA
                            || sprache == TextToSpeech.LANG_NOT_SUPPORTED) {
                        tts.setLanguage(Locale.getDefault());
                    }
                    tts.setSpeechRate(1.05f);
                    ttsBereit = true;
                }
            }
        });
        webView.addJavascriptInterface(new TtsBruecke(), "FlightBullTts");
        // Alter Brückenname bleibt für gespeicherte Web-Daten erhalten.
        webView.addJavascriptInterface(new TtsBruecke(), "VolltrefferTts");
        webView.addJavascriptInterface(new AndroidBruecke(), "FlightBullAndroid");

        setContentView(webView);
        if (Build.VERSION.SDK_INT >= 30) webView.requestApplyInsets();
        if (savedInstanceState == null) {
            webView.loadUrl(STARTSEITE);
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    /** Speichert die aktuellen Insets (physikalische Pixel) und gibt sie an die Seite weiter. */
    private void safeAreaSetzen(int left, int top, int right, int bottom) {
        letzteSafeArea = new int[]{left, top, right, bottom};
        safeAreaAnwenden();
    }

    /** Ruft window.__dartSafeArea mit CSS-Pixeln auf; ohne Insets bleiben die Werte 0. */
    private void safeAreaAnwenden() {
        if (webView == null) return;
        int[] a = letzteSafeArea;
        int left = a == null ? 0 : a[0];
        int top = a == null ? 0 : a[1];
        int right = a == null ? 0 : a[2];
        int bottom = a == null ? 0 : a[3];
        float dichte = getResources().getDisplayMetrics().density;
        if (dichte <= 0f) dichte = 1f;
        final String js = "(function(){if(window.__dartSafeArea){window.__dartSafeArea("
                + cssPx(top, dichte) + "," + cssPx(right, dichte) + ","
                + cssPx(bottom, dichte) + "," + cssPx(left, dichte) + ");}})()";
        webView.post(new Runnable() {
            @Override
            public void run() {
                if (webView != null) webView.evaluateJavascript(js, null);
            }
        });
    }

    private static String cssPx(int px, float dichte) {
        if (px <= 0) return "0";
        return String.format(Locale.US, "%.2f", px / dichte);
    }

    /** Sprachansage (Caller) für die Web-Oberfläche. */
    private class TtsBruecke {
        @JavascriptInterface
        public void sprechen(final String text) {
            if (text == null || text.trim().isEmpty()) return;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (tts == null || !ttsBereit) return;
                    tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "volltreffer-caller");
                }
            });
        }

        @JavascriptInterface
        public void stoppen() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (tts != null) tts.stop();
                }
            });
        }
    }

    /**
     * Android-Schnittstelle für Backup-Downloads.
     * Speichert die Datei über MediaStore im öffentlichen Ordner Download/FlightBull
     * (ab Android 10 ohne Speicherrecht) und meldet den genauen Speicherort zurück.
     * Auf älteren Android-Versionen landet sie im App-Ordner von FlightBull.
     */
    private class AndroidBruecke {
        @JavascriptInterface
        public void bildschirmWach(final boolean an) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (an) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                }
            });
        }

        @JavascriptInterface
        public void mikrofonAnfragen() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (mikroAnfrageLaeuft) return;
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                            == PackageManager.PERMISSION_GRANTED) {
                        mikrofonErgebnis(true);
                        return;
                    }
                    mikroAnfrageLaeuft = true;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, ANFORDERUNG_MIKRO);
                }
            });
        }

        @JavascriptInterface
        public String backupSpeichern(String dateiname, String inhalt) {
            String name = nameBereinigen(dateiname);
            String text = inhalt == null ? "" : inhalt;
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    try {
                        return mediaStoreSpeichern(name, text);
                    } catch (Exception e) {
                        // MediaStore nicht verfügbar oder Schreiben abgelehnt: App-Ordner als Rückfallebene.
                    }
                }
                return appOrdnerSpeichern(name, text);
            } catch (Exception e) {
                String fehler = e.getMessage() == null || e.getMessage().trim().isEmpty()
                        ? "Speichern fehlgeschlagen." : e.getMessage();
                return ergebnisJson(false, "", "", fehler);
            }
        }
    }

    private void mikrofonErgebnis(final boolean erlaubt) {
        mikroAnfrageLaeuft = false;
        if (webView != null) {
            webView.evaluateJavascript(
                    "window.__dartMikroErlaubnis && window.__dartMikroErlaubnis("
                            + (erlaubt ? "true" : "false") + ")",
                    null);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        if (requestCode == ANFORDERUNG_MIKRO) {
            boolean erlaubt = grantResults != null && grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            mikrofonErgebnis(erlaubt);
            return;
        }
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
    }

    private static String nameBereinigen(String dateiname) {
        String sauber = dateiname == null ? "" : dateiname.replaceAll("[^A-Za-z0-9._-]", "_");
        if (sauber.isEmpty()) sauber = "flightbull-backup.json";
        if (!sauber.toLowerCase(Locale.ROOT).endsWith(".json")) sauber = sauber + ".json";
        if (sauber.length() > 80) sauber = sauber.substring(0, 75) + ".json";
        return sauber;
    }

    private static String ergebnisJson(boolean ok, String pfad, String hinweis, String fehler) {
        try {
            JSONObject o = new JSONObject();
            o.put("ok", ok);
            if (ok) {
                o.put("pfad", pfad);
                o.put("hinweis", hinweis);
            } else {
                o.put("fehler", fehler == null ? "" : fehler);
            }
            return o.toString();
        } catch (Exception e) {
            return ok ? "{\"ok\":true}" : "{\"ok\":false,\"fehler\":\"Speichern fehlgeschlagen.\"}";
        }
    }

    private String mediaStoreSpeichern(String name, String text) throws Exception {
        ContentResolver aufloeser = getContentResolver();
        ContentValues werte = new ContentValues();
        werte.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        werte.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
        werte.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/FlightBull");
        werte.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri sammlung = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
        Uri ziel = aufloeser.insert(sammlung, werte);
        if (ziel == null) throw new IOException("Kein Speicherort verfügbar.");
        try {
            OutputStream aus = aufloeser.openOutputStream(ziel);
            if (aus == null) throw new IOException("Schreiben nicht möglich.");
            try {
                aus.write(text.getBytes(StandardCharsets.UTF_8));
                aus.flush();
            } finally {
                aus.close();
            }
            ContentValues fertig = new ContentValues();
            fertig.put(MediaStore.MediaColumns.IS_PENDING, 0);
            aufloeser.update(ziel, fertig, null, null);
        } catch (Exception e) {
            try { aufloeser.delete(ziel, null, null); } catch (Exception ignoriert) {}
            throw e;
        }
        String echterName = anzeigeName(aufloeser, ziel, name);
        String pfad = Environment.DIRECTORY_DOWNLOADS + "/FlightBull/" + echterName;
        String hinweis = "Datei liegt im Ordner Download/FlightBull – zu finden über die Dateien-App unter Downloads.";
        return ergebnisJson(true, pfad, hinweis, null);
    }

    private static String anzeigeName(ContentResolver aufloeser, Uri ziel, String ersatz) {
        Cursor c = null;
        try {
            c = aufloeser.query(ziel, new String[]{MediaStore.MediaColumns.DISPLAY_NAME}, null, null, null);
            if (c != null && c.moveToFirst()) {
                String n = c.getString(0);
                if (n != null && !n.trim().isEmpty()) return n;
            }
        } catch (Exception ignoriert) {
        } finally {
            if (c != null) c.close();
        }
        return ersatz;
    }

    private String appOrdnerSpeichern(String name, String text) throws Exception {
        File ordner = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        if (ordner == null) ordner = new File(getFilesDir(), "backups");
        if (!ordner.exists() && !ordner.mkdirs()) throw new IOException("Ordner nicht anlegbar.");
        File datei = new File(ordner, name);
        FileOutputStream aus = new FileOutputStream(datei);
        try {
            aus.write(text.getBytes(StandardCharsets.UTF_8));
            aus.flush();
        } finally {
            aus.close();
        }
        String hinweis = "Datei liegt im App-Ordner von FlightBull (Android/data/"
                + getPackageName() + "/files/Download).";
        return ergebnisJson(true, datei.getAbsolutePath(), hinweis, null);
    }

    private boolean kameraOeffnen() {
        try {
            fotoDatei = new File(BildProvider.ordner(this), "foto.jpg");
            if (fotoDatei.exists() && !fotoDatei.delete()) {
                // Wird gleich überschrieben; ein Fehler hier ist nicht schlimm.
            }
            fotoUri = Uri.parse("content://" + getPackageName() + ".bilder/" + fotoDatei.getName());
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, fotoUri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.setClipData(ClipData.newUri(getContentResolver(), "Foto", fotoUri));
            startActivityForResult(intent, ANFORDERUNG_FOTO);
            return true;
        } catch (Exception e) {
            Toast.makeText(this, "Die Kamera ließ sich nicht öffnen.", Toast.LENGTH_LONG).show();
            if (dateiCallback != null) {
                dateiCallback.onReceiveValue(null);
                dateiCallback = null;
            }
            return false;
        }
    }

    /** Dateiauswahl des Systems für den Backup-Import (JSON). */
    private boolean dateiOeffnen() {
        try {
            Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
            intent.addCategory(Intent.CATEGORY_OPENABLE);
            intent.setType("*/*");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivityForResult(intent, ANFORDERUNG_DATEI);
            return true;
        } catch (ActivityNotFoundException e) {
            try {
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(intent, ANFORDERUNG_DATEI);
                return true;
            } catch (Exception e2) {
                return dateiAuswahlFehler();
            }
        } catch (Exception e) {
            return dateiAuswahlFehler();
        }
    }

    private boolean dateiAuswahlFehler() {
        Toast.makeText(this, "Die Dateiauswahl ließ sich nicht öffnen.", Toast.LENGTH_LONG).show();
        if (dateiCallback != null) {
            dateiCallback.onReceiveValue(null);
            dateiCallback = null;
        }
        return false;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == ANFORDERUNG_DATEI) {
            ValueCallback<Uri[]> callback = dateiCallback;
            dateiCallback = null;
            if (callback == null) return;
            Uri ergebnis = null;
            if (resultCode == RESULT_OK && data != null) {
                ergebnis = data.getData();
                if (ergebnis == null && data.getClipData() != null
                        && data.getClipData().getItemCount() > 0) {
                    ergebnis = data.getClipData().getItemAt(0).getUri();
                }
            }
            callback.onReceiveValue(ergebnis == null ? null : new Uri[]{ergebnis});
            return;
        }
        if (requestCode != ANFORDERUNG_FOTO) {
            super.onActivityResult(requestCode, resultCode, data);
            return;
        }
        ValueCallback<Uri[]> callback = dateiCallback;
        dateiCallback = null;
        if (callback == null) return;

        Uri ergebnis = null;
        if (resultCode == RESULT_OK) {
            if (fotoDatei != null && fotoDatei.exists() && fotoDatei.length() > 0) {
                ergebnis = Uri.fromFile(fotoDatei);
            } else if (data != null && data.getData() != null) {
                ergebnis = data.getData();
            } else if (data != null && data.getExtras() != null
                    && data.getExtras().get("data") instanceof Bitmap) {
                // Manchen Kamera-Apps liefern nur ein Vorschaubild.
                Bitmap bild = (Bitmap) data.getExtras().get("data");
                try {
                    File datei = new File(BildProvider.ordner(this), "vorschau.jpg");
                    FileOutputStream out = new FileOutputStream(datei);
                    bild.compress(Bitmap.CompressFormat.JPEG, 92, out);
                    out.close();
                    ergebnis = Uri.fromFile(datei);
                } catch (Exception e) {
                    ergebnis = null;
                }
            }
        }
        callback.onReceiveValue(ergebnis == null ? null : new Uri[]{ergebnis});
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            if (Build.VERSION.SDK_INT >= 30) webView.requestApplyInsets();
            webView.evaluateJavascript(
                    "window.__dartWakeLockAktualisieren && window.__dartWakeLockAktualisieren()", null);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // Drehung oder Größenänderung: Insets neu anfordern (z. B. Aussparung in Querlage).
        if (webView != null && Build.VERSION.SDK_INT >= 30) webView.requestApplyInsets();
    }

    @Override
    protected void onPause() {
        super.onPause();
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (webView != null) {
            webView.evaluateJavascript(
                    "window.__dartSofortSpeichern && window.__dartSofortSpeichern()", null);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    public void onBackPressed() {
        if (dateiCallback != null) {
            dateiCallback.onReceiveValue(null);
            dateiCallback = null;
        }
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){try{return !!(window.__flightbullBack && window.__flightbullBack());}catch(e){return false;}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (!"true".equals(value)) {
                                MainActivity.super.onBackPressed();
                            }
                        }
                    });
            return;
        }
        super.onBackPressed();
    }

    @Override
    protected void onDestroy() {
        mikroAnfrageLaeuft = false;
        if (dateiCallback != null) {
            dateiCallback.onReceiveValue(null);
            dateiCallback = null;
        }
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        ttsBereit = false;
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
